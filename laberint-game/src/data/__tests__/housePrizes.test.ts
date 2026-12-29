import { describe, expect, it } from '@jest/globals';
import { EPISODES, readProgress, WORLDS } from '../expedition';
import { LEVELS } from '../levels';
import { restoreHouse } from '../house';
import { availableSelection, JOURNEY_SIZE, journeyPrizes, PANORAMAS, prizeHint } from '../housePrizes';

const words = LEVELS.map(level => level.slug);
const adventures = EPISODES.map(episode => episode.id);
const progress = (n: number) => journeyPrizes(new Set(words.slice(0, n)), adventures.slice(0, Math.max(0, n - words.length)));

describe('Домик. Призы за два путешествия', () => {
  it('принимает только разные известные уровни из двух историй', () => {
    const saved = readProgress(JSON.stringify({ won: [1, 2, 1, 31, 0, '5'], badges: ['rescue-3', 'mini-4'] }));
    const found = journeyPrizes(new Set(['a', 'b', 'a', 'unknown']), [...saved.won, 1, -8]);
    expect(found.classic).toBe(2);
    expect(found.total).toBe(4);
    expect(found.guests[0]?.count).toBe(2);
    expect(found.panoramas.filter(item => item.count >= item.need)).toHaveLength(1);
    expect(JOURNEY_SIZE).toBe(60);
  });

  it('открывает помощника только за шесть уровней его мира в любом порядке', () => {
    for (const [index, world] of WORLDS.entries()) {
      const ids = EPISODES.filter(e => e.world === index).map(e => e.id).reverse();
      const missing = journeyPrizes(new Set(words), ids.slice(1));
      expect(missing.next).toMatchObject({ kind: 'guest', index, count: 5, need: 6, episode: ids[0] });
      expect(prizeHint(missing.next!)).toContain(world.short);
      expect(availableSelection({ guest: index }, missing)).toEqual({});
      const all = journeyPrizes(new Set(), ids);
      expect(all.guests.filter(item => item.count === item.need)).toEqual([all.guests[index]]);
      expect(availableSelection({ guest: index }, all)).toEqual({ guest: index });
    }
  });

  it('показывает ближайшую награду, считает каждый порог и все 60 уровней', () => {
    const start = progress(0);
    expect(prizeHint(start.next!)).toBe('Весна · ещё 1 уровень');
    expect(start.panoramas[0]?.episode).toBeUndefined();
    expect(progress(37).panoramas[4]?.episode).toBe(8);
    for (const [index, panorama] of PANORAMAS.entries()) {
      const selection = { panorama: index };
      expect(availableSelection(selection, progress(panorama.need - 1))).toEqual({});
      expect(availableSelection(selection, progress(panorama.need))).toEqual(selection);
    }
    const full = progress(60);
    expect(full.next).toBeUndefined();
    expect(full.guests.concat(full.panoramas).every(p => p.count >= p.need)).toBe(true);
  });

  it('оставляет мебель и старые призы при частичном восстановлении прогресса', () => {
    const classic = new Set(words);
    const old = { wall: 1, rug: 2, toy: 3, display: 0, opened: [0], furniture: 1 };
    const saved = { ...old, guest: 0, panorama: 4 };
    const room = restoreHouse(JSON.parse(JSON.stringify(saved)), classic, 6);
    expect(availableSelection(room, progress(60))).toEqual(saved);
    expect(availableSelection(room, progress(36))).toEqual({ ...old, guest: 0 });
    expect(availableSelection(room, progress(30))).toEqual(old);
    expect(restoreHouse({ ...old, guest: -1, panorama: '3' }, classic, 6)).toEqual(old);
    expect(room).toEqual(saved);
  });
});
