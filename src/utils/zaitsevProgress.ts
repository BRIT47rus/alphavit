/**
 * Прогресс игры «Кубики Зайцева» (zaitsev-cubes.tsx).
 *
 * Ключи — с префиксом проекта `@alphabet_` (НЕ `@zaitsev_`: «Сброс всего
 * прогресса» в parents.tsx стирает все ключи с префиксом `@alphabet_*`,
 * ключи с чужим префиксом пережили бы сброс — см. resetAllProgress):
 *   '@alphabet_zaitsev_level' — уровень 1 | 2 | 3 (кол-во дистракторов в раунде)
 *   '@alphabet_zaitsev_words' — массив собранных слов (без дублей, в порядке сборки)
 *   '@alphabet_zaitsev_seen'  — '1': онбординг (первая игра) пройден
 *
 * Прогрессия уровня — по числу собранных слов: 5 слов → уровень 2, ещё 5 (10) → 3.
 * Уровень влияет только на количество кубиков-дистракторов (1/2/3).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { markResetAt, scheduleCloudSync } from './cloudSave';

export const ZAITSEV_LEVEL_KEY = '@alphabet_zaitsev_level';
export const ZAITSEV_WORDS_KEY = '@alphabet_zaitsev_words';
export const ZAITSEV_SEEN_KEY = '@alphabet_zaitsev_seen';

export type ZaitsevLevel = 1 | 2 | 3;

export type ZaitsevProgress = {
  level: ZaitsevLevel;
  collected: string[];
  /** Онбординг (первая игра) пройден — 💡/🔄 включены */
  seen: boolean;
};

const DEFAULT_PROGRESS: ZaitsevProgress = { level: 1, collected: [], seen: false };

function isLevel(v: unknown): v is ZaitsevLevel {
  return v === 1 || v === 2 || v === 3;
}

export async function loadZaitsevProgress(): Promise<ZaitsevProgress> {
  try {
    const [rawLevel, rawWords, rawSeen] = await Promise.all([
      AsyncStorage.getItem(ZAITSEV_LEVEL_KEY),
      AsyncStorage.getItem(ZAITSEV_WORDS_KEY),
      AsyncStorage.getItem(ZAITSEV_SEEN_KEY),
    ]);

    const parsedLevel = rawLevel ? parseInt(rawLevel, 10) : NaN;
    const level = isLevel(parsedLevel) ? parsedLevel : DEFAULT_PROGRESS.level;

    let collected: string[] = [];
    if (rawWords) {
      const arr = JSON.parse(rawWords);
      if (Array.isArray(arr)) collected = arr.filter((s): s is string => typeof s === 'string');
    }

    const seen = rawSeen === '1';
    return { level, collected, seen };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

async function saveProgress(progress: ZaitsevProgress): Promise<void> {
  try {
    await AsyncStorage.multiSet([
      [ZAITSEV_LEVEL_KEY, String(progress.level)],
      [ZAITSEV_WORDS_KEY, JSON.stringify(progress.collected)],
      [ZAITSEV_SEEN_KEY, progress.seen ? '1' : '0'],
    ]);
  } catch {
    // прогресс — не критично: играем дальше с тем, что есть
  }
}

/** Уровень по числу собранных слов: 5 → 2, 10 → 3 (дальше не растёт) */
export function levelAfterCollected(count: number): ZaitsevLevel {
  if (count >= 10) return 3;
  if (count >= 5) return 2;
  return 1;
}

/**
 * Записать победу: слово — в собранные (без дублей), уровень пересчитывается
 * по числу собранных слов, онбординг считается пройденным.
 */
export async function recordZaitsevWin(word: string): Promise<{
  progress: ZaitsevProgress;
  nextLevel: ZaitsevLevel;
  leveledUp: boolean;
}> {
  const current = await loadZaitsevProgress();
  const collected = current.collected.includes(word)
    ? current.collected
    : [...current.collected, word];
  const nextLevel = levelAfterCollected(collected.length);
  const progress: ZaitsevProgress = { level: nextLevel, collected, seen: true };
  await saveProgress(progress);
  return { progress, nextLevel, leveledUp: nextLevel !== current.level };
}

export async function resetZaitsevProgress(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([ZAITSEV_LEVEL_KEY, ZAITSEV_WORDS_KEY, ZAITSEV_SEEN_KEY]);
  } catch {
    // ignore
  }
  await markResetAt();
  scheduleCloudSync();
}
