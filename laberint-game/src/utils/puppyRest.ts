import { cellKeyOf, distField, gridWidth, type Cell, type MazeLevel } from './mazeEngine';

export type PuppyRest = 'asleep' | 'waking' | 'awake';

/** Последний отрезок сна виден заранее. Луч и погоня пока выключены. */
export function puppyRest(leftMs: number): PuppyRest {
  return leftMs <= 0 ? 'awake' : leftMs <= 900 ? 'waking' : 'asleep';
}

/** Свободная клетка около середины маршрута за первой буквой. В тесном
 * лабиринте можно спрятаться за ближайшим поворотом. Стены не меняются. */
export function pickHideBox(maze: MazeLevel, occupied: ReadonlySet<string>): Cell | null {
  const blocked = new Set([maze.start, maze.finish, ...maze.letterCells].map(cellKeyOf));
  const path = new Set(maze.path.map(cellKeyOf));
  const first = maze.path.findIndex(c => maze.letterCells[0] && cellKeyOf(c) === cellKeyOf(maze.letterCells[0]));
  const middle = Math.min(maze.path.length - 1, Math.max(first + 2, Math.floor(maze.path.length * 0.6)));
  const distance = distField(maze, maze.path[middle]!);
  let nearest: Cell | null = null;
  let best = Infinity;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < gridWidth(maze); x++) {
      const key = cellKeyOf({ x, y });
      if (blocked.has(key) || occupied.has(key)) continue;
      const score = distance[y * maze.size + x]! + (path.has(key) ? 0 : 1);
      if (score < best) {
        best = score;
        nearest = { x, y };
      }
    }
  }
  return nearest;
}
