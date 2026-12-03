import { ALPHABET, VOWELS } from '../data/alphabet';
import { ALPHABET as EN_ALPHABET, VOWELS as EN_VOWELS } from '../data/alphabetEn';
import { APP_THEME } from './theme';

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

function darkenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = Math.floor(r * (1 - amount));
  const dg = Math.floor(g * (1 - amount));
  const db = Math.floor(b * (1 - amount));
  return '#' + [dr, dg, db].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Палитра букв. Три карты под три роли цвета (замеры WCAG по всем 33 буквам):
 *  - `LETTER_COLORS` - подложка (пастель). Текст на ней - `APP_THEME.textOnAccent`
 *    (3.9–9.5:1); белый не проходит ни на одной букве (1.7–4.2:1).
 *  - `DARK_LETTER_COLORS` - затемнение 28 %: подложка «изученной» буквы, на ней
 *    белый текст (3.3–7.1:1).
 *  - `DEEP_LETTER_COLORS` - затемнение 50 %: сама буква как текст на белом или
 *    светлом фоне (6.1–10.9:1 на белом, ≥4.0:1 на верхнем градиенте #A8D8FF).
 */
export const LETTER_COLORS: Record<string, string> = {};
export const DARK_LETTER_COLORS: Record<string, string> = {};
export const DEEP_LETTER_COLORS: Record<string, string> = {};

// Буквы EN (латиница) - в той же палитре: ключи не пересекаются с кириллицей
[
  { alphabet: ALPHABET, vowels: VOWELS },
  { alphabet: EN_ALPHABET, vowels: EN_VOWELS },
].forEach(({ alphabet, vowels }) => {
  alphabet.forEach((letter, i) => {
    const palette = vowels.includes(letter) ? VOWEL_COLORS : CONSONANT_COLORS;
    const base = palette[i % palette.length];
    LETTER_COLORS[letter] = base;
    DARK_LETTER_COLORS[letter] = darkenHex(base, 0.28);
    DEEP_LETTER_COLORS[letter] = darkenHex(base, 0.5);
  });
});
