import { describe, expect, it } from '@jest/globals';
import { SECRET_WORDS, SECRETS_PER_WORD, secretWordsUnlocked } from '../secretWords';

describe('секретные слова', () => {
  it('3 секретика открывают одно слово', () => {
    expect(SECRETS_PER_WORD).toBe(3);
    expect(secretWordsUnlocked(0)).toBe(0);
    expect(secretWordsUnlocked(2)).toBe(0);
    expect(secretWordsUnlocked(3)).toBe(1);
    expect(secretWordsUnlocked(5)).toBe(1);
    expect(secretWordsUnlocked(6)).toBe(2);
  });

  it('больше всех слов - не больше списка', () => {
    expect(secretWordsUnlocked(999)).toBe(SECRET_WORDS.length);
  });

  it('некорректный счётчик не открывает слов', () => {
    expect(secretWordsUnlocked(-5)).toBe(0);
    expect(secretWordsUnlocked(Number.NaN)).toBe(0);
  });
});
