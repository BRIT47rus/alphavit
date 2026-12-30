/**
 * Дизайн-токены «Рисуй-ка».
 * Все цвета — из дизайн-системы Буквоши (буквы, песочные границы, шоколадный текст).
 */

export const THEME = {
  textPrimary: '#3D2B1F',
  textSecondary: '#7A5C4A',
  textMuted: '#7D6B52',
  sand: '#D9CDB4',
  surface: '#FFFFFF',
  surfaceLight: '#FFF3C4',
  surfaceMuted: '#EFE7D6',
  backgroundTop: '#A8D8FF',
  backgroundMid: '#E8F4FF',
  backgroundBottom: '#FFF3C4',
  blue: '#4D96FF',
  cyan: '#3BC9DB',
  green: '#6BCB77',
  grass: '#2E9E6B',
  yellow: '#FFD93D',
  orange: '#FFA726',
  pink: '#F472B6',
  gold: '#FFB800',
  purple: '#A66DD4',
  red: '#E74C3C',
  success: '#4CAF50',
  successBg: '#EAF6EC',
  catFur: '#F6C177',
  catOutline: '#B07A3C',
  pencil: '#B9C6D8',
} as const;

/** Цвета букв «БУКВОША». */
export const LETTER_COLORS = [
  THEME.blue,
  THEME.cyan,
  THEME.green,
  THEME.cyan,
  THEME.orange,
  THEME.pink,
  THEME.blue,
] as const;
