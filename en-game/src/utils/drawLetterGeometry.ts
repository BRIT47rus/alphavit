/**
 * Геометрия обведения буквы (draw-letter): сегменты дорожки, расстояние до
 * отрезка и отметка покрытия. Координаты - нормализованные 0..1 (как strokes
 * в data/drawLetterData.ts). Чистые функции, без React.
 */

export type Segment = { ax: number; ay: number; bx: number; by: number; len: number };
export type StrokePoint = { x: number; y: number };

/**
 * Визуальная ширина дорожки - доля холста (SVG-штрих шаблона и штрихи ребёнка).
 * Была 0.08 (~12–16 px на типовом холсте), стала 0.10 (~18–22 px).
 */
export const TRACK_WIDTH = 0.1;
/**
 * Радиус захвата: точки дальше не засчитываются. НЕ зависит от TRACK_WIDTH,
 * чтобы широкая дорожка не превращалась в «автозакраску».
 */
export const CLAMP_RADIUS = 0.06;
/** Максимальная длина куска дорожки - покрытие локально, а не по целому штриху. */
export const SEGMENT_MAX_LEN = 0.015;
/**
 * Доля длины сегмента, которую должен пройти штрих. Сегмент засчитывается, только если
 * штрих прошёл ≥ 85% его длины И коснулся обоих концов (см. CoverState.reachA/B) -
 * иначе ребёнок проводит по середине дорожки и получает «закрашено», не дойдя до углов.
 */
const COVERAGE_SPAN = 0.85;
/**
 * Порог завершения: доля покрытой длины дорожки. 0.8 давало закраску «почти до концов»
 * (симуляция: при 80% у каждого штриха закрашено ~80%); 0.95 - почти вся буква,
 * с допуском 5% на погрешность.
 */
export const COMPLETE_AT = 0.95;
/** Минимальный шаг между точками штриха - фильтр микродрожания пальца. */
const STROKE_STEP = 0.005;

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

/** Проекция точки на отрезок - параметр t в [0, 1]. */
function projectT(px: number, py: number, s: Segment): number {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return 0;
  return Math.max(0, Math.min(1, ((px - s.ax) * dx + (py - s.ay) * dy) / l2));
}

/**
 * Состояние покрытия по штрихам. Для каждого сегмента храним min/max проекцию
 * ближайших точек штриха и касание концов. Сегмент засчитан, когда штрих прошёл
 * ≥ COVERAGE_SPAN его длины и коснулся обоих концов (то есть ребёнок провёл палец
 * вдоль всего куска, а не пересёк или прошёл по середине).
 */
export type CoverState = {
  covered: Uint8Array;
  minT: Float32Array;
  maxT: Float32Array;
  /** Штрих касался начала сегмента (в радиусе CLAMP_RADIUS). */
  reachA: Uint8Array;
  /** Штрих касался конца сегмента (в радиусе CLAMP_RADIUS). */
  reachB: Uint8Array;
};

export function makeCoverState(n: number): CoverState {
  return {
    covered: new Uint8Array(n),
    minT: new Float32Array(n).fill(1),
    maxT: new Float32Array(n).fill(0),
    reachA: new Uint8Array(n),
    reachB: new Uint8Array(n),
  };
}

/**
 * Зона рисования: точка допустима, если она ближе CLAMP_RADIUS к дорожке.
 * CLAMP_RADIUS = половина TRACK_WIDTH + 10% линии - «чуть за шаблон», но не чиркать по холсту.
 */
export function insideDrawZone(p: StrokePoint, segments: Segment[]): boolean {
  for (let i = 0; i < segments.length; i++) {
    if (distToSegment(p.x, p.y, segments[i]) <= CLAMP_RADIUS) return true;
  }
  return false;
}

/** Интерполированные точки между a и b с шагом step (нормализованных). */
function sampleLine(a: StrokePoint, b: StrokePoint, step: number): StrokePoint[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return [b];
  const n = Math.max(1, Math.ceil(dist / step));
  const pts: StrokePoint[] = [];
  for (let k = 1; k <= n; k++) {
    pts.push({ x: a.x + (dx * k) / n, y: a.y + (dy * k) / n });
  }
  return pts;
}

/**
 * Добавляет точку штриха к состоянию покрытия, интерполируя отрезок от prev до p,
 * чтобы быстрый жест не «перепрыгивал» сегменты. Возвращает индексы сегментов,
 * которые стали пройденными.
 */
export function addStrokePoint(
  p: StrokePoint,
  prev: StrokePoint | null,
  segments: Segment[],
  state: CoverState,
): number[] {
  const fresh: number[] = [];
  const pts = prev ? sampleLine(prev, p, STROKE_STEP) : [p];
  for (const q of pts) {
    for (let i = 0; i < segments.length; i++) {
      if (state.covered[i]) continue;
      const s = segments[i];
      if (distToSegment(q.x, q.y, s) > CLAMP_RADIUS) continue;
      const t = projectT(q.x, q.y, s);
      if (t < state.minT[i]) state.minT[i] = t;
      if (t > state.maxT[i]) state.maxT[i] = t;
      if (Math.hypot(q.x - s.ax, q.y - s.ay) <= CLAMP_RADIUS) state.reachA[i] = 1;
      if (Math.hypot(q.x - s.bx, q.y - s.by) <= CLAMP_RADIUS) state.reachB[i] = 1;
      if (
        state.reachA[i] &&
        state.reachB[i] &&
        state.maxT[i] - state.minT[i] >= COVERAGE_SPAN
      ) {
        state.covered[i] = 1;
        if (!fresh.includes(i)) fresh.push(i);
      }
    }
  }
  return fresh;
}

/**
 * Обрабатывает весь штрих (полилинию точек) и обновляет покрытие.
 * Возвращает индексы НОВО пройденных сегментов.
 */
export function traceStroke(
  stroke: StrokePoint[],
  segments: Segment[],
  state: CoverState,
): number[] {
  const fresh: number[] = [];
  for (let i = 0; i < stroke.length; i++) {
    for (const idx of addStrokePoint(stroke[i], i > 0 ? stroke[i - 1] : null, segments, state)) {
      if (!fresh.includes(idx)) fresh.push(idx);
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

/**
 * Фильтр дрожания: оставляет точки, отстоящие от предыдущей не меньше чем на
 * STROKE_STEP (нормализованных). Одиночный тап без движения остаётся как одна
 * точка - он не закрасит сегмент, потому что для покрытия нужен размах проекций.
 */
export function filterStrokePoints(points: StrokePoint[]): StrokePoint[] {
  if (points.length === 0) return [];
  const out: StrokePoint[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const last = out[out.length - 1];
    const dx = points[i].x - last.x;
    const dy = points[i].y - last.y;
    if (dx * dx + dy * dy >= STROKE_STEP * STROKE_STEP) {
      out.push(points[i]);
    }
  }
  return out;
}
