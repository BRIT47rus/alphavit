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

describe('computeSnakeLayout', () => {
  it('board is exactly cellSize × grid with no remainder', () => {
    const res = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 800,
      windowHeight: 600,
    });
    expect(res.boardSize).toBe(res.cellSize * noPanelsOptions.grid);
  });

  it('board fits inside the available area on both axes', () => {
    const res = computeSnakeLayout({
      ...baseOptions,
      windowWidth: 1000,
      windowHeight: 700,
    });
    const usableW = 1000 - baseOptions.padding * 2;
    const usableH = 700 - baseOptions.topBarH - baseOptions.bottomGap;
    expect(res.boardSize).toBeLessThanOrEqual(Math.min(usableW, usableH));
  });

  it('limited by height in landscape and by width in portrait', () => {
    const wide = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 900,
      windowHeight: 500,
    });
    const tall = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 500,
      windowHeight: 900,
    });
    expect(wide.boardSize).toBeLessThanOrEqual(500 - noPanelsOptions.topBarH - noPanelsOptions.bottomGap);
    expect(tall.boardSize).toBeLessThanOrEqual(500 - noPanelsOptions.padding * 2);
  });

  it('reserves the event panel width always (wave v2)', () => {
    // Узкий экран: правая панель не влезает, но панель событий всё равно
    // учитывается в раскладке — она постоянно видима.
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 500,
      windowHeight: 400,
    });
    expect(res.hasEventRoom).toBe(true);
    expect(res.hasSideRoom).toBe(false);
    const usableW = 500 - mobileOptions.padding * 2;
    const reserved = mobileOptions.eventPanelW + mobileOptions.panelGap;
    expect(res.boardSize).toBeLessThanOrEqual(usableW - reserved);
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

  it('cellSize is a positive integer on any screen', () => {
    for (const w of [320, 400, 568, 800, 1280, 1920]) {
      for (const h of [240, 320, 568, 700, 1024]) {
        const res = computeSnakeLayout({ ...baseOptions, windowWidth: w, windowHeight: h });
        expect(Number.isInteger(res.cellSize)).toBe(true);
        expect(res.cellSize).toBeGreaterThan(0);
        expect(res.boardSize).toBe(res.cellSize * baseOptions.grid);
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

  it('cell never exceeds the available side on tiny screens', () => {
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 320,
      windowHeight: 240,
    });
    const usableH = 240 - mobileOptions.topBarH - mobileOptions.bottomGap;
    expect(res.boardSize).toBeLessThanOrEqual(usableH);
  });
});
