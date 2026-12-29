import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { buildLevel, distField, guidePath, isOpen, neighbor, type Dir } from '../mazeEngine';

describe('Проводник', () => {
  it.each(['easy', 'medium'] as const)('ведёт к каждой букве и звезде без прохода сквозь стены (%s)', difficulty => {
    for (const level of LEVELS) {
      const maze = buildLevel(level.letter, level.word, { difficulty });
      let at = maze.start;
      for (const target of [...maze.letterCells, maze.finish]) {
        const path = guidePath(maze, at, target);
        expect(path[0]).toEqual(at);
        expect(path[path.length - 1]).toEqual(target);
        expect(path.length - 1).toBe(distField(maze, target)[at.y * maze.size + at.x]);
        for (const cell of path.slice(1)) {
          expect((['left', 'right', 'up', 'down'] as Dir[]).some(dir => {
            const to = neighbor(at, dir);
            return isOpen(maze, at, dir) && to.x === cell.x && to.y === cell.y;
          })).toBe(true);
          at = cell;
        }
      }
    }
  });

  it('не заводит в стену, если выхода нет', () => {
    const maze = buildLevel('А', 'Арбуз');
    maze.vw[0]![0] = true;
    maze.hw[0]![0] = true;
    expect(guidePath(maze, maze.start, maze.finish)).toEqual([]);
  });
});
