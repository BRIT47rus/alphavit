/// <reference types="jest" />
import { adjacent, createInitialGrid, findPossibleMove, findMatches, hasPossibleMoves, swapCells } from './match3Grid';

it('accepts neighbours only, including a backwards tap', () => {
  const a = { r: 1, c: 1 };
  expect(adjacent(a, a)).toBe(false);
  expect(adjacent(a, { r: 0, c: 0 })).toBe(false);
  expect(adjacent(a, { r: 3, c: 1 })).toBe(false);
  expect(adjacent(a, { r: 1, c: 0 })).toBe(true);
  expect(adjacent(a, { r: 2, c: 1 })).toBe(true);
});

it('highlights a legal exchange on a fresh board, leaving the board intact', () => {
  for (let i = 0; i < 80; i++) {
    const grid = createInitialGrid(5);
    const before = grid.map(row => [...row]);
    const [a, b] = findPossibleMove(grid)!;
    expect(adjacent(a, b)).toBe(true);
    expect(findMatches(swapCells(grid, a, b)).size).toBeGreaterThanOrEqual(3);
    expect(grid).toEqual(before);
  }
});

it('offers no hint for empty, stuck or already identical cells', () => {
  const grid = Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => (r + c) % 4));
  expect(hasPossibleMoves(grid)).toBe(false);
  expect(findPossibleMove(grid.map(row => row.map(() => null)))).toBeNull();
  expect(findPossibleMove(grid.map(row => row.map(() => 1)))).toBeNull();
});
