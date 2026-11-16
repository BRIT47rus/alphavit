/**
 * Чистые функции раскладки экрана «Змейка».
 * Вынесены из `snake.tsx`, чтобы можно было покрыть тестами
 * и менять размеры поля/панелей без риска сломать игровую логику.
 */

export type SnakeLayoutOptions = {
  windowWidth: number;
  windowHeight: number;
  padding: number;
  topBarH: number;
  /** Опционален с волны v2: ряд кнопок переехал в шапку, резерва больше нет */
  headerButtonRowH?: number;
  bottomGap: number;
  eventPanelW: number;
  rightPanelW: number;
  panelGap: number;
  minBoardWidth: number;
  maxAspectRatio: number;
  grid: number;
  minCellSize: number;
};

export type SnakeLayoutResult = {
  /** Ширина прямоугольного контейнера поля */
  boardW: number;
  /** Высота прямоугольного контейнера поля */
  boardH: number;
  /** Сторона внутренней квадратной игровой сетки (координаты движка) */
  gridSize: number;
  /** Размер клетки в пикселях */
  cellSize: number;
  /** Хватает ли места для левой панели событий */
  hasEventRoom: boolean;
  /** Хватает ли места для правой панели с джойстиком */
  hasSideRoom: boolean;
};

/**
 * Рассчитывает размеры поля и панелей.
 *
 * - Поле заполняет всё доступное пространство между шапкой и нижним краем.
 * - Стороны поля ограничены `maxAspectRatio` (по умолчанию 1.6),
 *   внутри остаётся квадратная игровая сетка — движок змейки остаётся без изменений.
 * - Боковые панели учитываются в ширине: если места мало, правая прячется,
 *   затем левая.
 */
export function computeSnakeLayout(options: SnakeLayoutOptions): SnakeLayoutResult {
  const {
    windowWidth,
    windowHeight,
    padding,
    topBarH,
    headerButtonRowH = 0,
    bottomGap,
    eventPanelW,
    rightPanelW,
    panelGap,
    minBoardWidth,
    maxAspectRatio,
    grid,
    minCellSize,
  } = options;

  const usableW = Math.max(0, windowWidth - padding * 2);
  const usableH = Math.max(0, windowHeight - topBarH - headerButtonRowH - bottomGap);

  const effectiveMinBoardW = Math.max(minBoardWidth, minCellSize * grid);

  const totalPanelW = eventPanelW + rightPanelW + panelGap * 2;
  const hasSideRoom = usableW >= totalPanelW + effectiveMinBoardW;
  const hasEventRoom = !hasSideRoom && usableW >= eventPanelW + panelGap + effectiveMinBoardW;

  let boardAreaW =
    usableW -
    (hasEventRoom ? eventPanelW + panelGap : 0) -
    (hasSideRoom ? rightPanelW + panelGap : 0);
  boardAreaW = Math.max(effectiveMinBoardW, boardAreaW);
  const boardAreaH = usableH;

  let boardW = boardAreaW;
  let boardH = boardAreaH;

  if (boardH > 0) {
    const aspect = boardW / boardH;
    if (aspect > maxAspectRatio) {
      boardW = Math.floor(boardH * maxAspectRatio);
    } else if (aspect < 1 / maxAspectRatio) {
      boardH = Math.floor(boardW * maxAspectRatio);
    }
  }

  const gridSize = Math.min(boardW, boardH);
  // Размер клетки не может превышать gridSize/grid — иначе сетка вылезет
  // за контейнер. minCellSize используется как мягкий целевой минимум:
  // на достаточных экранах floor(gridSize/grid) само не меньше minCellSize.
  const cellSize = Math.floor(gridSize / grid);

  return {
    boardW,
    boardH,
    gridSize,
    cellSize,
    hasEventRoom,
    hasSideRoom,
  };
}
