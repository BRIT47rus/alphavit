import { petReward, petWin } from '../utils/petRewards';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { markResetAt, scheduleCloudSync } from './cloudSave';
import { getLang } from '../i18n/language';

const STARS_KEY = '@alphabet_stars';
const STREAK_KEY = '@alphabet_streak';
const ACHIEVEMENTS_KEY = '@alphabet_achievements';
const SETTINGS_KEY = '@alphabet_settings';
const BEST_KEY = '@alphabet_best';

// ─────────────────────────────────────────────────────────
// ЗВЁЗДЫ
// ─────────────────────────────────────────────────────────

export async function getStars(): Promise<number> {
  try {
    const value = await AsyncStorage.getItem(STARS_KEY);
    return value ? parseInt(value, 10) : 0;
  } catch {
    return 0;
  }
}

export async function addStars(count: number): Promise<number> {
  const current = await getStars();
  const total = current + count;
  await AsyncStorage.setItem(STARS_KEY, total.toString());
  await checkStarAchievements(total);
  scheduleCloudSync();
  return total;
}

/**
 * Списывает звёзды (например, для покупки временного открытия игры).
 * Не уходит в минус - минимум 0.
 */
export async function spendStars(count: number): Promise<number> {
  const current = await getStars();
  const total = Math.max(0, current - count);
  await AsyncStorage.setItem(STARS_KEY, total.toString());
  scheduleCloudSync();
  return total;
}

export async function resetStars(): Promise<void> {
  await AsyncStorage.removeItem(STARS_KEY);
  await markResetAt(); // чтобы другое устройство не вернуло старые звёзды
  scheduleCloudSync();
}

// ─────────────────────────────────────────────────────────
// СТРИК (серия дней подряд)
// ─────────────────────────────────────────────────────────

type StreakData = {
  lastDate: string; // YYYY-MM-DD
  streak: number;
};

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function getStreak(): Promise<StreakData> {
  try {
    const raw = await AsyncStorage.getItem(STREAK_KEY);
    if (!raw) return { lastDate: '', streak: 0 };
    return JSON.parse(raw);
  } catch {
    return { lastDate: '', streak: 0 };
  }
}

export async function updateStreak(): Promise<{
  streak: number;
  isNewDay: boolean;
  reward: number;
}> {
  const today = todayStr();
  const yesterday = yesterdayStr();
  const data = await getStreak();

  if (data.lastDate === today) {
    return { streak: data.streak, isNewDay: false, reward: 0 };
  }

  let newStreak: number;
  if (data.lastDate === yesterday) {
    newStreak = data.streak + 1;
  } else {
    newStreak = 1;
  }

  const reward = Math.min(newStreak, 7);

  await AsyncStorage.setItem(STREAK_KEY, JSON.stringify({ lastDate: today, streak: newStreak }));
  scheduleCloudSync();

  await addStars(reward);
  await checkStreakAchievements(newStreak);

  return { streak: newStreak, isNewDay: true, reward };
}

// ─────────────────────────────────────────────────────────
// ДОСТИЖЕНИЯ
// ─────────────────────────────────────────────────────────

export type Achievement = {
  id: string;
  title: string;
  description: string;
  emoji: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_star', title: 'Первая звезда', description: 'Заработай 1 звезду', emoji: '⭐' },
  { id: 'ten_stars', title: '10 звёзд', description: 'Собери 10 звёзд', emoji: '🌟' },
  { id: 'fifty_stars', title: '50 звёзд', description: 'Собери 50 звёзд', emoji: '💫' },
  { id: 'hundred_stars', title: '100 звёзд', description: 'Собери 100 звёзд', emoji: '👑' },
  { id: 'streak_3', title: '3 дня подряд', description: 'Заходи 3 дня подряд', emoji: '📅' },
  { id: 'streak_7', title: 'Целая неделя!', description: 'Заходи 7 дней подряд', emoji: '🔥' },
  { id: 'streak_30', title: 'Целый месяц!', description: 'Заходи 30 дней подряд', emoji: '🏆' },
  // Кампания «Путь Буквоши» (2026-12-09): 10 букв пути и весь путь
  { id: 'journey_10', title: '10 остановок', description: 'Закрой 10 букв на Пути Буквоши', emoji: '🧭' },
  { id: 'journey_33', title: 'Весь путь!', description: 'Пройди все 33 остановки Пути Буквоши', emoji: '🎓' },
];

export async function getUnlockedAchievements(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

export async function unlockAchievement(id: string): Promise<boolean> {
  const unlocked = await getUnlockedAchievements();
  if (unlocked.has(id)) return false;
  unlocked.add(id);
  await AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify([...unlocked]));
  scheduleCloudSync();
  return true;
}

async function checkStarAchievements(totalStars: number) {
  if (totalStars >= 1) await unlockAchievement('first_star');
  if (totalStars >= 10) await unlockAchievement('ten_stars');
  if (totalStars >= 50) await unlockAchievement('fifty_stars');
  if (totalStars >= 100) await unlockAchievement('hundred_stars');
}

async function checkStreakAchievements(streak: number) {
  if (streak >= 3) await unlockAchievement('streak_3');
  if (streak >= 7) await unlockAchievement('streak_7');
  if (streak >= 30) await unlockAchievement('streak_30');
}

// ─────────────────────────────────────────────────────────
// НАСТРОЙКИ
// ─────────────────────────────────────────────────────────

export type LetterRange = 'all' | 'vowels' | 'first_half' | 'simple';
export type SyllableCount = 2 | 3 | 4;

export type Settings = {
  letterRange: LetterRange;
  soundEnabled: boolean;
  syllableCounts: SyllableCount[];
  /** «Мозаика»: всегда сетка 2×2 (даже если ребёнок вырос до 3×3 / 4×4) */
  mosaicAlways2x2: boolean;
  /** «Мозаика»: показывать бледную подложку картинки на холсте */
  mosaicShowGhost: boolean;
};

const DEFAULT_SETTINGS: Settings = {
  letterRange: 'all',
  soundEnabled: true,
  syllableCounts: [2, 3],
  mosaicAlways2x2: false,
  mosaicShowGhost: true,
};

/** Кэш настроек: экранам иногда нужен синхронный ответ (какое слово раздать
 *  в первом кадре), а AsyncStorage асинхронный. Греется в `getSettings()` -
 *  её зовут при старте (`loadSoundSettings`) и на фокусе экранов. */
let settingsCache: Settings | null = null;

/** Настройки из кэша (null - ещё ни разу не читали) */
export function getCachedSettings(): Settings | null {
  return settingsCache;
}

export async function getSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      settingsCache = DEFAULT_SETTINGS;
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    settingsCache = merged;
    return merged;
  } catch {
    return settingsCache ?? DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  settingsCache = settings;
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  scheduleCloudSync();
}

// Проверка: входит ли буква в выбранный диапазон.
// EN-режим: латинские наборы как в en-game (гласные A-E-I-O-U, первая
// половина A-M, «простые» - буквы из простых форм: AEFHIKLMNTVWXYZ).
export function isLetterInRange(letter: string, range: LetterRange): boolean {
  const en = getLang() === 'en';
  const VOWELS = en ? 'AEIOU' : 'АЕЁИОУЫЭЮЯ';
  const FIRST_HALF = en ? 'ABCDEFGHIJKLM' : 'АБВГДЕЁЖЗИЙКЛМНОПР';
  const SIMPLE = en ? 'AEFHIKLMNTVWXYZ' : 'АБВГДЕЁЖЗИКЛМНОПРСТУФ';

  switch (range) {
    case 'vowels':
      return VOWELS.includes(letter);
    case 'first_half':
      return FIRST_HALF.includes(letter);
    case 'simple':
      return SIMPLE.includes(letter);
    case 'all':
    default:
      return true;
  }
}

// ─────────────────────────────────────────────────────────
// ЛУЧШИЕ РЕЗУЛЬТАТЫ
// ─────────────────────────────────────────────────────────

export type BestScores = {
  memoryMoves?: number; // Мемори - минимум ходов
  gameStreak?: number; // Найди букву - макс. серия
  match3Score?: number; // 3 в ряд - макс. очков
  bubblesScore?: number; // Шарики - макс. очков
  buildWords?: number; // Собери слово - всего собрано
  buildSentences?: number; // Собери предложение - всего собрано
  missingLetters?: number; // Буква потерялась - всего угадано
  missingStreak?: number; // Буква потерялась - макс. серия подряд
  traceLetters?: number; // Рисовалка - всего обведено
  snakeWords?: number; // Змейка - всего слов собрано
  mosaicWords?: number; // Мозаика - всего картинок собрано
  zaitsevWords?: number; // Кубики Зайцева - всего слов прочитано
  spotItRounds?: number; // Найди и покажи - раундов сыграно
  wordsRounds?: number; // Слова с картинками - раундов сыграно
  drawLetters?: number; // Нарисуй букву - букв оживлено
  labyrinthLevels?: number; // Лабиринт - уровней пройдено
  rebusWords?: number; // Ребусы - слов разгадано
  dorozhkaSyllables?: number; // Тянем дорожку - слогов прочитано
  parovozikWords?: number; // Паровозик звуков - грузов разложено
};

/** Синхронный кэш рекордов: стартовый уровень «Собери предложение» выбирается
 *  в первом кадре (по 2 или по 3 слова - какой пул раздавать), а AsyncStorage
 *  асинхронный. Обновляется в каждом чтении/записи ниже; греется в
 *  `preloadBestScores()` из `_layout` до первого экрана. */
let cachedBestScores: BestScores | null = null;

/** Рекорды из кэша (пустой объект - ещё ни разу не читали). */
export function getCachedBestScores(): BestScores {
  return cachedBestScores ?? {};
}

/** Прогреть кэш рекордов до первого экрана: fire-and-forget из `_layout`. */
export async function preloadBestScores(): Promise<void> {
  await getBestScores();
}

export async function getBestScores(): Promise<BestScores> {
  try {
    const raw = await AsyncStorage.getItem(BEST_KEY);
    const parsed: BestScores = raw ? JSON.parse(raw) : {};
    cachedBestScores = parsed;
    return parsed;
  } catch {
    // Чтение сорвалось - отдаём старый кэш, если он есть (свежее пустого).
    return cachedBestScores ?? {};
  }
}

export async function updateBestScore<K extends keyof BestScores>(
  key: K,
  value: number,
  mode: 'min' | 'max' = 'max',
): Promise<{ updated: boolean; current: number }> {
  const scores = await getBestScores();
  const current = scores[key] ?? (mode === 'max' ? 0 : Infinity);

  let shouldUpdate = false;
  if (mode === 'max' && value > current) shouldUpdate = true;
  if (mode === 'min' && value < current) shouldUpdate = true;

  if (shouldUpdate) {
    scores[key] = value;
    cachedBestScores = scores; // кэш синхронен с хранилищем после каждой записи
    await AsyncStorage.setItem(BEST_KEY, JSON.stringify(scores));
    scheduleCloudSync();
    return { updated: true, current: value };
  }
  return { updated: false, current };
}

const REWARD_GAMES: Partial<Record<keyof BestScores,string>> = {
  dorozhkaSyllables: 'dorozhka', drawLetters: 'draw-letter', missingLetters: 'missing-letter',
  mosaicWords: 'mosaic', parovozikWords: 'parovozik-zvukov', rebusWords: 'rebus',
  snakeWords: 'snake', spotItRounds: 'spot-it', traceLetters: 'trace-letter',
  buildSentences: 'build-sentence', buildWords: 'build-word', zaitsevWords: 'zaitsev-cubes',
};

export async function incrementBestScore<K extends keyof BestScores>(
  key: K,
  delta: number = 1,
): Promise<number> {
  const scores = await getBestScores();
  const current = (scores[key] as number) ?? 0;
  const next = current + delta;
  scores[key] = next;
  cachedBestScores = scores;
  await AsyncStorage.setItem(BEST_KEY, JSON.stringify(scores));
  if (delta > 0) {
    const id = REWARD_GAMES[key];
    if (id) petWin(id, key === 'mosaicWords' ? 'puzzles' :
      ['buildWords','zaitsevWords','snakeWords'].includes(key) ? 'words' : 'task');
    else if (key === 'wordsRounds') petReward('task');
  }
  scheduleCloudSync();
  return next;
}

export async function resetBestScores(): Promise<void> {
  cachedBestScores = null; // иначе после сброса уровень «Собери предложения» останется высоким
  await AsyncStorage.removeItem(BEST_KEY);
  await markResetAt();
  scheduleCloudSync();
}

// ─────────────────────────────────────────────────────────
// СБРОС ВСЕГО ПРОГРЕССА
// ─────────────────────────────────────────────────────────

/** Общий префикс всех ключей приложения (см. таблицу в Readme.md). */
const KEY_PREFIX = '@alphabet_';

/**
 * Ключи, которые переживают сброс: это предпочтения, а не прогресс.
 * Новый ключ-настройка (звук, скорость, скин, режим) → добавить сюда,
 * иначе «сброс всего прогресса» сбросит и его.
 */
const RESET_KEEP_KEYS = new Set<string>([
  SETTINGS_KEY, // звук, сложность слов, подсказки (utils/storage.ts)
  '@alphabet_music_enabled', // фоновая музыка (utils/musicPlayer.ts)
  '@alphabet_snake_parent', // скорость и тумблеры змейки (utils/snakeStorage.ts)
  '@alphabet_snake_skin', // выбранный скин змейки (utils/snakeStorage.ts)
  '@alphabet_match3_tile_mode', // вид плиток «Три в ряд» (app/match3.tsx)
  '@alphabet_memory_mode', // режим «Мемори» (app/memory.tsx)
  '@alphabet_cloud_synced_at', // служебная метка облака (utils/cloudSave.ts)
]);

/**
 * Стереть весь прогресс всех игр: звёзды, серии, достижения, рекорды,
 * изученные буквы, подсказки, коллекцию эмодзи, уровень/альбом змейки,
 * прогресс мозаики, покупки за звёзды. Родительские настройки остаются.
 *
 * Ключи не перечисляются руками - берём все `@alphabet_*`: иначе новый
 * экран тихо останется «не сброшенным» (так и было до 2026-10-24:
 * изученные буквы, змейка и мозаика переживали сброс, хотя диалог
 * обещал «весь прогресс будет стёрт»).
 */
export async function resetAllProgress(): Promise<void> {
  // Кэш рекордов тоже сбрасываем: иначе после общего сброса «Собери
  // предложение» продолжит раздавать 3-словные из устаревшего уровня.
  cachedBestScores = null;
  try {
    const keys = await AsyncStorage.getAllKeys();
    const toRemove = keys.filter((key) => key.startsWith(KEY_PREFIX) && !RESET_KEEP_KEYS.has(key));
    if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
  } catch (e) {
    console.warn('[storage] не удалось стереть весь прогресс:', e);
  }
  // Метка сброса: без неё облако на другом устройстве восстановит старое.
  await markResetAt();
  // Сразу отправляем «пустой» снимок наверх, иначе облако восстановит старое.
  scheduleCloudSync();
}
