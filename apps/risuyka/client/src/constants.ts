/**
 * Константы рисования.
 */

import type { GameModeId } from './types';

export const BRUSH_MIN_SIZE = 3;
export const BRUSH_MAX_SIZE = 34;
export const BRUSH_DEFAULT_SIZE = 8;
export const BRUSH_DEFAULT_COLOR = '#3D2B1F';

/** Детская палитра — 24 крупных цвета. */
export const DRAW_COLORS: string[] = [
  '#3D2B1F', // тёмный шоколад
  '#7A5C4A', // коричневый
  '#E74C3C', // красный
  '#FF6B6B', // коралловый
  '#F472B6', // розовый
  '#C026D3', // фуксия
  '#A66DD4', // фиолетовый
  '#6366F1', // индиго
  '#4D96FF', // синий
  '#3BC9DB', // циан
  '#22B8CF', // бирюзовый
  '#2E9E6B', // тёмно-зелёный
  '#6BCB77', // зелёный
  '#A3E635', // салатовый
  '#FFD93D', // жёлтый
  '#FFB800', // золотой
  '#FFA726', // оранжевый
  '#FF8A3D', // мандариновый
  '#C2410C', // терракотовый
  '#8B5E3C', // ореховый
  '#B08968', // бежевый
  '#94A3B8', // серый
  '#FFFFFF', // белый
  '#B9C6D8', // голубой-карандаш
];

export const BRUSH_PRESETS = [4, 8, 14, 22];

/** Штампы для самых маленьких: тап — и на листе звезда или след лапки. */
export const STAMPS = ['⭐', '❤️', '🌸', '🐾', '🌈', '☀️'] as const;
export const DEFAULT_STAMP: string = STAMPS[0];

/** Диаметр штампа для выбранной «толщины» (пресеты — числа кисти). */
export function stampDiameter(brushSize: number): number {
  if (brushSize <= 4) return 22;
  if (brushSize <= 8) return 32;
  if (brushSize <= 14) return 48;
  return 68;
}

export const GAME_MODE_TITLES: Record<GameModeId, string> = {
  kitten: 'Котёнок рисует',
  crocodile: 'Семейный Крокодил',
  'one-line': 'Одной линией',
  invisible: 'Невидимые чернила',
  complete: 'Дорисуй за Котёнком',
  cards: 'Угадай по 3 деталям',
};
