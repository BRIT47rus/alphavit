export type SpotGridLayout = {
  cols: number;
  rows: number;
  /** Сторона квадратной ячейки, px. */
  cellSize: number;
  gap: number;
};

/** Не меньше 44 px тап-зоны + поля (AGENTS: крупные тапы для 2–7 лет). */
export const SPOT_MIN_CELL = 56;

/** Веб-альбом. В height уже не входит место под баннер и защитный зазор. */
export function spotAlbumLayout(count: number, width: number, height: number) {
  const stacked = width < 510 && height >= 350;
  const tight = height < 360 || width < 610;
  const gap = tight ? 10 : Math.min(24, Math.round(Math.min(width, height) * 0.027));
  const header = stacked ? 116 : tight ? 66 : height < 510 ? 78 : 100;
  const spaceW = width - 2 * gap;
  const spaceH = height - header - gap * 1.65;
  // На маленьком горизонтальном экране один ряд может дать более
  // крупные картинки, чем два. Чуть широкие карточки тоже допустимы.
  let best = { cols: 1, rows: count, w: 0, h: 0, score: -Infinity };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const cellW = (spaceW - (cols - 1) * gap) / cols;
    const cellH = (spaceH - (rows - 1) * gap) / rows;
    const w = Math.floor(Math.min(cellW, cellH * 1.36, 370));
    const h = Math.floor(Math.min(cellH, cellW * 1.23, 330));
    const score = Math.min(w, h) + 0.23 * Math.max(w, h) - (cols * rows - count) * 2;
    if (score > best.score) best = { cols, rows, w, h, score };
  }
  const { rows, w, h } = best;
  // Раскладываем симметрично, чтобы десятая карточка не оставалась одна.
  const lengths = Array.from({ length: rows }, (_, i) =>
    Math.round(((i + 1) * count) / rows) - Math.round((i * count) / rows));
  return { lengths, w, h, header, gap, tight, stacked };
}

/**
 * Подбор сетки для квадратных карточек: перебираем число колонок, для каждой
 * считаем сторону квадрата, который влезает в доступную область.
 * Предпочтение: крупнее, затем меньше пустых мест в последнем ряду,
 * затем крупнее «как есть» (если минимум не влезает - экран не должен
 * скроллиться по горизонтали).
 *
 * Волна 2026-11-17 (блок D): прежний потолок SPOT_MAX_CELL = 140 снят -
 * карточки занимают всю доступную площадь игрового поля (между шапкой и
 * нижним краем), без «пустых полос»; на планшете/вебе клетки стали крупнее
 * и ни на одной роли не мельче прежнего потолка (перебор всегда даёт
 * максимум cellSize).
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
    const candidate = { cols, rows, cellSize: raw, gap, fits, raw, empty: rows * cols - count };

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
