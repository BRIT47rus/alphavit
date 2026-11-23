/**
 * Прогресс игры «Мозаика» (mosaic.tsx).
 *
 * Ключи (префикс проекта `@alphabet_en_`):
 *   '@alphabet_en_mosaic_level'     — текущий размер сетки: 2 | 3 | 4
 *   '@alphabet_en_mosaic_completed' — массив слов собранных картинок (для будущего альбома)
 *   '@alphabet_en_mosaic_wins'      — счётчик побед по уровням: { 2: n, 3: n, 4: n }
 *
 * Автопрогрессия (этап 5):
 *   3 победы на 2×2  → 3×3
 *   5 побед на 3×3  → 4×4
 * Родитель может зафиксировать 2×2 в настройках (`mosaicAlways2x2`) — тогда
 * экран игнорирует сохранённый уровень, но прогресс продолжает копиться.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MosaicLevel } from '../data/mosaicData';
import { markResetAt, scheduleCloudSync } from './cloudSave';

export const MOSAIC_LEVEL_KEY = '@alphabet_en_mosaic_level';
export const MOSAIC_COMPLETED_KEY = '@alphabet_en_mosaic_completed';
export const MOSAIC_WINS_KEY = '@alphabet_en_mosaic_wins';

/** Победы на каждом уровне (ключи — размеры сетки) */
export type MosaicWins = { 2: number; 3: number; 4: number };

export type MosaicProgress = {
  level: MosaicLevel;
  /** Слова собранных картинок (по одному разу, в порядке сборки) */
  completed: string[];
  wins: MosaicWins;
};

/** Порог перехода на следующий уровень */
export const MOSAIC_LEVEL_UP: { from: MosaicLevel; wins: number; to: MosaicLevel }[] = [
  { from: 2, wins: 3, to: 3 },
  { from: 3, wins: 5, to: 4 },
];

export const DEFAULT_MOSAIC_PROGRESS: MosaicProgress = {
  level: 2,
  completed: [],
  wins: { 2: 0, 3: 0, 4: 0 },
};

function isLevel(v: unknown): v is MosaicLevel {
  return v === 2 || v === 3 || v === 4;
}

/** Следующий уровень по счётчикам побед (без изменения прогресса) */
export function levelAfterWins(current: MosaicLevel, wins: MosaicWins): MosaicLevel {
  const rule = MOSAIC_LEVEL_UP.find((r) => r.from === current && wins[r.from] >= r.wins);
  return rule ? rule.to : current;
}

export async function loadMosaicProgress(): Promise<MosaicProgress> {
  try {
    const [rawLevel, rawCompleted, rawWins] = await Promise.all([
      AsyncStorage.getItem(MOSAIC_LEVEL_KEY),
      AsyncStorage.getItem(MOSAIC_COMPLETED_KEY),
      AsyncStorage.getItem(MOSAIC_WINS_KEY),
    ]);

    const parsedLevel = rawLevel ? parseInt(rawLevel, 10) : NaN;
    const level = isLevel(parsedLevel) ? parsedLevel : DEFAULT_MOSAIC_PROGRESS.level;

    let completed: string[] = [];
    if (rawCompleted) {
      const arr = JSON.parse(rawCompleted);
      if (Array.isArray(arr)) completed = arr.filter((s): s is string => typeof s === 'string');
    }

    const wins: MosaicWins = { ...DEFAULT_MOSAIC_PROGRESS.wins };
    if (rawWins) {
      const obj = JSON.parse(rawWins);
      if (obj && typeof obj === 'object') {
        for (const lv of [2, 3, 4] as const) {
          const n = (obj as Record<string, unknown>)[String(lv)];
          if (typeof n === 'number' && isFinite(n) && n > 0) wins[lv] = Math.floor(n);
        }
      }
    }

    return { level, completed, wins };
  } catch {
    return { ...DEFAULT_MOSAIC_PROGRESS, wins: { ...DEFAULT_MOSAIC_PROGRESS.wins } };
  }
}

export async function saveMosaicProgress(progress: MosaicProgress): Promise<void> {
  try {
    await AsyncStorage.multiSet([
      [MOSAIC_LEVEL_KEY, String(progress.level)],
      [MOSAIC_COMPLETED_KEY, JSON.stringify(progress.completed)],
      [MOSAIC_WINS_KEY, JSON.stringify(progress.wins)],
    ]);
  } catch {
    // прогресс — не критично: играем дальше с тем, что есть
  }
}

/**
 * Записать победу: +1 к счётчику уровня, слово — в собранные,
 * при достижении порога — повышение уровня для следующей мозаики.
 */
export async function recordMosaicWin(
  word: string,
  level: MosaicLevel,
): Promise<{ progress: MosaicProgress; nextLevel: MosaicLevel; leveledUp: boolean }> {
  const current = await loadMosaicProgress();
  const wins: MosaicWins = { ...current.wins, [level]: current.wins[level] + 1 };
  const completed = current.completed.includes(word)
    ? current.completed
    : [...current.completed, word];
  const nextLevel = levelAfterWins(level, wins);
  const progress: MosaicProgress = { level: nextLevel, completed, wins };
  await saveMosaicProgress(progress);
  return { progress, nextLevel, leveledUp: nextLevel !== level };
}

export async function resetMosaicProgress(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([MOSAIC_LEVEL_KEY, MOSAIC_COMPLETED_KEY, MOSAIC_WINS_KEY]);
  } catch {
    // ignore
  }
  await markResetAt();
  scheduleCloudSync();
}
