/// <reference types="jest" />
import {
  adjacent, applyCollectionGravity, createInitialGrid, findCollectionMove, findPossibleMove,
  findMatches, hasPossibleMoves, matchedTileTypes, swapCells,
} from './match3Grid';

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

describe('подсказки для коллекции', () => {
  const grid = [[0, 1, 0, 3], [1, 0, 1, 2], [2, 3, 2, 5], [3, 2, 5, 2]];
  const collected = new Set([0, 1, 3, 4, 5]);
  const double = [{ r: 0, c: 1 }, { r: 1, c: 1 }];

  it('предпочитает недостающую карточку уже собранной двойной тройке', () => {
    expect(findCollectionMove(grid, new Set())).toEqual(double);
    const [a, b] = findCollectionMove(grid, collected)!;
    const after = swapCells(grid, a, b);
    expect(matchedTileTypes(after, findMatches(after))).toContain(2);
    expect(findPossibleMove(grid)).toEqual(double);
  });

  it('продолжает ход от выбранной клетки даже при доступной новой карточке в другом месте', () => {
    expect(findCollectionMove(grid, collected, double[1])).toEqual([double[1], double[0]]);
    expect(findCollectionMove(grid, collected, { r: 0, c: 3 })).toBeNull();
  });

  it('исключает бомбы и на месте обмена, и внутри тройки', () => {
    const only = [[0, 1, 0, 3], [1, 0, 1, 2], [2, 3, 4, 5], [3, 4, 5, 2]];
    for (const key of ['0-1', '1-1', '0-0', '1-2']) {
      expect(findCollectionMove(only, collected, undefined, new Set([key]))).toBeNull();
    }
    expect(findCollectionMove(only, collected, undefined, new Set(['3-3']))).toEqual(double);
  });

  it('подготавливает последний ход за счёт новых плиток без автоматического совпадения', () => {
    const start = [[0, 1, 0, 2], [null, null, null, 3], [1, 0, 1, 2], [2, 3, 4, 5]];
    const random = jest.spyOn(Math, 'random')
      .mockReturnValueOnce(3 / 6).mockReturnValueOnce(5 / 6).mockReturnValueOnce(4 / 6);
    try {
      const result = applyCollectionGravity(start, 6, collected);
      expect(result.moves).toHaveLength(3);
      expect(result.grid.slice(1)).toEqual([[0, 1, 0, 3], [1, 0, 1, 2], [2, 3, 4, 5]]);
      expect(findMatches(result.grid).size).toBe(0);
      const after = swapCells(result.grid, ...findCollectionMove(result.grid, collected)!);
      expect(matchedTileTypes(after, findMatches(after))).toContain(2);
      expect(start[1][0]).toBeNull();
    } finally {
      random.mockRestore();
    }
  });
});
