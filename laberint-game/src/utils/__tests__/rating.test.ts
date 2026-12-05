// Глобалы джеста - явным импортом (@jest/globals), как в mazeEngine.test.ts.
import { describe, expect, test } from '@jest/globals';
import { ratingStars } from '../rating';

describe('ratingStars — рейтинг уровня ★1–3', () => {
  test('3★: без поимок и без подсказки пути', () => {
    expect(ratingStars(0, false)).toBe(3);
  });

  test('2★: подсказка пути обнуляет третью звезду', () => {
    expect(ratingStars(0, true)).toBe(2);
  });

  test('2★: одна поимка — вторая звезда (с подсказкой или без)', () => {
    expect(ratingStars(1, false)).toBe(2);
    expect(ratingStars(1, true)).toBe(2);
  });

  test('1★: две и более поимок', () => {
    expect(ratingStars(2, false)).toBe(1);
    expect(ratingStars(5, true)).toBe(1);
  });

  test('отрицательный счётчик не роняет оценку ниже 3★', () => {
    expect(ratingStars(-1, false)).toBe(3);
  });
});
