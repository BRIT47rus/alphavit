/**
 * Чистые функции раскладки экрана «Змейка».
 * Вынесены из `snake.tsx`, чтобы можно было покрыть тестами
 * и менять размеры поля/панелей без риска сломать игровую логику.
 *
 * Волна v2 (2026-11-16): поле - ТОЧНО игровая матрица, без «мёртвых зон».
 * Волна v3 (блок 0): матрица стала ПРЯМОУГОЛЬНОЙ (cols × rows) и заполняет
 * доступный контейнер целиком - клетка берётся по короткой стороне (та же
 * формула, что в v1/v2, поэтому cellSize не уменьшается), а столбцы/строки
 * добивают контейнер по каждой оси. Клетки остаются квадратными,
 * соотношение сторон поля ограничено 1.6:1.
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
  /** Референсное число строк: клетка = max(minCellSize, ⌊min(доступных сторон)/grid⌋) */
  grid: number;
  /** Мягкий целевой минимум клетки */
  minCellSize: number;
};

export type SnakeLayoutResult = {
  /** Размер клетки (квадратной, целый, ≥ 1) */
  cellSize: number;
  /** Столбцов в матрице */
  cols: number;
  /** Строк в матрице */
  rows: number;
  /** Ширина поля в пикселях = cols × cellSize (без остатка) */
  boardW: number;
  /** Высота поля в пикселях = rows × cellSize (без остатка) */
  boardH: number;
  /** Хватает ли места для правой панели с джойстиком */
  hasSideRoom: boolean;
};

/**
 * Рассчитывает клетку и прямоугольную матрицу.
 *
 * - Сначала вычитаем шапку/нижний зазор по вертикали и паддинги по горизонтали.
 * - Панель событий резервируется всегда; правая панель (джойстик) - только
 *   если после неё остаётся не меньше минимального поля.
 * - Клетка: max(minCellSize, ⌊min(availW, availH) / grid⌋) - НЕ мельче,
 *   чем в v1/v2 (та же формула по короткой стороне).
 * - Столбцы/строки добивают контейнер: cols = ⌊availW / cell⌋,
 *   rows = ⌊availH / cell⌋; поле = cols × cell × rows × cell без остатка.
 * - Соотношение сторон поля ограничено 1.6:1 (кап по каждой оси).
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
  const availH = usableH;

  // Клетка - по короткой стороне (формула v1/v2): не мельче, чем раньше.
  const refSide = Math.min(availW, availH);
  const cellSize = Math.max(1, Math.max(minCellSize, Math.floor(refSide / grid)));

  // Столбцы/строки добивают контейнер (остаток оси < клетки - не клетками).
  let cols = Math.max(1, Math.floor(availW / cellSize));
  let rows = Math.max(1, Math.floor(availH / cellSize));

  // Соотношение сторон поля ≤ 1.6:1 - клетки остаются квадратными.
  if (cols > Math.floor(rows * 1.6)) cols = Math.max(1, Math.floor(rows * 1.6));
  if (rows > Math.floor(cols * 1.6)) rows = Math.max(1, Math.floor(cols * 1.6));

  return {
    cellSize,
    cols,
    rows,
    boardW: cols * cellSize,
    boardH: rows * cellSize,
    hasSideRoom,
  };
}
