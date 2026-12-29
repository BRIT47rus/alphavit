import { describe, expect, it } from '@jest/globals';
import { LEVELS, stageTheme } from '../../data/levels';
import { buildLevel, cellKeyOf as key, guidePath, wallSegments, type MazeLevel } from '../mazeEngine';
import { passageGuide, prepareMechanism } from '../mazeMechanism';
import { worldField } from '../worldPlay';

describe('Механизмы на поле', () => {
  for (const difficulty of ['easy', 'medium'] as const) {
    it(`Одна дополнительная дорожка, неизменные буквы и подсказки без порталов — ${difficulty}`, () => {
      for (const level of LEVELS) {
        const world = level.stage === 0 ? 'meadow' : stageTheme(level.stage);
        for (const layout of [{}, { portrait: true }, { phoneWide: true }]) {
          const maze = buildLevel(level.letter, level.word, { ...layout, difficulty });
          const field = worldField(maze, world, level.number);
          const before = wallSegments(maze);
          const { mechanism, terrain } = prepareMechanism(maze, field, world);
          if (!mechanism) throw new Error(`Нет прохода на уровне ${level.number}`);
          const { from, to, trigger, opened } = mechanism;
          expect(wallSegments(maze)).toEqual(before);
          expect(wallSegments(opened)).toHaveLength(before.length - 1);
          expect(guidePath(maze, from, to).length).toBeGreaterThan(2);
          expect(guidePath(opened, from, to)).toEqual([from, to]);
          expect(opened.letterCells).toBe(maze.letterCells);
          expect(terrain.tiles).toBe(field.tiles);
          expect(terrain.reserved.has(key(trigger))).toBe(true);
          if (world === 'castle') expect(field.tiles.get(key(trigger))).toBe('key');
          else expect(field.reserved.has(key(trigger))).toBe(false);

          const goals = [maze.start, ...maze.letterCells, maze.finish];
          const portals = new Set(field.gates?.map(key));
          for (const [i, goal] of goals.slice(1).entries()) {
            const start = goals[i]!;
            const route = passageGuide(opened, start, goal, field.gates);
            expect(route[route.length - 1]).toEqual(goal);
            expect(route.some(c => portals.has(key(c)))).toBe(false);
            expect(route.length).toBeLessThanOrEqual(passageGuide(maze, start, goal, field.gates).length);
          }
        }
      }
    });
  }

  it('Обратный зимний маршрут на узком поле оставляет лёд на месте', () => {
    const maze = buildLevel('А', 'АРБУЗ', { secret: true, portrait: true });
    const terrain = worldField(maze, 'winter', 1);
    const plan = prepareMechanism(maze, terrain, 'winter');
    expect(plan.mechanism?.kind).toBe('winter');
    expect(plan.terrain.ice).toBe(terrain.ice);
    expect(terrain.reserved.has(key(plan.mechanism!.trigger))).toBe(false);
    expect(plan.mechanism?.opened.start).toEqual(maze.start);
  });

  it('Без перемычек пустое поле не ломается', () => {
    const maze: MazeLevel = {
      start: { x: 0, y: 0 }, finish: { x: 1, y: 1 }, size: 2,
      letterCells: [], path: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
      vw: [[false], [false]], hw: [[false, false]],
    };
    const field = worldField(maze, 'forest', 1);
    expect(prepareMechanism(maze, field, 'forest')).toEqual({ mechanism: null, terrain: field });
  });
});
