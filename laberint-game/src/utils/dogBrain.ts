import {
  chaseStep, distField, DOG_BODY_RADIUS, DOG_FOLLOW_TAU_MS, followTarget, gridWidth, hasLineOfSight,
  type Cell, type MazeGrid, type MazeLevel, type Point, type WallSegment,
} from './mazeEngine';
import type { Landscape } from '../data/gameArt';
import type { PawStep } from './footprints';

type DogNature = {
  name: string;
  pace: number;
  warning: number;
  memory: number;
  hearing: number;
  napMs: number;
};

// Характер влияет на патруль и поиск. Даже у самого чуткого щенка
// остаётся полное время на предупреждение, скорость погони не растёт.
const natures: Record<Landscape, DogNature> = {
  meadow: { name: 'Тоша', pace: 0.87, warning: 1.18, memory: 0.75, hearing: 2, napMs: 3700 },
  forest: { name: 'Следопыт', pace: 0.91, warning: 1.1, memory: 1, hearing: 3.6, napMs: 3100 },
  candy: { name: 'Пончик', pace: 1, warning: 1.15, memory: 0.66, hearing: 2.4, napMs: 3900 },
  space: { name: 'Спутник', pace: 0.93, warning: 1.05, memory: 0.92, hearing: 3.1, napMs: 3200 },
  castle: { name: 'Барон', pace: 1, warning: 1, memory: 1, hearing: 2.8, napMs: 2900 },
  winter: { name: 'Снежок', pace: 0.9, warning: 1.12, memory: 0.84, hearing: 2.5, napMs: 3500 },
};

export function dogNature(world: Landscape) {
  return natures[world];
}

// Поддержка действует до конца текущего раунда. В темноте ребёнку нужно
// чуть больше времени, чтобы найти поворот. В игровом цикле нет аллокаций.
const support = [
  { warning: 1, memory: 1, patrol: 1, chase: 1, graceMs: 450 },
  { warning: 1.15, memory: 0.9, patrol: 0.93, chase: 0.92, graceMs: 560 },
  { warning: 1.35, memory: 0.75, patrol: 0.85, chase: 0.84, graceMs: 720 },
  { warning: 1.52, memory: 0.65, patrol: 0.78, chase: 0.76, graceMs: 900 },
] as const;
const nightSupport = support.map(p => ({
  ...p, warning: p.warning + 0.12, graceMs: p.graceMs + 120, memory: p.memory * 0.95,
}));

export function dogAssist(catches: number, night = false) {
  const index = Math.max(0, Math.min(support.length - 1, Math.floor(catches)));
  return (night ? nightSupport : support)[index] ?? support[0];
}

export type DogRoute = { from: Cell; goal: Cell; next: Cell | null };

/** Щенок находит след носом только вблизи. Координат котёнка здесь
 * нет. Отпечаток за стеной, в воздухе или уже высохший не интересует. */
export function sniffPrint(walls: readonly WallSegment[], dog: Point, points: readonly PawStep[], now: number) {
  for (let i = points.length - 1; i > 0 && i >= points.length - 6; i--) {
    const p = points[i]!;
    const age = now - p.atMs;
    if (age > 1700) break;
    if (age < 300 || Math.abs(dog.x - p.x) > .52 || Math.abs(dog.y - p.y) > .52) continue;
    if (Math.hypot(dog.x - p.x, dog.y - p.y) <= .52 && hasLineOfSight(walls, dog, p)) return p;
  }
  return null;
}

const cellAt = (p: Point): Cell => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
const center = (c: Cell): Point => ({ x: c.x + 0.5, y: c.y + 0.5 });
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

/** Уводим пёсика в боковой коридор. Дальность измеряем по проходам.
 * Среди равных мест предпочитаем путь, который не идёт через кота. */
export function pickDiversion(grid: MazeLevel, dog: Cell, cat: Cell): Cell {
  const index = (c: Cell) => c.y * grid.size + c.x;
  const fromDog = distField(grid, dog);
  const fromCat = distField(grid, cat);
  const reserved = new Set([grid.start, grid.finish, ...grid.letterCells].map(index));
  const road = new Set(grid.path.map(index));
  let best = dog;
  let score = -Infinity;
  for (let y = 0; y < grid.size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      const key = y * grid.size + x;
      const chase = fromDog[key]!;
      const distance = fromCat[key]!;
      if (!Number.isFinite(chase + distance) || distance === 0 || !chase) continue;
      const viaCat = chase === fromDog[index(cat)]! + distance;
      const rank = (reserved.has(key) ? -100 : 0) + (distance >= 4 ? 25 : 0)
        + (chase >= 2 ? 18 : 0) + (road.has(key) ? 0 : 9) + (viaCat ? 0 : 7)
        + Math.min(distance, 8) - Math.abs(5 - chase) * 0.6;
      if (rank > score) {
        score = rank;
        best = { x, y };
      }
    }
  }
  return best;
}

/**
 * На повороте сначала проходим угол всем корпусом. Если тянуться
 * по диагонали к следующей клетке сразу за границей, пёс цепляется за стенку.
 * На прямой продолжаем движение без торможения в центре каждой клетки.
 */
export function stepDogRoute(
  grid: MazeGrid, walls: readonly WallSegment[], position: Point, target: Point,
  speed: number, dtMs: number, cached: DogRoute | null,
) {
  const from = cellAt(position);
  const goal = cellAt(target);
  const route = cached && same(from, cached.from) && same(goal, cached.goal)
    ? cached
    : { from, goal, next: chaseStep(grid, from, goal) };
  let aim = target;
  if (route.next) {
    const here = center(from);
    const turning = route.next.x === from.x
      ? Math.abs(position.x - here.x)
      : Math.abs(position.y - here.y);
    aim = turning > 0.5 - DOG_BODY_RADIUS - 0.04 ? here : center(route.next);
  }
  const point = followTarget(walls, position, aim, dtMs, speed, DOG_FOLLOW_TAU_MS, DOG_BODY_RADIUS, 0.3);
  return { point, route };
}

/** Скрытого котёнка не отслеживаем. После удачного укрытия даже
 * близкая встреча начинается с предупреждения, как при патруле. */
export function pursueDogTrail(
  lastSeen: Point, lostMs: number, visibleCat: Point | null, dtMs: number, limitMs: number,
  dog?: Point,
) {
  // Дойдя до последнего видимого следа, пёсик обнюхивает его и отступает.
  // Для этого решения не нужна позиция спрятавшегося кота.
  const arrived = dog && Math.hypot(dog.x - lastSeen.x, dog.y - lastSeen.y) <= 0.22;
  if (visibleCat) {
    const warnAgain = lostMs >= Math.min(arrived ? 300 : 650, limitMs * 0.2);
    return { mode: warnAgain ? 'warn' : 'track', target: visibleCat, lostMs: 0 } as const;
  }
  const elapsed = lostMs + dtMs;
  const timeout = arrived ? Math.min(1150, limitMs) : limitMs;
  return { mode: elapsed >= timeout ? 'rest' : 'search', target: lastSeen, lostMs: elapsed } as const;
}

/** Сигнал погони успевает прозвучать до первого касания. Проверяем видимость
 * повторно после шага пса, включая случай встречи через угол стены. */
export function canTagCat(
  walls: readonly WallSegment[], dog: Point, cat: Point,
  catchDistance: number, chaseMs: number, inAir: boolean, graceMs = 450,
): boolean {
  return !inAir && chaseMs >= Math.max(450, graceMs) &&
    Math.hypot(cat.x - dog.x, cat.y - dog.y) < catchDistance &&
    hasLineOfSight(walls, dog, cat);
}
