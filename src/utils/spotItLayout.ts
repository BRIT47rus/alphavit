export type SpotGridLayout = {
  cols: number;
  rows: number;
  /** Сторона квадратной ячейки, px. */
  cellSize: number;
  gap: number;
};

/** Не меньше 44 px тап-зоны + поля (AGENTS: крупные тапы для 2–7 лет). */
export const SPOT_MIN_CELL = 56;
/** Потолок: крупнее прежних 110, но не «арбуз» на планшете. */
export const SPOT_MAX_CELL = 140;

/**
 * Подбор сетки для квадратных карточек: перебираем число колонок, для каждой
 * считаем сторону квадрата, который влезает в доступную область.
 * Предпочтение: крупнее (с учётом потолка), затем меньше пустых мест в
 * последнем ряду, затем крупнее без потолка. Если ни один вариант не влезает
 * в минимум, берём самый крупный — экран не должен скроллиться по горизонтали.
 */
export function computeGridLayout(
  count: number,
  availableW: number,
  availableH: number,
  gap: number,
): SpotGridLayout {
  if (count <= 0) return { cols: 1, rows: 0, cellSize: SPOT_MIN_CELL, gap };

  let best: (SpotGridLayout & { fits: boolean; raw: number; empty: number }) | null = null;

  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const cellW = (availableW - (cols - 1) * gap) / cols;
    const cellH = (availableH - rows * gap) / rows;
    const raw = Math.floor(Math.min(cellW, cellH));
    if (raw <= 0) continue;

    const fits = raw >= SPOT_MIN_CELL;
    const cellSize = fits ? Math.min(raw, SPOT_MAX_CELL) : raw;
    const candidate = { cols, rows, cellSize, gap, fits, raw, empty: rows * cols - count };

    if (!best || isBetter(candidate, best)) best = candidate;
  }

  if (!best) return { cols: count, rows: 1, cellSize: SPOT_MIN_CELL, gap };
  const { cols, rows, cellSize } = best;
  return { cols, rows, cellSize, gap };
}

function isBetter(
  a: { fits: boolean; cellSize: number; empty: number; raw: number },
  b: { fits: boolean; cellSize: number; empty: number; raw: number },
): boolean {
  if (a.fits !== b.fits) return a.fits;
  if (a.cellSize !== b.cellSize) return a.cellSize > b.cellSize;
  if (a.empty !== b.empty) return a.empty < b.empty;
  return a.raw > b.raw;
}
