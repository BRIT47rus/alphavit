import { wrapDelta, type PixelPoint } from './snakeEngine';

/**
 * Волна v4 (B): движение помощников змейки — кота, собаки и подруги — в
 * ПИКСЕЛЯХ под любым углом (360°), как у основной змейки. Чистые функции:
 * без React и таймеров, тестируются напрямую.
 *
 * Край поля — тороидальный (как у змейки): кратчайший путь идёт через край.
 */

export type Board = { w: number; h: number };

/** Заворачивает точку внутрь поля */
export function wrapPx(p: PixelPoint, b: Board): PixelPoint {
  return {
    x: ((p.x % b.w) + b.w) % b.w,
    y: ((p.y % b.h) + b.h) % b.h,
  };
}

/** Кратчайший вектор от `from` к `to` с учётом края поля */
export function vectorTo(from: PixelPoint, to: PixelPoint, b: Board): { dx: number; dy: number } {
  return {
    dx: wrapDelta(to.x - from.x, b.w),
    dy: wrapDelta(to.y - from.y, b.h),
  };
}

/** Расстояние по кратчайшему пути через край */
export function distancePx(a: PixelPoint, b: PixelPoint, board: Board): number {
  const { dx, dy } = vectorTo(a, b, board);
  return Math.hypot(dx, dy);
}

/** Шаг длиной `step` px к цели под любым углом; у цели — встаёт на неё */
export function stepToward(from: PixelPoint, to: PixelPoint, step: number, b: Board): PixelPoint {
  const { dx, dy } = vectorTo(from, to, b);
  const len = Math.hypot(dx, dy);
  if (len === 0) return from;
  if (len <= step) return wrapPx({ x: from.x + dx, y: from.y + dy }, b);
  return wrapPx({ x: from.x + (dx / len) * step, y: from.y + (dy / len) * step }, b);
}

/** Шаг длиной `step` px ОТ угрозы под любым углом (бегство) */
export function stepAway(from: PixelPoint, threat: PixelPoint, step: number, b: Board): PixelPoint {
  const { dx, dy } = vectorTo(threat, from, b);
  const len = Math.hypot(dx, dy);
  if (len === 0) return wrapPx({ x: from.x + step, y: from.y }, b);
  return wrapPx({ x: from.x + (dx / len) * step, y: from.y + (dy / len) * step }, b);
}

/**
 * Пересекает ли прямой отрезок a→b клетки из `blocked` (ключи "x,y").
 * Сэмплы каждые 1/4 клетки. Край поля здесь не учитывается — препятствия
 * внутри поля, а обход через край подруга делает BFS-шагом.
 */
export function segmentBlocked(
  a: PixelPoint,
  b: PixelPoint,
  cell: number,
  blocked: ReadonlySet<string>,
): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / (cell * 0.25)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (blocked.has(`${Math.floor(x / cell)},${Math.floor(y / cell)}`)) return true;
  }
  return false;
}

/** Клетка, в которой лежит пиксельная точка */
export function cellOfPx(p: PixelPoint, cell: number): { x: number; y: number } {
  return { x: Math.floor(p.x / cell), y: Math.floor(p.y / cell) };
}
