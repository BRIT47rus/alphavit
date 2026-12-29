// ─────────────────────────────────────────────────────────
// Палитра букв - порт `src/utils/studyColors.ts` основного приложения:
// те же акценты, тот же порядок букв и правило «гласные - тёплые,
// согласные - холодные». В азбуке буква окрашена своей палитрой, и
// сетка «Лабиринтов» выглядит родной, а не чужой синей таблицей.
//
// Здесь два производных цвета:
//  - `LETTER_INK`  - затемнение 50 %: сама буква на белой карточке
//    (6.1–10.9:1 на белом - WCAG AA для мелкого текста);
//  - `LETTER_TINT` - 18 % краски на белом: пастельный «медальон» под
//    буквой. Контраст пары «ink на tint» - 5.5–8.7:1 (WCAG AA даже для
//    мелкого текста), поэтому буква читается и в шапке поля, и в сетке.
// ─────────────────────────────────────────────────────────

import { APP_THEME } from '../utils/theme';

const VOWEL_COLORS = [
  APP_THEME.accentRed,
  APP_THEME.accentTangerine,
  APP_THEME.accentGold,
  APP_THEME.accentRose,
  APP_THEME.accentPink,
];

const CONSONANT_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentCyan,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentPeriwinkle,
  APP_THEME.accentSeaGreen,
  APP_THEME.accentIndigo,
];

/** Порядок букв азбуки (как в корневом `data/alphabet.ts`). */
const ORDER = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

/** Гласные - тёплая половина палитры (как VOWELS корневой азбуки). */
const VOWELS = new Set(['А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я']);

function darkenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = Math.floor(r * (1 - amount));
  const dg = Math.floor(g * (1 - amount));
  const db = Math.floor(b * (1 - amount));
  return '#' + [dr, dg, db].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Смешение с белым: 0.82 = 18 % краски - пастельный «медальон». */
function tintHex(hex: string, white: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.round(x * (1 - white) + 255 * white).toString(16).padStart(2, '0'))
      .join('')
  );
}

export const LETTER_BASE: Record<string, string> = {};
export const LETTER_INK: Record<string, string> = {};
export const LETTER_TINT: Record<string, string> = {};

/** Фон для белой буквы на пройденных карточках. */
export const LETTER_SOLID_DARK = LETTER_INK;

ORDER.forEach((letter, i) => {
  const palette = VOWELS.has(letter) ? VOWEL_COLORS : CONSONANT_COLORS;
  const base = palette[i % palette.length]!;
  LETTER_BASE[letter] = base;
  LETTER_INK[letter] = darkenHex(base, 0.5);
  LETTER_TINT[letter] = tintHex(base, 0.82);
});
