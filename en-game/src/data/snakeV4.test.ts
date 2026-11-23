import {
  DISCO_COOLDOWN_MS,
  LEVEL_1_STEP_FACTOR,
  WEATHER_CHANCE_BY_LEVEL,
  discoAllowed,
} from './snakeMechanics';

describe('Змейка v4 (волна 4)', () => {
  describe('D: шанс погоды по уровням', () => {
    it('монотонно растёт с уровнем и держится в [0.3, 0.8]', () => {
      const values = [1, 2, 3].map((l) => WEATHER_CHANCE_BY_LEVEL[l as 1 | 2 | 3]);
      expect(values[0]).toBeLessThan(values[1]);
      expect(values[1]).toBeLessThan(values[2]);
      for (const v of values) {
        expect(v).toBeGreaterThanOrEqual(0.3);
        expect(v).toBeLessThanOrEqual(0.8);
      }
    });

    it('на высоких уровнях (2–3) среднее ≥ 0.6, 100 % не даём', () => {
      const high = [2, 3].map((l) => WEATHER_CHANCE_BY_LEVEL[l as 2 | 3]);
      const avg = high.reduce((a, b) => a + b, 0) / high.length;
      expect(avg).toBeGreaterThanOrEqual(0.6);
      expect(Math.max(...high)).toBeLessThan(1);
    });
  });

  describe('E: первый уровень — темп медленнее', () => {
    it('множитель шага первого уровня больше 1 (шаг длиннее = медленнее)', () => {
      expect(LEVEL_1_STEP_FACTOR).toBeGreaterThan(1);
      expect(LEVEL_1_STEP_FACTOR).toBeLessThanOrEqual(1.2);
    });
  });

  describe('C: дискотека — кулдаун 500 мс', () => {
    it('кулдаун зафиксирован и гейт пропускает только после него', () => {
      expect(DISCO_COOLDOWN_MS).toBe(500);
      expect(discoAllowed(1000, 1200)).toBe(false);
      expect(discoAllowed(1000, 1500)).toBe(true);
      expect(discoAllowed(0, 10_000)).toBe(true);
    });
  });
});
