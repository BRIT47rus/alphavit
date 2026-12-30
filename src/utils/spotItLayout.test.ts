import { computeGridLayout, SPOT_MIN_CELL, spotAlbumLayout } from './spotItLayout';

describe('альбом в веб-игре', () => {
  it.each([
    [320, 568, 50], [375, 667, 50], [390, 844, 100], [568, 320, 50],
    [667, 375, 50], [812, 375, 50], [768, 1024, 90], [1280, 720, 90], [1920, 1080, 90],
  ])('на экране %i × %i картинки и места для нажатий помещаются до баннера', (width, height, banner) => {
    const available = height - banner - 40;
    for (const n of [6, 8, 10]) {
      const { lengths, w, h, gap, header } = spotAlbumLayout(n, width, available);
      expect(lengths.reduce((sum, size) => sum + size, 0)).toBe(n);
      expect(Math.min(...lengths)).toBeGreaterThan(1);
      expect(Math.min(w, h)).toBeGreaterThanOrEqual(SPOT_MIN_CELL);
      expect(header + lengths.length * (h + gap)).toBeLessThanOrEqual(available);
      expect(Math.max(...lengths) * (w + gap) + gap).toBeLessThanOrEqual(width);
    }
  });
});

/**
 * Сетка «Найди картинку» (`utils/spotItLayout.ts`): ячейки квадратные, влезают
 * в область без горизонтального скролла. Волна 2026-11-17 (блок D): потолок
 * 140 снят - карточки занимают всю доступную площадь, на планшете/вебе крупнее
 * прежнего потолка, ни на одной роли не мельче 140.
 */
describe('computeGridLayout - сетка spot-it', () => {
  it('нет объектов - пустая сетка без NaN', () => {
    const l = computeGridLayout(0, 500, 300, 8);
    expect(l.rows).toBe(0);
    expect(l.cellSize).toBe(SPOT_MIN_CELL);
  });

  it('планшет/десктоп: 10 объектов в 5×2, ячейка 240 (потолок 140 снят)', () => {
    const l = computeGridLayout(10, 1240, 576, 10);
    expect(l).toMatchObject({ cols: 5, rows: 2, cellSize: 240 });
    expect(l.cellSize).toBeGreaterThan(140);
  });

  it('телефон 568×320: 6 объектов в 3×2, ячейка 92 (высота - лимит)', () => {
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

  it('блок D: на планшете/вебе ячейки не мельче прежнего потолка 140', () => {
    // 1440×900 (web) и 1024×768 (планшет): высоты хватает - потолок снят.
    // 844×390 ограничен высотой (там и раньше потолок 140 не работал) -
    // только проверка влезания.
    const cases: [number, number, number][] = [
      [6, 1368, 700],
      [10, 1368, 700],
      [6, 976, 600],
      [10, 976, 600],
    ];
    for (const [count, W, H] of cases) {
      const l = computeGridLayout(count, W, H, 8);
      expect(l.cellSize).toBeGreaterThanOrEqual(140);
    }
  });

  it('слишком маленькая область - конечные значения, без NaN', () => {
    const l = computeGridLayout(6, 10, 10, 8);
    expect(Number.isFinite(l.cellSize)).toBe(true);
    expect(l.cols * l.rows).toBeGreaterThanOrEqual(6);
  });
});
