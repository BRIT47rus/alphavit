/**
 * Общие типы «Рисуй-ка» (полностью офлайн-версия).
 */

export interface Point {
  x: number;
  y: number;
}

export type ToolType = 'brush' | 'eraser';

/** Штрих на холсте. Координаты — в CSS-пикселях холста. */
export interface StrokeData {
  tool: ToolType;
  color: string;
  size: number;
  points: Point[];
}

/** Нормализованный штрих (0..1) — для рисунков Котёнка и заготовок. */
export type NormalizedStroke = Point[];

export type GameModeId =
  | 'kitten'
  | 'crocodile'
  | 'one-line'
  | 'invisible'
  | 'complete'
  | 'cards';
