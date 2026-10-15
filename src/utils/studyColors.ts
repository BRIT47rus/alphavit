import { ALPHABET, VOWELS } from '../data/alphabet';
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

export const LETTER_COLORS: Record<string, string> = {};
export const DARK_LETTER_COLORS: Record<string, string> = {};

ALPHABET.forEach((letter, i) => {
  const palette = VOWELS.includes(letter) ? VOWEL_COLORS : CONSONANT_COLORS;
  const base = palette[i % palette.length];
  LETTER_COLORS[letter] = base;
  DARK_LETTER_COLORS[letter] = darkenHex(base, 0.28);
});
