import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { IS_VK_BUILD } from '../config/platform';
import {
  getWebsiteAccountStatus,
  isDirectBukwoshaGameWeb,
  readWebsiteProgress,
  writeWebsiteProgress,
} from './websiteAccount';
import { getYandexPlayer } from './yandex';
import {
  isVkLaunch,
  splitByUtf8Bytes,
  VK_PART_SAFE_BYTES,
  vkStorageGet,
  vkStorageSet,
} from './vkStorage';
import { trackStorageError } from './analytics';

/**
 * Облачные сохранения прогресса (Yandex Games → `player.setData` / `getData`).
 *
 * Зачем: весь прогресс ребёнка лежит в AsyncStorage, то есть в браузере. При
 * смене устройства или очистке кэша он терялся бы навсегда. Платформа даёт
 * облако на игрока (200 КБ, ≤100 запросов за 5 минут) - его и используем.
 *
 * Как устроено:
 *  • Снимок - один ключ `alphabet_progress` в данных игрока:
 *    `{ v, savedAt, data: { '@alphabet_stars': '12', ... } }`.
 *  • При старте: локальной памяти нет → забираем облако (новое устройство);
 *    в облаке играли позже, чем мы синхронизировались → забираем облако;
 *    иначе - отправляем локальное состояние наверх.
 *  • Дальше раз в минуту и при уходе со вкладки сравниваем снимок с последним
 *    отправленным и отправляем только изменения (`flush: true`).
 *  • Сброс прогресса отмечается меткой `@alphabet_reset_at`: она переживает
 *    очистку ключей и уходит в снимок (`resetAt`). По ней другое устройство
 *    удаляет устаревшие ключи; без метки снимок ничего не удаляет (защита от
 *    частично прочитанного облака).
 *
 * Вне Яндекс Игр (нативный билд, локальная разработка) всё это молча
 * выключается - игра работает на одном AsyncStorage, как раньше.
 */

const KEY_PREFIX = '@alphabet_';
/** Служебный ключ: время последней синхронизации. В облако не попадает. */
const SYNCED_AT_KEY = '@alphabet_cloud_synced_at';
/**
 * Служебный ключ: когда прогресс сбрасывали в последний раз. Переживает
 * очистку ключей и уходит в облако вместе со снимком - по нему другое
 * устройство понимает, что сброс был уже после его последней синхронизации.
 */
const RESET_AT_KEY = '@alphabet_reset_at';
/** Local-only conflict marker: never sent to any cloud provider. */
const WEBSITE_CONFLICT_KEY = 'bukwosha_website_cloud_conflict_v1';
const WEBSITE_SYNCED_AT_KEY = 'bukwosha_website_cloud_synced_at';
const WEBSITE_ACCOUNT_KEY = 'bukwosha_website_account_key_v1';
const WEBSITE_LOCAL_ONLY_PREFIXES = ['@alphabet_subscription_', '@alphabet_vocab_custom'];
/** Ключ снимка внутри данных игрока. */
const CLOUD_KEY = 'alphabet_progress';
const SNAPSHOT_VERSION = 1;
/** Лимит Яндекса - 200 КБ на игрока; держим запас и не рискуем отказом. */
const MAX_SNAPSHOT_BYTES = 150_000;
/** Период проверки изменений, пока игра открыта. */
const SYNC_INTERVAL_MS = 60_000;
/** Сколько ждём облако при старте, прежде чем показать игру без него. */
const BOOT_TIMEOUT_MS = 2500;
/** VK: init + VKWebAppStorageGet на мобильном клиенте бывают медленнее 2.5 с. */
const BOOT_TIMEOUT_VK_MS = 5000;
/** Задержка повторного чтения VK Storage, если первый запрос не успел/упал. */
const VK_PULL_RETRY_MS = 4000;

type Snapshot = {
  v: number;
  savedAt: number;
  /** Когда прогресс сбрасывали (мс). Поля нет - сбросов не было. */
  resetAt?: number;
  data: Record<string, string>;
};

let pushTimer: ReturnType<typeof setTimeout> | null = null;
let loopStarted = false;
let syncing = false;
let websiteSyncPaused = false;
/** VK: стартовое чтение облака не успело/упало - нужно перечитать до пуша. */
let pullPending = false;
let pullRetryTimer: ReturnType<typeof setTimeout> | null = null;
/** JSON последнего снимка, который точно лежит в облаке. */
let lastPushed: string | null = null;

// ─────────────────────────────────────────────────────────
// Чтение / запись локального состояния
// ─────────────────────────────────────────────────────────

/**
 * Все наши ключи из AsyncStorage (сырые строки, как их пишут экраны).
 * `null` - прочитать не удалось: это НЕ «пустой прогресс», отправлять такое в
 * облако нельзя (иначе пустой снимок затрёт прогресс на других устройствах).
 */
async function readLocal(): Promise<Record<string, string> | null> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(
      (key) => key.startsWith(KEY_PREFIX) && key !== SYNCED_AT_KEY && key !== RESET_AT_KEY,
    );
    if (keys.length === 0) return {};

    const pairs = await AsyncStorage.multiGet(keys);
    const data: Record<string, string> = {};
    for (const [key, value] of pairs) {
      if (value != null) data[key] = value;
    }
    return data;
  } catch (e) {
    console.warn('[Cloud] Не удалось прочитать локальные сохранения:', e);
    trackStorageError(e);
    return null;
  }
}

async function readResetAt(): Promise<number> {
  try {
    return Number(await AsyncStorage.getItem(RESET_AT_KEY)) || 0;
  } catch {
    return 0;
  }
}

/**
 * Отметить сброс прогресса. Вызывать в самом конце функции сброса (после
 * удаления ключей), иначе метку снесёт вместе с ними.
 */
export async function markResetAt(): Promise<void> {
  try {
    await AsyncStorage.setItem(RESET_AT_KEY, String(Date.now()));
  } catch (e) {
    console.warn('[Cloud] Не удалось отметить сброс:', e);
  }
}

/**
 * Применить облачный снимок. Возвращает false, если применять его нельзя:
 * на этом устройстве был сброс уже после того, как снимок сохранили.
 *
 * Удаляем локальные ключи только при явном признаке «в облаке был сброс»
 * (`resetAt` новее нашей последней синхронизации). Обрезанный или частичный
 * снимок без такого признака ничего не удаляет - прогресс не теряется.
 */
async function applySnapshot(
  snapshot: Snapshot,
  preserveLocalKeys: string[] = [],
  syncedAtKey = SYNCED_AT_KEY,
): Promise<boolean> {
  const entries = Object.entries(snapshot.data).filter(
    ([key]) => key !== SYNCED_AT_KEY && key !== RESET_AT_KEY,
  );

  try {
    const [prevSyncedAtRaw, localResetAt] = await Promise.all([
      AsyncStorage.getItem(syncedAtKey),
      readResetAt(),
    ]);
    const prevSyncedAt = Number(prevSyncedAtRaw) || 0;

    if (localResetAt > snapshot.savedAt) {
      // Здесь сбросили прогресс позже, чем сохранили этот снимок: облако
      // устарело. Не применяем его, следующий syncCloudNow отправит наше
      // состояние (с resetAt) и перезапишет облако.
      console.log('[Cloud] Локальный сброс новее облака - снимок не применяем');
      return false;
    }

    if (entries.length > 0) await AsyncStorage.multiSet(entries);

    const cloudResetAt = snapshot.resetAt ?? 0;
    if (cloudResetAt > prevSyncedAt) {
      // В облаке прогресс сбрасывали уже после нашей синхронизации - значит
      // локальные ключи, которых нет в снимке, тоже надо удалить.
      const localKeys = (await AsyncStorage.getAllKeys()).filter(
        (key) => key.startsWith(KEY_PREFIX) && key !== SYNCED_AT_KEY && key !== RESET_AT_KEY,
      );
      const incoming = new Set(entries.map(([key]) => key));
      const preserve = new Set(preserveLocalKeys);
      const stale = localKeys.filter((key) => !incoming.has(key) && !preserve.has(key));
      if (stale.length > 0) await AsyncStorage.multiRemove(stale);
    }

    await AsyncStorage.setItem(syncedAtKey, String(snapshot.savedAt));
    return true;
  } catch (e) {
    console.warn('[Cloud] Не удалось применить облако:', e);
    return false;
  }
}

/** Внутренние функции для smoke-тестов. В приложении не использовать. */
export const __cloudTesting = { applySnapshot, applyWebsiteSnapshot, readLocal };

// ─────────────────────────────────────────────────────────
// Облако
// ─────────────────────────────────────────────────────────

function parseSnapshot(raw: unknown): Snapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<Snapshot>;
  if (typeof candidate.savedAt !== 'number') return null;
  if (!candidate.data || typeof candidate.data !== 'object') return null;

  const data: Record<string, string> = {};
  for (const [key, value] of Object.entries(candidate.data)) {
    if (typeof value === 'string') data[key] = value;
  }
  const resetAt = typeof candidate.resetAt === 'number' ? candidate.resetAt : undefined;
  return { v: candidate.v ?? SNAPSHOT_VERSION, savedAt: candidate.savedAt, resetAt, data };
}

type CloudTransport = {
  kind: 'platform' | 'website';
  read: () => Promise<unknown>;
  write: (snapshot: Snapshot) => Promise<void | number>;
};

function transportData(transport: CloudTransport, data: Record<string, string>): Record<string, string> {
  if (transport.kind !== 'website') return data;
  return Object.fromEntries(
    Object.entries(data).filter(
      ([key]) => !WEBSITE_LOCAL_ONLY_PREFIXES.some((prefix) => key.startsWith(prefix)),
    ),
  );
}

function transportDataJson(transport: CloudTransport, data: Record<string, string>): string {
  const filtered = transportData(transport, data);
  if (transport.kind !== 'website') return JSON.stringify(filtered);
  return JSON.stringify(
    Object.fromEntries(Object.entries(filtered).sort(([a], [b]) => a.localeCompare(b))),
  );
}

/** VK Storage: лимит значения - 4096 БАЙТ, превышение не отклоняется, а
 *  МОЛЧА обрезается (исторически встречалась обрезка на 2236, vk-bridge#226).
 *  Поэтому части режутся по UTF-8 байтам с запасом (2000): кириллица в снимке
 *  (ключи букв в bestScores, прогресс тренажёра) - 2 байта на символ, и нарезка
 *  «по 4000 символов» теряла бы половину каждой части. */
const VK_META_KEY = 'alphabet_meta';
const VK_PART_PREFIX = 'alphabet_part_';
/** Части, которые сейчас лежат в VK Storage; без них пишем весь снимок заново. */
let vkParts: string[] | null = null;

const vkTransport: CloudTransport = {
  kind: 'platform',
  async read() {
    const meta = await vkStorageGet([VK_META_KEY]);
    const rawMeta = meta[VK_META_KEY];
    if (!rawMeta) return null;
    const { n } = JSON.parse(rawMeta) as { n: number };
    const keys = Array.from({ length: n }, (_, i) => VK_PART_PREFIX + i);
    const values = keys.length > 0 ? await vkStorageGet(keys) : {};
    const parts = keys.map((key) => values[key] ?? '');
    vkParts = parts;
    return JSON.parse(parts.join(''));
  },
  async write(snapshot) {
    const json = JSON.stringify(snapshot);
    const parts = splitByUtf8Bytes(json, VK_PART_SAFE_BYTES);
    const prev = vkParts;
    const count = Math.max(parts.length, prev?.length ?? 0);
    try {
      const writes: Promise<void>[] = [];
      for (let i = 0; i < count; i++) {
        const next = parts[i] ?? '';
        if (prev && (prev[i] ?? '') === next) continue;
        writes.push(vkStorageSet(VK_PART_PREFIX + i, next));
      }
      await Promise.all(writes);
      // Метку пишем последней: до неё читатель видит старый, целый снимок.
      await vkStorageSet(VK_META_KEY, JSON.stringify({ n: parts.length }));
      vkParts = parts;
    } catch (e) {
      vkParts = null;
      throw e;
    }
  },
};

async function getCloudTransport(): Promise<CloudTransport | null> {
  if (IS_VK_BUILD) return isVkLaunch() ? vkTransport : null;
  if (isDirectBukwoshaGameWeb()) {
    const account = await getWebsiteAccountStatus();
    if (!account.authenticated) return null;
    return {
      kind: 'website',
      read: async () => await readWebsiteProgress(),
      write: async (snapshot) => {
        const data = transportData({ kind: 'website', read: async () => null, write: async () => {} }, snapshot.data);
        return await writeWebsiteProgress({ ...snapshot, data });
      },
    };
  }
  const player = await getYandexPlayer();
  if (!player) return null;
  return {
    kind: 'platform',
    read: async () => (await player.getData([CLOUD_KEY]))?.[CLOUD_KEY],
    write: async (snapshot) => {
      // flush: true - отправляем сразу, без ожидания: ребёнок может закрыть игру.
      await player.setData({ [CLOUD_KEY]: snapshot }, true);
    },
  };
}

async function readCloudSnapshot(knownTransport?: CloudTransport | null): Promise<Snapshot | null> {
  const transport = knownTransport === undefined ? await getCloudTransport() : knownTransport;
  if (!transport) return null;
  try {
    return parseSnapshot(await transport.read());
  } catch (e) {
    // VK: ошибку чтения нельзя выдавать за «облака нет» - иначе новое
    // устройство (Android после vk.ru) не восстановит прогресс, а старое
    // может затереть облако локальной копией.
    if (transport.kind === 'website' || IS_VK_BUILD) throw e;
    return null;
  }
}

/** Отправить снимок наверх. Возвращает true, если облако приняло данные. */
async function pushSnapshot(data: Record<string, string>): Promise<boolean> {
  const json = JSON.stringify(data);
  if (json.length > MAX_SNAPSHOT_BYTES) {
    console.warn(`[Cloud] Снимок ${json.length} Б больше лимита - не отправляем`);
    return false;
  }

  const transport = await getCloudTransport();
  if (!transport) return false;

  const resetAt = await readResetAt();
  const snapshot: Snapshot = {
    v: SNAPSHOT_VERSION,
    savedAt: Date.now(),
    resetAt: resetAt || undefined,
    data,
  };
  try {
    await transport.write(snapshot);
  } catch (e) {
    console.warn('[Cloud] Не удалось сохранить прогресс:', e);
    return false;
  }

  lastPushed = json;
  try {
    await AsyncStorage.setItem(SYNCED_AT_KEY, String(snapshot.savedAt));
  } catch {
    // не критично: при следующем старте просто отправим снимок ещё раз
  }
  return true;
}

/**
 * Сравнить локальное состояние с отправленным и при отличии сохранить.
 * Дешёвая операция: без изменений - ни одного сетевого запроса.
 */
export async function syncCloudNow(): Promise<void> {
  if (syncing || websiteSyncPaused) return;
  syncing = true;

  try {
    const transport = await getCloudTransport();
    if (!transport) return;
    if (transport.kind === 'website') {
      const [status, savedAccountKey] = await Promise.all([
        getWebsiteAccountStatus(),
        AsyncStorage.getItem(WEBSITE_ACCOUNT_KEY).catch(() => null),
      ]);
      if (!status.authenticated || !status.accountKey || savedAccountKey !== status.accountKey) {
        websiteSyncPaused = true;
        return;
      }
    }
    const local = await readLocal();
    // Хранилище недоступно - не знаем состояние, ничего не отправляем.
    if (!local) return;
    const data = transportData(transport, local);
    const json = transportDataJson(transport, data);

    // VK: стартовое чтение не удалось (таймаут/сеть) - сначала перечитываем
    // облако и не отправляем локальную копию, пока не узнаем, что в нём.
    if (pullPending) {
      let cloud: Snapshot | null = null;
      let pullFailed = false;
      try {
        cloud = await readCloudSnapshot(transport);
      } catch (e) {
        pullFailed = true;
        console.warn('[Cloud] Не удалось перечитать сохранение:', e);
      }
      if (pullFailed) {
        schedulePullRetry();
        return;
      }
      pullPending = false;
      if (cloud) {
        const syncedAtRaw = await AsyncStorage.getItem(SYNCED_AT_KEY).catch(() => null);
        const syncedAt = Number(syncedAtRaw) || 0;
        const localEmpty = Object.keys(data).length === 0;
        if (localEmpty || cloud.savedAt > syncedAt) {
          const applied = await applySnapshot(cloud);
          lastPushed = transportDataJson(transport, cloud.data);
          if (applied) console.log('[Cloud] Прогресс восстановлен из облака');
          return;
        }
      }
    }

    if (json === lastPushed) return;
    // Совсем новый игрок без прогресса - сохранять нечего.
    if (lastPushed === null && Object.keys(local).length === 0) return;

    const jsonBytes = JSON.stringify(data);
    if (jsonBytes.length > MAX_SNAPSHOT_BYTES) {
      console.warn(`[Cloud] Снимок ${jsonBytes.length} Б больше лимита - не отправляем`);
      return;
    }
    const resetAt = await readResetAt();
    const snapshot: Snapshot = {
      v: SNAPSHOT_VERSION,
      savedAt: Date.now(),
      resetAt: resetAt || undefined,
      data,
    };
    try {
      const remoteSavedAt = await transport.write(snapshot);
      lastPushed = json;
      await AsyncStorage.setItem(
        transport.kind === 'website' ? WEBSITE_SYNCED_AT_KEY : SYNCED_AT_KEY,
        String(typeof remoteSavedAt === 'number' ? remoteSavedAt : snapshot.savedAt),
      ).catch(() => {});
    } catch (e) {
      console.warn('[Cloud] Не удалось сохранить прогресс:', e);
    }
  } catch (e) {
    console.warn('[Cloud] Ошибка синхронизации:', e);
  } finally {
    syncing = false;
  }
}

/**
 * Запланировать синхронизацию (например, сразу после сброса прогресса).
 * Несколько вызовов подряд схлопываются в один.
 */
export function scheduleCloudSync(delayMs = 800): void {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void syncCloudNow();
  }, delayMs);
}

// ─────────────────────────────────────────────────────────
// Старт
// ─────────────────────────────────────────────────────────

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise.catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

function schedulePullRetry(delayMs = VK_PULL_RETRY_MS): void {
  if (pullRetryTimer) return;
  pullRetryTimer = setTimeout(() => {
    pullRetryTimer = null;
    void syncCloudNow();
  }, delayMs);
}

function startCloudLoop(): void {
  if (loopStarted) return;
  loopStarted = true;

  setInterval(() => {
    void syncCloudNow();
  }, SYNC_INTERVAL_MS);

  // Уход со вкладки / сворачивание приложения - последний шанс сохранить.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') return;
    void syncCloudNow();
  });
}

/**
 * Подготовить облако при старте. Вызывать до первого экрана (`_layout.tsx`):
 * если у игрока пустая локальная память, прогресс должен приехать из облака
 * раньше, чем экраны прочитают звёзды и достижения.
 *
 * Всегда завершается (внутри таймауты): без сети/вне Яндекса игра просто
 * стартует на локальных данных.
 */
export async function bootstrapCloudProgress(): Promise<boolean> {
  const bootTimeout = IS_VK_BUILD ? BOOT_TIMEOUT_VK_MS : BOOT_TIMEOUT_MS;
  const [transport, local] = await Promise.all([
    withTimeout(getCloudTransport(), bootTimeout),
    readLocal(),
  ]);

  // Хранилище недоступно: стартовать с «пустым» прогрессом нельзя - экраны
  // покажут нули, а первые же записи перетрут настоящие данные.
  if (!local) return false;

  if (!transport) {
    websiteSyncPaused = false;
    startCloudLoop();
    return true;
  }

  let websiteAccountKey: string | null = null;
  if (transport.kind === 'website') {
    const status = await getWebsiteAccountStatus();
    if (!status.authenticated || !status.accountKey) {
      websiteSyncPaused = true;
      startCloudLoop();
      return true;
    }
    websiteAccountKey = status.accountKey;

    try {
      const pendingRaw = await AsyncStorage.getItem(WEBSITE_CONFLICT_KEY);
      if (pendingRaw) {
        const pending = JSON.parse(pendingRaw) as { accountKey?: unknown };
        if (pending.accountKey === websiteAccountKey) {
          websiteSyncPaused = true;
          startCloudLoop();
          return true;
        }
        // A different Yandex account is now active. Do not apply the previous
        // account's pending snapshot or reuse its sync timestamp.
        await AsyncStorage.removeItem(WEBSITE_CONFLICT_KEY);
        await AsyncStorage.removeItem(WEBSITE_SYNCED_AT_KEY);
        lastPushed = null;
      }
    } catch (e) {
      console.warn('[Cloud] Не удалось проверить конфликт сохранений:', e);
      websiteSyncPaused = true;
      startCloudLoop();
      return true;
    }
  }

  let cloudReadFailed = false;
  let cloudReadFinished = false;
  const cloudPromise = readCloudSnapshot(transport)
    .catch((e) => {
      cloudReadFailed = true;
      console.warn('[Cloud] Не удалось прочитать сохранение:', e);
      return null;
    })
    .finally(() => {
      cloudReadFinished = true;
    });
  const [cloud, syncedAtRaw] = await Promise.all([
    withTimeout(cloudPromise, bootTimeout),
    AsyncStorage.getItem(
      transport.kind === 'website' ? WEBSITE_SYNCED_AT_KEY : SYNCED_AT_KEY,
    ).catch(() => null),
  ]);

  // Не считаем временную сетевую ошибку пустым облаком: иначе локальная копия
  // могла бы молча затереть сохранение аккаунта.
  if (transport.kind === 'website' && (cloudReadFailed || !cloudReadFinished)) {
    websiteSyncPaused = true;
    startCloudLoop();
    return true;
  }
  // VK: стартовое чтение не успело/упало - не пишем локальное поверх облака,
  // перечитаем в фоне (android-клиент ВК после vk.ru, п. 2.3.8).
  if (IS_VK_BUILD && transport.kind === 'platform' && (cloudReadFailed || !cloudReadFinished)) {
    pullPending = true;
    schedulePullRetry(1500);
    startCloudLoop();
    return true;
  }

  const localEmpty = Object.keys(transportData(transport, local)).length === 0;

  if (
    !cloud ||
    (transport.kind === 'website' &&
      !localEmpty &&
      Object.keys(transportData(transport, cloud.data)).length === 0)
  ) {
    // Первый запуск на платформе: облака ещё нет - заливаем локальное.
    const data = transportData(transport, local);
    lastPushed = localEmpty ? null : transportDataJson(transport, data);
    if (!localEmpty) {
      if (transport.kind === 'website') {
        const resetAt = await readResetAt();
        const savedAt = Date.now();
        try {
          const remoteSavedAt = await transport.write({ v: SNAPSHOT_VERSION, savedAt, resetAt: resetAt || undefined, data });
          await AsyncStorage.setItem(WEBSITE_SYNCED_AT_KEY, String(remoteSavedAt ?? savedAt)).catch(() => {});
        } catch (e) {
          console.warn('[Cloud] Не удалось сохранить прогресс сайта:', e);
          websiteSyncPaused = true;
          startCloudLoop();
          return true;
        }
      } else {
        await pushSnapshot(data);
      }
    }
    if (transport.kind === 'website' && websiteAccountKey) {
      await AsyncStorage.setItem(WEBSITE_ACCOUNT_KEY, websiteAccountKey).catch(() => {});
    }
    websiteSyncPaused = false;
    startCloudLoop();
    return true;
  }

  const syncedAt = Number(syncedAtRaw) || 0;

  const localData = transportData(transport, local);
  const localJson = transportDataJson(transport, localData);
  const cloudJson = transportDataJson(transport, cloud.data);
  if (
    transport.kind === 'website' &&
    !localEmpty &&
    Object.keys(cloud.data).length > 0 &&
    localJson !== cloudJson
  ) {
    websiteSyncPaused = true;
    try {
      await AsyncStorage.setItem(
        WEBSITE_CONFLICT_KEY,
        JSON.stringify({ accountKey: websiteAccountKey, cloud }),
      );
    } catch (e) {
      console.warn('[Cloud] Не удалось сохранить конфликт облака:', e);
      websiteSyncPaused = false;
      return false;
    }
    startCloudLoop();
    return true;
  }

  if (localEmpty || cloud.savedAt > syncedAt) {
    // Либо новое устройство, либо в облаке играли позже, чем мы сохраняли.
    const preserveKeys = transport.kind === 'website' ? await localOnlyKeys() : [];
    const applied = await applySnapshot(
      cloud,
      preserveKeys,
      transport.kind === 'website' ? WEBSITE_SYNCED_AT_KEY : SYNCED_AT_KEY,
    );
    if (!applied && transport.kind === 'website' && websiteAccountKey) {
      websiteSyncPaused = true;
      await AsyncStorage.setItem(
        WEBSITE_CONFLICT_KEY,
        JSON.stringify({ accountKey: websiteAccountKey, cloud }),
      ).catch(() => {});
      startCloudLoop();
      return true;
    }
    lastPushed = transportDataJson(transport, cloud.data);
    if (applied && transport.kind === 'website' && websiteAccountKey) {
      await AsyncStorage.setItem(WEBSITE_ACCOUNT_KEY, websiteAccountKey).catch(() => {});
    }
    if (applied) console.log('[Cloud] Прогресс восстановлен из облака');
  } else {
    lastPushed = localJson;
    if (transport.kind === 'website') {
      const resetAt = await readResetAt();
      const savedAt = Date.now();
      try {
        const remoteSavedAt = await transport.write({ v: SNAPSHOT_VERSION, savedAt, resetAt: resetAt || undefined, data: localData });
        await AsyncStorage.setItem(WEBSITE_SYNCED_AT_KEY, String(remoteSavedAt ?? savedAt)).catch(() => {});
        if (websiteAccountKey) await AsyncStorage.setItem(WEBSITE_ACCOUNT_KEY, websiteAccountKey).catch(() => {});
      } catch (e) {
        console.warn('[Cloud] Не удалось сохранить прогресс сайта:', e);
        websiteSyncPaused = true;
        startCloudLoop();
        return true;
      }
    } else {
      await pushSnapshot(localData);
    }
  }

  websiteSyncPaused = false;
  startCloudLoop();
  return true;
}

async function localOnlyKeys(): Promise<string[]> {
  try {
    return (await AsyncStorage.getAllKeys()).filter((key) =>
      WEBSITE_LOCAL_ONLY_PREFIXES.some((prefix) => key.startsWith(prefix)),
    );
  } catch {
    return [];
  }
}

/** Parent explicitly chose the server copy: replace synced game keys while
 * preserving credentials and custom words that are intentionally device-only. */
async function applyWebsiteSnapshot(snapshot: Snapshot): Promise<boolean> {
  try {
    const data = Object.fromEntries(
      Object.entries(snapshot.data).filter(
        ([key, value]) =>
          key.startsWith(KEY_PREFIX) &&
          key !== SYNCED_AT_KEY &&
          key !== RESET_AT_KEY &&
          !WEBSITE_LOCAL_ONLY_PREFIXES.some((prefix) => key.startsWith(prefix)) &&
          typeof value === 'string',
      ),
    );
    const [allKeys, localOnly] = await Promise.all([
      AsyncStorage.getAllKeys(),
      localOnlyKeys(),
    ]);
    const incoming = new Set(Object.keys(data));
    const preserve = new Set(localOnly);
    const stale = allKeys.filter(
      (key) =>
        key.startsWith(KEY_PREFIX) &&
        key !== SYNCED_AT_KEY &&
        key !== RESET_AT_KEY &&
        !incoming.has(key) &&
        !preserve.has(key),
    );
    if (stale.length > 0) await AsyncStorage.multiRemove(stale);
    const entries = Object.entries(data);
    if (entries.length > 0) await AsyncStorage.multiSet(entries);
    if (snapshot.resetAt && snapshot.resetAt > 0) {
      await AsyncStorage.setItem(RESET_AT_KEY, String(snapshot.resetAt));
    } else {
      await AsyncStorage.removeItem(RESET_AT_KEY);
    }
    await AsyncStorage.setItem(WEBSITE_SYNCED_AT_KEY, String(snapshot.savedAt));
    return true;
  } catch (e) {
    console.warn('[Cloud] Не удалось применить сохранение сайта:', e);
    return false;
  }
}

export async function hasWebsiteCloudConflict(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(WEBSITE_CONFLICT_KEY)) != null;
  } catch {
    return false;
  }
}

/** Local conflict backup is obsolete once the parent deletes the server account. */
export async function clearWebsiteCloudConflict(): Promise<void> {
  await AsyncStorage.removeItem(WEBSITE_CONFLICT_KEY).catch(() => {});
  await AsyncStorage.removeItem(WEBSITE_SYNCED_AT_KEY).catch(() => {});
  await AsyncStorage.removeItem(WEBSITE_ACCOUNT_KEY).catch(() => {});
  websiteSyncPaused = false;
  lastPushed = null;
}

export async function resolveWebsiteCloudConflict(choice: 'device' | 'cloud'): Promise<boolean> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(WEBSITE_CONFLICT_KEY);
  } catch {
    return false;
  }
  if (!raw) return false;

  let cloud: Snapshot;
  let conflictAccountKey = '';
  try {
    const parsed = JSON.parse(raw) as { accountKey?: unknown; cloud?: Snapshot };
    if (typeof parsed.accountKey !== 'string' || !parsed.cloud) return false;
    if (typeof parsed.cloud.savedAt !== 'number' || !parsed.cloud.data || typeof parsed.cloud.data !== 'object') return false;
    conflictAccountKey = parsed.accountKey;
    cloud = parsed.cloud;
  } catch {
    return false;
  }

  const transport = await getCloudTransport();
  if (!transport || transport.kind !== 'website') return false;
  const account = await getWebsiteAccountStatus(true);
  if (!account.authenticated || !account.accountKey || account.accountKey !== conflictAccountKey) return false;

  try {
    if (choice === 'device') {
      const local = await readLocal();
      if (!local) return false;
      const data = transportData(transport, local);
      const resetAt = await readResetAt();
      const savedAt = Date.now();
      const remoteSavedAt = await transport.write({ v: SNAPSHOT_VERSION, savedAt, resetAt: resetAt || undefined, data });
      lastPushed = transportDataJson(transport, data);
      await AsyncStorage.setItem(WEBSITE_SYNCED_AT_KEY, String(remoteSavedAt ?? savedAt));
    } else {
      if (!(await applyWebsiteSnapshot(cloud))) return false;
      lastPushed = transportDataJson(transport, cloud.data);
    }
    await AsyncStorage.removeItem(WEBSITE_CONFLICT_KEY);
    await AsyncStorage.setItem(WEBSITE_ACCOUNT_KEY, account.accountKey);
    websiteSyncPaused = false;
    scheduleCloudSync(0);
    return true;
  } catch (e) {
    console.warn('[Cloud] Не удалось разрешить конфликт облака:', e);
    return false;
  }
}
