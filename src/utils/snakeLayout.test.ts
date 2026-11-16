import { computeSnakeLayout } from './snakeLayout';

const baseOptions = {
  padding: 12,
  topBarH: 52,
  bottomGap: 6,
  eventPanelW: 160,
  rightPanelW: 152,
  panelGap: 8,
  minBoardWidth: 160,
  grid: 12,
  minCellSize: 28,
};

const mobileOptions = {
  ...baseOptions,
  grid: 10,
  topBarH: 44,
};

const noPanelsOptions = {
  ...baseOptions,
  eventPanelW: 0,
  rightPanelW: 0,
  panelGap: 0,
};

/** Формула v2 (квадрат): клетка = ⌊min(availW, availH) / grid⌋ */
function cellSizeV2(
  windowWidth: number,
  windowHeight: number,
  opts: typeof baseOptions,
): number {
  const usableW = windowWidth - opts.padding * 2;
  const usableH = windowHeight - opts.topBarH - opts.bottomGap;
  const reserved = opts.eventPanelW + opts.panelGap;
  const minBoard = Math.max(opts.minBoardWidth, opts.minCellSize * opts.grid);
  const hasSideRoom = usableW - reserved >= minBoard + opts.rightPanelW + opts.panelGap;
  const availW = usableW - reserved - (hasSideRoom ? opts.rightPanelW + opts.panelGap : 0);
  return Math.max(1, Math.max(opts.minCellSize, Math.floor(Math.min(availW, usableH) / opts.grid)));
}

describe('computeSnakeLayout v3 (блок 0: поле заполняет контейнер)', () => {
  it('board is exactly cols × rows cells with no remainder', () => {
    const res = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 800,
      windowHeight: 600,
    });
    expect(res.boardW).toBe(res.cols * res.cellSize);
    expect(res.boardH).toBe(res.rows * res.cellSize);
  });

  it('matrix fills the available container (обе оси, остаток < клетки)', () => {
    const res = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 800,
      windowHeight: 600,
    });
    const usableW = 800 - noPanelsOptions.padding * 2;
    const usableH = 600 - noPanelsOptions.topBarH - noPanelsOptions.bottomGap;
    // Контейнер почти заполнен: недобор по каждой оси меньше клетки
    expect(usableW - res.boardW).toBeLessThan(res.cellSize);
    expect(usableH - res.boardH).toBeLessThan(res.cellSize);
  });

  it('landscape: cols >= rows, высота заполняется, кап 1.6 по ширине', () => {
    const res = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 900,
      windowHeight: 400,
    });
    expect(res.cols).toBeGreaterThanOrEqual(res.rows);
    const usableH = 400 - noPanelsOptions.topBarH - noPanelsOptions.bottomGap;
    // Высота добивается без остатка; ширина может быть срезана капом 1.6
    expect(usableH - res.boardH).toBeLessThan(res.cellSize);
    expect(res.boardW / res.boardH).toBeLessThanOrEqual(1.6 + 1e-9);
  });

  it('cellSize_v3 >= cellSize_v2 на сетке экранов (главный тест блока 0)', () => {
    for (const w of [568, 640, 800, 1024, 1280, 1920]) {
      for (const h of [320, 400, 568, 700, 800]) {
        const v3 = computeSnakeLayout({ ...baseOptions, windowWidth: w, windowHeight: h });
        const v2 = cellSizeV2(w, h, baseOptions);
        expect(v3.cellSize).toBeGreaterThanOrEqual(v2);
      }
    }
    for (const w of [320, 400, 568, 800]) {
      for (const h of [240, 320, 568]) {
        const v3 = computeSnakeLayout({ ...mobileOptions, windowWidth: w, windowHeight: h });
        const v2 = cellSizeV2(w, h, mobileOptions);
        expect(v3.cellSize).toBeGreaterThanOrEqual(v2);
      }
    }
  });

  it('aspect ratio of the board is capped at 1.6:1', () => {
    const res = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 1400,
      windowHeight: 400,
    });
    expect(res.boardW / res.boardH).toBeLessThanOrEqual(1.6 + 1e-9);
  });

  it('reserves the event panel width always (wave v2)', () => {
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 500,
      windowHeight: 400,
    });
    expect(res.hasSideRoom).toBe(false);
    const usableW = 500 - mobileOptions.padding * 2;
    const reserved = mobileOptions.eventPanelW + mobileOptions.panelGap;
    expect(res.boardW).toBeLessThanOrEqual(usableW - reserved);
  });

  it('hides side panel only when it does not fit', () => {
    const narrow = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 500,
      windowHeight: 400,
    });
    expect(narrow.hasSideRoom).toBe(false);

    const wide = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 900,
      windowHeight: 400,
    });
    expect(wide.hasSideRoom).toBe(true);
  });

  it('cellSize is a positive integer and cells never overflow on tiny screens', () => {
    for (const w of [320, 400, 568, 800]) {
      for (const h of [240, 320, 568]) {
        const res = computeSnakeLayout({ ...baseOptions, windowWidth: w, windowHeight: h });
        expect(Number.isInteger(res.cellSize)).toBe(true);
        expect(res.cellSize).toBeGreaterThan(0);
        expect(res.cols).toBeGreaterThan(0);
        expect(res.rows).toBeGreaterThan(0);
        expect(res.boardW).toBeLessThanOrEqual(w);
        expect(res.boardH).toBeLessThanOrEqual(h);
      }
    }
  });

  it('reaches minimum cell size on sufficiently large screens', () => {
    const res = computeSnakeLayout({
      ...baseOptions,
      windowWidth: 1000,
      windowHeight: 800,
    });
    expect(res.cellSize).toBeGreaterThanOrEqual(baseOptions.minCellSize);
  });
});
