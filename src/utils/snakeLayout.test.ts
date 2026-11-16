import { computeSnakeLayout } from './snakeLayout';

const baseOptions = {
  padding: 12,
  topBarH: 52,
  headerButtonRowH: 44,
  bottomGap: 6,
  eventPanelW: 160,
  rightPanelW: 152,
  panelGap: 8,
  minBoardWidth: 160,
  maxAspectRatio: 1.6,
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
  it('returns square board when area is square', () => {
    // 524x602 -> usable 500x500, no panels -> square board
    const res = computeSnakeLayout({
      ...noPanelsOptions,
      windowWidth: 524,
      windowHeight: 602,
    });
    expect(res.boardW).toBe(res.boardH);
    expect(res.gridSize).toBe(res.boardW);
    expect(res.cellSize).toBeGreaterThanOrEqual(28);
  });

  it('caps wide landscape aspect ratio and centers square grid', () => {
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 800,
      windowHeight: 400,
    });
    expect(res.boardW / res.boardH).toBeLessThanOrEqual(1.6);
    expect(res.boardW).toBeGreaterThan(res.boardH);
    expect(res.gridSize).toBe(res.boardH);
    expect(res.cellSize).toBeGreaterThanOrEqual(28);
  });

  it('does not cap aspect ratio within 1.6:1', () => {
    const res = computeSnakeLayout({
      ...baseOptions,
      windowWidth: 1000,
      windowHeight: 700,
    });
    expect(res.boardW / res.boardH).toBeLessThanOrEqual(1.6);
    expect(res.boardW).toBeGreaterThan(res.boardH);
  });

  it('hides side panel on narrow screens', () => {
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 500,
      windowHeight: 400,
    });
    expect(res.hasSideRoom).toBe(false);
    expect(res.hasEventRoom).toBe(true);
  });

  it('hides both panels when screen is too narrow', () => {
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 400,
      windowHeight: 400,
    });
    expect(res.hasSideRoom).toBe(false);
    expect(res.hasEventRoom).toBe(false);
    expect(res.boardW).toBeGreaterThanOrEqual(baseOptions.minBoardWidth);
  });

  it('reaches minimum cell size on sufficiently large screens', () => {
    const res = computeSnakeLayout({
      ...baseOptions,
      windowWidth: 900,
      windowHeight: 700,
    });
    expect(res.cellSize).toBeGreaterThanOrEqual(28);
  });

  it('does not overflow container when screen is too small', () => {
    const res = computeSnakeLayout({
      ...mobileOptions,
      windowWidth: 320,
      windowHeight: 240,
    });
    expect(res.cellSize * mobileOptions.grid).toBeLessThanOrEqual(res.gridSize);
    expect(res.cellSize).toBeGreaterThan(0);
  });

  it('cellSize is an integer', () => {
    const res = computeSnakeLayout({
      ...baseOptions,
      windowWidth: 1000,
      windowHeight: 700,
    });
    expect(Number.isInteger(res.cellSize)).toBe(true);
  });
});
