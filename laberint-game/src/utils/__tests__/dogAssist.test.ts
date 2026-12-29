import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { buildLevel, cellKeyOf, distField } from '../mazeEngine';
import { canTagCat, dogAssist, pickDiversion, pursueDogTrail } from '../dogBrain';

describe('После встречи с пёсиком', () => {
  it('постепенно добавляет время на отход и ограничивает помощь текущим раундом', () => {
    const initial = dogAssist(0);
    expect(initial.graceMs).toBe(450);
    expect(initial.warning).toBe(1);
    expect(initial.chase).toBe(1);
    for (let catches = 1; catches <= 3; catches++) {
      const current = dogAssist(catches);
      const previous = dogAssist(catches - 1);
      expect(current.warning).toBeGreaterThan(previous.warning);
      expect(current.chase).toBeLessThan(previous.chase);
      expect(current.patrol).toBeLessThan(previous.patrol);
      expect(current.memory).toBeLessThan(previous.memory);
      expect(current.graceMs).toBeGreaterThan(previous.graceMs);
      expect(dogAssist(catches, true).graceMs).toBeGreaterThan(current.graceMs);
    }
    expect(dogAssist(20)).toEqual(dogAssist(3));
    expect(dogAssist(0)).toEqual(initial);
  });

  it('буфер поимки допускает переход в укрытие после сигнала', () => {
    const dog = { x: 0.6, y: 0.5 };
    const cat = { x: 0.8, y: 0.5 };
    expect(canTagCat([], dog, cat, 0.5, 550, false)).toBe(true);
    expect(canTagCat([], dog, cat, 0.5, 550, false, dogAssist(1).graceMs)).toBe(false);
    expect(canTagCat([], dog, cat, 0.5, 440, false, 1)).toBe(false);
  });

  it('в конце видимого следа пёсик обнюхивает место и перестаёт караулить', () => {
    const last = { x: 1.5, y: 2.5 };
    const near = { x: 1.4, y: 2.5 };
    const far = { x: 2.1, y: 2.5 };
    expect(pursueDogTrail(last, 600, null, 25, 4000, near)).toMatchObject({ mode: 'search', target: last });
    expect(pursueDogTrail(last, 1120, null, 35, 4000, near).mode).toBe('rest');
    expect(pursueDogTrail(last, 1120, null, 35, 4000, far).mode).toBe('search');
    expect(pursueDogTrail(last, 360, far, 35, 4000, near).mode).toBe('warn');
    expect(pursueDogTrail(last, 360, far, 35, 4000, far).mode).toBe('track');
  });

  it('кость остаётся достижимой в обеих ориентациях и не отводит пёсика на букву или звезду', () => {
    for (const { letter, word } of LEVELS) {
      for (const screen of [{}, { portrait: true }, { phoneWide: true }]) {
        const board = buildLevel(letter, word, { ...screen, difficulty: 'easy' });
        const reserved = [board.start, board.finish, ...board.letterCells].map(cellKeyOf);
        const cat = board.letterCells[0]!;
        const dog = board.finish;
        const to = pickDiversion(board, dog, cat);
        const index = to.y * board.size + to.x;
        expect(reserved).not.toContain(cellKeyOf(to));
        expect(distField(board, cat)[index]).toBeGreaterThanOrEqual(4);
        const fromDog = distField(board, dog)[index]!;
        expect(Number.isFinite(fromDog)).toBe(true);
        expect(fromDog).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
