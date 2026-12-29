import type { Landscape } from '../data/gameArt';
import { cellKeyOf as key, deadEnds, distField, gridWidth, isOpen, neighbor, pickIceLanes, type Cell, type MazeLevel } from './mazeEngine';

export type Tile = 'grass' | 'hollow' | 'spring' | 'syrup' | 'key' | 'door' | 'drift' | 'orbit'
  | 'butterfly' | 'bridge' | 'firefly' | 'chocolate' | 'asteroid' | 'lever' | 'passage';
export type WorldField = {
  tiles: Map<string, Tile>;
  gates: [Cell, Cell] | null;
  ice: Cell[][];
  reserved: Set<string>;
  across: Set<string>;
};

export const WORLD_HINT: Record<Landscape, string> = {
  meadow: 'Бабочка покажет путь. По мостику беги быстрее!',
  forest: 'Светлячок покажет путь. В траве можно спрятаться',
  candy: 'Желе даёт прыжок. Шоколад задержит пёсика',
  space: 'Прыгай в невесомости. Астероиды задержат пёсика',
  castle: 'Ключ откроет тайник. Рычаг откроет тайный ход',
  winter: 'На льду скользко, а в сугробе спрятан сюрприз',
};

/** Спецклетки ставим первыми, затем размещаем бонусы и декор.
 * Никакой обязательный маршрут к буквам не ведёт сквозь телепорт. */
export function worldField(maze: MazeLevel, world: Landscape, seed: number): WorldField {
  const tiles = new Map<string, Tile>();
  const reserved = new Set<string>();
  const result: WorldField = { tiles, gates: null, ice: [], reserved, across: new Set() };
  const path = new Set(maze.path.map(key));
  const blocked = new Set([maze.start, maze.finish, ...maze.letterCells].map(key));
  const main = maze.path.filter(c => !blocked.has(key(c)));
  let state = seed + 127;
  const random = () => {
    state = state * 16807 % 2147483647;
    return state / 2147483647;
  };
  const branches: Cell[] = [];
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < gridWidth(maze); x++) {
      if (!path.has(key({ x, y }))) branches.push({ x, y });
    }
  }
  const ends = deadEnds(maze).filter(c => !path.has(key(c)));
  function put(tile: Tile, c?: Cell) {
    if (!c || blocked.has(key(c)) || reserved.has(key(c))) return;
    reserved.add(key(c));
    tiles.set(key(c), tile);
    if ((tile === 'bridge' || tile === 'chocolate') && isOpen(maze, c, 'left') && isOpen(maze, c, 'right')) {
      result.across.add(key(c));
    }
    return c;
  }
  function pick(cells: Cell[]) {
    const free = cells.filter(c => !reserved.has(key(c)));
    return free[Math.floor(random() * free.length)];
  }
  const early = main[Math.floor(main.length * 0.26)];
  const late = main[Math.floor(main.length * 0.72)];
  // В небольших прямоугольных лабиринтах бывает всего одна свободная
  // клетка на основном пути. Остальные находки ставим рядом с развилками.
  const forks = branches.filter(c => (['up', 'down', 'left', 'right'] as const)
    .some(dir => isOpen(maze, c, dir) && path.has(key(neighbor(c, dir)))));
  function side() {
    return pick(forks) ?? pick(branches);
  }
  function pair(tile: 'orbit' | 'hollow' | 'passage') {
    const distance = distField(maze, maze.start);
    const byDistance = (p: Cell) => distance[p.y * maze.size + p.x]!;
    const free = branches.filter(c => !reserved.has(key(c))).sort((a, b) => byDistance(a) - byDistance(b));
    if (free.length < 2) return;
    const near = free[0]!;
    const far = free[free.length - 1]!;
    put(tile, near);
    put(tile, far);
    result.gates = [near, far];
  }
  switch (world) {
    case 'meadow':
      put('grass', early);
      put('grass', side());
      put('butterfly', late && !reserved.has(key(late)) ? late : side());
      put('bridge', pick(main) ?? side());
      break;
    case 'forest':
      put('grass', side());
      put('firefly', side());
      pair('hollow');
      break;
    case 'space':
      put('asteroid', side());
      if (branches.length >= 18) put('asteroid', side());
      pair('orbit');
      break;
    case 'candy':
      put('spring', early);
      put('syrup', late);
      put('syrup', pick(branches));
      put('chocolate', pick(main) ?? side());
      break;
    case 'castle': {
      // Ключ всегда на основном пути. Тайник у поворота, чтобы его было
      // легко найти. Даже если ребёнок перепрыгнул ключ, финиш доступен.
      const k = put('key', early || main[0]);
      const field = distField(maze, k ?? maze.start);
      const score = (c: Cell) => Math.abs(4 - field[c.y * maze.size + c.x]!);
      put('door', [...branches].sort((a, b) => score(a) - score(b))[0]);
      put('lever', pick(main) ?? side());
      pair('passage');
      break;
    }
    case 'winter':
      result.ice = pickIceLanes(maze, blocked, 2, random);
      if (!result.ice.length) {
        // У маленького поля может не быть прямой из трёх свободных клеток.
        const patch = main[0] ?? pick(branches);
        if (patch) result.ice.push([patch]);
      }
      result.ice.flat().forEach(c => reserved.add(key(c)));
      put('drift', pick(main) ?? pick(branches));
      put('drift', pick(ends) ?? pick(branches));
      break;
  }
  return result;
}

/** Выйдя из тоннеля можно ждать сколько угодно, пока не уйдёшь с выхода. */
export function tunnelExit(gates: WorldField['gates'], at: Cell, previous: Cell) {
  if (!gates || key(at) === key(previous)) return null;
  return key(at) === key(gates[0]) ? gates[1] : key(at) === key(gates[1]) ? gates[0] : null;
}

export function terrainSpeed(tile: Tile | undefined, dog: boolean) {
  if (tile === 'syrup') return dog ? 0.32 : 0.63;
  if (tile === 'bridge') return dog ? 0.6 : 1.14;
  if (tile === 'asteroid') return dog ? 0.25 : 1.1;
  if (tile === 'chocolate' && dog) return 0.28;
  if (tile === 'drift' && dog) return 0.45;
  return 1;
}

/** Первая трава и первое дупло дают по одной находке на весь раунд. */
export function worldSecrets(field: WorldField, dogOn: boolean) {
  const tiles = Array.from(field.tiles.values());
  if (tiles.includes('hollow')) return 1;
  if (tiles.includes('grass')) return dogOn ? 0 : 1;
  return tiles.filter(tile => tile === 'drift' || tile === 'door').length;
}
