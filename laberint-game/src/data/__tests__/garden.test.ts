import { describe, expect, it } from '@jest/globals';
import { canCook, FRESH_GARDEN, gardenStep, restoreGarden, type Garden } from '../garden';

describe('Двор и комнаты', () => {
  it('посев, два полива и сбор не требуют ожидания и сохраняются между визитами', () => {
    let g: Garden = FRESH_GARDEN;
    for (let bed = 0; bed < 3; bed++) {
      for (let stage = 1; stage <= 4; stage++) {
        g = gardenStep(g, { kind: 'tend', bed });
        expect(g.beds[bed]).toBe(stage % 4);
        expect(g.veg).toBe(bed + (stage === 4 ? 1 : 0));
        expect(restoreGarden(JSON.parse(JSON.stringify(g)))).toEqual(g);
      }
    }
    expect(FRESH_GARDEN.beds).toEqual([0, 0, 0]);
    expect(gardenStep(g, { kind: 'tend', bed: 6 })).toBe(g);
  });

  it('на кухне проверяет запасы и тратит их только при подаче блюда', () => {
    const catchOne = gardenStep(FRESH_GARDEN, { kind: 'catch' });
    expect(canCook(catchOne, 1)).toBe(true);
    expect(gardenStep(catchOne, { kind: 'recipe', recipe: 2 })).toBe(catchOne);
    const full = { ...catchOne, veg: 1 };
    const pot = gardenStep(full, { kind: 'recipe', recipe: 2 });
    expect(gardenStep(pot, { kind: 'cancel' })).toEqual(full);
    const once = gardenStep(pot, { kind: 'stir' });
    expect(gardenStep(once, { kind: 'serve' })).toBe(once);
    const ready = restoreGarden(gardenStep(once, { kind: 'stir' }));
    expect(ready.pan?.stirred).toBe(2);
    const done = gardenStep(ready, { kind: 'serve' });
    expect(done).toEqual({ ...FRESH_GARDEN, fed: 1 });
    expect(gardenStep(done, { kind: 'serve' })).toBe(done);
  });

  it('переставляет предметы местами и оставляет вторую комнату без изменений', () => {
    const bedroom = gardenStep(FRESH_GARDEN, { kind: 'move', room: 'bedroom', item: 0, slot: 1 });
    const both = gardenStep(bedroom, { kind: 'move', room: 'playroom', item: 2, slot: 0 });
    expect(both.bedroom).toEqual([1, 2, 0]);
    expect(both.playroom).toEqual([2, 5, 0]);
    expect(restoreGarden(both)).toEqual(both);
    expect(gardenStep(both, { kind: 'move', room: 'playroom', item: 2, slot: -1 })).toBe(both);
    expect(gardenStep(both, { kind: 'reset', room: 'playroom' })).toEqual(bedroom);
  });

  it('при переполнении не теряет урожай, очищает испорченные данные по полям', () => {
    const full = restoreGarden({ beds: [3, '4', -1], veg: 99, fish: 99, bedroom: [0, 0, 1], pan: { recipe: 3 } });
    expect(full).toEqual({ ...FRESH_GARDEN, beds: [3, 0, 0], veg: 99, fish: 99 });
    expect(gardenStep(full, { kind: 'catch' })).toBe(full);
    expect(gardenStep(full, { kind: 'tend', bed: 0 })).toBe(full);
    expect(restoreGarden({ pan: { recipe: 2, stirred: 2 } })).toEqual(FRESH_GARDEN);
    expect(restoreGarden(null)).toEqual(FRESH_GARDEN);
  });
});
