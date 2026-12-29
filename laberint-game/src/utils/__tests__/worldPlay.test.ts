import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { buildLevel, cellKeyOf, distField, gridWidth, guidePath, isOpen, jumpOptions, neighbor, wallSegments, type MazeLevel } from '../mazeEngine';
import { terrainSpeed, worldField, worldSecrets, tunnelExit } from '../worldPlay';
import { cameraLead, mazeLayout } from '../mazeLayout';
import { boardPoint, pointControl, stickDirection } from '../catControl';

// Даже когда рычаг уже нажат, путь к ключу и тайнику должен оставаться
// доступным. Считаем шаг по коридору и перенос как одно действие.
function reachable(maze: MazeLevel, gates: ReturnType<typeof worldField>['gates']) {
  const seen = new Set([cellKeyOf(maze.start)]);
  const queue = [maze.start];
  for (const cell of queue) {
    for (const direction of ['up', 'down', 'left', 'right'] as const) {
      if (!isOpen(maze, cell, direction)) continue;
      const step = neighbor(cell, direction);
      const to = tunnelExit(gates, step, cell) ?? step;
      if (seen.has(cellKeyOf(to))) continue;
      seen.add(cellKeyOf(to));
      queue.push(to);
    }
  }
  return seen;
}

describe('Телефон, карта и шесть миров', () => {
  for (const portrait of [false, true]) {
    for (const difficulty of ['easy', 'medium'] as const) {
      it(`30 маршрутов, формат ${portrait ? 'телефон' : 'лист'}, ${difficulty}`, () => {
        for (const { letter, word, number } of LEVELS) {
          const maze = buildLevel(letter, word, { portrait, difficulty });
          const w = gridWidth(maze);
          const h = maze.size;
          const reserved = [maze.start, maze.finish, ...maze.letterCells].map(cellKeyOf);
          expect(new Set(reserved).size).toBe(word.length + 2);
          expect(guidePath(maze, maze.start, maze.finish)).toHaveLength(maze.path.length);
          expect(distField(maze, maze.start).filter(Number.isFinite)).toHaveLength(w * h);
          expect(isOpen(maze, maze.finish, 'right')).toBe(false);
          expect(jumpOptions(maze, maze.finish)).toHaveLength(2);
          expect(wallSegments(maze).every(s => s.x1 <= w && s.x2 <= w && s.y1 <= h && s.y2 <= h)).toBe(true);
          if (portrait) {
            expect(w).toBeLessThan(h);
            expect(maze.path.length - 1).toBeLessThanOrEqual(difficulty === 'easy' ? 13 : 30);
          }
          for (const [width, height] of [[296, 302], [360, 254]]) {
            const layout = mazeLayout(h, width, height, true, false, w);
            const overview = mazeLayout(h, width, height, true, true, w);
            expect(layout.cell).toBeGreaterThanOrEqual(44);
            expect(overview.side).toBeLessThanOrEqual(height + 1e-6);
            expect(overview.boardWidth).toBeLessThanOrEqual(width + 1e-6);
          }
          for (const scene of ['forest', 'meadow', 'castle', 'winter', 'candy', 'space'] as const) {
            const field = worldField(maze, scene, number);
            expect(field.reserved.size).toBeGreaterThan(0);
            expect(reserved.some(c => field.reserved.has(c))).toBe(false);
            expect(field.reserved).toEqual(worldField(maze, scene, number).reserved);
            const tiles = Array.from(field.tiles.values());
            if (field.gates) {
              const accessible = reachable(maze, field.gates);
              expect([...field.tiles].filter(([cell, tile]) =>
                !accessible.has(cell) && !['hollow', 'orbit', 'passage'].includes(tile))).toEqual([]);
              const main = new Set(maze.path.map(cellKeyOf));
              expect(field.gates.some(c => main.has(cellKeyOf(c)))).toBe(false);
            }
            if (scene === 'meadow') {
              expect(tiles).toEqual(expect.arrayContaining(['bridge', 'butterfly', 'grass']));
              expect(worldSecrets(field, true)).toBe(0);
              expect(worldSecrets(field, false)).toBe(1);
            }
            if (scene === 'forest' || scene === 'castle') expect(worldSecrets(field, true)).toBe(1);
            if (scene === 'winter') expect(worldSecrets(field, true)).toBe(tiles.filter(t => t === 'drift').length);
            if (scene === 'candy') expect(tiles).toEqual(expect.arrayContaining(['spring', 'syrup', 'chocolate']));
            if (scene === 'forest') expect(tiles).toEqual(expect.arrayContaining(['grass', 'firefly', 'hollow']));
            if (scene === 'space') expect(tiles).toContain('asteroid');
            if (scene === 'castle') {
              expect(maze.path.some(p => field.tiles.get(cellKeyOf(p)) === 'key')).toBe(true);
              expect(tiles).toEqual(expect.arrayContaining(['door', 'lever']));
              expect(tiles.filter(t => t === 'passage')).toHaveLength(2);
              expect(field.gates).not.toBeNull();
            }
            if (scene === 'winter') {
              expect(field.ice.length).toBeGreaterThan(0);
              expect(tiles).toContain('drift');
            }
            if (scene === 'forest' || scene === 'space') {
              expect(field.gates).not.toBeNull();
              const [a, b] = field.gates!;
              expect(maze.path.some(p => field.reserved.has(cellKeyOf(p)))).toBe(false);
              expect(tunnelExit(field.gates, a, maze.start)).toBe(b);
              expect(tunnelExit(field.gates, b, b)).toBeNull();
              expect(tunnelExit(field.gates, b, maze.finish)).toBe(a);
            }
          }
        }
      });
    }
  }

  it('мостик ускоряет кота, шоколад и астероиды дают оторваться от пёсика', () => {
    expect(terrainSpeed('bridge', false)).toBeGreaterThan(1);
    for (const tile of ['bridge', 'chocolate', 'asteroid'] as const) {
      expect(terrainSpeed(tile, false)).toBeGreaterThanOrEqual(1);
      expect(terrainSpeed(tile, true)).toBeGreaterThan(0);
      expect(terrainSpeed(tile, true)).toBeLessThan(terrainSpeed(tile, false));
    }
  });

  it('клетка в углу и неподвижный палец у края', () => {
    const p = boardPoint({ x: 288, y: 480 }, { left: 0, top: 0, width: 288, height: 480 }, 10, 6);
    expect(p).toEqual({ x: 6, y: 10 });
    expect(pointControl(null, { x: 0, y: 0 }, p!, 10, false, 6).points).toEqual([{ x: 5.5, y: 9.5 }]);
    expect(stickDirection(0.06, 0.01, null)).toBeNull();
    expect(stickDirection(0.26, 0.25, 'down')).toBe('down');
    expect(stickDirection(-0.4, 0.05, 'up')).toBe('left');
    expect(stickDirection(0, 0, 'left')).toBeNull();
    expect(terrainSpeed('syrup', true)).toBeLessThan(terrainSpeed('syrup', false));
  });

  it('камера смотрит вперёд и мягко останавливается после смены направления', () => {
    let v = 0;
    for (let i = 0; i < 50; i++) v = cameraLead(v, 0.15, 16);
    expect(v).toBeGreaterThan(0.4);
    expect(v).toBeLessThanOrEqual(0.48);
    expect(cameraLead(v, -0.15, 16)).toBeGreaterThan(0);
    for (let i = 0; i < 90; i++) v = cameraLead(v, 0, 16);
    expect(v).toBe(0);
  });
});
