// Данные и чистые функции колоды «Мемори». Разнесено из src/app/memory.tsx
// (2026-11-09), поведение не изменено: пулы, палитры pair/back, createDeck.

import { LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import { pickRandomSet, shuffle } from '../utils/randomize';

// ─── Режимы игры: эмодзи ↔ буквы ─────────────────────────
export type GameMode = 'emoji' | 'letter';

// Элемент пула: эмодзи со словом и слогами — или просто буква
export type PoolEntry = {
  value: string; // что нарисовано на карточке (эмодзи или буква)
  word?: string; // слово целиком (режим эмодзи — для баннера)
  syllables?: string[]; // слоги слова (режим эмодзи — для баннера)
};

// ─── Пулы значений (задача 2: разнообразие) ──────────────
// EN-версия (2026-11-23): эмодзи знает английское слово и его слоги —
// баннер слогов работает для любой пары; слоги озвучивает TTS en-US.
export const EMOJI_POOL: PoolEntry[] = [
  // Животные
  { value: '🐱', word: 'CAT', syllables: ['CAT'] },
  { value: '🐶', word: 'DOG', syllables: ['DOG'] },
  { value: '🐭', word: 'MOUSE', syllables: ['MOUSE'] },
  { value: '🐻', word: 'BEAR', syllables: ['BEAR'] },
  { value: '🐼', word: 'PANDA', syllables: ['PAN', 'DA'] },
  { value: '🦊', word: 'FOX', syllables: ['FOX'] },
  { value: '🐯', word: 'TIGER', syllables: ['TI', 'GER'] },
  { value: '🦁', word: 'LION', syllables: ['LI', 'ON'] },
  { value: '🐸', word: 'FROG', syllables: ['FROG'] },
  { value: '🐷', word: 'PIG', syllables: ['PIG'] },
  { value: '🐮', word: 'COW', syllables: ['COW'] },
  { value: '🐵', word: 'MONKEY', syllables: ['MON', 'KEY'] },
  { value: '🐔', word: 'HEN', syllables: ['HEN'] },
  { value: '🦉', word: 'OWL', syllables: ['OWL'] },
  { value: '🐧', word: 'PENGUIN', syllables: ['PEN', 'GUIN'] },
  { value: '🐟', word: 'FISH', syllables: ['FISH'] },
  { value: '🐢', word: 'TURTLE', syllables: ['TUR', 'TLE'] },
  { value: '🦋', word: 'BUTTERFLY', syllables: ['BUT', 'TER', 'FLY'] },
  { value: '🐘', word: 'ELEPHANT', syllables: ['EL', 'E', 'PHANT'] },
  { value: '🦄', word: 'UNICORN', syllables: ['U', 'NI', 'CORN'] },
  // Фрукты
  { value: '🍉', word: 'WATERMELON', syllables: ['WA', 'TER', 'MEL', 'ON'] },
  { value: '🍌', word: 'BANANA', syllables: ['BA', 'NA', 'NA'] },
  { value: '🍎', word: 'APPLE', syllables: ['AP', 'PLE'] },
  { value: '🍇', word: 'GRAPES', syllables: ['GRAPES'] },
  { value: '🍓', word: 'STRAWBERRY', syllables: ['STRAW', 'BER', 'RY'] },
  { value: '🍊', word: 'ORANGE', syllables: ['O', 'RANGE'] },
  { value: '🍋', word: 'LEMON', syllables: ['LE', 'MON'] },
  { value: '🍒', word: 'CHERRY', syllables: ['CHER', 'RY'] },
  { value: '🍑', word: 'PEACH', syllables: ['PEACH'] },
  { value: '🥝', word: 'KIWI', syllables: ['KI', 'WI'] },
  // Природа
  { value: '🌙', word: 'MOON', syllables: ['MOON'] },
  { value: '☀️', word: 'SUN', syllables: ['SUN'] },
  { value: '🌲', word: 'TREE', syllables: ['TREE'] },
  { value: '🌺', word: 'FLOWER', syllables: ['FLOW', 'ER'] },
  { value: '🌷', word: 'TULIP', syllables: ['TU', 'LIP'] },
  { value: '🍄', word: 'MUSHROOM', syllables: ['MUSH', 'ROOM'] },
  { value: '🌈', word: 'RAINBOW', syllables: ['RAIN', 'BOW'] },
  { value: '⭐', word: 'STAR', syllables: ['STAR'] },
  { value: '☁️', word: 'CLOUD', syllables: ['CLOUD'] },
  // Транспорт
  { value: '🚗', word: 'CAR', syllables: ['CAR'] },
  { value: '🚌', word: 'BUS', syllables: ['BUS'] },
  { value: '🚕', word: 'TAXI', syllables: ['TAXI'] },
  { value: '✈️', word: 'AIRPLANE', syllables: ['AIR', 'PLANE'] },
  { value: '🚀', word: 'ROCKET', syllables: ['ROCK', 'ET'] },
  { value: '🚂', word: 'TRAIN', syllables: ['TRAIN'] },
  { value: '⛵', word: 'BOAT', syllables: ['BOAT'] },
  { value: '🚁', word: 'HELICOPTER', syllables: ['HEL', 'I', 'COP', 'TER'] },
  { value: '🏍️', word: 'MOTORBIKE', syllables: ['MO', 'TOR', 'BIKE'] },
];

// Режим букв — латиница A–Z (EN-версия)
export const LETTER_POOL: PoolEntry[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => ({
  value: l,
}));

// Сколько уникальных пар в раунде (сетка 4×3 = 12 карточек, по 2 каждой)
export const UNIQUE_PAIRS = 6;

// Палитра цветов пар в режиме эмодзи — только токены темы
// (правило дизайн-системы: никаких hex в экранах)
const PAIR_PALETTE = [
  APP_THEME.accentRed,
  APP_THEME.accentGold,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentCyan,
];

// Цвет пары: буквы — из LETTER_COLORS, эмодзи — из палитры по номеру пары
export function pairColor(mode: GameMode, item: PoolEntry, pairId: number): string {
  if (mode === 'letter') return LETTER_COLORS[item.value] ?? APP_THEME.accentYellow;
  return PAIR_PALETTE[pairId % PAIR_PALETTE.length];
}

// Рубашка карточки — цвет по ПОЗИЦИИ (card.id % 3), не по паре:
// покраска по pairId выдавала бы пару до переворота (аудит P3-8)
export const CARD_BACK_COLORS = [APP_THEME.accentBlue, APP_THEME.accentCyan, APP_THEME.accentPurple];

export type Card = {
  id: number;
  pairId: number; // индекс пары в раунде (0..5)
  kind: GameMode; // режим карточки — выбирает стиль текста на лице
  value: string; // эмодзи или буква
  color: string; // цвет открытой карточки (токен из APP_THEME)
};

// Собрать колоду раунда: 6 случайных значений из пула, каждое дважды,
// перемешать. Возвращает и карточки, и выбранный набор (для панелей/баннера).
export function createDeck(mode: GameMode): { deck: Card[]; roundSet: PoolEntry[] } {
  const pool = mode === 'emoji' ? EMOJI_POOL : LETTER_POOL;
  const roundSet = pickRandomSet(pool, UNIQUE_PAIRS);
  const doubled: PoolEntry[] = [...roundSet, ...roundSet];
  const deck: Card[] = shuffle(doubled).map((entry, idx) => {
    const pairId = roundSet.findIndex((e) => e.value === entry.value);
    return {
      id: idx + 1,
      pairId,
      kind: mode,
      value: entry.value,
      color: pairColor(mode, entry, pairId),
    };
  });
  return { deck, roundSet };
}
