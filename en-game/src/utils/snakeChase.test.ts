import {
  cellOfPx,
  distancePx,
  segmentBlocked,
  stepAway,
  stepToward,
  wrapPx,
} from './snakeChase';

const B = { w: 400, h: 300 };

describe('snakeChase - движение помощников в пикселях (волна v4, B)', () => {
  it('stepToward: шаг фиксированной длины под диагональю (не только по осям)', () => {
    const p = stepToward({ x: 100, y: 100 }, { x: 200, y: 200 }, 10, B);
    expect(Math.hypot(p.x - 100, p.y - 100)).toBeCloseTo(10, 6);
    expect(p.x).toBeGreaterThan(100);
    expect(p.y).toBeGreaterThan(100);
  });

  it('stepToward: любое направление - 360°, а не 4 стороны', () => {
    const angles = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const target = { x: 200 + Math.cos(rad) * 50, y: 150 + Math.sin(rad) * 50 };
      const p = stepToward({ x: 200, y: 150 }, target, 5, B);
      return Math.atan2(p.y - 150, p.x - 200);
    });
    // 8 разных направлений - не сводятся к осям
    const off = angles.filter((a) => Math.abs(Math.sin(2 * a)) > 0.3);
    expect(off.length).toBeGreaterThan(0);
  });

  it('stepToward: у цели встаёт на неё, не перелетая', () => {
    const p = stepToward({ x: 100, y: 100 }, { x: 103, y: 104 }, 10, B);
    expect(p.x).toBeCloseTo(103, 6);
    expect(p.y).toBeCloseTo(104, 6);
  });

  it('stepToward: кратчайший путь через край поля', () => {
    // от x=395 до x=5 короче через край (dx=+10), а не через всё поле
    const p = stepToward({ x: 395, y: 150 }, { x: 5, y: 150 }, 4, B);
    expect(p.x).toBeCloseTo(399, 6); // шагнул вправо через край
  });

  it('stepAway: убегает от угрозы под углом, длина шага сохраняется', () => {
    const p = stepAway({ x: 200, y: 150 }, { x: 190, y: 140 }, 6, B);
    expect(Math.hypot(p.x - 200, p.y - 150)).toBeCloseTo(6, 6);
    expect(p.x).toBeGreaterThan(200);
    expect(p.y).toBeGreaterThan(150);
  });

  it('wrapPx: точки заворачиваются внутрь поля', () => {
    expect(wrapPx({ x: -10, y: 310 }, B)).toEqual({ x: 390, y: 10 });
  });

  it('distancePx учитывает край', () => {
    expect(distancePx({ x: 395, y: 0 }, { x: 5, y: 0 }, B)).toBeCloseTo(10, 6);
  });

  it('segmentBlocked: отрезок через занятую клетку - блок, мимо - нет', () => {
    const blocked = new Set(['2,2']);
    expect(segmentBlocked({ x: 10, y: 70 }, { x: 110, y: 70 }, 30, blocked)).toBe(true);
    expect(segmentBlocked({ x: 10, y: 10 }, { x: 40, y: 10 }, 30, blocked)).toBe(false);
  });

  it('cellOfPx: пиксель → клетка', () => {
    expect(cellOfPx({ x: 65, y: 31 }, 30)).toEqual({ x: 2, y: 1 });
  });
});
