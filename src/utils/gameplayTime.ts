import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

// ─── Время геймплея для «Отчёта родителю» ─────────────────
// Считаем минуты реальной игры: раз в минуту, если ребёнок на ИГРОВОМ
// маршруте (GAMEPLAY_ROUTES - ставит _layout.tsx), вкладка видима
// (AppState active) и не идёт реклама (beginAd/endAd - yandex.ts).
//
// Почему модуль НЕ импортирует cloudSave: cloudSave импортирует yandex,
// а yandex ставит паузу тикера - получился бы цикл
// yandex → gameplayTime → cloudSave → yandex. Синхронизация и без
// scheduleCloudSync работает: фоновый цикл снимка раз в 60 с увидит
// изменившийся AsyncStorage (снимок читает ВСЕ ключи @alphabet_*).
//
// Гранулярность честно минутная: сессия короче тика не считается -
// для недельного отчёта родителю этого достаточно.

const DAILY_TIME_KEY = '@alphabet_daily_time';

/** Тик тикера - одна минута. */
const TICK_MS = 60_000;
/** Сколько дней активности держим (старое подрезаем - снимок облака мал). */
export const KEEP_DAYS = 45;
/** Защита от накрутки plays частой сменой маршрутов. */
const MAX_PLAYS_PER_DAY = 200;

export type DayActivity = { min: number; plays: number };
export type DailyActivity = Record<string, DayActivity>; // ключ - 'YYYY-MM-DD'

export function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Сдвиг даты на N дней назад в формате YYYY-MM-DD (строки сравниваются лексикографически). */
export function dateStrDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Убирает записи старше KEEP_DAYS дней (экспортировано для тестов). */
export function pruneActivity(activity: DailyActivity, cutoff: string): DailyActivity {
  const out: DailyActivity = {};
  for (const key of Object.keys(activity)) {
    if (key >= cutoff) out[key] = activity[key];
  }
  return out;
}

async function readActivity(): Promise<DailyActivity> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_TIME_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as DailyActivity;
    if (!data || typeof data !== 'object') return {};
    return data;
  } catch {
    return {};
  }
}

async function writeActivity(activity: DailyActivity): Promise<void> {
  const pruned = pruneActivity(activity, dateStrDaysAgo(KEEP_DAYS - 1));
  await AsyncStorage.setItem(DAILY_TIME_KEY, JSON.stringify(pruned));
}

/** Текущая активность (уже подрезанная до KEEP_DAYS). */
export async function loadActivity(): Promise<DailyActivity> {
  return pruneActivity(await readActivity(), dateStrDaysAgo(KEEP_DAYS - 1));
}

export async function addActiveMinutes(minutes: number): Promise<void> {
  try {
    const activity = await readActivity();
    const today = todayStr();
    const day = activity[today] ?? { min: 0, plays: 0 };
    day.min += minutes;
    activity[today] = day;
    await writeActivity(activity);
  } catch {
    // Отчёт не критичен: молча пропускаем (как решают storage.ts/тренажёр)
  }
}

/** Игровой маршрут открыт (смене маршрута - из _layout.tsx). */
export async function recordGameplayVisit(): Promise<void> {
  try {
    const activity = await readActivity();
    const today = todayStr();
    const day = activity[today] ?? { min: 0, plays: 0 };
    if (day.plays >= MAX_PLAYS_PER_DAY) return;
    day.plays += 1;
    activity[today] = day;
    await writeActivity(activity);
  } catch {
    // Молча
  }
}

/** Сумма минут за последние `days` дней (включая сегодня). */
export function weeklyMinutes(activity: DailyActivity, days = 7): number {
  const cutoff = dateStrDaysAgo(days - 1);
  let sum = 0;
  for (const key of Object.keys(activity)) {
    if (key >= cutoff) sum += activity[key].min;
  }
  return sum;
}

// ─── Тикер (один на приложение, стартует _layout.tsx) ─────

let tickerStarted = false;
/** На игровом маршруте (ставит _layout при смене pathname). */
let trackingActive = false;
/** Идёт реклама (ставит yandex beginAd/endAd). */
let trackingPaused = false;

export function setTimeTrackingActive(active: boolean): void {
  trackingActive = active;
}

export function setTimeTrackingPaused(paused: boolean): void {
  trackingPaused = paused;
}

/** Идемпотентный старт минутного тикера. */
export function startActivityTicker(): void {
  if (tickerStarted) return;
  tickerStarted = true;
  setInterval(() => {
    if (!trackingActive || trackingPaused) return;
    if (AppState.currentState !== 'active') return;
    void addActiveMinutes(1);
  }, TICK_MS);
}
