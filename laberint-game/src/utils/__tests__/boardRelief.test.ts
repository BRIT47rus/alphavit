import { describe, expect, test } from '@jest/globals';
import { boardRelief, wallContour } from '../boardRelief';
import { buildLevel, gridWidth, interiorWallsPath, wallSegments } from '../mazeEngine';

describe('Рельеф стен', () => {
  test('когда перемычка открылась, оба торца исчезают вместе с рисунком на стене', () => {
    const wall = { x1: 1, y1: 2, x2: 2, y2: 2 };
    const closed = boardRelief('castle', [wall], 8, 5, [], false);
    const opened = boardRelief('castle', [], 8, 5, [], false);
    expect(closed.posts.match(/M/g)).toHaveLength(2);
    expect(closed.facets).toBeTruthy();
    expect(opened.posts).toBe('');
    expect(opened.rim).toBe('');
    expect(opened.facets).toBe('');
    expect(closed.bevel).toBeTruthy();
    expect(opened.bevel).toBe('');
    expect(boardRelief('forest', [wall], 8, 5, [], false).foliage).toBeTruthy();
    expect(boardRelief('forest', [], 8, 5, [], false).foliage).toBe('');
    expect(opened.inlay).toBe('');
    expect(opened.floor).toBe(closed.floor);
  });

  test('в узком поле рельеф использует настоящие границы и внутренние стены', () => {
    const maze = buildLevel('Е', 'Енот', { portrait: true, difficulty: 'easy' });
    const columns = gridWidth(maze);
    const interior = interiorWallsPath(maze.size, maze.vw, maze.hw);
    expect(columns).toBeLessThan(maze.size);
    expect(wallContour(interior, columns, maze.size, .4).endsWith(interior)).toBe(true);
    for (const scene of ['forest', 'meadow', 'castle', 'winter', 'space', 'candy'] as const) {
      const relief = (light: boolean) => boardRelief(scene, wallSegments(maze), maze.size, columns, [], light);
      const full = relief(false);
      const low = relief(true);
      expect(low.posts).toEqual(full.posts);
      expect(low.floor).toEqual(full.floor);
      expect(low.flecks).toBe('');
      expect(low.facets).toBe('');
      expect(low.bevel).toBe('');
      expect(!!full.foliage).toBe(scene === 'meadow' || scene === 'forest');
      expect(Object.values(full).join('')).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});
