import { BOMB_SPAWN_CHANCE, spawnBomb } from './snakeMechanics';
import type { Point } from '../utils/snakeEngine';

describe('spawnBomb (волна v2, блок E)', () => {
  it('returns null when the roll misses the chance', () => {
    expect(spawnBomb([], { cols: 12, rows: 12 }, () => BOMB_SPAWN_CHANCE)).toBeNull();
    expect(spawnBomb([], { cols: 12, rows: 12 }, () => 0.99)).toBeNull();
  });

  it('returns a cell when the roll hits the chance', () => {
    const pos = spawnBomb([], { cols: 12, rows: 12 }, () => 0);
    expect(pos).not.toBeNull();
  });

  it('never lands on a taken cell (snake, letter, portal, bonus…)', () => {
    // Забираем почти всё поле 5×5 - свободной остаётся {4,4}
    const taken: Point[] = [];
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        if (!(x === 4 && y === 4)) taken.push({ x, y });
      }
    }
    const pos = spawnBomb(taken, { cols: 5, rows: 5 }, () => 0);
    expect(pos).toEqual({ x: 4, y: 4 });
  });

  it('roll chance is fixed at 0.15', () => {
    expect(BOMB_SPAWN_CHANCE).toBe(0.15);
  });

  it('is deterministic for a given rand source', () => {
    let seed = 0;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const a = spawnBomb([], { cols: 12, rows: 12 }, rand);
    seed = 0;
    const b = spawnBomb([], { cols: 12, rows: 12 }, rand);
    expect(a).toEqual(b);
  });
});
