export type LetterVariant = {
  sound: string;
  word: string;
  emoji: string | number; // string = эмодзи, number = require(...)
};

// ─── EN-версия (2026-11-23) ──────────────────────────────────────────────
// Английский алфавит A–Z. Задания игры остаются на русском (решение
// владельца); буквы и слова — английские, озвучка TTS en-US (см.
// utils/sounds.ts) до появления записей (en-game/docs/VOICING.md).
//
// Картинки — переиспользованные webp русской азбуки (assets/images/words/):
// маппинг «картинка → английское слово» сделан по СОДЕРЖИМОМУ картинки
// (k2.webp = кот → 'Cat'), не по имени файла. Буквы без подходящих картинок
// получают эмодзи (как Ъ/Ы/Ь в русской версии).
// ─────────────────────────────────────────────────────────────────────────

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const VOWELS = 'AEIOU'.split('');

export const LETTER_VARIANTS: Record<string, LetterVariant[]> = {
  A: [
    { sound: 'A', word: 'Apple', emoji: require('../../assets/images/words/ya1.webp') },
    { sound: 'A', word: 'Airplane', emoji: require('../../assets/images/words/c4.webp') },
  ],
  B: [
    { sound: 'B', word: 'Banana', emoji: require('../../assets/images/words/b1.webp') },
    { sound: 'B', word: 'Butterfly', emoji: require('../../assets/images/words/b2.webp') },
  ],
  C: [
    { sound: 'C', word: 'Cat', emoji: require('../../assets/images/words/k2.webp') },
    { sound: 'C', word: 'Cow', emoji: require('../../assets/images/words/k1.webp') },
  ],
  D: [
    { sound: 'D', word: 'Dog', emoji: require('../../assets/images/words/c3.webp') },
    { sound: 'D', word: 'Dolphin', emoji: require('../../assets/images/words/d2.webp') },
  ],
  E: [
    { sound: 'E', word: 'Elephant', emoji: require('../../assets/images/words/c1.webp') },
    { sound: 'E', word: 'Egg', emoji: '🥚' },
  ],
  F: [
    { sound: 'F', word: 'Fox', emoji: require('../../assets/images/words/lisa.webp') },
    { sound: 'F', word: 'Fish', emoji: require('../../assets/images/words/r1.webp') },
  ],
  G: [
    { sound: 'G', word: 'Giraffe', emoji: require('../../assets/images/words/je1.webp') },
    { sound: 'G', word: 'Grapes', emoji: require('../../assets/images/words/v1.webp') },
  ],
  H: [
    { sound: 'H', word: 'House', emoji: require('../../assets/images/words/d1.webp') },
    { sound: 'H', word: 'Hen', emoji: require('../../assets/images/words/kurica.webp') },
  ],
  I: [
    { sound: 'I', word: 'Ice cream', emoji: require('../../assets/images/words/m3.webp') },
    { sound: 'I', word: 'Igloo', emoji: '🧊' },
  ],
  J: [
    { sound: 'J', word: 'Juice', emoji: '🧃' },
    { sound: 'J', word: 'Jacket', emoji: '🧥' },
  ],
  K: [
    { sound: 'K', word: 'Koala', emoji: require('../../assets/images/words/k3.webp') },
    { sound: 'K', word: 'Kite', emoji: '🪁' },
  ],
  L: [
    { sound: 'L', word: 'Lion', emoji: require('../../assets/images/words/l1.webp') },
    { sound: 'L', word: 'Lemon', emoji: require('../../assets/images/words/l2.webp') },
  ],
  M: [
    { sound: 'M', word: 'Mouse', emoji: require('../../assets/images/words/m1.webp') },
    { sound: 'M', word: 'Monkey', emoji: require('../../assets/images/words/obezyana.webp') },
  ],
  N: [
    { sound: 'N', word: 'Nest', emoji: '🪺' },
    { sound: 'N', word: 'Nose', emoji: '👃' },
  ],
  O: [
    { sound: 'O', word: 'Octopus', emoji: require('../../assets/images/words/o2.webp') },
    { sound: 'O', word: 'Orange', emoji: '🍊' },
  ],
  P: [
    { sound: 'P', word: 'Penguin', emoji: require('../../assets/images/words/p1.webp') },
    { sound: 'P', word: 'Panda', emoji: require('../../assets/images/words/panda.webp') },
  ],
  Q: [
    { sound: 'Q', word: 'Queen', emoji: '👑' },
    { sound: 'Q', word: 'Quilt', emoji: '🛏️' },
  ],
  R: [
    { sound: 'R', word: 'Rabbit', emoji: require('../../assets/images/words/krolik.webp') },
    { sound: 'R', word: 'Rocket', emoji: require('../../assets/images/words/r3.webp') },
  ],
  S: [
    { sound: 'S', word: 'Sun', emoji: require('../../assets/images/words/solnce.webp') },
    { sound: 'S', word: 'Snake', emoji: require('../../assets/images/words/z3.webp') },
  ],
  T: [
    { sound: 'T', word: 'Tiger', emoji: require('../../assets/images/words/t1.webp') },
    { sound: 'T', word: 'Train', emoji: require('../../assets/images/words/poezd.webp') },
  ],
  U: [
    { sound: 'U', word: 'Unicorn', emoji: require('../../assets/images/words/e3.webp') },
    { sound: 'U', word: 'Umbrella', emoji: '☂️' },
  ],
  V: [
    { sound: 'V', word: 'Violin', emoji: '🎻' },
    { sound: 'V', word: 'Volcano', emoji: '🌋' },
  ],
  W: [
    { sound: 'W', word: 'Wolf', emoji: require('../../assets/images/words/v2.webp') },
    { sound: 'W', word: 'Watermelon', emoji: require('../../assets/images/words/a1.webp') },
  ],
  X: [
    { sound: 'X', word: 'Xylophone', emoji: '🪇' },
    { sound: 'X', word: 'X-ray', emoji: '🩻' },
  ],
  Y: [
    { sound: 'Y', word: 'Yo-yo', emoji: '🪀' },
    { sound: 'Y', word: 'Yogurt', emoji: require('../../assets/images/words/yo1.webp') },
  ],
  Z: [
    { sound: 'Z', word: 'Zebra', emoji: require('../../assets/images/words/z1.webp') },
    { sound: 'Z', word: 'Zucchini', emoji: '🥒' },
  ],
};

// ─── Видео букв ─────────────────────────────────────────────────────────
// EN-версия: mp4-танцев букв пока НЕТ (русская версия использовала 33 файла
// в assets/videos/, в EN-копию они не включены — буквы другие).
// VIDEO_MAP пустой → study.tsx честно рисует клетки без видео (hasVideo =
// !!VIDEO_MAP[letter], флип не происходит). Когда появятся видео:
// положить в en-game/assets/videos/ и заполнить карту (docs/VOICING.md § 4).
export const VIDEO_MAP: Record<string, number> = {};
