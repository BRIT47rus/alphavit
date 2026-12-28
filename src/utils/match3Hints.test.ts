/// <reference types="jest" />
import { adjacent, createInitialGrid, findPossibleMove, findMatches, hasPossibleMoves, matchedTileTypes, swapCells } from './match3Grid';

it('can start a hint from either end of a double match and collects both types once', () => {
  const grid = [[0, 1, 0, 3], [1, 0, 1, 2], [2, 3, 4, 5], [3, 4, 5, 2]];
  const a = { r: 0, c: 1 };
  const b = { r: 1, c: 1 };
  expect(findPossibleMove(grid, a)).toEqual([a, b]);
  expect(findPossibleMove(grid, b)).toEqual([a, b]);
  expect(findPossibleMove(grid, { r: 3, c: 3 })).toBeNull();
  const result = swapCells(grid, a, b);
  expect(matchedTileTypes(result, findMatches(result))).toEqual([0, 1]);
  expect(grid[0][1]).toBe(1);
});

it('offers the missing picture after a rescue, without making a match automatically', () => {
  for (let i = 0; i < 60; i++) {
    const missing = i % 6;
    const collected = new Set([0, 1, 2, 3, 4, 5].filter(n => n !== missing));
    const grid = createInitialGrid(6, collected);
    expect(findMatches(grid).size).toBe(0);
    const after = swapCells(grid, ...findPossibleMove(grid)!);
    expect(matchedTileTypes(after, findMatches(after))).toContain(missing);
  }
});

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
