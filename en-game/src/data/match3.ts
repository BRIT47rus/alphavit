import { APP_THEME } from '../utils/theme';

/**
 * Данные игры «3 в ряд» (src/app/match3.tsx). EN-версия (2026-11-23):
 * английские слова/слоги, буквы A–Z; слоги озвучивает TTS en-US
 * (utils/sounds.ts → playSyllableSound).
 *
 * Разнообразие наборов: каждая новая игра берёт случайную шестёрку —
 * картинок из TILE_POOL (режим эмодзи) или букв из LETTER_POOL (режим букв).
 */

/** Кубик-картинка: эмодзи + «расшифровка» (буква, слово, слоги для озвучки) */
export type TileDef = {
  emoji: string;
  letter: string;
  word: string;
  syllables: string[];
};

/** Пул картинок: фрукты, животные, природа, транспорт, дом, игрушки */
export const TILE_POOL: TileDef[] = [
  // Фрукты
  { emoji: '🍉', letter: 'W', word: 'Watermelon', syllables: ['WA', 'TER', 'MEL', 'ON'] },
  { emoji: '🍌', letter: 'B', word: 'Banana', syllables: ['BA', 'NA', 'NA'] },
  { emoji: '🍎', letter: 'A', word: 'Apple', syllables: ['AP', 'PLE'] },
  { emoji: '🍇', letter: 'G', word: 'Grapes', syllables: ['GRAPES'] },
  { emoji: '🍓', letter: 'S', word: 'Strawberry', syllables: ['STRAW', 'BER', 'RY'] },
  { emoji: '🍊', letter: 'O', word: 'Orange', syllables: ['O', 'RANGE'] },
  { emoji: '🍋', letter: 'L', word: 'Lemon', syllables: ['LE', 'MON'] },
  { emoji: '🍒', letter: 'C', word: 'Cherry', syllables: ['CHER', 'RY'] },
  { emoji: '🍑', letter: 'P', word: 'Peach', syllables: ['PEACH'] },
  { emoji: '🥝', letter: 'K', word: 'Kiwi', syllables: ['KI', 'WI'] },
  // Животные
  { emoji: '🐱', letter: 'C', word: 'Cat', syllables: ['CAT'] },
  { emoji: '🐶', letter: 'D', word: 'Dog', syllables: ['DOG'] },
  { emoji: '🐭', letter: 'M', word: 'Mouse', syllables: ['MOUSE'] },
  { emoji: '🐰', letter: 'R', word: 'Rabbit', syllables: ['RAB', 'BIT'] },
  { emoji: '🐻', letter: 'B', word: 'Bear', syllables: ['BEAR'] },
  { emoji: '🐼', letter: 'P', word: 'Panda', syllables: ['PAN', 'DA'] },
  { emoji: '🦊', letter: 'F', word: 'Fox', syllables: ['FOX'] },
  { emoji: '🐯', letter: 'T', word: 'Tiger', syllables: ['TI', 'GER'] },
  { emoji: '🦁', letter: 'L', word: 'Lion', syllables: ['LI', 'ON'] },
  { emoji: '🐸', letter: 'F', word: 'Frog', syllables: ['FROG'] },
  // Природа
  { emoji: '🌙', letter: 'M', word: 'Moon', syllables: ['MOON'] },
  { emoji: '☀️', letter: 'S', word: 'Sun', syllables: ['SUN'] },
  { emoji: '🌲', letter: 'T', word: 'Tree', syllables: ['TREE'] },
  { emoji: '🌳', letter: 'T', word: 'Tree', syllables: ['TREE'] },
  // 🌺 и 🌸 — оба «Flower»: вместе в одну игру не берутся (дедупликация в pickRandomSet)
  { emoji: '🌺', letter: 'F', word: 'Flower', syllables: ['FLOW', 'ER'] },
  { emoji: '🌸', letter: 'F', word: 'Flower', syllables: ['FLOW', 'ER'] },
  { emoji: '🍄', letter: 'M', word: 'Mushroom', syllables: ['MUSH', 'ROOM'] },
  { emoji: '🌈', letter: 'R', word: 'Rainbow', syllables: ['RAIN', 'BOW'] },
  // Транспорт
  { emoji: '🚗', letter: 'C', word: 'Car', syllables: ['CAR'] },
  { emoji: '🚕', letter: 'T', word: 'Taxi', syllables: ['TAXI'] },
  { emoji: '🚌', letter: 'B', word: 'Bus', syllables: ['BUS'] },
  { emoji: '🚓', letter: 'P', word: 'Police', syllables: ['PO', 'LICE'] },
  { emoji: '✈️', letter: 'A', word: 'Airplane', syllables: ['AIR', 'PLANE'] },
  { emoji: '🚀', letter: 'R', word: 'Rocket', syllables: ['ROCK', 'ET'] },
  { emoji: '🚂', letter: 'T', word: 'Train', syllables: ['TRAIN'] },
  { emoji: '⛵', letter: 'B', word: 'Boat', syllables: ['BOAT'] },
  // Дом
  // 🏠 и 🏡 — оба «House»: вместе в одну игру не берутся (дедупликация в pickRandomSet)
  { emoji: '🏠', letter: 'H', word: 'House', syllables: ['HOUSE'] },
  { emoji: '🏡', letter: 'H', word: 'House', syllables: ['HOUSE'] },
  { emoji: '🛏️', letter: 'B', word: 'Bed', syllables: ['BED'] },
  { emoji: '🪑', letter: 'C', word: 'Chair', syllables: ['CHAIR'] },
  { emoji: '🚪', letter: 'D', word: 'Door', syllables: ['DOOR'] },
  { emoji: '🪟', letter: 'W', word: 'Window', syllables: ['WIN', 'DOW'] },
  // Игрушки
  { emoji: '⚽', letter: 'B', word: 'Ball', syllables: ['BALL'] },
  { emoji: '🏀', letter: 'B', word: 'Basketball', syllables: ['BAS', 'KET', 'BALL'] },
  { emoji: '🎈', letter: 'B', word: 'Balloon', syllables: ['BAL', 'LOON'] },
  { emoji: '🎁', letter: 'G', word: 'Gift', syllables: ['GIFT'] },
  { emoji: '🧸', letter: 'T', word: 'Teddy', syllables: ['TED', 'DY'] },
  { emoji: '🎨', letter: 'P', word: 'Paints', syllables: ['PAINTS'] },
];

/** Все 26 букв латиницы (режим букв): каждая игра берёт случайную шестёрку */
export const LETTER_POOL: string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/**
 * Каноническая пара «слово + эмодзи» на каждую букву — карточки «Собрано»
 * в режиме букв (тап по карточке озвучивает букву и слоги слова).
 * EN-версия: слова синхронны с первым вариантом LETTER_VARIANTS (data/alphabet.ts).
 */
export const LETTER_TILES: Record<string, { emoji: string; word: string; syllables: string[] }> = {
  A: { emoji: '🍎', word: 'Apple', syllables: ['AP', 'PLE'] },
  B: { emoji: '🍌', word: 'Banana', syllables: ['BA', 'NA', 'NA'] },
  C: { emoji: '🐱', word: 'Cat', syllables: ['CAT'] },
  D: { emoji: '🐶', word: 'Dog', syllables: ['DOG'] },
  E: { emoji: '🐘', word: 'Elephant', syllables: ['EL', 'E', 'PHANT'] },
  F: { emoji: '🦊', word: 'Fox', syllables: ['FOX'] },
  G: { emoji: '🦒', word: 'Giraffe', syllables: ['GI', 'RAFFE'] },
  H: { emoji: '🏠', word: 'House', syllables: ['HOUSE'] },
  I: { emoji: '🍦', word: 'Ice cream', syllables: ['ICE', 'CREAM'] },
  J: { emoji: '🧃', word: 'Juice', syllables: ['JUICE'] },
  K: { emoji: '🐨', word: 'Koala', syllables: ['KO', 'A', 'LA'] },
  L: { emoji: '🦁', word: 'Lion', syllables: ['LI', 'ON'] },
  M: { emoji: '🐭', word: 'Mouse', syllables: ['MOUSE'] },
  N: { emoji: '🪺', word: 'Nest', syllables: ['NEST'] },
  O: { emoji: '🐙', word: 'Octopus', syllables: ['OC', 'TO', 'PUS'] },
  P: { emoji: '🐼', word: 'Panda', syllables: ['PAN', 'DA'] },
  Q: { emoji: '👑', word: 'Queen', syllables: ['QUEEN'] },
  R: { emoji: '🐰', word: 'Rabbit', syllables: ['RAB', 'BIT'] },
  S: { emoji: '☀️', word: 'Sun', syllables: ['SUN'] },
  T: { emoji: '🐯', word: 'Tiger', syllables: ['TI', 'GER'] },
  U: { emoji: '🦄', word: 'Unicorn', syllables: ['U', 'NI', 'CORN'] },
  V: { emoji: '🎻', word: 'Violin', syllables: ['VI', 'O', 'LIN'] },
  W: { emoji: '🐺', word: 'Wolf', syllables: ['WOLF'] },
  X: { emoji: '🪇', word: 'Xylophone', syllables: ['XY', 'LO', 'PHONE'] },
  Y: { emoji: '🪀', word: 'Yo-yo', syllables: ['YO', 'YO'] },
  Z: { emoji: '🦓', word: 'Zebra', syllables: ['ZE', 'BRA'] },
};

/** Цвета кубиков — выдаются по индексу в наборе (палитра APP_THEME, без хардкод-hex) */
export const TILE_COLORS: string[] = [
  APP_THEME.accentRed,
  APP_THEME.accentGold,
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGreen,
  APP_THEME.accentOrange,
  APP_THEME.accentTurquoise,
  APP_THEME.accentRose,
];
