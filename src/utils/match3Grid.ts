// Чистая логика сетки «Найди пару» (match3) - без React, без ref, без анимаций.
// Разнесено из src/app/match3.tsx (2026-11-09): поведение не изменено.

// Размер игровой сетки и минимальная длина матча.
export const GRID_SIZE = 4;
export const MATCH_MIN = 3;

export type Grid = (number | null)[][];
export type CellPos = { r: number; c: number };

export function randomIndex(tileCount: number): number {
  return Math.floor(Math.random() * tileCount);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function swapCells(grid: Grid, a: CellPos, b: CellPos): Grid {
  const copy = grid.map((row) => [...row]);
  const tmp = copy[a.r][a.c];
  copy[a.r][a.c] = copy[b.r][b.c];
  copy[b.r][b.c] = tmp;
  return copy;
}

export function findMatches(grid: Grid): Set<string> {
  const matched = new Set<string>();

  for (let r = 0; r < GRID_SIZE; r++) {
    let runStart = 0;
    for (let c = 1; c <= GRID_SIZE; c++) {
      const same = c < GRID_SIZE && grid[r][c] !== null && grid[r][c] === grid[r][runStart];
      if (!same) {
        if (c - runStart >= MATCH_MIN && grid[r][runStart] !== null) {
          for (let k = runStart; k < c; k++) matched.add(`${r}-${k}`);
        }
        runStart = c;
      }
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let runStart = 0;
    for (let r = 1; r <= GRID_SIZE; r++) {
      const same = r < GRID_SIZE && grid[r][c] !== null && grid[r][c] === grid[runStart][c];
      if (!same) {
        if (r - runStart >= MATCH_MIN && grid[runStart][c] !== null) {
          for (let k = runStart; k < r; k++) matched.add(`${k}-${c}`);
        }
        runStart = r;
      }
    }
  }

  return matched;
}

// Гравитация: старые кубики падают вниз, новые появляются сверху.
// Возвращает карту падений и список новых кубиков (с высотой падения).
export type GravityResult = {
  grid: Grid;
  moves: { from: CellPos; to: CellPos }[];
  spawned: { r: number; c: number; fall: number }[];
};

export function applyGravity(grid: Grid, tileCount: number): GravityResult {
  const newGrid: Grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  const moves: GravityResult['moves'] = [];
  const spawned: GravityResult['spawned'] = [];

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        if (writeRow !== r) moves.push({ from: { r, c }, to: { r: writeRow, c } });
        newGrid[writeRow][c] = grid[r][c];
        writeRow--;
      }
    }
    // Сколько кубиков исчезло в колонке - столько новых упадёт сверху
    const removed = writeRow + 1;
    for (let r = writeRow; r >= 0; r--) {
      newGrid[r][c] = randomIndex(tileCount);
      spawned.push({ r, c, fall: removed });
    }
  }

  return { grid: newGrid, moves, spawned };
}

export function adjacent(a: CellPos, b: CellPos): boolean {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

// Only count runs produced at an endpoint, never a match elsewhere on a settling board.
export function findPossibleMove(grid: Grid): [CellPos, CellPos] | null {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === null) continue;
      const a = { r, c };
      for (const b of [{ r, c: c + 1 }, { r: r + 1, c }]) {
        const other = grid[b.r]?.[b.c];
        if (other == null || grid[r][c] === other) continue;
        const matches = findMatches(swapCells(grid, a, b));
        if (matches.has(String(r) + '-' + c) || matches.has(String(b.r) + '-' + b.c)) return [a, b];
      }
    }
  }
  return null;
}

export function hasPossibleMoves(grid: Grid): boolean {
  return findPossibleMove(grid) !== null;
}

export function createInitialGrid(tileCount: number): Grid {
  for (let attempt = 0; attempt < 50; attempt++) {
    const grid: Grid = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      const row: (number | null)[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        let tile = randomIndex(tileCount);
        let tries = 0;
        while (tries < 30) {
          const hMatch = c >= 2 && row[c - 1] === tile && row[c - 2] === tile;
          const vMatch = r >= 2 && grid[r - 1]?.[c] === tile && grid[r - 2]?.[c] === tile;
          if (!hMatch && !vMatch) break;
          tile = randomIndex(tileCount);
          tries++;
        }
        row.push(tile);
      }
      grid.push(row);
    }

    if (hasPossibleMoves(grid)) return grid;
  }

  return [
    [0, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 3, 0, 1],
    [3, 0, 1, 2],
  ];
}

export function firstTileInMatches(grid: Grid, matched: Set<string>): number | null {
  for (const key of matched) {
    const [r, c] = key.split('-').map(Number);
    const t = grid[r][c];
    if (t !== null && t !== undefined) return t;
  }
  return null;
}

// Подсветка, движение и обмен всегда используют одну ось и одного соседа.
export function getDragOffset(rr: number, cc: number, dx: number, dy: number, size: number) {
  const horizontal = Math.abs(dx) > Math.abs(dy);
  const delta = horizontal ? dx : dy;
  const next = (horizontal ? cc : rr) + Math.sign(delta);
  const limit = next < 0 || next >= GRID_SIZE ? 0 : size;
  const offset = limit ? clamp(delta, -limit, limit) : 0;
  return horizontal ? { x: offset, y: 0 } : { x: 0, y: offset };
}

export function getDropTarget(rr: number, cc: number, dx: number, dy: number, size: number): CellPos | null {
  const { x, y } = getDragOffset(rr, cc, dx, dy, size);
  const threshold = clamp(size * 0.32, 14, 36);
  if (Math.max(Math.abs(x), Math.abs(y)) < threshold) return null;
  return { r: rr + Math.sign(y), c: cc + Math.sign(x) };
}
