/**
 * Хранилище «Змейки» (этап 4): альбом слов, категория, бейджи, ежедневная
 * награда и настройки родительской зоны.
 *
 * Все ключи - с префиксом `@alphabet_`; ошибки AsyncStorage глушим (прогресс
 * не критичен для игры - экран не должен падать).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { markResetAt, scheduleCloudSync } from './cloudSave';
import {
  SNAKE_BADGES,
  SNAKE_BADGES_KEY,
  type SnakeBadge,
  type SnakeStats,
} from '../data/snakeBadges';
import {
  SNAKE_CATEGORY_KEY,
  isSnakeCategory,
  type SnakeCategory,
} from '../data/snakeCategories';

// ─────────────────────────────────────────────────────────
// КЛЮЧИ
// ─────────────────────────────────────────────────────────

export const SNAKE_LEVEL_KEY = '@alphabet_snake_level';
export const SNAKE_SKIN_KEY = '@alphabet_snake_skin';
/** Настройки родительской зоны (скорость + тумблеры механик) */
export const SNAKE_PARENT_KEY = '@alphabet_snake_parent';
/** Собранные слова (альбом) */
export const SNAKE_ALBUM_KEY = '@alphabet_snake_collected_words';
/** Ежедневная награда: дата последнего получения */
export const SNAKE_DAILY_KEY = '@alphabet_snake_daily_reward';
/** Лучший результат по словам лежит в общем @alphabet_best */
const SNAKE_BEST_KEY = '@alphabet_best';

// ─────────────────────────────────────────────────────────
// СКИН / УРОВЕНЬ (зеркалят значения в app/snake.tsx)
// ─────────────────────────────────────────────────────────

export type SnakeSkin = 'classic' | 'rainbow' | 'fire' | 'ice';

export async function saveSnakeSkinSetting(skin: SnakeSkin): Promise<void> {
  try {
    await AsyncStorage.setItem(SNAKE_SKIN_KEY, skin);
  } catch {}
}

export async function saveSnakeLevelSetting(level: 1 | 2 | 3): Promise<void> {
  try {
    await AsyncStorage.setItem(SNAKE_LEVEL_KEY, String(level));
  } catch {}
}

// ─────────────────────────────────────────────────────────
// РОДИТЕЛЬСКАЯ ЗОНА
// ─────────────────────────────────────────────────────────

export type SnakeSpeed = 'slow' | 'normal' | 'fast';

/** Множитель темпа: больше - змейка медленнее (мс на шаг) */
export const SNAKE_SPEED_FACTOR: Record<SnakeSpeed, number> = {
  slow: 1.25,
  normal: 1,
  fast: 0.8,
};

export const SNAKE_SPEED_LABELS: Record<SnakeSpeed, string> = {
  slow: 'Медленно',
  normal: 'Обычно',
  fast: 'Быстро',
};

export type SnakeParentSettings = {
  speed: SnakeSpeed;
  /** Кот-погоня */
  cat: boolean;
  /** Событийные кубики */
  cubes: boolean;
  /** Погода и магический кружок */
  weather: boolean;
};

export const DEFAULT_SNAKE_PARENT: SnakeParentSettings = {
  speed: 'normal',
  cat: true,
  cubes: true,
  weather: true,
};

export async function loadSnakeParentSettings(): Promise<SnakeParentSettings> {
  try {
    const raw = await AsyncStorage.getItem(SNAKE_PARENT_KEY);
    if (!raw) return DEFAULT_SNAKE_PARENT;
    const parsed = JSON.parse(raw) as Partial<SnakeParentSettings>;
    const speed: SnakeSpeed =
      parsed.speed === 'slow' || parsed.speed === 'fast' || parsed.speed === 'normal'
        ? parsed.speed
        : 'normal';
    return {
      speed,
      cat: parsed.cat !== false,
      cubes: parsed.cubes !== false,
      weather: parsed.weather !== false,
    };
  } catch {
    return DEFAULT_SNAKE_PARENT;
  }
}

export async function saveSnakeParentSettings(s: SnakeParentSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SNAKE_PARENT_KEY, JSON.stringify(s));
  } catch {}
}

// ─────────────────────────────────────────────────────────
// КАТЕГОРИЯ СЛОВ
// ─────────────────────────────────────────────────────────

export async function loadSnakeCategory(): Promise<SnakeCategory> {
  try {
    const v = await AsyncStorage.getItem(SNAKE_CATEGORY_KEY);
    return isSnakeCategory(v) ? v : 'all';
  } catch {
    return 'all';
  }
}

export async function saveSnakeCategory(category: SnakeCategory): Promise<void> {
  try {
    await AsyncStorage.setItem(SNAKE_CATEGORY_KEY, category);
  } catch {}
}

// ─────────────────────────────────────────────────────────
// АЛЬБОМ СЛОВ
// ─────────────────────────────────────────────────────────

export async function getCollectedWords(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SNAKE_ALBUM_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? arr.filter((w): w is string => typeof w === 'string') : [];
  } catch {
    return [];
  }
}

/** Добавить слово в альбом; возвращает обновлённый список */
export async function markWordCollected(word: string): Promise<string[]> {
  const list = await getCollectedWords();
  if (list.includes(word)) return list;
  const next = [...list, word];
  try {
    await AsyncStorage.setItem(SNAKE_ALBUM_KEY, JSON.stringify(next));
    scheduleCloudSync();
  } catch {}
  return next;
}

// ─────────────────────────────────────────────────────────
// ЕЖЕДНЕВНАЯ НАГРАДА (+5 ⭐ раз в день)
// ─────────────────────────────────────────────────────────

/** Дата в локальном времени: YYYY-MM-DD */
function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const SNAKE_DAILY_STARS = 5;

/**
 * Награда раз в день. Возвращает `true`, если награда именно сейчас выдана
 * (звёзды начисляет вызывающий - через общий `addStars`).
 */
export async function claimSnakeDailyReward(): Promise<boolean> {
  const today = todayStr();
  try {
    const raw = await AsyncStorage.getItem(SNAKE_DAILY_KEY);
    const last = raw ? (JSON.parse(raw) as { lastDate?: string }).lastDate : undefined;
    if (last === today) return false;
    await AsyncStorage.setItem(SNAKE_DAILY_KEY, JSON.stringify({ lastDate: today }));
    scheduleCloudSync();
    return true;
  } catch {
    return false;
  }
}

/** Дата последнего получения (для родительской зоны), '' - ещё не получали */
export async function getSnakeDailyLastDate(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(SNAKE_DAILY_KEY);
    if (!raw) return '';
    return (JSON.parse(raw) as { lastDate?: string }).lastDate ?? '';
  } catch {
    return '';
  }
}

// ─────────────────────────────────────────────────────────
// БЕЙДЖИ
// ─────────────────────────────────────────────────────────

export async function getSnakeBadgeIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SNAKE_BADGES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? arr.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Проверить статистику и выдать новые бейджи.
 * Возвращает ТОЛЬКО новые (для тоста «🥇 НОВЫЙ БЕЙДЖ!»).
 */
export async function awardSnakeBadges(stats: SnakeStats): Promise<SnakeBadge[]> {
  const have = new Set(await getSnakeBadgeIds());
  const fresh = SNAKE_BADGES.filter((b) => !have.has(b.id) && b.check(stats));
  if (fresh.length === 0) return [];
  const ids = [...have, ...fresh.map((b) => b.id)];
  try {
    await AsyncStorage.setItem(SNAKE_BADGES_KEY, JSON.stringify(ids));
    scheduleCloudSync();
  } catch {}
  return fresh;
}

// ─────────────────────────────────────────────────────────
// СБРОС ПРОГРЕССА ЗМЕЙКИ
// ─────────────────────────────────────────────────────────

/** Сбросить прогресс именно «Змейки» (другие игры не трогаем) */
export async function resetSnakeProgress(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      SNAKE_LEVEL_KEY,
      SNAKE_ALBUM_KEY,
      SNAKE_DAILY_KEY,
      SNAKE_BADGES_KEY,
      SNAKE_CATEGORY_KEY,
      SNAKE_PARENT_KEY,
    ]);
    // Рекорд слов живёт в общем @alphabet_best - убираем только snakeWords
    const raw = await AsyncStorage.getItem(SNAKE_BEST_KEY);
    if (raw) {
      const scores = JSON.parse(raw) as Record<string, unknown>;
      delete scores.snakeWords;
      await AsyncStorage.setItem(SNAKE_BEST_KEY, JSON.stringify(scores));
    }
  } catch {}
  await markResetAt();
  scheduleCloudSync();
}
