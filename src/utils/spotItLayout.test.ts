import { computeGridLayout, SPOT_MAX_CELL, SPOT_MIN_CELL } from './spotItLayout';

/**
 * Сетка «Найди картинку» (`utils/spotItLayout.ts`): ячейки квадратные, влезают
 * в область без горизонтального скролла, крупнее прежнего потолка 110 px,
 * но не больше SPOT_MAX_CELL.
 */
describe('computeGridLayout — сетка spot-it', () => {
  it('нет объектов — пустая сетка без NaN', () => {
    const l = computeGridLayout(0, 500, 300, 8);
    expect(l.rows).toBe(0);
    expect(l.cellSize).toBe(SPOT_MIN_CELL);
  });

  it('планшет/десктоп: 10 объектов в 5×2 и потолок ячейки 140', () => {
    const l = computeGridLayout(10, 1240, 576, 10);
    expect(l).toMatchObject({ cols: 5, rows: 2, cellSize: SPOT_MAX_CELL });
  });

  it('телефон 568×320: 6 объектов в 3×2, ячейка 92 (высота — лимит)', () => {
    const l = computeGridLayout(6, 544, 196, 6);
    expect(l).toMatchObject({ cols: 3, rows: 2, cellSize: 92 });
  });

  it('не вылезает за область ни по ширине, ни по высоте', () => {
    const cases: [number, number, number, number][] = [
      [6, 544, 196, 6],
      [10, 544, 196, 6],
      [6, 1240, 576, 10],
      [10, 1240, 576, 10],
      [10, 1880, 940, 10],
    ];
    for (const [count, W, H, gap] of cases) {
      const l = computeGridLayout(count, W, H, gap);
      expect(l.cols * l.cellSize + (l.cols - 1) * gap).toBeLessThanOrEqual(W);
      expect(l.rows * l.cellSize + l.rows * gap).toBeLessThanOrEqual(H);
      expect(l.cols * l.rows).toBeGreaterThanOrEqual(count);
    }
  });

  it('слишком маленькая область — конечные значения, без NaN', () => {
    const l = computeGridLayout(6, 10, 10, 8);
    expect(Number.isFinite(l.cellSize)).toBe(true);
    expect(l.cols * l.rows).toBeGreaterThanOrEqual(6);
  });
});
