import { describe, expect, test } from '@jest/globals';
import { createPawTrail, pawPrints, PRINT_LIFE_MS, splashAge, WATER_LINE } from '../footprints';

const pool = { x: 2, y: 1 };
const step = (x: number) => ({ x, y: pool.y + WATER_LINE });

test('после остановки волны затихают, лапки бледнеют, на паузе след сохраняется', () => {
  const history = createPawTrail();
  const from = step(2.5), to = step(3.1);
  let updates = 0;
  const unsubscribe = history.subscribe(() => updates++);
  history.tick(16, from, to);
  const fresh = history.snapshot();
  expect(splashAge(fresh.points, pool, fresh.now)).toBe(0);
  history.tick(0, to, to);
  expect(history.snapshot()).toBe(fresh);
  history.tick(1500, to, to);
  const faded = history.snapshot();
  expect(splashAge(faded.points, pool, faded.now)).toBeNull();
  expect(pawPrints(faded.points, [pool], 6, faded.now)[0]!.depth).toBeLessThan(1);
  unsubscribe();
  history.tick(PRINT_LIFE_MS - 1500, to, to);
  expect(history.snapshot().points).toHaveLength(0);
  expect(updates).toBe(2);
  history.tick(16, to, step(3.6));
  expect(pawPrints(history.snapshot().points, [pool])[0]!.wet).toBe(0);
  history.reset();
  expect(history.snapshot()).toEqual({ points: [], now: 0 });
});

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
