import { DRAW_LETTERS } from '../data/drawLetterData';
import {
  buildSegments,
  COMPLETE_AT,
  coveredFraction,
  makeCoverState,
  traceStroke,
  type StrokePoint,
} from './drawLetterGeometry';

/** Детерминированный генератор: тесты без флаки. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Ведёт палец по центру штриха на долю fraction длины, с дрожанием ±noise. */
function childTrace(stroke: number[][], fraction: number, noise: number, rand: () => number): StrokePoint[] {
  const total = stroke.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - stroke[i][0], p[1] - stroke[i][1]), 0);
  const limit = total * fraction;
  const out: StrokePoint[] = [];
  let walked = 0;
  const step = 0.004;
  for (let i = 0; i < stroke.length - 1; i++) {
    const [ax, ay] = stroke[i];
    const [bx, by] = stroke[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k <= n; k++) {
      if (walked + (len * k) / n > limit) return out;
      const x = ax + ((bx - ax) * k) / n + (rand() * 2 - 1) * noise;
      const y = ay + ((by - ay) * k) / n + (rand() * 2 - 1) * noise;
      out.push({ x, y });
    }
    walked += len;
  }
  return out;
}

/** Прогон: ребёнок обводит каждый штрих буквы на долю fraction. Возвращает прогресс. */
function runLetter(strokes: number[][][], fraction: number, noise: number, seed: number): number {
  const { segments, total } = buildSegments(strokes);
  const state = makeCoverState(segments.length);
  const rand = rng(seed);
  for (const stroke of strokes) {
    traceStroke(childTrace(stroke, fraction, noise, rand), segments, state);
  }
  return coveredFraction(segments, total, state.covered);
}

describe('draw-letter — симуляция ребёнка: прогресс до полной закраски', () => {
  it('полный обход каждой буквы (с дрожанием 0.012) доходит до порога завершения', () => {
    for (const d of DRAW_LETTERS) {
      const p = runLetter(d.strokes, 1, 0.012, 7);
      expect(p).toBeGreaterThanOrEqual(COMPLETE_AT);
    }
  });

  it('обход только 85% каждого штриха — прогресс ниже порога завершения', () => {
    for (const d of DRAW_LETTERS) {
      const p = runLetter(d.strokes, 0.85, 0.012, 7);
      expect(p).toBeLessThan(COMPLETE_AT);
    }
  });
});
