import { GRID_SIZE } from '../../utils/match3Grid';

/** height уже без рекламного слота. Обработчики жестов и доска используют один шаг сетки. */
export function matchLayout(width: number, height: number) {
  const stacked = width < 478 || height > width * 1.1;
  const small = width < 720 || height < 470;
  const gap = small ? 8 : 18;
  const bar = small ? 58 : 78;
  const rim = small ? 4 : 6;
  const trayCell = stacked
    ? Math.max(44, Math.min(76, Math.floor((width - 48) / 6)))
    : Math.max(44, Math.min(88, Math.floor((height - bar - 108) / 2), Math.floor(width * .089)));
  const trayWidth = stacked ? trayCell * 6 + 38 : trayCell * 3 + 32;
  const status = small ? 46 : 62;
  const availableW = width - (stacked ? 16 : trayWidth + gap + 24);
  const availableH = height - bar - gap * 2 - (stacked ? trayCell + 18 + status + gap * 2 : 0);
  const cell = Math.max(44, Math.floor(Math.min(652, availableW - 2 * rim, availableH - 2 * rim) / GRID_SIZE));
  const board = cell * GRID_SIZE + 2 * rim;
  const contentWidth = stacked ? Math.max(board, trayWidth) : trayWidth + gap + board;
  return { stacked, small, bar, rim, gap, status, trayCell, trayWidth, cell, board, contentWidth };
}
export type MatchLayout = ReturnType<typeof matchLayout>;
