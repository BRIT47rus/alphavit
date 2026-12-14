/**
 * Общие типы «Рисуй-ка» (полностью офлайн-версия).
 */

export interface Point {
  x: number;
  y: number;
  /** Толщина линии в этой точке (CSS-px). Заполняется движком: кисть «дышит»
   *  от скорости и нажатия. Отсутствует = толщина штриха по умолчанию. */
  w?: number;
}

export type ToolType = 'brush' | 'eraser' | 'fill' | 'stamp';

/** Штрих на холсте. Координаты — в CSS-пикселях холста. */
export interface StrokeData {
  tool: ToolType;
  color: string;
  size: number;
  points: Point[];
  /** Эмодзи для инструмента «штампы». */
  stamp?: string;
  /** Идентификатор штриха в совместной игре (для синхронизации). */
  sid?: string;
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
