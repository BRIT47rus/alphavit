/**
 * Чистые функции раскладки экрана «Змейка».
 * Вынесены из `snake.tsx`, чтобы можно было покрыть тестами
 * и менять размеры поля/панелей без риска сломать игровую логику.
 *
 * Волна v2 (2026-11-16): поле — ТОЧНО игровая матрица. Раньше контейнер был
 * прямоугольным (ограничение 1.6:1), а квадратная сетка центрировалась внутри
 * — по краям оставались «мёртвые зоны», куда змейка попасть не могла.
 * Теперь сторона поля = cellSize × grid без остатка: размер клетки считается
 * `Math.floor` вниз, а остаток стороны просто не отрисовывается.
 */

export type SnakeLayoutOptions = {
  windowWidth: number;
  windowHeight: number;
  padding: number;
  topBarH: number;
  bottomGap: number;
  /** Панель событий резервируется всегда (волна v2: панель постоянно видима) */
  eventPanelW: number;
  rightPanelW: number;
  panelGap: number;
  minBoardWidth: number;
  grid: number;
  /** Мягкий целевой минимум клетки: на достаточных экранах floor сам ≥ min */
  minCellSize: number;
};

export type SnakeLayoutResult = {
  /** Сторона игрового поля в пикселях — ровно cellSize × grid, без остатка */
  boardSize: number;
  /** Размер клетки в пикселях (целый, ≥ 1) */
  cellSize: number;
  /** Хватает ли места для правой панели с джойстиком */
  hasSideRoom: boolean;
  /** Панель событий учитывается в раскладке всегда (волна v2) */
  hasEventRoom: true;
};

/**
 * Рассчитывает сторону квадратного поля и панели.
 *
 * - Сначала вычитаем шапку/нижний зазор по вертикали и паддинги по горизонтали.
 * - Панель событий резервируется всегда; правая панель (джойстик) — только
 *   если после неё остаётся не меньше минимального поля.
 * - Сторона поля = min(свободная ширина, свободная высота); клетка — floor
 *   вниз до целого, поле — ровно cellSize × grid (видимая площадь = матрица).
 */
export function computeSnakeLayout(options: SnakeLayoutOptions): SnakeLayoutResult {
  const {
    windowWidth,
    windowHeight,
    padding,
    topBarH,
    bottomGap,
    eventPanelW,
    rightPanelW,
    panelGap,
    minBoardWidth,
    grid,
    minCellSize,
  } = options;

  const usableW = Math.max(0, windowWidth - padding * 2);
  const usableH = Math.max(0, windowHeight - topBarH - bottomGap);

  const effectiveMinBoardW = Math.max(minBoardWidth, minCellSize * grid);

  const eventReserved = eventPanelW + panelGap;
  const hasSideRoom = usableW - eventReserved >= effectiveMinBoardW + rightPanelW + panelGap;

  const availW = Math.max(
    0,
    usableW - eventReserved - (hasSideRoom ? rightPanelW + panelGap : 0),
  );
  const side = Math.min(availW, usableH);

  const cellSize = Math.max(1, Math.floor(side / grid));
  const boardSize = cellSize * grid;

  return {
    boardSize,
    cellSize,
    hasSideRoom,
    hasEventRoom: true,
  };
}
