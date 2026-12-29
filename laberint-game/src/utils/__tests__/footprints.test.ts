import { describe, expect, test } from '@jest/globals';
import { pawPrints, splashAge, WATER_LINE } from '../footprints';

const pool = { x: 2, y: 1 };
const step = (x: number) => ({ x, y: pool.y + WATER_LINE });

describe('Лужа на полу лабиринта', () => {
  test('даже при быстром шаге через воду след становится мокрым, рядом остаётся сухим', () => {
    const run = [1.5, 3.4].map(step);
    expect(pawPrints(run, [pool])[0]?.wet).toBe(1);
    expect(splashAge(run, pool)).toBe(0);
    const near = run.map(p => ({ ...p, y: p.y - .28 }));
    expect(pawPrints(near, [pool])[0]?.wet).toBe(0);
    expect(splashAge(near, pool)).toBeNull();
    expect(pawPrints(run, [])[0]?.wet).toBe(0);
  });

  test('в воде расходится круг, на выходе появляются следы и постепенно высыхают', () => {
    const points = [1.9, 2.5].map(step);
    expect(pawPrints(points, [pool])).toHaveLength(0);
    expect(splashAge(points, pool)).toBe(0);
    const walking = points.concat([3, 3.4, 3.8, 4.2, 4.6, 5, 5.4].map(step));
    const trail = pawPrints(walking, [pool]);
    expect(trail).toHaveLength(7);
    expect(trail[0]?.wet).toBe(1);
    expect(trail[1]!.wet).toBeLessThan(trail[0]!.wet);
    expect(trail[6]?.wet).toBe(0);
    expect(splashAge(walking, pool)).toBeNull();
    // В облегчённом режиме видим только последние шаги, влажность та же.
    expect(pawPrints(walking, [pool], 6).map(p => p.wet)).toEqual(trail.slice(-6).map(p => p.wet));
  });

  test('переход в другой конец поля не прокладывает след через лужу', () => {
    const points = [.5, 6.5, 6.9].map(step);
    expect(pawPrints(points, [pool])).toHaveLength(1);
    expect(pawPrints(points, [pool])[0]?.wet).toBe(0);
    expect(splashAge(points, pool)).toBeNull();
    expect(pawPrints([], [pool])).toEqual([]);
  });
});
