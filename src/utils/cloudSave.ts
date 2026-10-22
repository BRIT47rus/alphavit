import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { getYandexPlayer } from './yandex';

/**
 * Облачные сохранения прогресса (Yandex Games → `player.setData` / `getData`).
 *
 * Зачем: весь прогресс ребёнка лежит в AsyncStorage, то есть в браузере. При
 * смене устройства или очистке кэша он терялся бы навсегда. Платформа даёт
 * облако на игрока (200 КБ, ≤100 запросов за 5 минут) — его и используем.
 *
 * Как устроено:
 *  • Снимок — один ключ `alphabet_progress` в данных игрока:
 *    `{ v, savedAt, data: { '@alphabet_stars': '12', ... } }`.
 *  • При старте: локальной памяти нет → забираем облако (новое устройство);
 *    в облаке играли позже, чем мы синхронизировались → забираем облако;
 *    иначе — отправляем локальное состояние наверх.
 *  • Дальше раз в минуту и при уходе со вкладки сравниваем снимок с последним
 *    отправленным и отправляем только изменения (`flush: true`).
 *  • Сбросы прогресса подхватываются сами: следующий снимок уходит уже без
 *    удалённых ключей, поэтому «воскрешения» старого прогресса нет.
 *
 * Вне Яндекс Игр (нативный билд, локальная разработка) всё это молча
 * выключается — игра работает на одном AsyncStorage, как раньше.
 */

const KEY_PREFIX = '@alphabet_';
/** Служебный ключ: время последней синхронизации. В облако не попадает. */
const SYNCED_AT_KEY = '@alphabet_cloud_synced_at';
/** Ключ снимка внутри данных игрока. */
const CLOUD_KEY = 'alphabet_progress';
const SNAPSHOT_VERSION = 1;
/** Лимит Яндекса — 200 КБ на игрока; держим запас и не рискуем отказом. */
const MAX_SNAPSHOT_BYTES = 150_000;
/** Период проверки изменений, пока игра открыта. */
const SYNC_INTERVAL_MS = 60_000;
/** Сколько ждём облако при старте, прежде чем показать игру без него. */
const BOOT_TIMEOUT_MS = 2500;

type Snapshot = {
  v: number;
  savedAt: number;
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

/** Все наши ключи из AsyncStorage (сырые строки, как их пишут экраны). */
async function readLocal(): Promise<Record<string, string>> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(
      (key) => key.startsWith(KEY_PREFIX) && key !== SYNCED_AT_KEY,
    );
    if (keys.length === 0) return {};

    const pairs = await AsyncStorage.multiGet(keys);
    const data: Record<string, string> = {};
    for (const [key, value] of pairs) {
      if (value != null) data[key] = value;
    }
    return data;
  } catch {
    return {};
  }
}

async function applySnapshot(snapshot: Snapshot): Promise<void> {
  const entries = Object.entries(snapshot.data).filter(([key]) => key !== SYNCED_AT_KEY);
  try {
    if (entries.length > 0) await AsyncStorage.multiSet(entries);
    await AsyncStorage.setItem(SYNCED_AT_KEY, String(snapshot.savedAt));
  } catch (e) {
    console.warn('[Cloud] Не удалось применить облако:', e);
  }
}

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
  return { v: candidate.v ?? SNAPSHOT_VERSION, savedAt: candidate.savedAt, data };
}

async function readCloudSnapshot(): Promise<Snapshot | null> {
  const player = await getYandexPlayer();
  if (!player) return null;
  try {
    const raw = await player.getData([CLOUD_KEY]);
    return parseSnapshot(raw?.[CLOUD_KEY]);
  } catch {
    return null;
  }
}

/** Отправить снимок наверх. Возвращает true, если облако приняло данные. */
async function pushSnapshot(data: Record<string, string>): Promise<boolean> {
  const json = JSON.stringify(data);
  if (json.length > MAX_SNAPSHOT_BYTES) {
    console.warn(`[Cloud] Снимок ${json.length} Б больше лимита — не отправляем`);
    return false;
  }

  const player = await getYandexPlayer();
  if (!player) return false;

  const snapshot: Snapshot = { v: SNAPSHOT_VERSION, savedAt: Date.now(), data };
  try {
    // flush: true — отправляем сразу, без очереди: ребёнок может закрыть вкладку.
    await player.setData({ [CLOUD_KEY]: snapshot }, true);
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
 * Дешёвая операция: без изменений — ни одного сетевого запроса.
 */
export async function syncCloudNow(): Promise<void> {
  if (syncing) return;
  syncing = true;

  try {
    const local = await readLocal();
    const json = JSON.stringify(local);

    if (json === lastPushed) return;
    // Совсем новый игрок без прогресса — сохранять нечего.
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

  // Уход со вкладки / сворачивание приложения — последний шанс сохранить.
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
export async function bootstrapCloudProgress(): Promise<void> {
  const player = await withTimeout(getYandexPlayer(), BOOT_TIMEOUT_MS);
  if (!player) {
    startCloudLoop();
    return;
  }

  const [local, cloud, syncedAtRaw] = await Promise.all([
    readLocal(),
    withTimeout(readCloudSnapshot(), BOOT_TIMEOUT_MS),
    AsyncStorage.getItem(SYNCED_AT_KEY).catch(() => null),
  ]);

  const localEmpty = Object.keys(local).length === 0;

  if (!cloud) {
    // Первый запуск на платформе: облака ещё нет — заливаем локальное.
    lastPushed = localEmpty ? null : JSON.stringify(local);
    if (!localEmpty) await pushSnapshot(local);
    startCloudLoop();
    return;
  }

  const syncedAt = Number(syncedAtRaw) || 0;

  if (localEmpty || cloud.savedAt > syncedAt) {
    // Либо новое устройство, либо в облаке играли позже, чем мы сохраняли.
    await applySnapshot(cloud);
    lastPushed = JSON.stringify(cloud.data);
    console.log('[Cloud] Прогресс восстановлен из облака');
  } else {
    lastPushed = JSON.stringify(local);
    await pushSnapshot(local);
  }

  startCloudLoop();
}
