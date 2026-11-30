import { particleAt, particleLife, spawnBurst, spawnRain, starPathD, smoothTrailD } from './particles';

/** Взрыв: частицы разлетаются веером, гравитация тянет вниз, жизнь конечна. */
describe('skia/particles - spawnBurst', () => {
  const spec = spawnBurst({ count: 12, x: 100, y: 200, seed: 42, colorCount: 5 });

  it('создаёт ровно count частиц и они детерминированы', () => {
    expect(spec).toHaveLength(12);
    const again = spawnBurst({ count: 12, x: 100, y: 200, seed: 42, colorCount: 5 });
    expect(again).toEqual(spec);
  });

  it('стартуют из точки (x, y)', () => {
    for (const p of spec) {
      expect(p.x0).toBe(100);
      expect(p.y0).toBe(200);
    }
  });

  it('в момент t=0 все на месте старта (до истечения delay)', () => {
    for (const p of spec) {
      const at = particleAt(p, 0);
      expect(at.x).toBeCloseTo(100);
      expect(at.y).toBeCloseTo(200);
      expect(at.rotation).toBeCloseTo(0);
    }
  });

  it('скорость не превышает speedMax по модулю (без upBias)', () => {
    const fast = spawnBurst({ count: 40, x: 0, y: 0, seed: 7, speedMax: 300, colorCount: 3 });
    for (const p of fast) {
      const v = Math.hypot(p.vx, p.vy + 0); // upBias = 0
      expect(v).toBeLessThanOrEqual(300 + 1e-9);
      expect(v).toBeGreaterThan(0);
    }
  });

  it('гравитация: к концу жизни частица ниже, чем без неё', () => {
    const p = spec[0];
    const t = p.delay + p.life / 2;
    const withG = particleAt(p, t).y;
    const noG = p.y0 + p.vy * (t - p.delay);
    expect(withG).toBeGreaterThan(noG);
  });

  it('жизнь гасится от 0 до 1 и не превышает 1', () => {
    const p = spec[3];
    expect(particleLife(p, 0)).toBe(0);
    expect(particleLife(p, p.delay)).toBe(0);
    expect(particleLife(p, p.delay + p.life * 0.5)).toBeCloseTo(0.5, 5);
    expect(particleLife(p, p.delay + p.life * 3)).toBe(1);
  });

  it('цветовой индекс в границах палитры', () => {
    for (const p of spec) {
      expect(p.colorIndex).toBeGreaterThanOrEqual(0);
      expect(p.colorIndex).toBeLessThan(5);
    }
  });
});

/** Дождь конфетти: сверху вниз, с дрейфом и вращением. */
describe('skia/particles - spawnRain', () => {
  const W = 800;
  const H = 600;
  const spec = spawnRain({ count: 30, width: W, height: H, seed: 5, colorCount: 6 });

  it('стартуют выше верхней кромки', () => {
    for (const p of spec) expect(p.y0).toBeLessThanOrEqual(0);
  });

  it('за время жизни долетают до низа экрана', () => {
    for (const p of spec) {
      const end = particleAt(p, p.delay + p.life);
      expect(end.y).toBeGreaterThanOrEqual(H);
    }
  });

  it('x в пределах экрана', () => {
    for (const p of spec) {
      expect(p.x0).toBeGreaterThanOrEqual(0);
      expect(p.x0).toBeLessThanOrEqual(W);
    }
  });
});

/** Звезда и росчерк - геометрия путей. */
describe('skia/particles - пути', () => {
  it('starPathD: 5 вершин (10 точек) и замкнут', () => {
    const d = starPathD(10);
    expect(d.startsWith('M ')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    // 10 пар координат + замыкание
    expect(d.match(/,/g)).toHaveLength(10 - 1 + 1); // 10 точек, 9 разделителей внутри L-цепочки... как минимум замкнута
  });

  it('smoothTrailD: пустой и одиночный росчерк', () => {
    expect(smoothTrailD([])).toBe('');
    expect(smoothTrailD([{ x: 5, y: 6 }])).toBe('M 5.0 6.0');
  });

  it('smoothTrailD: квадратичные сегменты по средним точкам', () => {
    const d = smoothTrailD([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 10 },
    ]);
    expect(d).toBe('M 0.0 0.0 Q 10.0 0.0 15.0 5.0 L 20.0 10.0');
  });
});
