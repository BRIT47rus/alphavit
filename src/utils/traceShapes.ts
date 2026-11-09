/**
 * Чистые утилиты штрихов и заполнения холста рисовалки trace-letter.
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import type { Stamp } from '../data/traceStamps';

// ─── Штрихи ──────────────────────────────────────────────
export type Stroke = {
  points: number[][]; // нормализованные координаты 0..1
  color: string;
  width: number;
  mode?: BrushMode; // режим кисти, которым нарисован штрих (неон рисуется с свечением)
  seq?: number; // порядок добавления — для ластика и общего «Отменить»
};

// Толщина кисти: ползунок масштабирует долю меньшей стороны холста в этих пределах
export const BRUSH_MIN = 0.015;
export const BRUSH_MAX = 0.1;

// Режимы кисти
export type BrushMode = 'solid' | 'rainbow' | 'neon' | 'pastel';

// Точки → SVG path «M x0 y0 L x1 y1 …» (x — от ширины, y — от высоты холста).
// Одиночная точка растягивается на 0.5px — strokeLinecap round гарантированно
// нарисует «каплю» во всех браузерах.
export function strokePath(points: number[][], w: number, h: number): string {
  if (points.length === 0) return '';
  let d = '';
  points.forEach((pt, i) => {
    const x = pt[0] * w;
    const y = pt[1] * h;
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  });
  if (points.length === 1) {
    const x = points[0][0] * w;
    const y = points[0][1] * h;
    d += ` L ${x + 0.5} ${y}`;
  }
  return d;
}

// Прореживание точек штриха до maxPoints (равномерно по индексам) —
// чтобы радуга не плодила сотни сегментов SVG.
export function resamplePoints(points: number[][], maxPoints: number): number[][] {
  if (points.length <= maxPoints) return points;
  const out: number[][] = [];
  const step = (points.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round(i * step);
    out.push(points[idx]);
  }
  return out;
}

// ─── Подсчёт заполнения холста ────────────────────────────
// Сетка 10×10 = 100 клеток. Для каждого штриха отмечаем клетки,
// через которые он проходит (с учётом толщины кисти).
export const GRID_SIZE = 10;

export function countFilledCells(
  strokes: Stroke[],
  stamps: Stamp[],
  boardW: number,
  boardH: number,
): number {
  const cells = new Set<string>();
  const cellSize = 1 / GRID_SIZE;
  for (const stroke of strokes) {
    for (const [px, py] of stroke.points) {
      const cellX = Math.floor(px / cellSize);
      const cellY = Math.floor(py / cellSize);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const cx = cellX + dx;
          const cy = cellY + dy;
          if (cx >= 0 && cx < GRID_SIZE && cy >= 0 && cy < GRID_SIZE) {
            cells.add(`${cx},${cy}`);
          }
        }
      }
    }
  }
  // Штамп (формочка/эмодзи) — считаем заполненной всю область его прямоугольника
  for (const st of stamps) {
    if (boardW <= 0 || boardH <= 0) continue;
    const x0 = Math.max(0, Math.min(1, (st.x - st.size / 2) / boardW));
    const x1 = Math.max(0, Math.min(1, (st.x + st.size / 2) / boardW));
    const y0 = Math.max(0, Math.min(1, (st.y - st.size / 2) / boardH));
    const y1 = Math.max(0, Math.min(1, (st.y + st.size / 2) / boardH));
    const cx0 = Math.max(0, Math.floor(x0 / cellSize));
    const cx1 = Math.min(GRID_SIZE - 1, Math.ceil(x1 / cellSize) - 1);
    const cy0 = Math.max(0, Math.floor(y0 / cellSize));
    const cy1 = Math.min(GRID_SIZE - 1, Math.ceil(y1 / cellSize) - 1);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        cells.add(`${cx},${cy}`);
      }
    }
  }
  return cells.size;
}
