import { describe, expect, test } from '@jest/globals';
import { BAY_STARS, CROSSINGS, GEM_KEY, readBayStars } from '../../data/islands';
import { availablePowers, echoCell, hearJump, powers, type Cast } from '../roundPower';
import { buildLevel, gridWidth } from '../mazeEngine';

describe('Способности котёнка', () => {
  test('без собаки все доступные умения полезны, с собакой есть четыре силы', () => {
    expect(availablePowers(false)).toEqual(['magnet', 'wings']);
    expect(availablePowers(true)).toEqual(['magnet', 'cloak', 'clock', 'echo']);
  });
  test('двойник идёт по следам и исчезает в конце действия', () => {
    const track = [{ x: 1, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 0 }];
    const cast: Cast = { id: 'echo', left: powers.echo.ms, track };
    expect(echoCell(cast)).toEqual(track[0]);
    expect(echoCell({ ...cast, left: powers.echo.ms - 560 })).toEqual(track[1]);
    expect(echoCell({ ...cast, left: 10 })).toEqual(track[2]);
    expect(echoCell({ ...cast, left: 0 })).toBeNull();
    expect(echoCell({ ...cast, id: 'magnet' })).toBeNull();
  });
  test('прыжок в траву не будит пёсика', () => {
    const cat = {x: 2, y: 1};
    const dog = {x: 0, y: 0};
    expect(hearJump(cat, dog, 2, false)).toBe(false);
    expect(hearJump(cat, dog, 3.6, false)).toBe(true);
    expect(hearJump(cat, dog, 3.6, true)).toBe(false);
  });
});

describe('Тайная бухта', () => {
  test('у каждой переправы своя проходимая сетка обратного пути', () => {
    for (const { letter, word } of CROSSINGS) {
      for (const difficulty of ['easy', 'medium'] as const) {
        for (const view of [{}, { portrait: true }, { phoneWide: true }]) {
          const opts = { difficulty, ...view, secret: true };
          const route = buildLevel(letter, word, opts);
          const ordinary = buildLevel(letter, word, { ...opts, secret: false });
          expect(route).toEqual(buildLevel(letter, word, opts));
          expect(route.start).toEqual({ x: gridWidth(route) - 1, y: route.size - 1 });
          expect(route.finish).toEqual({ x: 0, y: 0 });
          expect([route.vw, route.hw]).not.toEqual([ordinary.vw, ordinary.hw]);
          const slots = route.letterCells.map(c => route.path.indexOf(c));
          expect(new Set(slots).size).toBe(word.length);
          expect(slots).toEqual([...slots].sort((a, b) => a - b));
          expect(Math.min(...slots)).toBeGreaterThan(0);
          expect(Math.max(...slots)).toBeLessThan(route.path.length - 1);
        }
      }
    }
  });
  test('звёзды хранятся отдельно, недопустимые оценки исключены', () => {
    expect(String(BAY_STARS)).not.toBe(GEM_KEY);
    expect(readBayStars('[0,1,3,4,50,5]')).toEqual([0,1,3,4,0]);
    expect(readBayStars('{')).toEqual([0,0,0,0,0]);
  });
});
