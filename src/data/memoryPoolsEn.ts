// Данные и чистые функции колоды «Мемори». Разнесено из src/app/memory.tsx
// (2026-11-09), поведение не изменено: пулы, палитры pair/back, createDeck.

import { LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import { pickRandomSet, shuffle } from '../utils/randomize';

// ─── Режимы игры: эмодзи ↔ буквы ↔ малыш ────────────────
// «Малыш» (2026-12-07): картинки, 3 пары - как в RU-версии.
export type GameMode = 'emoji' | 'letter' | 'baby';

// Элемент пула: эмодзи со словом - или просто буква
export type PoolEntry = {
  value: string; // что нарисовано на карточке (эмодзи или буква)
  word?: string; // слово целиком (режим эмодзи - для баннера)
};

// ─── Пулы значений (задача 2: разнообразие) ──────────────
// EN-версия (2026-11-23): эмодзи знает английское слово - оно звучит
// записью в баннере при найденной паре. Слоги выпилены 2026-11-24
// (решение владельца - в EN «Мемори» без слогов).
export const EMOJI_POOL: PoolEntry[] = [
  // Животные
  { value: '🐱', word: 'CAT' },
  { value: '🐶', word: 'DOG' },
  { value: '🐭', word: 'MOUSE' },
  { value: '🐻', word: 'BEAR' },
  { value: '🐼', word: 'PANDA' },
  { value: '🦊', word: 'FOX' },
  { value: '🐯', word: 'TIGER' },
  { value: '🦁', word: 'LION' },
  { value: '🐸', word: 'FROG' },
  { value: '🐷', word: 'PIG' },
  { value: '🐮', word: 'COW' },
  { value: '🐵', word: 'MONKEY' },
  { value: '🐔', word: 'HEN' },
  { value: '🦉', word: 'OWL' },
  { value: '🐧', word: 'PENGUIN' },
  { value: '🐟', word: 'FISH' },
  { value: '🐢', word: 'TURTLE' },
  { value: '🦋', word: 'BUTTERFLY' },
  { value: '🐘', word: 'ELEPHANT' },
  { value: '🦄', word: 'UNICORN' },
  // Фрукты
  { value: '🍉', word: 'WATERMELON' },
  { value: '🍌', word: 'BANANA' },
  { value: '🍎', word: 'APPLE' },
  { value: '🍇', word: 'GRAPES' },
  { value: '🍓', word: 'STRAWBERRY' },
  { value: '🍊', word: 'ORANGE' },
  { value: '🍋', word: 'LEMON' },
  { value: '🍒', word: 'CHERRY' },
  { value: '🍑', word: 'PEACH' },
  { value: '🥝', word: 'KIWI' },
  // Природа
  { value: '🌙', word: 'MOON' },
  { value: '☀️', word: 'SUN' },
  { value: '🌲', word: 'TREE' },
  { value: '🌺', word: 'FLOWER' },
  { value: '🌷', word: 'TULIP' },
  { value: '🍄', word: 'MUSHROOM' },
  { value: '🌈', word: 'RAINBOW' },
  { value: '⭐', word: 'STAR' },
  { value: '☁️', word: 'CLOUD' },
  // Транспорт
  { value: '🚗', word: 'CAR' },
  { value: '🚌', word: 'BUS' },
  { value: '🚕', word: 'TAXI' },
  { value: '✈️', word: 'AIRPLANE' },
  { value: '🚀', word: 'ROCKET' },
  { value: '🚂', word: 'TRAIN' },
  { value: '⛵', word: 'BOAT' },
  { value: '🚁', word: 'HELICOPTER' },
  { value: '🏍️', word: 'MOTORBIKE' },
];

// Режим букв - латиница A–Z (EN-версия)
export const LETTER_POOL: PoolEntry[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => ({
  value: l,
}));

// Сколько уникальных пар в раунде (сетка 4×3 = 12 карточек, по 2 каждой)
export const UNIQUE_PAIRS = 6;

/** «Малыш» (2026-12-07): 3 пары (6 карточек), как в RU-версии. */
export const UNIQUE_PAIRS_BABY = 3;

// Палитра цветов пар в режиме эмодзи - только токены темы
// (правило дизайн-системы: никаких hex в экранах)
const PAIR_PALETTE = [
  APP_THEME.accentRed,
  APP_THEME.accentGold,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentCyan,
];

// Цвет пары: буквы - из LETTER_COLORS, эмодзи - из палитры по номеру пары
export function pairColor(mode: GameMode, item: PoolEntry, pairId: number): string {
  if (mode === 'letter') return LETTER_COLORS[item.value] ?? APP_THEME.accentYellow;
  return PAIR_PALETTE[pairId % PAIR_PALETTE.length];
}

// Рубашка карточки - цвет по ПОЗИЦИИ (card.id % 3), не по паре:
// покраска по pairId выдавала бы пару до переворота (аудит P3-8)
export const CARD_BACK_COLORS = [APP_THEME.accentBlue, APP_THEME.accentCyan, APP_THEME.accentPurple];

export type Card = {
  id: number;
  pairId: number; // индекс пары в раунде (0..5)
  kind: GameMode; // режим карточки - выбирает стиль текста на лице
  value: string; // эмодзи или буква
  word?: string; // слово для поиска картинки (в режиме эмодзи)
  color: string; // цвет открытой карточки (токен из APP_THEME)
};

// Собрать колоду раунда: 6 случайных значений из пула, каждое дважды,
// перемешать. Возвращает и карточки, и выбранный набор (для панелей/баннера).
export function createDeck(mode: GameMode): { deck: Card[]; roundSet: PoolEntry[] } {
  const pool = mode === 'letter' ? LETTER_POOL : EMOJI_POOL;
  // «Малыш» - короткий раунд из 3 пар (2026-12-07)
  const roundSet = pickRandomSet(pool, mode === 'baby' ? UNIQUE_PAIRS_BABY : UNIQUE_PAIRS);
  const doubled: PoolEntry[] = [...roundSet, ...roundSet];
  const deck: Card[] = shuffle(doubled).map((entry, idx) => {
    const pairId = roundSet.findIndex((e) => e.value === entry.value);
    return {
      id: idx + 1,
      pairId,
      kind: mode,
      value: entry.value,
      word: entry.word,
      color: pairColor(mode, entry, pairId),
    };
  });
  return { deck, roundSet };
}
