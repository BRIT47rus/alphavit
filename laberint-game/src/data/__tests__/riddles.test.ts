import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../levels';
import { RIDDLES, riddleFor } from '../riddles';

describe('загадки слов', () => {
  it('у каждого уровня есть загадка', () => {
    const missing = LEVELS.filter((l) => !riddleFor(l.slug)).map((l) => l.slug);
    expect(missing).toEqual([]);
  });

  it('нет загадок для чужих slug', () => {
    const slugs = new Set(LEVELS.map((l) => l.slug));
    expect(Object.keys(RIDDLES).filter((k) => !slugs.has(k))).toEqual([]);
  });

  it('неизвестное слово - null', () => {
    expect(riddleFor('net-takogo')).toBeNull();
  });
});
