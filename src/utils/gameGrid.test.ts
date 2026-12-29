import { pickColumns, isEvenRows, MOBILE_MAX_COLS, phoneGameTile } from './gameGrid';

// Площадь сетки игр, восстановлена из замера «до» (2026-11-16): 844×390 → плитки
// 162×98 при 4 колонках и 2 рядах ⇒ ~684×216; 568×320 → плитка 116 в один ряд ⇒
// ~540×126 (остальное - шапка); десктоп - приблизительно.
const PHONE_WIDE = { w: 684, h: 216, margin: 4 };
const PHONE_LOW = { w: 540, h: 126, margin: 3 };
const DESKTOP = { w: 1200, h: 452, margin: 4 };

describe('Лента веб-игр на телефоне после вычета шапки и баннера', () => {
  const margin = 6;
  it.each([
    [304, 401, 3],
    [359, 501, 3],
    [374, 678, 4],
  ])('портрет %d×%d вмещает %d целых карточки', (w, h, count) => {
    const tile = phoneGameTile({ w, h }, false, margin);
    expect((tile.h + margin * 2) * count).toBeCloseTo(h);
    expect(tile.w + margin * 2).toBeLessThanOrEqual(w);
    expect(tile.h).toBeGreaterThanOrEqual(120);
  });

  it.each([
    [552, 250, 2],
    [651, 305, 2],
    [828, 320, 3],
  ])('ландшафт %d×%d заполняют %d игры', (w, h, count) => {
    const tile = phoneGameTile({ w, h }, true, margin);
    expect((tile.w + margin * 2) * count).toBeCloseTo(w);
    expect(tile.h + margin * 2).toBe(h);
  });
});

describe('pickColumns (сетка игр категории)', () => {
  it('5 игр на телефоне 844×390 → 3+2 (не 4+1)', () => {
    const p = pickColumns(5, PHONE_WIDE.w, PHONE_WIDE.h, { margin: PHONE_WIDE.margin, isMobile: true });
    expect(p?.cols).toBe(3);
    expect(p?.fits).toBe(true);
  });

  it('6 игр на телефоне 844×390 → 3+3 (не 5+1)', () => {
    const p = pickColumns(6, PHONE_WIDE.w, PHONE_WIDE.h, { margin: PHONE_WIDE.margin, isMobile: true });
    expect(p?.cols).toBe(3);
  });

  it('3 игры на телефоне → одна строка из 3', () => {
    const p = pickColumns(3, PHONE_WIDE.w, PHONE_WIDE.h, { margin: PHONE_WIDE.margin, isMobile: true });
    expect(p?.cols).toBe(3);
  });

  it('4 игры на телефоне 844×390 → 2+2 (потолок 3 отсекает 4 в ряд, 3+1 - сирота)', () => {
    const p = pickColumns(4, PHONE_WIDE.w, PHONE_WIDE.h, { margin: PHONE_WIDE.margin, isMobile: true });
    expect(p?.cols).toBe(2);
    expect(isEvenRows(4, p!.cols)).toBe(true);
  });

  it('узкий телефон 568×320: потолок не даёт минимумов → 5 в ряд (как было), лента не нужна', () => {
    const p = pickColumns(5, PHONE_LOW.w, PHONE_LOW.h, { margin: PHONE_LOW.margin, isMobile: true });
    expect(p?.fits).toBe(true);
    expect(p?.cols).toBe(5);
  });

  it('десктоп: 4 игры → не 3+1 (сирота) - ровный вариант (2+2 или 4 в ряд)', () => {
    const p = pickColumns(4, DESKTOP.w, DESKTOP.h, { margin: DESKTOP.margin, isMobile: false });
    expect(p?.cols).not.toBe(3);
    expect(isEvenRows(4, p!.cols)).toBe(true);
  });

  it('десктоп: 5 игр → 3+2 (без изменений, потолка нет)', () => {
    const p = pickColumns(5, DESKTOP.w, DESKTOP.h, { margin: DESKTOP.margin, isMobile: false });
    expect(p?.cols).toBe(3);
  });

  it('никогда не выбирает сироту, если есть ровный вариант того же числа колонок', () => {
    for (const count of [3, 4, 5, 6, 7, 8]) {
      for (const isMobile of [true, false]) {
        for (const area of [PHONE_WIDE, PHONE_LOW, DESKTOP]) {
          const p = pickColumns(count, area.w, area.h, { margin: area.margin, isMobile });
          expect(p).not.toBeNull();
          if (!p) continue;
          const passes = (cols: number) => {
            const rows = Math.ceil(count / cols);
            const bw = (area.w - cols * area.margin * 2 - 4) / cols;
            const bh = (area.h - rows * area.margin * 2 - 4) / rows;
            return bw >= 64 && bh >= 56;
          };
          const alternatives = Array.from({ length: count }, (_, i) => i + 1).filter(
            (c) => (!isMobile || c <= MOBILE_MAX_COLS) && isEvenRows(count, c) && passes(c),
          );
          if (alternatives.length && p.fits) {
            expect(isEvenRows(count, p.cols)).toBe(true);
          }
        }
      }
    }
  });

  it('потолок колонок на телефоне соблюдается, когда есть проходящий вариант', () => {
    for (const count of [4, 5, 6]) {
      const p = pickColumns(count, PHONE_WIDE.w, PHONE_WIDE.h, { margin: PHONE_WIDE.margin, isMobile: true });
      expect(p?.cols).toBeLessThanOrEqual(MOBILE_MAX_COLS);
    }
  });

  it('пустая или нулевая площадь → null', () => {
    expect(pickColumns(0, 500, 300, { margin: 4, isMobile: true })).toBeNull();
    expect(pickColumns(5, 0, 300, { margin: 4, isMobile: true })).toBeNull();
    expect(pickColumns(5, 500, 0, { margin: 4, isMobile: true })).toBeNull();
  });

  it('isEvenRows: 3+2 ровно, 2+2+1 и 3+1 - нет', () => {
    expect(isEvenRows(5, 3)).toBe(true);
    expect(isEvenRows(5, 2)).toBe(false);
    expect(isEvenRows(4, 3)).toBe(false);
    expect(isEvenRows(6, 3)).toBe(true);
    expect(isEvenRows(6, 4)).toBe(false);
  });
});
