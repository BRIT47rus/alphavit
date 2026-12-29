// ─────────────────────────────────────────────────────────
// Движок лабиринтов «Лабиринты Буквоша».
//
// ГЕНЕРАЦИЯ - точный порт `buildMaze` из витрины
// (showcase/scripts/pechat-pages.mjs, печатные листы /pechat/labirinty/):
// recursive backtracker + «расплетение» ~12 % стен + BFS-путь
// (0,0)→(w-1,h-1). Сид - hashCode(`${буква}-${слово}`), mulberry32.
//
// ПОЧЕМУ ПОРТ, А НЕ СВОЯ ГЕНЕРАЦИЯ: лабиринт уровня в игре совпадает с
// печатным листом той же буквы один в один - ребёнок может пройти на
// сайте уровень «А» и взять тот же лабиринт карандашом (и наоборот).
// Тест `mazeEngine.test.ts` фиксирует совпадение по «золотому» SVG
// листа «А - Арбуз».
//
// Все решения в портe (порядок соседей в стеке, порядок шагов BFS, порог
// расплетения) сохранены как в оригинале - иначе сид даст другой лабиринт.
// ─────────────────────────────────────────────────────────

/** Клетка сетки: x - столбец, y - строка, начало координат - левый верх. */
export type Cell = { x: number; y: number };

/** Ключ клетки для Set/Map. */
export function cellKeyOf(c: Cell): string {
  return `${c.x},${c.y}`;
}

/** Направление хода. */
export type Dir = 'up' | 'down' | 'left' | 'right';

/**
 * Сетка лабиринта.
 * `vw[y][x]` - стена СПРАВА от клетки (x,y); x: 0..size-2.
 * `hw[y][x]` - стена СНИЗУ от клетки (x,y); y: 0..size-2.
 */
export type MazeGrid = {
  /** Число столбцов, если поле уже квадрата. size — число строк и шаг индекса BFS. */
  columns?: number;
  size: number;
  vw: boolean[][];
  hw: boolean[][];
};

/** Собранный уровень: сетка + буквы на верной дорожке. */
export const gridWidth = (grid: MazeGrid) => grid.columns ?? grid.size;

export type MazeDifficulty = 'easy' | 'medium';

export type MazeLevel = MazeGrid & {
  /** Клетка старта - левый верх (тут ждёт котёнок). */
  start: Cell;
  /** Клетка финиша - правый низ (звезда). */
  finish: Cell;
  /** Клетки букв слова ПО ПОРЯДКУ символов (word[i] стоит в letterCells[i]). */
  letterCells: Cell[];
  /** Кратчайший путь старт→финиш (по нему расставлены буквы). */
  path: Cell[];
};

// ─── Детерминированный ГПСЧ (как в витрине) ──────────────

const hashCode = (s: string): number => {
  let h = 0;
  for (const ch of s) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return h;
};

/** mulberry32: сид живёт в замыкании и шагает на каждый вызов (как в оригинале). */
const mulberry32 = (seed: number): (() => number) => {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ─── Генерация (порт buildMaze из pechat-pages.mjs) ──────

type RawMaze = { vw: boolean[][]; hw: boolean[][]; path: Cell[] };

function buildMaze(w: number, h: number, rnd: () => number, removalRate = 0.12): RawMaze {
  /* vw[y][x] - стена справа от клетки (x,y); hw[y][x] - стена снизу от (x,y) */
  const vw = Array.from({ length: h }, () => Array<boolean>(w - 1).fill(true));
  const hw = Array.from({ length: h - 1 }, () => Array<boolean>(w).fill(true));
  const vis = Array.from({ length: h }, () => Array<boolean>(w).fill(false));
  const stack: Cell[] = [{ x: 0, y: 0 }];
  vis[0][0] = true;
  while (stack.length) {
    const top = stack[stack.length - 1]!;
    const { x, y } = top;
    const nb: { nx: number; ny: number; type: 'vw' | 'hw'; wy: number; wx: number }[] = [];
    // Порядок соседей - как в оригинале: налево, направо, вверх, вниз.
    if (x > 0 && !vis[y][x - 1]) nb.push({ nx: x - 1, ny: y, type: 'vw', wy: y, wx: x - 1 });
    if (x < w - 1 && !vis[y][x + 1]) nb.push({ nx: x + 1, ny: y, type: 'vw', wy: y, wx: x });
    if (y > 0 && !vis[y - 1][x]) nb.push({ nx: x, ny: y - 1, type: 'hw', wy: y - 1, wx: x });
    if (y < h - 1 && !vis[y + 1][x]) nb.push({ nx: x, ny: y + 1, type: 'hw', wy: y, wx: x });
    if (!nb.length) {
      stack.pop();
      continue;
    }
    const pick = nb[Math.floor(rnd() * nb.length)]!;
    (pick.type === 'vw' ? vw : hw)[pick.wy]![pick.wx] = false;
    vis[pick.ny]![pick.nx] = true;
    stack.push({ x: pick.nx, y: pick.ny });
  }
  /* «Расплетение»: убираем часть стен — на лёгком больше проходов. */
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w - 1; x++) if (vw[y]![x] && rnd() < removalRate) vw[y]![x] = false;
  }
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w; x++) if (hw[y]![x] && rnd() < removalRate) hw[y]![x] = false;
  }
  /* Кратчайший путь (0,0) → (w-1,h-1) по открытым стенам */
  const prev = new Map<string, Cell | null>();
  const queue: Cell[] = [{ x: 0, y: 0 }];
  const seen = new Set(['0,0']);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.x === w - 1 && cur.y === h - 1) break;
    const steps: (Cell | null)[] = [
      cur.x > 0 && !vw[cur.y]![cur.x - 1] ? { x: cur.x - 1, y: cur.y } : null,
      cur.x < w - 1 && !vw[cur.y]![cur.x] ? { x: cur.x + 1, y: cur.y } : null,
      cur.y > 0 && !hw[cur.y - 1]![cur.x] ? { x: cur.x, y: cur.y - 1 } : null,
      cur.y < h - 1 && !hw[cur.y]![cur.x] ? { x: cur.x, y: cur.y + 1 } : null,
    ];
    for (const to of steps) {
      if (!to) continue;
      const key = `${to.x},${to.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      prev.set(key, cur);
      queue.push(to);
    }
  }
  const path: Cell[] = [];
  let cur: Cell | null = { x: w - 1, y: h - 1 };
  while (cur) {
    path.push(cur);
    cur = prev.get(`${cur.x},${cur.y}`) ?? null;
  }
  path.reverse();
  return { vw, hw, path };
}

// ─── Публичная сборка уровня ─────────────────────────────

/** Сторона сетки по длине слова - как у печатных листов (3→8, 5→10, иначе 12). */
export function mazeSizeForWord(word: string, difficulty: MazeDifficulty = 'medium'): number {
  const n = word.length;
  if (difficulty === 'easy') {
    // На лёгком поле крупнее и заметнее: меньше клеток, меньше коридоров.
    if (n <= 4) return 5;
    if (n <= 6) return 6;
    return 7;
  }
  return n <= 3 ? 8 : n <= 5 ? 10 : 12;
}

// На небольшом экране часть пути скрыта за камерой. Цена ошибки —
// число шагов из самой дальней боковой клетки обратно к верному пути.
// Запускаем одну волну от всех его клеток сразу.
export function longestReturn(grid: MazeGrid, path: Cell[]): number {
  const distance = new Int16Array(grid.size * grid.size).fill(-1);
  const queue = [...path];
  for (const c of path) distance[c.y * grid.size + c.x] = 0;
  let far = 0;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i]!;
    for (const dir of ['left', 'up', 'right', 'down'] as const) {
      if (!isOpen(grid, c, dir)) continue;
      const n = neighbor(c, dir);
      const idx = n.y * grid.size + n.x;
      if (distance[idx] !== -1) continue;
      far = distance[c.y * grid.size + c.x]! + 1;
      distance[idx] = far;
      queue.push(n);
    }
  }
  return far;
}

/**
 * Уровень для буквы+слова. Сид тот же, что у печатного листа, - лабиринт
 * совпадает с листом на bukwosha.ru/pechat/labirinty/bukva-{slug}/.
 */
export function buildLevel(
  letter: string,
  word: string,
  options?: { difficulty?: MazeDifficulty; portrait?: boolean; phoneWide?: boolean; secret?: boolean },
): MazeLevel {
  const difficulty = options?.difficulty ?? 'medium';
  const size = mazeSizeForWord(word, difficulty);
  // Формат фиксируется до конца раунда. Узкий лабиринт прокручивается
  // преимущественно по вертикали. У печатной версии прежний сид и сетка.
  const columns = options?.portrait
    ? difficulty === 'easy' ? Math.min(5, size - 1) : size === 12 ? 7 : 6
    : size;
  const seed = hashCode(`${letter}-${word}${options?.secret ? '-bay' : ''}`);
  const rate = difficulty === 'easy' ? 0.34 : 0.12;
  let board = buildMaze(columns, size, mulberry32(seed), rate);
  // Длинная змейка может удвоить путь у соседних коротких слов.
  // В телефонном формате пробуем ещё несколько воспроизводимых вариантов.
  if (options?.portrait) {
    const limit = difficulty === 'easy' ? 13 : 30;
    for (let i = 1; i <= 8 && board.path.length - 1 > limit; i++) {
      const candidate = buildMaze(columns, size, mulberry32(seed + 997 * i), rate);
      if (candidate.path.length < board.path.length) board = candidate;
    }
  }
  if (options?.phoneWide && !options.portrait) {
    // Квадратная сетка для старта телефона в альбомной ориентации.
    // Десктоп и печатная версия по-прежнему строятся с исходным сидом.
    const easy = difficulty === 'easy';
    const penalty = (b: RawMaze) => {
      const grid = { size, vw: b.vw, hw: b.hw };
      const detour = longestReturn(grid, b.path);
      const forks = b.path.filter(c => (['left', 'up', 'right', 'down'] as const)
        .filter(d => isOpen(grid, c, d)).length >= 3).length;
      return 4 * Math.max(0, b.path.length - 1 - (easy ? 14 : 30))
        + 2 * Math.max(0, detour - (easy ? 7 : 14)) + Math.max(0, forks - (easy ? 8 : 13));
    };
    let best = penalty(board);
    for (let i = 1; i <= 16 && best; i++) {
      const next = buildMaze(columns, size, mulberry32(seed + 997 * i), easy ? rate : 0.18);
      const cost = penalty(next);
      if (cost < best) { board = next; best = cost; }
    }
  }
  const { vw, hw } = board;
  // В бухте кот идёт от дальнего берега обратно, по отдельной сетке.
  const path = options?.secret ? [...board.path].reverse() : board.path;
  const n = word.length;
  /* Индексы клеток для букв: равномерно, не задевая старт (0) и финиш
     (последняя) - формула печатных листов, сохранена 1:1. */
  const letterCells = word
    .split('')
    .map((_, i) => path[1 + Math.round((i * (path.length - 3)) / (n - 1))] ?? path[1 + i]!);
  return {
    size,
    ...(columns < size && { columns }),
    vw,
    hw,
    start: { ...path[0]! },
    finish: { ...path[path.length - 1]! },
    letterCells,
    path,
  };
}

// ─── Стены как SVG path (совпадает с разметкой листа) ────

/**
 * ВНУТРЕННИЕ стены одной строкой `d` (без внешней рамки) - для рендера:
 * рамка рисуется отдельным скруглённым <Rect>, внутренние сегменты -
 * этим путём. Формат сегментов идентичен печатному листу
 * (M{x} {y}v1 / M{x} {y}h1), порядок - сначала вертикальные по строкам,
 * потом горизонтальные.
 */
export function interiorWallsPath(size: number, vw: boolean[][], hw: boolean[][]): string {
  const lines: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < vw[y]!.length; x++) if (vw[y]![x]) lines.push(`M${x + 1} ${y}v1`);
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < hw[y]!.length; x++) if (hw[y]![x]) lines.push(`M${x} ${y + 1}h1`);
  }
  return lines.join(' ');
}

/**
 * Стены сетки одной строкой `d` для <Path>: квадратная рамка + внутренние
 * стены. Так же выглядит SVG печатного листа («золотой» тест сравнивает
 * именно эту строку).
 */
export function wallsPath(size: number, vw: boolean[][], hw: boolean[][]): string {
  const width = vw[0]!.length + 1;
  return `M0 0h${width} M0 ${size}h${width} M0 0v${size} M${width} 0v${size} ${interiorWallsPath(size, vw, hw)}`;
}

// ─── Буквы: гласные/согласные (раскраска фишек) ──────────

/** Русские гласные (верхний регистр; Ъ Ь Ы в словах уровней не встречаются). */
const VOWELS = new Set(['А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я']);

/** Гласная ли буква (регистр любой) - тёплые цвета фишек, согласные холодные. */
export function isVowel(letter: string): boolean {
  return VOWELS.has(letter.toUpperCase());
}

// ─── Деревья-декор в клетках вне дорожки ─────────────────

const TREE_EMOJIS = ['🌳', '🌲', '🌴', '🎄'] as const;

export type DecorTheme = 'candy' | 'forest' | 'space' | 'castle' | 'winter';

const THEME_DECOR: Record<DecorTheme, readonly string[]> = {
  candy: ['🍬', '🍭', '🍩', '🧁', '🍓'],
  forest: [...TREE_EMOJIS, '🍄', '🌿'],
  space: ['⭐', '🪐', '🚀', '✨', '🌙'],
  castle: ['🏰', '👑', '🕯️', '🔮', '🦄', '✨'],
  winter: ['⛄', '🎄', '❄️', '🧣', '🛷', '✨'],
};

export type DecorCell = { cell: Cell; emoji: string };

/**
 * Деревья «по всему полю»: клетки, НЕ лежащие на верной дорожке (и не
 * занятые буквами/стартом/финишем), получают случайный декор. Сид -
 * от буквы+слова: у каждого уровня свой постоянный «лес».
 *
 * `theme` меняет набор реквизита (конфеты/лес/космос), а `wordEmoji` -
 * первый предмет: узнаваемая вещь именно этого слова.
 */
export function decorCells(
  level: MazeLevel,
  letter: string,
  word: string,
  theme: DecorTheme = 'forest',
  wordEmoji?: string,
): DecorCell[] {
  const taken = new Set<string>([...level.path.map(cellKeyOf), ...level.letterCells.map(cellKeyOf)]);
  const candidates: Cell[] = [];
  for (let y = 0; y < level.size; y++) {
    for (let x = 0; x < gridWidth(level); x++) {
      if (!taken.has(`${x},${y}`)) candidates.push({ x, y });
    }
  }
  // Плотность: ~1 предмет на 8 клеток поля (8×8 → 8, 10×10 → 12, 12×12 → 18).
  const count = Math.max(4, Math.round((gridWidth(level) * level.size) / 8));
  const rnd = mulberry32(hashCode(`${letter}-${word}-decor`));
  // Частичное тасование Фишера-Йетса: берём count случайных кандидатов.
  const picked: DecorCell[] = [];
  const pool = [...candidates];
  const themePool = THEME_DECOR[theme] ?? TREE_EMOJIS;
  for (let i = 0; i < count && pool.length > 0; i++) {
    const j = Math.floor(rnd() * pool.length);
    const cell = pool.splice(j, 1)[0]!;
    const emoji = i === 0 && wordEmoji ? wordEmoji : themePool[Math.floor(rnd() * themePool.length)]!;
    picked.push({ cell, emoji });
  }
  return picked;
}

// ─── Ходы и стены ────────────────────────────────────────

const DELTA: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

/** Соседняя клетка в направлении (без проверки границ/стен). */
export function neighbor(from: Cell, dir: Dir): Cell {
  const d = DELTA[dir];
  return { x: from.x + d.dx, y: from.y + d.dy };
}

/** Есть ли проход из клетки в направлении (стены и границы учтены). */
export function isOpen(grid: MazeGrid, from: Cell, dir: Dir): boolean {
  const d = DELTA[dir];
  const nx = from.x + d.dx;
  const ny = from.y + d.dy;
  if (nx < 0 || ny < 0 || nx >= gridWidth(grid) || ny >= grid.size) return false;
  if (dir === 'left') return !grid.vw[from.y]![from.x - 1];
  if (dir === 'right') return !grid.vw[from.y]![from.x];
  if (dir === 'up') return !grid.hw[from.y - 1]![from.x];
  return !grid.hw[from.y]![from.x];
}

/**
 * Тупики: клетки ровно с одним открытым проходом. В идеальном лабиринте
 * их всегда несколько - там прячутся «секретики» (награда за
 * исследование, а не за скорость). Порядок - построчный, чтобы выбор
 * секретов был детерминированным.
 */
export function deadEnds(grid: MazeGrid): Cell[] {
  const dirs: Dir[] = ['up', 'down', 'left', 'right'];
  const out: Cell[] = [];
  for (let y = 0; y < grid.size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      const c = { x, y };
      let open = 0;
      for (const dir of dirs) if (isOpen(grid, c, dir)) open += 1;
      if (open === 1) out.push(c);
    }
  }
  return out;
}

// ─── Свободное ведение котёнка (мышь/палец) ──────────────

/** Точка в координатах сетки: клетка = 1, начало - левый верх. */
export type Point = { x: number; y: number };

/** Отрезок стены в координатах сетки (стены - на целых линиях). */
export type WallSegment = { x1: number; y1: number; x2: number; y2: number };

/** Радиус «тела» котёнка в клетках: ближе к стене он не подходит. */
export const CAT_BODY_RADIUS = 0.3;

/** Постоянная сглаживания ведения (мс): кот «чуть-чуть» отстаёт от указателя. */
export const CAT_FOLLOW_TAU_MS = 85;

/** Предельная скорость котёнка, клеток в секунду. */
export const CAT_MAX_SPEED = 11;

/** Максимальный шаг за кадр, клетки: стену нельзя перескочить. */
const CAT_MAX_STEP = 0.3;

// ─── Зимняя механика: ледяные дорожки ───────────────────

/**
 * Лёд: отклик котёнка «скользкий» - большее запаздывание ведения. Кот
 * дольше тянется к указателю и не может резко остановиться/повернуть.
 */
export const CAT_ICE_TAU_MS = 260;

/** Лёд: скольжение быстрее обычного бега (разгон сохраняется). */
export const CAT_ICE_SPEED_MULT = 1.35;

// ─── Пёсик: патруль, луч, погоня ─────────────────────────
/** Радиус «тела» пёсика в клетках. */
export const DOG_BODY_RADIUS = 0.28;

/** Скорость патруля, клеток в секунду: медленно, без погони. */
export const DOG_PATROL_SPEED = 1.2;

/** Постоянная сглаживания движения пёсика (мс), как у котёнка. */
export const DOG_FOLLOW_TAU_MS = 140;

/** Дальность луча-«взгляда» пёсика и половина угла конуса. */
export const DOG_BEAM_RANGE = 4.8;
export const DOG_BEAM_HALF_ANGLE = (38 * Math.PI) / 180;

/** Сколько кот должен непрерывно быть в луче, чтобы началась погоня. */
export const DOG_ALERT_MS = 1500;

/** Сколько пёсик терпит «потерянного» кота, прежде чем вернуться в патруль. */
export const DOG_LOSE_MS = 4000;

/** Радиус чутья в погоне: дальше этого кот считается потерянным. */
export const DOG_CHASE_SENSE = 6.5;

/** Дистанция поимки в погоне (центры, клетки). */
export const DOG_CATCH_DISTANCE = 0.55;

/** На таком расстоянии пёсик замечает кота даже боковым зрением. */
export const DOG_CLOSE_SENSE = 0.85;

/** Сколько пёсик отвлекается на брошенную кость. */
export const DOG_DISTRACT_MS = 3500;

/** Длительность прыжка котёнка. */
export const CAT_JUMP_MS = 220;

/** Прыжок пересекает стену, но не границу. Приземляемся в центре соседней клетки. */
export function jumpOptions(grid: MazeGrid, from: Cell) {
  return STEP_ORDER.map(dir => ({ dir, to: neighbor(from, dir) }))
    .filter(({ to }) => to.x >= 0 && to.y >= 0 && to.x < gridWidth(grid) && to.y < grid.size);
}

/** Множитель скорости погони к базовой скорости уровня (мс/клетку). */
export const DOG_CHASE_SPEED_MULT = 1.75;

/**
 * Выносливость погони: пёсик гонится не бесконечно. После этого времени
 * погоня прерывается передышкой - ребёнок получает честный шанс уйти,
 * а пёс снова возвращается в патруль.
 */
export const DOG_CHASE_STAMINA_MS = 10000;

/** Передышка после усталой погони (мс): пёс стоит 😴 и не видит кота. */
export const DOG_TIRED_REST_MS = 2600;

/**
 * Кадр выносливости погони: копим время, на лимите - «устал» и счёт
 * обнуляется (передышка, потом новая погоня). Чистая функция - тестируется
 * без экрана.
 */
export function stepChaseStamina(
  ms: number,
  dtMs: number,
  limitMs: number = DOG_CHASE_STAMINA_MS,
): { ms: number; tired: boolean } {
  const next = Math.max(0, ms) + Math.max(0, dtMs);
  if (next >= limitMs) return { ms: 0, tired: true };
  return { ms: next, tired: false };
}

/**
 * Все стены сетки отрезками в координатах клеток: внешняя рамка +
 * внутренние сегменты (совпадают с тем, что рисует SVG).
 */
export function wallSegments(grid: MazeGrid): WallSegment[] {
  const { size, vw, hw } = grid;
  const width = gridWidth(grid);
  const segs: WallSegment[] = [
    { x1: 0, y1: 0, x2: width, y2: 0 },
    { x1: 0, y1: size, x2: width, y2: size },
    { x1: 0, y1: 0, x2: 0, y2: size },
    { x1: width, y1: 0, x2: width, y2: size },
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < width - 1; x++) {
      if (vw[y]![x]) segs.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1 });
    }
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      if (hw[y]![x]) segs.push({ x1: x, y1: y + 1, x2: x + 1, y2: y + 1 });
    }
  }
  return segs;
}

/** Самая дальняя (по манхэттену) клетка от точки - запасной спавн пёсика. */
export function farthestCell(grid: MazeGrid, from: Cell): Cell {
  let best: Cell = { x: gridWidth(grid) - 1, y: grid.size - 1 };
  let bestDist = -1;
  for (let y = 0; y < grid.size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      const d = Math.abs(x - from.x) + Math.abs(y - from.y);
      if (d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return best;
}

/**
 * Самая дальняя свободная клетка по BFS - спавн пёсика вне финиша/букв
 * (он не должен появляться прямо на звезде или под лапой кота).
 */
export function farthestFreeCell(grid: MazeGrid, from: Cell, avoid: ReadonlySet<string>): Cell {
  const dist = distField(grid, from);
  let best: Cell = from;
  let bestDist = -1;
  for (let y = 0; y < grid.size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      if (avoid.has(`${x},${y}`)) continue;
      const d = dist[y * grid.size + x]!;
      if (Number.isFinite(d) && d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return bestDist >= 0 ? best : farthestCell(grid, from);
}

/** Квадрат расстояния от точки до отрезка. */
function distToSegmentSq(px: number, py: number, s: WallSegment): number {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - s.x1) * dx + (py - s.y1) * dy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = s.x1 + t * dx;
  const qy = s.y1 + t * dy;
  return (px - qx) * (px - qx) + (py - qy) * (py - qy);
}

/** Задевает ли круг (x, y, radius) хоть одну стену. */
export function hitsWalls(
  segments: readonly WallSegment[],
  x: number,
  y: number,
  radius: number,
): boolean {
  const r2 = radius * radius;
  for (const s of segments) if (distToSegmentSq(x, y, s) < r2) return true;
  return false;
}

/** Доля пути по оси до стены: 1 - можно пройти весь шаг, 0 - упёрлись. */
function freeAxisFraction(
  segments: readonly WallSegment[],
  x: number,
  y: number,
  toX: number,
  toY: number,
  radius: number,
): number {
  if (!hitsWalls(segments, toX, toY, radius)) return 1;
  // Бисекция: кот подходит к стене вплотную (на радиус), а не бросает
  // шаг целиком - иначе у стен оставался бы «зазор» до полуклетки.
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (hitsWalls(segments, x + (toX - x) * mid, y + (toY - y) * mid, radius)) hi = mid;
    else lo = mid;
  }
  return lo;
}

/**
 * Магнит: радиус подтягивания текущей буквы к коту (в клетках). Кот может
 * собрать «с полпути» цель, просто подойдя к ней близко - без вынужденного
 * точного попадания в клетку и без стены между.
 */
export const MAGNET_RANGE = 1.5;

/**
 * Магнит: радиус добора звезды-финиша. После полного слова звезда считается
 * собранной, если кот подошёл к ней с расстоянием в этот радиус (чтобы клетка
 * финиша совпадала с позицией кота).
 */
export const MAGNET_GOAL_RANGE = 0.9;

/**
 * Шаг с учётом стен: оси двигаются по очереди, поэтому у стены кот
 * скользит вдоль неё, а не застревает и не проходит насквозь.
 */
export function slideMove(
  segments: readonly WallSegment[],
  from: Point,
  to: Point,
  radius: number = CAT_BODY_RADIUS,
): Point {
  let x = from.x;
  let y = from.y;
  if (to.x !== x) x = from.x + (to.x - from.x) * freeAxisFraction(segments, from.x, y, to.x, y, radius);
  if (to.y !== y) y = from.y + (to.y - from.y) * freeAxisFraction(segments, x, from.y, x, to.y, radius);
  return { x, y };
}

/**
 * Кадр движения к точке: экспоненциальное сглаживание (лёгкое отставание)
 * + предел скорости и шага. Общая математика для котёнка и пёсика.
 */
export function followTarget(
  segments: readonly WallSegment[],
  from: Point,
  target: Point,
  dtMs: number,
  maxSpeed: number,
  tauMs: number,
  radius: number = CAT_BODY_RADIUS,
  maxStep: number = CAT_MAX_STEP,
): Point {
  const dt = dtMs < 0 ? 0 : dtMs > 64 ? 64 : dtMs;
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  if (dt === 0 || Math.hypot(dx, dy) < 0.002) return from;
  const follow = 1 - Math.exp(-dt / Math.max(1, tauMs));
  let sx = dx * follow;
  let sy = dy * follow;
  const stepCap = Math.min(maxStep, (maxSpeed * dt) / 1000);
  const step = Math.hypot(sx, sy);
  if (step > stepCap) {
    sx = (sx / step) * stepCap;
    sy = (sy / step) * stepCap;
  }
  return slideMove(segments, from, { x: from.x + sx, y: from.y + sy }, radius);
}

/**
 * Кадр «ведения» котёнка: цель - указатель (в координатах клеток) или
 * null (кот стоит). Позиция никогда не оказывается ближе CAT_BODY_RADIUS
 * к стене. `opts` - зимний лёд: скользкое запаздывание и повышенная
 * скорость (CAT_ICE_*).
 */
export function followPointer(
  segments: readonly WallSegment[],
  from: Point,
  target: Point | null,
  dtMs: number,
  radius: number = CAT_BODY_RADIUS,
  opts?: { speedMult?: number; tauMs?: number },
): Point {
  if (!target) return from;
  const speedMult = opts?.speedMult ?? 1;
  return followTarget(
    segments,
    from,
    target,
    dtMs,
    CAT_MAX_SPEED * speedMult,
    opts?.tauMs ?? CAT_FOLLOW_TAU_MS,
    radius,
    CAT_MAX_STEP * speedMult,
  );
}

/** Угол в диапазон (-π, π]. */
export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

/** Пересечение двух отрезков (включая касание концами). */
function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const cross = (p: Point, q: Point, r: Point) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const o1 = cross(a, b, c);
  const o2 = cross(a, b, d);
  const o3 = cross(c, d, a);
  const o4 = cross(c, d, b);
  const eps = 1e-9;
  const between = (v1: number, v2: number, v: number) =>
    Math.min(v1, v2) - eps <= v && v <= Math.max(v1, v2) + eps;
  if (
    ((o1 > eps && o2 < -eps) || (o1 < -eps && o2 > eps)) &&
    ((o3 > eps && o4 < -eps) || (o3 < -eps && o4 > eps))
  ) {
    return true;
  }
  if (Math.abs(o1) <= eps && between(a.x, b.x, c.x) && between(a.y, b.y, c.y)) return true;
  if (Math.abs(o2) <= eps && between(a.x, b.x, d.x) && between(a.y, b.y, d.y)) return true;
  if (Math.abs(o3) <= eps && between(c.x, d.x, a.x) && between(c.y, d.y, a.y)) return true;
  if (Math.abs(o4) <= eps && between(c.x, d.x, b.x) && between(c.y, d.y, b.y)) return true;
  return false;
}

/**
 * Ближайшее пересечение луча (origin + t·(cos,sin), t ≥ 0) со стенами.
 * Возвращает точку упора: не дальше `maxDist` и ровно у стены, если она
 * ближе. Луч света не проходит сквозь стены - это и для кота, и для пса.
 */
export function castRay(
  segments: readonly WallSegment[],
  origin: Point,
  angle: number,
  maxDist: number,
): Point {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let best = maxDist;
  for (const s of segments) {
    const sx = s.x2 - s.x1;
    const sy = s.y2 - s.y1;
    const det = -dx * sy + sx * dy;
    if (Math.abs(det) < 1e-9) continue; // луч параллелен стене
    const ox = s.x1 - origin.x;
    const oy = s.y1 - origin.y;
    const t = (-ox * sy + sx * oy) / det;
    if (t < 0 || t > best) continue;
    const u = (dx * oy - dy * ox) / det;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    best = t;
  }
  return { x: origin.x + dx * best, y: origin.y + dy * best };
}

/**
 * Конус света (луч фонарика/«взгляд» пёсика) по стенам: веер лучей
 * от `angle - halfAngle` до `angle + halfAngle`, каждый упирается
 * в стену или в предел дальности.
 */
export function conePolygon(
  segments: readonly WallSegment[],
  origin: Point,
  angle: number,
  halfAngle: number,
  maxDist: number,
  rays = 18,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= rays; i++) {
    const a = angle - halfAngle + (2 * halfAngle * i) / rays;
    pts.push(castRay(segments, origin, a, maxDist));
  }
  return pts;
}

/**
 * Видимая область вокруг точки (веер лучей от 0 до 2π) в координатах
 * клеток: каждый луч упирается в стену или в предел дальности.
 * Полный круг замыкается по концам лучей: `M p0 L p1 … Z`.
 */
export function visibilityPolygon(
  segments: readonly WallSegment[],
  origin: Point,
  maxDist: number,
  rays = 96,
): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < rays; i++) {
    out.push(castRay(segments, origin, (i / rays) * Math.PI * 2, maxDist));
  }
  return out;
}

/** Есть ли прямая видимость между точками (ни одна стена не пересекает луч). */
export function hasLineOfSight(
  segments: readonly WallSegment[],
  from: Point,
  to: Point,
): boolean {
  for (const s of segments) {
    if (segmentsCross(from, to, { x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 })) return false;
  }
  return true;
}

/**
 * Попал ли кот в луч-«взгляд» пёсика: в пределах дальности, внутри
 * половины угла конуса и без стены на прямой. Совсем близко пёсик
 * замечает кота и боковым зрением (но тоже только без стены).
 */
export function inVisionCone(
  segments: readonly WallSegment[],
  from: Point,
  angle: number,
  target: Point,
  range: number = DOG_BEAM_RANGE,
  halfAngle: number = DOG_BEAM_HALF_ANGLE,
): boolean {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return false;
  if (!hasLineOfSight(segments, from, target)) return false;
  if (dist <= DOG_CLOSE_SENSE) return true;
  if (dist > 1e-6) {
    const delta = Math.abs(normalizeAngle(Math.atan2(dy, dx) - angle));
    if (delta > halfAngle) return false;
  }
  return true;
}

/**
 * Куда идти патрулём: случайная открытая клетка подальше от текущей и
 * не рядом с котом. Детерминируется переданным rng (для тестов).
 */
export function pickPatrolTarget(
  grid: MazeGrid,
  from: Cell,
  avoid: Cell | null = null,
  rng: () => number = Math.random,
  avoid2: Cell | null = null,
): Cell {
  const { size } = grid;
  const fromField = distField(grid, from);
  const avoidField = avoid ? distField(grid, avoid) : null;
  const avoid2Field = avoid2 ? distField(grid, avoid2) : null;
  const candidates: Cell[] = [];
  let fallback: Cell | null = null;
  let fallbackScore = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      if (x === from.x && y === from.y) continue;
      const d = fromField[y * size + x]!;
      if (!Number.isFinite(d) || d < 3) continue;
      if (avoid && x === avoid.x && y === avoid.y) continue;
      if (avoidField && avoidField[y * size + x]! < 2) continue;
      // Второе «не подходить»: следующая буква/звезда. Пёсик не должен
      // караулить цель, к которой идёт ребёнок.
      if (avoid2 && x === avoid2.x && y === avoid2.y) continue;
      if (avoid2Field && avoid2Field[y * size + x]! < 2) continue;
      candidates.push({ x, y });
      if (d > fallbackScore) {
        fallbackScore = d;
        fallback = { x, y };
      }
    }
  }
  if (candidates.length > 0) return candidates[Math.floor(rng() * candidates.length)]!;
  return fallback ?? from;
}

/**
 * Пара клеток-порталов: вход и выход, между которыми кот телепортируется.
 * Обе - свободные (не в `avoid`), достижимые и далеко друг от друга по BFS
 * (не меньше `minDist`), чтобы портал был сюрпризом, а не ловушкой под
 * носом. `rng` детерминирует выбор (уровень всегда одинаковый).
 */
export function pickPortalCells(
  grid: MazeGrid,
  avoid: ReadonlySet<string>,
  rng: () => number = Math.random,
  minDist = 4,
): [Cell, Cell] | null {
  const { size } = grid;
  const free: Cell[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      if (!avoid.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length < 2) return null;
  const first = free[Math.floor(rng() * free.length)]!;
  const field = distField(grid, first);
  const partners = free.filter((c) => {
    const d = field[c.y * size + c.x]!;
    return Number.isFinite(d) && d >= minDist && !(c.x === first.x && c.y === first.y);
  });
  if (partners.length === 0) return null;
  const second = partners[Math.floor(rng() * partners.length)]!;
  return [first, second];
}

/**
 * Фонарики ночного режима: клетки на поле, которые ребёнок зажигает
 * тапом - свет остаётся. Выбор детерминирован (`rng`), фонарики
 * разнесены друг от друга (не меньше `minGap` клеток), чтобы свет
 * открывал разные уголки лабиринта, а не одно пятно.
 */
export function pickLampCells(
  grid: MazeGrid,
  avoid: ReadonlySet<string>,
  count: number,
  rng: () => number = Math.random,
  minGap = 2.5,
): Cell[] {
  const { size } = grid;
  const pool: Cell[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      if (!avoid.has(`${x},${y}`)) pool.push({ x, y });
    }
  }
  // Детерминированное перемешивание Фишера-Йетса.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  const picked: Cell[] = [];
  for (const c of pool) {
    if (picked.length >= count) break;
    if (picked.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= minGap)) picked.push(c);
  }
  // Тесно на маленьком поле - добираем ближайшими свободными.
  for (const c of pool) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.x === c.x && p.y === c.y)) picked.push(c);
  }
  return picked;
}

/**
 * Ледяные дорожки зимнего режима: 1–3 ПРЯМЫХ коридора по 3–6 клеток.
 * На льду котёнок скользит (CAT_ICE_*): разгон быстрее, остановка и
 * повороты - с запаздыванием. Дорожки не задевают клетки `avoid`
 * (буквы/бонусы/секретики/порталы/фонарики/старт/финиш) и не
 * пересекаются между собой; выбор детерминирован `rng` - у уровня
 * всегда одни и те же льдины.
 */
export function pickIceLanes(
  grid: MazeGrid,
  avoid: ReadonlySet<string>,
  count: number,
  rng: () => number = Math.random,
): Cell[][] {
  const { size } = grid;
  // Все прямые открытые отрезки от 3 клеток: строки (между вертикальными
  // стенами) и столбцы (между горизонтальными), сплошь свободные от avoid.
  const runs: Cell[][] = [];
  const flush = (run: Cell[]) => {
    if (run.length >= 3) runs.push(run);
  };
  for (let y = 0; y < size; y++) {
    let run: Cell[] = [];
    for (let x = 0; x < gridWidth(grid); x++) {
      if (avoid.has(`${x},${y}`)) {
        flush(run);
        run = [];
        continue;
      }
      run.push({ x, y });
      if (x + 1 >= gridWidth(grid) || grid.vw[y]![x]) {
        flush(run);
        run = [];
      }
    }
    flush(run);
  }
  for (let x = 0; x < gridWidth(grid); x++) {
    let run: Cell[] = [];
    for (let y = 0; y < size; y++) {
      if (avoid.has(`${x},${y}`)) {
        flush(run);
        run = [];
        continue;
      }
      run.push({ x, y });
      if (y + 1 >= size || grid.hw[y]![x]) {
        flush(run);
        run = [];
      }
    }
    flush(run);
  }
  if (runs.length === 0) return [];
  // Детерминированное перемешивание Фишера-Йетса и набор непересекающихся.
  for (let i = runs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [runs[i], runs[j]] = [runs[j]!, runs[i]!];
  }
  const picked: Cell[][] = [];
  const taken = new Set<string>();
  for (const run of runs) {
    if (picked.length >= count) break;
    if (run.some((c) => taken.has(`${c.x},${c.y}`))) continue;
    const lane = run.slice(0, 6);
    picked.push(lane);
    lane.forEach((c) => taken.add(`${c.x},${c.y}`));
  }
  return picked;
}

/**
 * Клетка для брошенной кости: подальше от кота, но достижимая пёсиком.
 */
export function pickBoneTarget(
  grid: MazeGrid,
  dog: Cell,
  cat: Cell,
  rng: () => number = Math.random,
): Cell {
  const { size } = grid;
  const catField = distField(grid, cat);
  const dogField = distField(grid, dog);
  const candidates: Cell[] = [];
  let fallback: Cell | null = null;
  let fallbackScore = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < gridWidth(grid); x++) {
      const catD = catField[y * size + x]!;
      const dogD = dogField[y * size + x]!;
      if (!Number.isFinite(catD) || !Number.isFinite(dogD)) continue;
      if (catD < 4) continue;
      if (dogD < 2) continue;
      candidates.push({ x, y });
      const score = catD + dogD * 0.25;
      if (score > fallbackScore) {
        fallbackScore = score;
        fallback = { x, y };
      }
    }
  }
  if (candidates.length > 0) return candidates[Math.floor(rng() * candidates.length)]!;
  return fallback ?? pickPatrolTarget(grid, dog, cat, rng);
}

// ─── BFS: расстояния и путь (ИИ пёсика) ──────────────────

/**
 * Карта расстояний от клетки (BFS по открытым проходам).
 * Индекс ячейки: y * size + x. Непосещённые (замкнутые) - Infinity.
 */
export function distField(grid: MazeGrid, from: Cell): number[] {
  const { size } = grid;
  const dist = Array<number>(size * size).fill(Infinity);
  dist[from.y * size + from.x] = 0;
  const queue: Cell[] = [from];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++]!;
    const d = dist[cur.y * size + cur.x]!;
    const steps: [Dir, Cell][] = [
      ['left', { x: cur.x - 1, y: cur.y }],
      ['right', { x: cur.x + 1, y: cur.y }],
      ['up', { x: cur.x, y: cur.y - 1 }],
      ['down', { x: cur.x, y: cur.y + 1 }],
    ];
    for (const [dir, to] of steps) {
      if (!isOpen(grid, cur, dir)) continue;
      const idx = to.y * size + to.x;
      if (dist[idx]! <= d + 1) continue;
      dist[idx] = d + 1;
      queue.push(to);
    }
  }
  return dist;
}

const STEP_ORDER: Dir[] = ['up', 'down', 'left', 'right'];

function downhill(grid: MazeGrid, field: number[], from: Cell): Cell | null {
  const d = field[from.y * grid.size + from.x]!;
  if (!Number.isFinite(d) || d === 0) return null;
  for (const dir of STEP_ORDER) {
    if (!isOpen(grid, from, dir)) continue;
    const to = neighbor(from, dir);
    if (field[to.y * grid.size + to.x] === d - 1) return to;
  }
  return null;
}

/** Проводник и следы используют один обход в ширину на весь путь. */
export function guidePath(grid: MazeGrid, from: Cell, target: Cell): Cell[] {
  const field = distField(grid, target);
  const path = [from];
  let at = from;
  while (at.x !== target.x || at.y !== target.y) {
    const next = downhill(grid, field, at);
    if (!next) return [];
    path.push(next);
    at = next;
  }
  return path;
}

/** При равных путях сохраняем порядок направлений погони. */
export function chaseStep(grid: MazeGrid, from: Cell, target: Cell): Cell | null {
  if (from.x === target.x && from.y === target.y) return null;
  return downhill(grid, distField(grid, target), from) ?? from;
}
