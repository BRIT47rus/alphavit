/// <reference types="jest" />
import { hitSlopFor } from './responsive';

/**
 * Тап-зоны ячеек «Буквоши»: цель — 44 px, но расширенные зоны соседей не
 * должны перекрываться, иначе касание у края буквы открывает соседнюю.
 */
describe('hitSlopFor', () => {
  it('добирает до 44, когда зазор это позволяет', () => {
    expect(hitSlopFor(40, 10)).toBe(2); // (44 − 40) / 2
    expect(hitSlopFor(36, 10)).toBe(4);
  });

  it('на тесном экране упирается в половину зазора, а не в 44', () => {
    // 568×320: ячейка ~30, зазор 2 → выгоднее не перекрывать соседа
    expect(hitSlopFor(30, 2)).toBe(1);
    expect(hitSlopFor(26, 2)).toBe(1);
    // тот же размер ячейки, но с широким зазором — расширяемся сильнее
    expect(hitSlopFor(30, 10)).toBe(5);
  });

  it('крупной ячейке расширение не нужно', () => {
    expect(hitSlopFor(44, 10)).toBe(0);
    expect(hitSlopFor(60, 10)).toBe(0);
  });

  it('нулевой зазор и дробные значения не дают перекрытия', () => {
    expect(hitSlopFor(20, 0)).toBe(0);
    expect(hitSlopFor(20, 3.45)).toBe(1);
    expect(hitSlopFor(20, 1)).toBe(0);
  });

  it('инвариант: 2·hitSlop ≤ gap при любых размерах', () => {
    const gaps = [0, 1, 2, 3, 3.45, 6, 10, 16];
    const sizes = [12, 18, 26, 30, 40, 43, 44, 60, 150];
    for (const gap of gaps) {
      for (const size of sizes) {
        const slop = hitSlopFor(size, gap);
        expect(slop).toBeGreaterThanOrEqual(0);
        expect(slop * 2).toBeLessThanOrEqual(gap);
      }
    }
  });

  it('целевой размер можно переопределить', () => {
    expect(hitSlopFor(30, 10, 52)).toBe(5); // нужен 11, зазор даёт 5
    expect(hitSlopFor(40, 20, 60)).toBe(10);
  });
});
