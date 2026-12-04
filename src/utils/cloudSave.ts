import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { IS_VK_BUILD } from '../config/platform';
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
/** Ключ снимка внутри данных игрока. */
const CLOUD_KEY = 'alphabet_progress';
const SNAPSHOT_VERSION = 1;
/** Лимит Яндекса - 200 КБ на игрока; держим запас и не рискуем отказом. */
const MAX_SNAPSHOT_BYTES = 150_000;
/** Период проверки изменений, пока игра открыта. */
const SYNC_INTERVAL_MS = 60_000;
/** Сколько ждём облако при старте, прежде чем показать игру без него. */
const BOOT_TIMEOUT_MS = 2500;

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
async function applySnapshot(snapshot: Snapshot): Promise<boolean> {
  const entries = Object.entries(snapshot.data).filter(
    ([key]) => key !== SYNCED_AT_KEY && key !== RESET_AT_KEY,
  );

  try {
    const [prevSyncedAtRaw, localResetAt] = await Promise.all([
      AsyncStorage.getItem(SYNCED_AT_KEY),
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
      const stale = localKeys.filter((key) => !incoming.has(key));
      if (stale.length > 0) await AsyncStorage.multiRemove(stale);
    }

    await AsyncStorage.setItem(SYNCED_AT_KEY, String(snapshot.savedAt));
    return true;
  } catch (e) {
    console.warn('[Cloud] Не удалось применить облако:', e);
    return false;
  }
}

/** Внутренние функции для smoke-тестов. В приложении не использовать. */
export const __cloudTesting = { applySnapshot, readLocal };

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
  read: () => Promise<unknown>;
  write: (snapshot: Snapshot) => Promise<void>;
};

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
  const player = await getYandexPlayer();
  if (!player) return null;
  return {
    read: async () => (await player.getData([CLOUD_KEY]))?.[CLOUD_KEY],
    write: async (snapshot) => {
      // flush: true - отправляем сразу, без ожидания: ребёнок может закрыть игру.
      await player.setData({ [CLOUD_KEY]: snapshot }, true);
    },
  };
}

async function readCloudSnapshot(): Promise<Snapshot | null> {
  const transport = await getCloudTransport();
  if (!transport) return null;
  try {
    return parseSnapshot(await transport.read());
  } catch {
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
  if (syncing) return;
  syncing = true;

  try {
    const local = await readLocal();
    // Хранилище недоступно - не знаем состояние, ничего не отправляем.
    if (!local) return;
    const json = JSON.stringify(local);

    if (json === lastPushed) return;
    // Совсем новый игрок без прогресса - сохранять нечего.
    if (lastPushed === null && Object.keys(local).length === 0) return;

    await pushSnapshot(local);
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
  const [transport, local] = await Promise.all([
    withTimeout(getCloudTransport(), BOOT_TIMEOUT_MS),
    readLocal(),
  ]);

  // Хранилище недоступно: стартовать с «пустым» прогрессом нельзя - экраны
  // покажут нули, а первые же записи перетрут настоящие данные.
  if (!local) return false;

  if (!transport) {
    startCloudLoop();
    return true;
  }

  const [cloud, syncedAtRaw] = await Promise.all([
    withTimeout(readCloudSnapshot(), BOOT_TIMEOUT_MS),
    AsyncStorage.getItem(SYNCED_AT_KEY).catch(() => null),
  ]);

  const localEmpty = Object.keys(local).length === 0;

  if (!cloud) {
    // Первый запуск на платформе: облака ещё нет - заливаем локальное.
    lastPushed = localEmpty ? null : JSON.stringify(local);
    if (!localEmpty) await pushSnapshot(local);
    startCloudLoop();
    return true;
  }

  const syncedAt = Number(syncedAtRaw) || 0;

  if (localEmpty || cloud.savedAt > syncedAt) {
    // Либо новое устройство, либо в облаке играли позже, чем мы сохраняли.
    const applied = await applySnapshot(cloud);
    lastPushed = JSON.stringify(cloud.data);
    if (applied) console.log('[Cloud] Прогресс восстановлен из облака');
  } else {
    lastPushed = JSON.stringify(local);
    await pushSnapshot(local);
  }

  startCloudLoop();
  return true;
}
