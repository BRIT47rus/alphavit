/**
 * Геометрия обведения буквы (draw-letter): сегменты дорожки, расстояние до
 * отрезка и отметка покрытия. Координаты — нормализованные 0..1 (как strokes
 * в data/drawLetterData.ts). Чистые функции, без React.
 */

export type Segment = { ax: number; ay: number; bx: number; by: number; len: number };

/** Ширина дорожки — доля холста (SVG-штрих шаблона и радуги). */
export const TRACK_WIDTH = 0.08;
/** Радиус захвата: точки дальше — не засчитываются (ребёнок ведёт мимо буквы). */
export const CLAMP_RADIUS = TRACK_WIDTH / 2 + 0.05;
/** Максимальная длина куска дорожки — покрытие локально, а не по целому штриху. */
export const SEGMENT_MAX_LEN = 0.03;
/** Шаг дробления движения пальца — чтобы быстрый жест не «перепрыгивал» сегменты. */
const SAMPLE_STEP = 0.015;

/**
 * Все отрезки всех штрихов буквы + суммарная длина дорожки.
 * Длинные отрезки дробятся на куски ≤ SEGMENT_MAX_LEN: иначе касание у конца
 * одной диагонали засчитало бы её целиком, и обводить по дорожке не нужно.
 */
export function buildSegments(strokes: number[][][]): { segments: Segment[]; total: number } {
  const segments: Segment[] = [];
  let total = 0;
  for (const stroke of strokes) {
    for (let i = 0; i < stroke.length - 1; i++) {
      const [ax, ay] = stroke[i];
      const [bx, by] = stroke[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.ceil(len / SEGMENT_MAX_LEN));
      for (let k = 0; k < n; k++) {
        segments.push({
          ax: ax + ((bx - ax) * k) / n,
          ay: ay + ((by - ay) * k) / n,
          bx: ax + ((bx - ax) * (k + 1)) / n,
          by: ay + ((by - ay) * (k + 1)) / n,
          len: len / n,
        });
      }
      total += len;
    }
  }
  return { segments, total };
}

/** Расстояние от точки до отрезка (с зажатием параметра в [0, 1]). */
export function distToSegment(px: number, py: number, s: Segment): number {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - s.ax) * dx + (py - s.ay) * dy) / l2));
  return Math.hypot(px - (s.ax + t * dx), py - (s.ay + t * dy));
}

/**
 * Отмечает сегменты, которых коснулся палец на пути from→to (с дроблением).
 * covered[i] = 1 — сегмент уже пройден. Возвращает индексы НОВО пройденных.
 * Точка вне дорожки (дальше CLAMP_RADIUS) ничего не отмечает — «отбрасывается».
 */
export function markCovered(
  from: { x: number; y: number },
  to: { x: number; y: number },
  segments: Segment[],
  covered: Uint8Array,
): number[] {
  const fresh: number[] = [];
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(dist / SAMPLE_STEP));
  for (let k = 1; k <= steps; k++) {
    const px = from.x + ((to.x - from.x) * k) / steps;
    const py = from.y + ((to.y - from.y) * k) / steps;
    for (let i = 0; i < segments.length; i++) {
      if (covered[i]) continue;
      if (distToSegment(px, py, segments[i]) <= CLAMP_RADIUS) {
        covered[i] = 1;
        fresh.push(i);
      }
    }
  }
  return fresh;
}

/** Доля пройденной длины дорожки 0..1. */
export function coveredFraction(segments: Segment[], total: number, covered: Uint8Array): number {
  if (total <= 0) return 0;
  let done = 0;
  for (let i = 0; i < segments.length; i++) if (covered[i]) done += segments[i].len;
  return done / total;
}
