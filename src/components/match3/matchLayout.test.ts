import { matchLayout } from './matchLayout';

it.each([
  [320, 568, 90], [568, 320, 0], [375, 667, 90], [667, 375, 0],
  [390, 844, 140], [844, 390, 0], [768, 1024, 130], [1280, 720, 0],
  [320, 568, 0], [1920, 1080, 0],
])('поле, панель и цели помещаются в %i × %i при резерве %i', (width, height, reserve) => {
  const h = height - reserve;
  const { cell, trayCell, gap, bar, status, stacked, board, contentWidth } = matchLayout(width, h);
  expect(cell).toBeGreaterThanOrEqual(44);
  expect(trayCell).toBeGreaterThanOrEqual(44);
  expect(contentWidth).toBeLessThanOrEqual(width - 8);
  const column = stacked ? status + gap * 2 + trayCell + 18 + board
    : Math.max(board, status + gap + 2 * trayCell + 64 + (h > 525 && trayCell >= 61 ? 90 : 0));
  expect(bar + column).toBeLessThanOrEqual(h);
});
