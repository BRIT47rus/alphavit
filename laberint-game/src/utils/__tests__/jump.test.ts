import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { buildLevel, CAT_BODY_RADIUS, hitsWalls, isOpen, jumpOptions, wallSegments } from '../mazeEngine';

describe('Выбор клетки прыжка', () => {
  it('позволяет перепрыгнуть стенку и исключает выход за край', () => {
    const grid = buildLevel('А', 'Арбуз');
    const choices = jumpOptions(grid, grid.start);
    expect(choices).toHaveLength(2);
    expect(choices).toContainEqual({ dir: 'right', to: { x: 1, y: 0 } });
    expect(choices).toContainEqual({ dir: 'down', to: { x: 0, y: 1 } });
    expect(choices.some(({ dir }) => !isOpen(grid, grid.start, dir))).toBe(true);
  });

  for (const difficulty of ['easy', 'medium'] as const) {
    it('все прыжки заканчиваются в свободном центре соседней клетки, ' + difficulty, () => {
      for (const { letter, word } of LEVELS) {
        const grid = buildLevel(letter, word, { difficulty });
        const walls = wallSegments(grid);
        const size = grid.size;
        let count = 0;
        for (let x = 0; x < size; x++) {
          for (let y = 0; y < size; y++) {
            for (const { to } of jumpOptions(grid, { x, y })) {
              if (Math.abs(to.x - x) + Math.abs(to.y - y) !== 1 ||
                  to.x < 0 || to.y < 0 || to.x >= size || to.y >= size ||
                  hitsWalls(walls, to.x + 0.5, to.y + 0.5, CAT_BODY_RADIUS)) {
                throw new Error(word + ' ' + JSON.stringify({ x, y, to }));
              }
              count++;
            }
          }
        }
        expect(count).toBe(4 * size * (size - 1));
      }
    });
  }
});
