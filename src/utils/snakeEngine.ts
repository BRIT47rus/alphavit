import { wordsForCategoryFor, type SnakeCategory } from '../data/snakeCategories';
import type { Lang } from '../i18n/language';
import type { GameWord } from '../data/snakeWords';

/**
 * Чистые типы и функции змейки «Собери слово» - вынесены из экрана
 * `src/app/snake.tsx` (4.1/этап 5): координаты, углы, спавн клеток и стен,
 * пул слов раунда. Без состояния, таймингов раунда и звука.
 */

// ─────────────────────────────────────────────────────────
// ТИПЫ
// ─────────────────────────────────────────────────────────

/** Координата в сетке холста: 0..GRID-1 (для объектов: буква, лужи, стены…) */
export type Point = { x: number; y: number };

/**
 * Волна v3 (блок 0): матрица стала прямоугольной (cols × rows) - поле
 * заполняет контейнер целиком, клетки остаются квадратными.
 * `gridMax: number` в функциях ниже заменён на `GridSize`.
 */
export type GridSize = { cols: number; rows: number };

/** Координата в ПИКСЕЛЯХ холста: 0..boardSize (внутренние точки змейки) */
export type PixelPoint = { x: number; y: number };

/** Нормализовать угол в диапазон -PI..PI */
export function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Правка B: вектор «голова → точка касания» в УГОЛ (радианы, 0 = вправо,
 * вниз = +PI/2). Без секторов - полный 360°. null - касание у самой головы.
 */
export function vectorToAngle(dx: number, dy: number, minDist: number): number | null {
  if (Math.hypot(dx, dy) < minDist) return null;
  return Math.atan2(dy, dx);
}

/** Центр клетки в пикселях (объекты живут на сетке, змейка - в пикселях) */
export function cellCenter(c: Point, cell: number): PixelPoint {
  return { x: c.x * cell + cell / 2, y: c.y * cell + cell / 2 };
}

/** Есть ли касание головой (dist < порога) */
export function near(a: PixelPoint, b: PixelPoint, dist: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < dist;
}

/**
 * Кратчайшая дельта через край холста (для rope-follow через wrap):
 * например dx = boardSize - 2 → читается как -2 («перейди край»)
 */
export function wrapDelta(d: number, size: number): number {
  if (d > size / 2) return d - size;
  if (d < -size / 2) return d + size;
  return d;
}

/** Стартовая змейка в пикселях: голова в центре, два сегмента позади (справа→влево, угол 0) */
export function createInitialSnake(board: { w: number; h: number }, cell: number): PixelPoint[] {
  const head = { x: board.w / 2, y: board.h / 2 };
  return [
    head,
    { x: head.x - cell, y: head.y },
    { x: head.x - cell * 2, y: head.y },
  ];
}

/** След за змейкой (2.1): исчезающий кружок на месте ушедшего хвоста */
export type Trail = { id: number; pos: PixelPoint; color: string };

/** Лужицы-замедлители (1.1) + паутины (этап 3): прилипает на 1 с */
export type ObstacleType = 'water' | 'stone' | 'mud' | 'sticky';
export type Obstacle = { id: number; x: number; y: number; type: ObstacleType; moving: boolean };

/** Этап 2 (2.6): вид награды событийного кубика - ТРИ вида: ⭐ / ⚡ / 🎈 */
export type EventCubeKind = 'stars' | 'speed' | 'grow';

/** Этап 3: событийный кубик 🎁 - ребёнок тапает N раз за время жизни → награда */
export type EventCube = {
  id: number;
  x: number; // клетка на холсте
  y: number;
  taps: number; // сколько тапов уже отработано
  tapsNeeded: number;
  kind: EventCubeKind;
};

/** Этап 3: стены - фигуры из 2–5 клеток; голова в клетку стены не проходит,
 *  а отражается по нормали стены (3.4; без смерти, как у всего поля) */
export type WallShape = 'line' | 'l-shape' | 'square' | 'zigzag';

export type Wall = {
  id: number;
  cells: Point[];
};

/**
 * Направление движения (правка B): УГЛАМИ -
 * `angleRef`/`headAngleShared` (радианы, 0 = вправо). Никаких
 * дискретных направлений: полный 360°.
 */

export type GameState = 'playing' | 'won' | 'transitioning' | 'cat-caught';

// ─────────────────────────────────────────────────────────
// СЛОВА
// ─────────────────────────────────────────────────────────
// ⚠️ Список слов вынесен в data/snakeWords.ts (4.1) - его использует также
// экран «Альбом слов». Пути картинок сверены с LETTER_VARIANTS в alphabet.ts.

// ─────────────────────────────────────────────────────────
// УРОВНИ СЛОВ И СКИНЫ (3.1, 3.2)
// ⚠️ WORDS не расширяется - уровни только фильтруют по длине.
// ─────────────────────────────────────────────────────────

export type WordLevel = 1 | 2 | 3;

// 4.3: ключи уровня/скина - в utils/snakeStorage.ts (их пишет и родительская зона)
export type Skin = 'classic' | 'rainbow' | 'fire' | 'ice';

/** Слово будущего раунда: фильтр по уровню и категории, без повтора предыдущего (3.1/4.2) */
export function pickRandomWord(
  exclude: GameWord | undefined,
  maxLen: number,
  category: SnakeCategory,
  lang: Lang = 'ru',
): GameWord {
  const base = wordsForCategoryFor(lang, category);
  const byLen = base.filter((w) => w.word.length <= maxLen);
  // В узкой категории слов нужной длины может не быть (еда - 4+ букв):
  // тогда уровень уступает категории, иначе ребёнок не увидит «свои» слова.
  const source = byLen.length > 0 ? byLen : base;
  let pool = source.filter((w) => w.word !== exclude?.word);
  if (pool.length === 0) pool = source;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

/**
 * Случайная свободная клетка (не входящая в `taken`), 100 попыток - с запасом.
 * Используется для целевой буквы, лужиц (1.1) и кота (1.5).
 * `grid` - границы координат: x ∈ [0, cols), y ∈ [0, rows).
 */
export function randomFreeCell(taken: Point[], grid: GridSize): Point {
  let pos: Point = { x: 0, y: 0 };
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = {
      x: Math.floor(Math.random() * grid.cols),
      y: Math.floor(Math.random() * grid.rows),
    };
    if (!taken.some((t) => t.x === candidate.x && t.y === candidate.y)) {
      pos = candidate;
      break;
    }
  }
  return pos;
}

/**
 * Этап 3: свободная клетка В РАДИУСЕ `radius` (чебышев) от `head` - магнитный
 * след. Смещения заворачиваются через край (wrap), как и ход змейки -
 * по каждой оси со своей границей; 100 попыток, иначе - обычная случайная клетка.
 */
export function randomFreeCellNear(
  head: Point,
  radius: number,
  taken: Point[],
  grid: GridSize,
): Point {
  for (let attempt = 0; attempt < 100; attempt++) {
    const dx = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
    const dy = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
    const candidate = {
      x: (head.x + dx + grid.cols) % grid.cols,
      y: (head.y + dy + grid.rows) % grid.rows,
    };
    if (!taken.some((t) => t.x === candidate.x && t.y === candidate.y)) {
      return candidate;
    }
  }
  return randomFreeCell(taken, grid);
}

/**
 * Этап 3: сгенерировать стену случайной формы (line / l-shape / square /
 * zigzag), чьи клетки свободны (нет в `taken`). Клетки заворачиваются через
 * край холста, как ход змейки. Стена валидна, если набралось ≥ 2 клеток.
 */
export function createWall(grid: GridSize, taken: Point[]): Wall | null {
  const shapes: WallShape[] = ['line', 'l-shape', 'square', 'zigzag'];
  const shape = shapes[Math.floor(Math.random() * shapes.length)]!;

  const start = randomFreeCell(taken, grid);
  const cells: Point[] = [start];
  /** Клетка свободна и ещё не в стене */
  const free = (c: Point): boolean =>
    !taken.some((t) => t.x === c.x && t.y === c.y) &&
    !cells.some((t) => t.x === c.x && t.y === c.y);

  if (shape === 'line') {
    // Линия 2–3 клетки: горизонтальная или вертикальная
    const horizontal = Math.random() < 0.5;
    const len = 2 + Math.floor(Math.random() * 2); // 2..3
    for (let i = 1; i < len; i++) {
      const c = horizontal
        ? { x: (start.x + i) % grid.cols, y: start.y }
        : { x: start.x, y: (start.y + i) % grid.rows };
      if (free(c)) cells.push(c);
    }
  } else if (shape === 'l-shape') {
    // L-образная: сторона + примыкающая клетка
    const dx = Math.random() < 0.5 ? 1 : -1;
    const dy = Math.random() < 0.5 ? 1 : -1;
    const c1 = { x: (start.x + dx + grid.cols) % grid.cols, y: start.y };
    const c2 = { x: start.x, y: (start.y + dy + grid.rows) % grid.rows };
    [c1, c2].forEach((c) => {
      if (free(c)) cells.push(c);
    });
  } else if (shape === 'square') {
    // Квадрат 2×2 (три новых клетки)
    const right = (start.x + 1) % grid.cols;
    const down = (start.y + 1) % grid.rows;
    [
      { x: right, y: start.y },
      { x: start.x, y: down },
      { x: right, y: down },
    ].forEach((c) => {
      if (free(c)) cells.push(c);
    });
  } else {
    // zigzag: излом из 3 клеток
    const dx = Math.random() < 0.5 ? 1 : -1;
    const c1 = { x: (start.x + dx + grid.cols) % grid.cols, y: start.y };
    const c2 = { x: (start.x + dx + grid.cols) % grid.cols, y: (start.y + 1) % grid.rows };
    [c1, c2].forEach((c) => {
      if (free(c)) cells.push(c);
    });
  }

  if (cells.length < 2) return null; // не получилась фигура - стены нет
  return { id: Date.now(), cells };
}

/** Похвала при победе (3.4): случайная фраза без повтора подряд */
export type Praise = { key: string };
/**
 * 3.6: 12 фраз похвалы - ребёнок слышит разную реакцию, а не одну и ту же
 * (случайно, без повтора подряд). 2026-11-03: голос только mp3 - фраза
 * играется файлом из actions/ по ключу (playActionSound); поля text/pitch
 * (TTS-эпоха) удалены - см. P3-8 аудита docs/snake-audit-2026-11-03.md.
 */
export const PRAISE_PHRASES: Praise[] = [
  { key: 'molodec' },
  { key: 'super' },
  { key: 'uhhty' },
  { key: 'zdorovo' },
  { key: 'otlichno' },
  { key: 'votetoda' },
  { key: 'kakzdorovo' },
  { key: 'tuspravilsya' },
  { key: 'zdorovopoluchilos' },
  { key: 'umniza' },
  { key: 'pobeda' },
  { key: 'class' },
];

/** Случайная похвала, не совпадающая с предыдущей (prev - её индекс) */
export function nextPraise(prev: number): { praise: Praise; index: number } {
  let idx = Math.floor(Math.random() * PRAISE_PHRASES.length);
  if (idx === prev) idx = (idx + 1) % PRAISE_PHRASES.length;
  return { praise: PRAISE_PHRASES[idx]!, index: idx };
}
