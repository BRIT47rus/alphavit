import type { Cell, Point } from './mazeEngine';

export const WATER_LINE = 0.54;
const HALF_WIDTH = 0.39;
const HALF_HEIGHT = 0.22;
// На разгоне за 150–170 мс кот проходит почти две клетки. Телепорты
// очищают историю, большие разрывы дополнительно пропускаем.
const STRIDE_LIMIT = 2.25;
const MAX_WET_STEPS = 6;
const DRY_DISTANCE = 3.2;
const SAMPLE_MS = 145;
export const PRINT_LIFE_MS = 2350;
export type PawStep = Point & { atMs: number };
type TrailFrame = { points: readonly PawStep[]; now: number };

// Время отсчитывается игровым циклом. На паузе не сохнут следы и не
// разбегаются волны. Обновляются только два слоя SVG, а не весь экран.
export function createPawTrail() {
  const listeners = new Set<() => void>();
  let time = 0;
  let frame: TrailFrame = { points: [], now: 0 };
  function publish(points: readonly PawStep[]) {
    frame = { points, now: time };
    listeners.forEach(fn => fn());
  }
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    snapshot: () => frame,
    reset() {
      time = 0;
      publish([]);
    },
    tick(dt: number, from: Point, to: Point) {
      time += dt;
      const { points, now } = frame;
      const last = points[points.length - 1];
      if (last && time - now < SAMPLE_MS) return;
      if (from !== to && (!last || Math.hypot(last.x - to.x, last.y - to.y) > .18)) {
        const history = last && time - last.atMs < PRINT_LIFE_MS ? points : [{ ...from, atMs: time - dt }];
        publish([...history.slice(-17), { ...to, atMs: time }]);
      } else if (last) {
        publish(time - last.atMs >= PRINT_LIFE_MS ? [] : points);
      }
    },
  };
}
export type PawHistory = ReturnType<typeof createPawTrail>;
type Sample = Point & { atMs?: number };

/** Лужа занимает часть клетки. Проверяем весь шаг, ведь быстрый кот
 * может за один отсчёт успеть перескочить центр лужи. */
export function waterContact(a: Point, b: Point, water: Cell) {
  const x = (b.x - water.x - 0.5) / HALF_WIDTH;
  const y = (b.y - water.y - WATER_LINE) / HALF_HEIGHT;
  if (x * x + y * y <= 1) return 'inside';
  const dx = (a.x - b.x) / HALF_WIDTH;
  const dy = (a.y - b.y) / HALF_HEIGHT;
  const length2 = dx * dx + dy * dy;
  if (!length2) return null;
  const t = Math.min(1, Math.max(0, -(x * dx + y * dy) / length2));
  const nearestX = x + t * dx;
  const nearestY = y + t * dy;
  return nearestX * nearestX + nearestY * nearestY <= 1 ? 'crossed' : null;
}

type Print = {
  x: number;
  y: number;
  degrees: number;
  depth: number;
  wet: number;
};

/** История движения уже хранит до 18 точек. Семь старых точек нужны
 * для правильной влажности первых видимых следов. Разрыв пути всё сушит. */
export function pawPrints(points: readonly Sample[], spots: readonly Cell[], limit = 10, now = 0) {
  const result: Print[] = [];
  let wet = 0;
  const start = Math.max(1, points.length - limit);
  for (let i = Math.max(0, start - MAX_WET_STEPS - 1); i < points.length; i++) {
    const p = points[i]!;
    const prev = points[i - 1] ?? p;
    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    const distance = Math.hypot(dx, dy);
    const gap = distance > STRIDE_LIMIT;
    if (gap) wet = 0;
    let onWater = false;
    for (const spot of spots) {
      const touch = waterContact(gap ? p : prev, p, spot);
      if (!touch) continue;
      wet = 1;
      onWater = touch === 'inside';
      break;
    }
    if (gap || onWater || !distance) continue;
    const age = now - (p.atMs ?? now);
    if (i >= start && age < PRINT_LIFE_MS) {
      const fade = Math.min(1, (PRINT_LIFE_MS - age) / 1400);
      result.push({
        x: p.x, y: p.y, degrees: 90 + Math.atan2(dy, dx) * 180 / Math.PI,
        depth: (i - start + 1) / (points.length - start) * fade, wet: wet * fade,
      });
    }
    wet = Math.max(0, wet - Math.max(1 / MAX_WET_STEPS, distance / DRY_DISTANCE));
    if (wet < 0.01) wet = 0;
  }
  return result;
}

/** У стоящего на месте котёнка вода тоже успокаивается. */
export function splashAge(points: readonly Sample[], spot: Cell, now = 0): number | null {
  for (let i = points.length - 1; i >= Math.max(0, points.length - 5); i--) {
    const p = points[i]!;
    const prev = points[i - 1] ?? p;
    const gap = Math.hypot(prev.x - p.x, prev.y - p.y) > STRIDE_LIMIT;
    if (waterContact(gap ? p : prev, p, spot)) {
      const age = Math.max(points.length - 1 - i, Math.floor((now - (p.atMs ?? now)) / SAMPLE_MS));
      return age < 5 ? age : null;
    }
    if (gap) break;
  }
  return null;
}
