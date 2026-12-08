import { SNOW_COUNT, isSnowSeason, spawnFlakes } from './MenuSnow';

/** Снег - только декабрь и январь. */
describe('menu/MenuSnow - сезон', () => {
  it('декабрь и январь - зима', () => {
    expect(isSnowSeason(11)).toBe(true);
    expect(isSnowSeason(0)).toBe(true);
  });

  it('остальные месяцы - без снега', () => {
    for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      expect(isSnowSeason(m)).toBe(false);
    }
  });
});

/** Хлопья: детерминированы, в пределах экрана, мягкие размеры. */
describe('menu/MenuSnow - хлопья', () => {
  const flakes = spawnFlakes(SNOW_COUNT, 360, 20261208);

  it('создаёт ровно SNOW_COUNT хлопьев и они детерминированы', () => {
    expect(flakes).toHaveLength(SNOW_COUNT);
    expect(spawnFlakes(SNOW_COUNT, 360, 20261208)).toEqual(flakes);
  });

  it('стартуют в пределах ширины экрана', () => {
    for (const f of flakes) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThanOrEqual(360);
    }
  });

  it('размеры видны на светлом небе (6-11 px), падение не быстрее 7 с', () => {
    for (const f of flakes) {
      expect(f.size).toBeGreaterThanOrEqual(6);
      expect(f.size).toBeLessThanOrEqual(11);
      expect(f.fallMs).toBeGreaterThanOrEqual(7000);
    }
  });
});
