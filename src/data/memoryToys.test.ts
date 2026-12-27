/// <reference types="jest" />
import { createDeckFor, TOY_POOL } from './memoryPools';
import { ROOM_TOYS } from './roomToys';
import { WORD_AUDIO } from '../utils/letterAudio';

it('pairs twelve distinct room models with recorded Russian words', () => {
  expect(new Set(TOY_POOL.map(item => item.value)).size).toBe(12);
  for (const entry of TOY_POOL) {
    expect(ROOM_TOYS[entry.value]).toBeDefined();
    expect(WORD_AUDIO[entry.word!.toLowerCase()]).toBeDefined();
  }
});

it('deals six distinct matching pairs and leaves the other editions intact', () => {
  const { deck, roundSet } = createDeckFor('ru', 'toys');
  expect(deck).toHaveLength(12);
  expect(roundSet).toHaveLength(6);
  roundSet.forEach(({ value, word }, pairId) => {
    const pair = deck.filter(card => card.value === value);
    expect(pair).toHaveLength(2);
    pair.forEach(card => expect(card).toMatchObject({ kind: 'toys', pairId, word }));
  });
  expect(createDeckFor('ru', 'baby').deck).toHaveLength(6);
  expect(createDeckFor('en', 'toys').deck.every(card => card.kind === 'emoji')).toBe(true);
});
