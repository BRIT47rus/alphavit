import { gridWidth, isOpen, neighbor, type Cell, type Dir, type MazeGrid, type Point } from './mazeEngine';

/** Только заданные ребёнком цели, в единицах поля. Нет поиска пути,
 * чтения букв или выбора направления за игрока. */
export type CatControl = {
  source: 'pointer' | 'keys' | 'path';
  points: Point[];
  held?: Dir;
  repeating?: boolean;
};

export type BoardDrag = {
  id: number;
  start: Point;
  screen: Point;
  dragging: boolean;
  lastSample?: Point;
  trace?: Point[];
  dir?: Dir | null;
};

export const CAT_CONTROL_TAU_MS = 48;
const MAX_TARGETS = 4;
const cellOf = (p: Point): Cell => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
const center = (c: Cell): Point => ({ x: c.x + 0.5, y: c.y + 0.5 });
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

/** Положение полного поля меняется с камерой, даже когда палец неподвижен. */
export function boardPoint(
  screen: Point,
  rect: { left: number; top: number; width: number; height: number },
  size: number,
  columns = size,
): Point | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = (screen.x - rect.left) / rect.width;
  const y = (screen.y - rect.top) / rect.height;
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null;
  return { x: x * columns, y: y * size };
}

/** Тап целится в центр выбранной клетки. При ведении сохраняем смещение
 * внутри неё, оставляя радиус корпуса от края: палец может идти по самой
 * кромке поворота, а кот минует торец стены. */
export function pointControl(
  previous: CatControl | null,
  from: Point,
  sample: Point,
  size: number,
  dragging: boolean,
  columns = size,
): CatControl {
  const aim = (n: number, bound: number) => {
    const cell = Math.min(bound - 1, Math.max(0, Math.floor(n)));
    return cell + (dragging ? Math.max(0.33, Math.min(0.67, n - cell)) : 0.5);
  };
  const tip = { x: aim(sample.x, columns), y: aim(sample.y, size) };
  const direct: CatControl = { source: 'pointer', points: [tip] };
  if (!dragging || previous?.source !== 'pointer') return direct;
  const points = previous.points;
  const last = points[points.length - 1]!;
  if (same(last, tip)) return previous;
  const start = cellOf(from);
  const end = cellOf(tip);
  if (same(start, end)) return direct;
  // Если ребёнок передумал и ведёт назад, старые повороты больше не нужны.
  const back = points.findIndex(p => same(cellOf(p), end));
  if (back >= 0) return { source: 'pointer', points: [...points.slice(0, back), tip] };

  // На прямой обновляем конец отрезка. При смене оси запоминаем клетку,
  // через которую уже провели пальцем, чтобы кот не срезал поворот.
  const prev = points.length > 1 ? cellOf(points[points.length - 2]!) : start;
  const middle = cellOf(last);
  const turn = (prev.y === middle.y && prev.x !== middle.x && middle.y !== end.y)
    || (prev.x === middle.x && prev.y !== middle.y && middle.x !== end.x);
  const route = points.slice(0, -1);
  if (turn && route.length < MAX_TARGETS - 1) route.push(center(middle));
  return { source: 'pointer', points: [...route, tip] };
}

/**
 * Если ребёнок коснулся следующей клетки за поворотом, подходим к углу
 * по центру прохода. При двух возможных путях выбор оставляем игроку.
 */
export function cornerTap(grid: MazeGrid, from: Point, sample: Point): CatControl | null {
  const a = cellOf(from);
  const b = cellOf(sample);
  if (b.x < 0 || b.x >= gridWidth(grid) || b.y < 0 || b.y >= grid.size) return null;
  if (Math.abs(a.x - b.x) !== 1 || Math.abs(a.y - b.y) !== 1) return null;
  const x = b.x > a.x ? 'right' : 'left';
  const y = b.y > a.y ? 'down' : 'up';
  const byX = isOpen(grid, a, x) && isOpen(grid, neighbor(a, x), y);
  const byY = isOpen(grid, a, y) && isOpen(grid, neighbor(a, y), x);
  if (byX === byY) return null;
  return { source: 'pointer', points: [center(neighbor(a, byX ? x : y)), center(b)] };
}

/** Удержание не зависит от автоповтора ОС. Быстрые отдельные нажатия
 * планируются от конца уже запрошенного шага. */
export function pressDirection(
  grid: MazeGrid,
  previous: CatControl | null,
  from: Point,
  dir: Dir,
): CatControl | null {
  const prior = previous?.source === 'keys' ? previous : null;
  let points = prior?.points ?? [];
  if (prior?.repeating && isOpen(grid, cellOf(from), dir)) points = [];
  if (points.length >= MAX_TARGETS) return prior;
  const origin = cellOf(points[points.length - 1] ?? from);
  if (!isOpen(grid, origin, dir)) return prior;
  return { source: 'keys', points: [...points, center(neighbor(origin, dir))], held: dir };
}

/** Если отпустили стрелку сразу после автоповтора, не делаем лишний шаг.
 * Уже начатый одиночный тап всегда доводим до выбранной клетки. */
export function releaseDirection(control: CatControl | null, from: Point, dir: Dir): CatControl | null {
  if (control?.held !== dir) return control;
  if (control.repeating && !same(cellOf(from), cellOf(control.points[0]!))) {
    return { source: 'keys', points: [center(cellOf(from))] };
  }
  return { ...control, held: undefined };
}

/** Переход к очередной точке без изменения координат кота. Движение
 * выполняет только followPointer с проверкой стен на каждом кадре. */
export function afterStep(
  grid: MazeGrid,
  control: CatControl,
  from: Point,
  to: Point,
): CatControl | null {
  const [target] = control.points;
  const remaining = Math.hypot(target!.x - to.x, target!.y - to.y);
  const close = remaining < (control.points.length > 1 ? 0.16 : 0.055);
  const blocked = Math.hypot(to.x - from.x, to.y - from.y) < 0.0001;
  if (!close && !blocked) return control;
  if (control.source === 'path' && blocked && !close) return null;
  if (control.points.length > 1) return { ...control, points: control.points.slice(1) };
  if (!control.held || !close) return null;
  const next = pressDirection(grid, null, to, control.held);
  return next && { ...next, repeating: true };
}

/** Мёртвая зона в центре и запас у диагонали против случайных разворотов. */
export function stickDirection(dx: number, dy: number, previous: Dir | null): Dir | null {
  if (Math.hypot(dx, dy) < (previous ? 0.09 : 0.135)) return null;
  const horizontal = previous === 'left' || previous === 'right';
  const bias = previous ? (horizontal ? 0.82 : 1.22) : 1;
  if (Math.abs(dx) > Math.abs(dy) * bias) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

export type InputMode = 'point' | 'draw' | 'swipe';
export type Sensitivity = 'gentle' | 'normal' | 'fast';
export type Controls = { mode: InputMode; sensitivity: Sensitivity };
export const CONTROL_KEY = '@laberint_controls';
export const defaultControls: Controls = { mode: 'point', sensitivity: 'normal' };

export function readControls(raw: string | null): Controls {
  try {
    const data = JSON.parse(raw ?? '{}');
    return {
      mode: data?.mode === 'draw' || data?.mode === 'swipe' ? data.mode : 'point',
      sensitivity: data?.sensitivity === 'gentle' || data?.sensitivity === 'fast' ? data.sensitivity : 'normal',
    };
  } catch { return defaultControls; }
}

export const handling = {
  gentle: { speed: .78, tau: 65, deadZone: 17 },
  normal: { speed: 1, tau: CAT_CONTROL_TAU_MS, deadZone: 12 },
  fast: { speed: 1.14, tau: 40, deadZone: 8 },
};

export function rampSpeed(ms: number, sensitivity: Sensitivity) {
  const t = Math.min(1, Math.max(0, ms / 105));
  return handling[sensitivity].speed * (.53 + .47 * t * (2 - t));
}

// По длинному штриху достраиваем только прямые отрезки и однозначный
// одиночный поворот. Жест к уже отмеченной клетке стирает хвост линии.
export function tracePath(grid: MazeGrid, from: Point, before: Point[] | undefined, sample: Point): Point[] {
  const points = before ?? [center(cellOf(from))];
  const a = cellOf(points[points.length - 1]!);
  const b = cellOf(sample);
  if (b.x < 0 || b.x >= gridWidth(grid) || b.y < 0 || b.y >= grid.size || same(a, b)) return points;
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  const next = points.slice();
  const append = (p: Point) => {
    const back = next.findIndex(old => same(old, p));
    if (back === -1) next.push(p);
    else next.length = back + 1;
  };
  if (dx && dy) {
    const bend = cornerTap(grid, a, b);
    if (!bend) return points;
    bend.points.forEach(append);
  } else {
    const dir = dx ? (b.x > a.x ? 'right' : 'left') : b.y > a.y ? 'down' : 'up';
    let at = a;
    for (let i = 0; i < dx + dy; i++) {
      if (!isOpen(grid, at, dir)) break;
      at = neighbor(at, dir);
      append(center(at));
    }
  }
  return next;
}

// Палец тянет за собой начало жеста. Даже после длинного движения
// достаточно чуть сместиться обратно, чтобы развернуться.
export function swipeTurn(drag: BoardDrag, next: Point, sensitivity: Sensitivity) {
  const dx = next.x - drag.start.x, dy = next.y - drag.start.y;
  const limit = handling[sensitivity].deadZone;
  const length = Math.hypot(dx, dy);
  if (length < limit * (drag.dir ? .5 : 1)) return null;
  if (length > limit * 1.65) {
    const k = limit * 1.65 / length;
    drag.start = { x: next.x - dx * k, y: next.y - dy * k };
  }
  return stickDirection(dx / limit, dy / limit, drag.dir ?? null);
}
