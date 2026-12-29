import { describe, expect, it } from '@jest/globals';
import { CRITTERS, CRITTER_HINTS, hedgehogBlocks, nextEnemy } from '../critters';

const empty = new Set<number>();

describe('Зверята в экспедиции', () => {
  it('мышонок спешит к пузырьку, но не ступает на котика', () => {
    const walls = new Set([1, 2]);
    expect(nextEnemy(0, 5, 5, walls, 4, 0, 1, false, 3)).toBe(5);
    expect(nextEnemy(0, 5, 5, walls, 5, 0, 1, false, 3)).toBe(0);
    expect(nextEnemy(0, 5, 5, walls, 4, 0, 3, false, 3)).toBe(0);
  });

  it('фенёк затаивается за поворотом, делает один бросок и отходит', () => {
    const corner = new Set([1, 5]);
    expect(nextEnemy(1, 5, 5, corner, 9, 6, 1, false)).toBe(6);
    expect(nextEnemy(1, 5, 5, corner, 9, 6, 2, false)).toBe(6);
    expect(nextEnemy(1, 5, 5, corner, 9, 6, 3, false)).toBe(7);
    expect(nextEnemy(1, 5, 5, corner, 9, 6, 3, true)).toBe(6);
    expect(nextEnemy(1, 5, 5, corner, 9, 7, 4, false)).not.toBe(8);
  });

  it('ёжик не может перекрывать тесную дорожку два хода подряд', () => {
    for (let turn = 0; turn < 12; turn++) {
      if (!hedgehogBlocks(turn)) continue;
      expect(hedgehogBlocks(turn + 1)).toBe(false);
      expect(nextEnemy(2, 5, 1, empty, 1, 2, turn, false)).toBe(2);
      expect(nextEnemy(2, 5, 1, empty, 1, 2, turn + 1, false)).toBe(3);
    }
  });

  it('когда котёнок спрятался, патруль не узнаёт его координаты', () => {
    for (const world of [1, 2, 4]) {
      for (let turn = 0; turn < 8; turn++) {
        expect(nextEnemy(world, 5, 5, empty, 1, 12, turn, true))
          .toBe(nextEnemy(world, 5, 5, empty, 20, 12, turn, true));
      }
    }
  });

  it('щенок показывает первый шаг вокруг стен и освобождает букву', () => {
    const walls = new Set([1, 6, 11]);
    expect(nextEnemy(3, 5, 5, walls, 0, 4, 0, false, 3)).toBe(5);
    expect(nextEnemy(3, 5, 5, walls, 5, 4, 0, true, 3)).toBe(10);
    expect(nextEnemy(3, 5, 5, walls, 2, 3, 1, false, 3)).not.toBe(3);
  });

  it('сова может перелететь стенку, даёт один ход на отход и не охотится на спрятавшегося кота', () => {
    const walls = new Set([1]);
    expect(nextEnemy(4, 5, 1, walls, 3, 0, 0, false)).toBe(2);
    expect(nextEnemy(4, 5, 1, walls, 3, 2, 1, false)).toBe(2);
    expect(nextEnemy(4, 5, 1, walls, 3, 2, 2, true)).toBe(2);
    expect(nextEnemy(4, 5, 1, walls, 3, 2, 2, false)).toBe(3);
    expect(nextEnemy(4, 5, 1, walls, 2, 0, 0, false)).toBe(0);
  });

  it('на краю нет перехода в соседнюю строку, застрявший зверёк не ломает раунд', () => {
    expect(CRITTERS).toHaveLength(CRITTER_HINTS.length);
    const walls = new Set([2, 3, 9]);
    for (const world of CRITTERS.keys()) {
      for (let turn = 0; turn < 12; turn++) {
        expect(nextEnemy(world, 5, 3, walls, 5, 4, turn, false)).toBe(4);
        expect(nextEnemy(world, 5, 3, walls, 5, -1, turn, false)).toBe(-1);
      }
    }
  });
});
