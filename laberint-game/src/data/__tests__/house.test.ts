import { describe, expect, it } from '@jest/globals';
import { restoreHouse, showTreasure, waitingChest, TREASURES, TOYS } from '../house';
import { STAGES, stageLevels } from '../levels';

const words = (index: number) => stageLevels(index).map(level => level.slug);

describe('Домик котика', () => {
  it('выдаёт сундук за разные слова одного мира, повторные прохождения не помогают', () => {
    const list = words(1);
    const done = new Set([...list.slice(1), ...list.slice(1), ...words(2).slice(1)]);
    const blank = restoreHouse(null, done, 0);
    expect(waitingChest(done, [])).toBeUndefined();
    expect(showTreasure(blank, done, 1)).toBe(blank);
    done.add(list[0]!);
    expect(waitingChest(done, [])?.index).toBe(1);
    const house = showTreasure(blank, done, 1);
    expect(house.display).toBe(1);
    expect(house.opened).toEqual([1]);
    expect(showTreasure(house, done, 1)).toEqual(house);
    expect(waitingChest(done, house.opened)).toBeUndefined();
  });

  it('даёт собрать пять сокровищ и поменять выставленный приз из старого сохранения', () => {
    const done = new Set(STAGES.flatMap(stage => words(stage.index)));
    let house = restoreHouse(null, done, 0);
    for (const stage of STAGES) {
      expect(waitingChest(done, house.opened)).toEqual(stage);
      expect(TREASURES[stage.index]).toBeTruthy();
      house = showTreasure(house, done, stage.index);
    }
    expect(waitingChest(done, house.opened)).toBeUndefined();
    const next = showTreasure(house, done, 0);
    expect(next.opened).toHaveLength(5);
    expect(next.display).toBe(0);
    expect(restoreHouse(JSON.parse(JSON.stringify(next)), done, 0)).toEqual(next);
  });

  it('прячет закрытые призы и неизвестные значения после повреждения сохранения', () => {
    const done = new Set(words(0));
    const old = { wall: 1.5, rug: -1, toy: '0', display: 3, opened: [0, 0, 1, 3, 10, '4'] };
    expect(restoreHouse(old, done, 0)).toEqual({ wall: 0, rug: 0, toy: 0, display: null, opened: [0] });
    expect(restoreHouse(old, new Set(), 0)).toEqual(restoreHouse(null, new Set(), 0));
    expect(restoreHouse({ opened: 'abc' }, done, 0).opened).toEqual([]);
  });

  it('восстанавливает обстановку, проверяя порог открытия каждой игрушки', () => {
    const done = new Set<string>();
    TOYS.forEach(({ secrets }, toy) => {
      const state = { wall: 3, rug: 2, toy, display: null, opened: [] };
      expect(restoreHouse(state, done, secrets)).toEqual(state);
      expect(restoreHouse(state, done, secrets - 1).toy).toBe(0);
    });
  });
});
