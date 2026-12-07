// ─────────────────────────────────────────────────────────
// Движок «Словарного лабиринта» - второго режима «Лабиринтов».
//
// Мир - длинная горизонтальная трасса в координатах «клеток» (1 клетка =
// один масштабный шаг, в пикселях её умножает экран):
//   • земля непрерывная (ребёнок не может «упасть в яму» и проиграть),
//     но есть ступеньки-блоки и полки - их надо перепрыгивать, как в Марио;
//   • слоги предложения стоят вдоль трассы ПО ПОРЯДКУ;
//   • пёсик патрулирует свой отрезок; на голову ему можно прыгнуть;
//   • камера едет за котом: дошёл до правой трети экрана - мир сдвигается.
//
// Всё здесь чистое (без React): генерация детерминирована сидом, физика -
// функция шага. Экран maze-run.tsx только рисует и слушает кнопки.
// ─────────────────────────────────────────────────────────

import type { RunSentence } from '../data/wordMaze';

// ─── Размеры мира ────────────────────────────────────────

/** Высота мира в клетках: 5 рядов игры + земля. */
export const RUN_ROWS = 6;
/** Верхний край земли (y): кот стоит лапами на этой линии. */
export const RUN_GROUND_Y = 5;
/** Ширина кота и высота (клетки). */
export const RUN_CAT_W = 0.7;
export const RUN_CAT_H = 0.9;
/** Скорость бега и ускорение (клетки/с). */
export const RUN_SPEED = 4.6;
export const RUN_ACCEL = 34;
/** Прыжок: начальная скорость вверх и гравитация (клетки/с²). */
export const RUN_JUMP_V = 10.4;
export const RUN_GRAVITY = 26;
export const RUN_MAX_FALL = 16;
/** «Койот-тайм»: прыжок ещё возможен чуть после схода с края (мс). */
export const RUN_COYOTE_MS = 90;
/** Скорость патруля пёсика (клетки/с). */
export const RUN_DOG_SPEED = 1.35;
/** Сколько пёсик «испуган» после прыжка на голову (мс). */
export const RUN_DOG_STUN_MS = 2600;
/** Неуязвимость после потери сердечка (мс). */
export const RUN_INVULN_MS = 1800;
/** Множитель скорости под бонусом «рыбка». */
export const RUN_SPEED_BOOST_MULT = 1.5;
/** Сколько действуют бонусы (мс): рыбка / лёд / щит - щит держится до удара. */
export const RUN_FISH_MS = 2600;
export const RUN_FREEZE_MS = 3200;

// ─── Типы ───────────────────────────────────────────────

export type AABB = { x: number; y: number; w: number; h: number };

export type RunPlatform = AABB & { kind: 'ground' | 'block' | 'ledge' };

export type RunSyllable = {
  /** Уникальный ключ: `w{word}-s{syllable}`. */
  id: string;
  text: string;
  wordIndex: number;
  syllableIndex: number;
  /** Центр фишки в клетках. */
  x: number;
  y: number;
};

export type RunCoin = { id: string; x: number; y: number };

/** Бонус на трассе: рыбка - ускорение, пузырь - щит, лёд - заморозка псов. */
export type RunBonusKind = 'fish' | 'shield' | 'freeze';
export type RunBonus = { id: string; kind: RunBonusKind; x: number; y: number };

export type RunDog = {
  id: string;
  x: number;
  /** Центр по y (стоит на земле). */
  y: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  /** Испуг после прыжка на голову (мс): стоит «оглушённый». */
  stunMs: number;
};

/**
 * Щенок-друг: ждёт в корзинке на трассе. Освободил - бежит за котом и один
 * раз отпугивает пёсика (тот «испугается» на RUN_DOG_STUN_MS), потом убегает.
 */
export type RunFriend = { id: string; x: number; y: number };

/** Скорость догона щенка (клетки/с) и отставание от кота. */
export const RUN_FRIEND_SPEED = 5.4;
export const RUN_FRIEND_GAP = 0.9;

export type RunWord = { text: string; syllables: string[] };

export type RunLevel = {
  id: string;
  sentence: string;
  emoji: string;
  words: RunWord[];
  width: number;
  height: number;
  groundY: number;
  startX: number;
  finishX: number;
  platforms: RunPlatform[];
  syllables: RunSyllable[];
  coins: RunCoin[];
  bonuses: RunBonus[];
  dogs: RunDog[];
  /** Корзинка со щенком-другом (только когда на трассе есть пёсики). */
  friend: RunFriend | null;
  /** x старта каждого слова: после собранного слова кот возрождается здесь. */
  checkpoints: number[];
};

export type RunnerState = {
  /** Центр кота в клетках. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  facing: 1 | -1;
  coyoteMs: number;
};

export type RunnerInput = {
  left: boolean;
  right: boolean;
  /** Нажатие прыжка в этом кадре (edge, не удержание). */
  jumpPressed: boolean;
  /**
   * Палец/клавиша прыжка УДЕРЖИВАЕТСЯ. При посадке кот прыгает снова сам -
   * «автопрыжок» для малышей: не нужно отпускать и тянуть вверх заново,
   * чтобы перепрыгнуть серию ступенек.
   */
  holdJump?: boolean;
};

// ─── Детерминированный ГПСЧ (тот же mulberry32, что в mazeEngine) ──

function hashCode(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return h;
}

function mulberry32(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Слоги ──────────────────────────────────────────────

const VOWELS = new Set(['А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я']);

/** Гласная ли буква (регистр любой). */
export function isRunVowel(letter: string): boolean {
  return VOWELS.has(letter.toUpperCase());
}

/**
 * Деление слова на слоги для чтения: сколько гласных - столько слогов.
 * Одна согласная после гласной уходит в следующий слог (МА-МА, МО-ЛО-КО,
 * ПТИ-ЦА); из стечения согласных в начале следующего слога остаётся
 * только последняя, остальные закрывают предыдущий слог (АР-БУЗ,
 * МАЛЬ-ЧИК, КАР-ТИ-НА) - иначе ребёнок получил бы «А-РБУЗ». Если
 * следующей гласной нет - согласные остаются в конце (КОТ, ХЛЕБ).
 * Это не перенос для типографии, а удобные «кусочки для чтения».
 */
export function splitSyllables(word: string): string[] {
  const chars = [...word.toUpperCase()];
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < chars.length; i++) {
    cur += chars[i]!;
    if (!VOWELS.has(chars[i]!)) continue;
    let j = i + 1;
    let consonants = '';
    while (j < chars.length && !VOWELS.has(chars[j]!)) {
      consonants += chars[j]!;
      j++;
    }
    if (j >= chars.length) {
      out.push(cur + consonants);
      cur = '';
      break;
    }
    if (consonants.length >= 2) {
      // Стечение согласных: всё, кроме последней, закрывает этот слог.
      cur += consonants.slice(0, -1);
      consonants = consonants.slice(-1);
    }
    out.push(cur);
    cur = consonants;
    i = j - 1;
  }
  if (cur) out.push(cur);
  return out;
}

// ─── Генерация трассы ───────────────────────────────────

/** Расстояние между слогами по x (клетки). */
const SYLLABLE_SPACING = 3.2;

/**
 * Трасса для предложения. Детерминирована id предложения: у одного
 * уровня всегда один и тот же мир (полки, монетки, патрули пёсиков).
 */
export function buildRunLevel(
  sentence: RunSentence,
  opts?: { dogs?: boolean },
): RunLevel {
  const rnd = mulberry32(hashCode(`run-${sentence.id}`));
  const words: RunWord[] = sentence.words.map((w) => ({ text: w, syllables: splitSyllables(w) }));
  const flat: { text: string; wordIndex: number; syllableIndex: number }[] = [];
  words.forEach((w, wi) => {
    w.syllables.forEach((s, si) => flat.push({ text: s, wordIndex: wi, syllableIndex: si }));
  });
  const startX = 1.5;
  const firstX = startX + 4.2;
  const lastX = firstX + Math.max(0, flat.length - 1) * SYLLABLE_SPACING;
  const finishX = lastX + 4.6;
  const width = Math.ceil(finishX + 4);

  const platforms: RunPlatform[] = [
    { x: 0, y: RUN_GROUND_Y, w: width, h: RUN_ROWS - RUN_GROUND_Y, kind: 'ground' },
  ];

  // Ступеньки-блоки на земле: их перепрыгивают, как трубы в Марио.
  for (let x = 7; x < finishX - 4; x += 11) {
    platforms.push({ x, y: RUN_GROUND_Y - 0.45, w: 1.1, h: 0.45, kind: 'block' });
  }
  // Воздушные полки с монетками: под ними кот проходит стоя.
  for (let x = 9.5; x < finishX - 5; x += 13) {
    platforms.push({ x, y: 3.3, w: 2.2, h: 0.3, kind: 'ledge' });
  }

  // Слоги: «дорожка» из лёгкой волны по высоте. Первые - на уровне бега
  // (их собирает даже просто бегущий кот), каждая 4-я повыше - её берут
  // прыжком, как в Марио.
  const wave = [4.3, 3.9, 4.15, 3.55, 4.3, 3.95];
  const syllables: RunSyllable[] = flat.map((s, i) => ({
    id: `w${s.wordIndex}-s${s.syllableIndex}`,
    text: s.text,
    wordIndex: s.wordIndex,
    syllableIndex: s.syllableIndex,
    x: firstX + i * SYLLABLE_SPACING,
    y: wave[i % wave.length]!,
  }));

  // Монетки: дуги над полками и между слогами.
  const coins: RunCoin[] = [];
  for (let i = 0; i < flat.length; i++) {
    const x = firstX + i * SYLLABLE_SPACING;
    coins.push({ id: `c-top-${i}`, x, y: 2.9 });
    if (i < flat.length - 1) coins.push({ id: `c-mid-${i}`, x: x + SYLLABLE_SPACING / 2, y: 3.1 });
  }
  for (let i = 0; i < 3; i++) {
    const x = 6 + rnd() * Math.max(1, finishX - 12);
    coins.push({ id: `c-rand-${i}`, x: Math.round(x * 2) / 2, y: 2.7 });
  }

  // Пёсики: по одному на каждые ~2 слова, патрулируют отрезок между
  // слогами. Не ставятся на первый слог - ребёнок осваивается.
  const dogs: RunDog[] = [];
  if (opts?.dogs !== false && flat.length > 0) {
    const count = Math.min(2, Math.max(1, Math.floor(words.length / 2)));
    for (let d = 0; d < count; d++) {
      const wordIdx = Math.min(words.length - 1, d * 2 + 1);
      const wordStartIdx = flat.findIndex((s) => s.wordIndex === wordIdx);
      const wordEndIdx = flat.reduce((acc, s, i) => (s.wordIndex === wordIdx ? i : acc), wordStartIdx);
      const from = firstX + Math.max(0, wordStartIdx - 1) * SYLLABLE_SPACING;
      const to = firstX + wordEndIdx * SYLLABLE_SPACING + 1.5;
      dogs.push({
        id: `dog-${d}`,
        x: (from + to) / 2,
        y: RUN_GROUND_Y - 0.45,
        minX: Math.max(2.5, from),
        maxX: Math.min(finishX - 1.5, to),
        dir: d % 2 === 0 ? 1 : -1,
        stunMs: 0,
      });
    }
  }

  // Бонусы вдоль трассы: один на каждые четыре слога, между слогами.
  // Рыбка - ускорение, пузырь - щит, лёд - заморозить псов. Детерминированно
  // от id уровня: расстановка не меняется между забегами.
  const bonuses: RunBonus[] = [];
  const bonusKinds: RunBonusKind[] = ['fish', 'shield', 'freeze'];
  for (let i = 3, n = 0; i < flat.length; i += 4, n++) {
    const bx = firstX + (i - 0.5) * SYLLABLE_SPACING;
    // Не вешаем бонус над ступенькой-блоком - там кот и так прыгает.
    const onBlock = platforms.some(
      (p) => p.kind !== 'ground' && bx > p.x - 0.6 && bx < p.x + p.w + 0.6 && p.y > 3.5,
    );
    if (onBlock) continue;
    bonuses.push({ id: `bonus-${i}`, kind: bonusKinds[n % bonusKinds.length]!, x: bx, y: 4.2 });
  }

  // Чекпойнты слов: старт первого и x первого слога каждого следующего.
  const checkpoints: number[] = words.map((_, wi) => {
    if (wi === 0) return startX;
    const idx = flat.findIndex((s) => s.wordIndex === wi);
    return Math.max(startX, firstX + Math.max(0, idx - 1) * SYLLABLE_SPACING - 1.4);
  });

  // Щенок-друг в корзинке посередине трассы: полезен только против псов,
  // поэтому появляется, лишь когда они есть.
  const friend: RunFriend | null =
    dogs.length > 0 && flat.length >= 2
      ? {
          id: 'friend',
          x: firstX + Math.floor(flat.length / 2) * SYLLABLE_SPACING + 1.6,
          y: RUN_GROUND_Y - 0.45,
        }
      : null;

  return {
    id: sentence.id,
    sentence: sentence.text,
    emoji: sentence.emoji,
    words,
    width,
    height: RUN_ROWS,
    groundY: RUN_GROUND_Y,
    startX,
    finishX,
    platforms,
    syllables,
    coins,
    bonuses,
    dogs,
    friend,
    checkpoints,
  };
}

// ─── Физика кота ────────────────────────────────────────

/** Коробка кота по центру. */
export function catBox(x: number, y: number): AABB {
  return { x: x - RUN_CAT_W / 2, y: y - RUN_CAT_H / 2, w: RUN_CAT_W, h: RUN_CAT_H };
}

export function overlaps(a: AABB, b: AABB): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Кот на старте уровня. */
export function createRunner(level: RunLevel): RunnerState {
  return { x: level.startX, y: RUN_GROUND_Y - RUN_CAT_H / 2, vx: 0, vy: 0, onGround: true, facing: 1, coyoteMs: 0 };
}

/** Кот на чекпойнте (после поимки). */
export function createRunnerAt(level: RunLevel, x: number): RunnerState {
  const start = { ...createRunner(level), x };
  // Не спавним внутри блока/полки: поднимаем над ближайшим препятствием.
  for (const p of level.platforms) {
    if (overlaps(catBox(start.x, start.y), p)) {
      start.y = p.y - RUN_CAT_H / 2;
    }
  }
  return start;
}

/**
 * Один кадр физики. dtMs зажат, чтобы фоновая вкладка не телепортировала
 * кота через стены; шаг разделён по осям - у стены кот скользит вдоль неё.
 */
export function stepRunner(state: RunnerState, input: RunnerInput, dtMs: number, level: RunLevel, speedMult = 1): RunnerState {
  const dt = Math.max(0, Math.min(48, dtMs)) / 1000;
  if (dt === 0) return state;

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const maxSpeed = RUN_SPEED * Math.max(0.2, speedMult);
  const targetVx = dir * maxSpeed;
  const dvx = targetVx - state.vx;
  const maxDv = RUN_ACCEL * dt;
  let vx = state.vx + Math.max(-maxDv, Math.min(maxDv, dvx));
  if (dir === 0 && Math.abs(vx) < 0.15) vx = 0;
  let vy = state.vy + RUN_GRAVITY * dt;
  if (vy > RUN_MAX_FALL) vy = RUN_MAX_FALL;
  let onGround = state.onGround;
  let coyoteMs = onGround ? RUN_COYOTE_MS : Math.max(0, state.coyoteMs - dtMs);
  // Автопрыжок: палец держится вверх и кот коснулся земли - прыгаем снова.
  // В воздухе удержание ничего не делает (двойных прыжков нет).
  const jumpPressed = input.jumpPressed || (input.holdJump === true && onGround);
  if (jumpPressed && (onGround || coyoteMs > 0)) {
    vy = -RUN_JUMP_V;
    onGround = false;
    coyoteMs = 0;
  }

  // X: двинулись - упёрлись в стену - прижались к её краю.
  let x = state.x + vx * dt;
  const halfW = RUN_CAT_W / 2;
  for (const p of level.platforms) {
    const box = catBox(x, state.y);
    if (!overlaps(box, p)) continue;
    // Микро-зазор: касание «ровно в край» при строгом сравнении коробок
    // иначе проскакивает из-за погрешности float.
    if (vx > 0) x = p.x - halfW - 0.001;
    else if (vx < 0) x = p.x + p.w + halfW + 0.001;
    vx = 0;
  }
  x = Math.max(halfW, Math.min(level.width - halfW, x));

  // Y: падаем - встаём на верх платформы; летим вверх - бьёмся головой.
  let y = state.y + vy * dt;
  const halfH = RUN_CAT_H / 2;
  onGround = false;
  for (const p of level.platforms) {
    const box = catBox(x, y);
    if (!overlaps(box, p)) continue;
    if (vy >= 0 && state.y + halfH <= p.y + 0.12) {
      y = p.y - halfH;
      onGround = true;
    } else if (vy < 0 && state.y - halfH >= p.y + p.h - 0.12) {
      y = p.y + p.h + halfH;
    } else {
      // Боковое пересечение (погрешность/зажало между блоками) - выталкиваем
      // по горизонтали к ближайшему краю, а не телепортируем наверх.
      x = x < p.x + p.w / 2 ? p.x - halfW - 0.001 : p.x + p.w + halfW + 0.001;
    }
    vy = 0;
  }
  // Земля всегда внизу - на всякий случай страхуемся от ухода под мир.
  if (y + halfH > level.height) {
    y = level.height - halfH;
    vy = 0;
    onGround = true;
  }
  // «Стоим ровно на поверхности»: после приземления y прижат к p.y - halfH,
  // и в следующем кадре пересечения коробок уже нет (касание - не
  // пересечение). Без этой проверки onGround мигал бы через кадр, а прыжок
  // зависел бы от фазы кадра.
  if (!onGround && vy >= 0) {
    for (const p of level.platforms) {
      if (Math.abs(y + halfH - p.y) < 0.02 && x + halfW > p.x && x - halfW < p.x + p.w) {
        onGround = true;
        vy = 0;
        break;
      }
    }
  }

  const facing: 1 | -1 = dir !== 0 ? (dir > 0 ? 1 : -1) : state.facing;
  return { x, y, vx, vy, onGround, facing, coyoteMs };
}

// ─── Камера ────────────────────────────────────────────

/** Куда должна смотреть камера: кот в левой трети, у краёв - прижимается. */
export function cameraTarget(catX: number, viewCols: number, worldWidth: number): number {
  const max = Math.max(0, worldWidth - viewCols);
  const target = catX - viewCols * 0.38;
  return Math.min(max, Math.max(0, target));
}

/** Плавное доведение камеры до цели (та же экспонента, что у движения). */
export function stepCamera(current: number, target: number, dtMs: number): number {
  const k = 1 - Math.exp(-Math.max(0, dtMs) / 110);
  const next = current + (target - current) * k;
  return Math.abs(next - target) < 0.002 ? target : next;
}

/**
 * Контр-сдвиг слоя декора для параллакса: слой лежит в мире, который едет
 * на -camera, а мы добавляем +camera*(1-depth) - в итоге дальний слой
 * (depth 0.3) сдвигается на 30% хода камеры, ближний (0.8) - на 80%.
 * Глубина 1 - «часть мира», без контр-сдвига.
 */
export function parallaxShift(camera: number, depth: number): number {
  const d = Math.max(0, Math.min(1, depth));
  return camera * (1 - d);
}

// ─── Пёсик ─────────────────────────────────────────────

/** Шаг патруля: пёсик ходит между minX и maxX, разворачиваясь на краях. */
export function stepDog(dog: RunDog, dtMs: number, speed: number = RUN_DOG_SPEED): RunDog {
  const dt = Math.max(0, Math.min(48, dtMs)) / 1000;
  let x = dog.x + dog.dir * speed * dt;
  let dir = dog.dir;
  if (x <= dog.minX) {
    x = dog.minX;
    dir = 1;
  } else if (x >= dog.maxX) {
    x = dog.maxX;
    dir = -1;
  }
  return { ...dog, x, dir };
}

/**
 * Шаг щенка-друга: держится позади кота (по направлению его взгляда) и не
 * обгоняет его. Скорость ограничена - отставание честно видно.
 */
export function stepFriend(friendX: number, catX: number, facing: 1 | -1, dtMs: number): number {
  const dt = Math.max(0, Math.min(48, dtMs)) / 1000;
  if (dt === 0) return friendX;
  const target = catX - RUN_FRIEND_GAP * facing;
  const dx = target - friendX;
  const maxStep = RUN_FRIEND_SPEED * dt;
  return friendX + Math.max(-maxStep, Math.min(maxStep, dx));
}

/** Кот дотронулся до пёсика (центры в клетках). */
export function catTouchesDog(cat: RunnerState, dog: RunDog): boolean {
  return Math.abs(cat.x - dog.x) < 0.68 && Math.abs(cat.y - dog.y) < 0.8;
}

/** Прыжок сверху: кот падает и его низ выше середины пёсика. */
export function isStomp(cat: RunnerState, dog: RunDog): boolean {
  return cat.vy > 1.5 && cat.y < dog.y - 0.05;
}

// ─── Управление свайпами ───────────────────────────────
/** px: меньше этого смещение - ещё не свайп (палец дрогнул). */
export const SWIPE_DEADZONE_PX = 12;
/** px: «длинный» свайп вверх, после которого кот прыгает. */
export const SWIPE_JUMP_PX = 34;

export type SwipeResult = { left: boolean; right: boolean; jump: boolean; jumped: boolean };

/**
 * Свайп → ввод кота. Направление держится, пока палец/курсор смещён от
 * точки нажатия (веди вправо - кот бежит вправо). Прыжок - один раз на
 * подъём: `jumped` не даёт прыгать каждый кадр, пока палец поднят; чтобы
 * прыгнуть снова, палец надо опустить ниже половины порога.
 */
export function swipeInput(dx: number, dy: number, jumped: boolean): SwipeResult {
  const triggerJump = dy < -SWIPE_JUMP_PX && !jumped;
  const nextJumped = triggerJump ? true : dy > -SWIPE_JUMP_PX / 2 ? false : jumped;
  return {
    left: dx < -SWIPE_DEADZONE_PX,
    right: dx > SWIPE_DEADZONE_PX,
    jump: triggerJump,
    jumped: nextJumped,
  };
}

// ─── Прогресс слова/предложения ────────────────────────

/** Сколько слов полностью собрано при `collected` слогах. */
export function wordsDone(level: RunLevel, collected: number): number {
  let words = 0;
  let acc = 0;
  for (const w of level.words) {
    acc += w.syllables.length;
    if (collected >= acc) words++;
    else break;
  }
  return words;
}

/** Индекс слова, которое собирается сейчас (или последнее, если всё собрано). */
export function currentWordIndex(level: RunLevel, collected: number): number {
  let acc = 0;
  for (let i = 0; i < level.words.length; i++) {
    acc += level.words[i]!.syllables.length;
    if (collected < acc) return i;
  }
  return level.words.length - 1;
}

/** Сколько слогов текущего слова уже собрано. */
export function currentWordProgress(level: RunLevel, collected: number): number {
  let acc = 0;
  for (let i = 0; i < level.words.length; i++) {
    const len = level.words[i]!.syllables.length;
    if (collected < acc + len) return collected - acc;
    acc += len;
  }
  return level.words[level.words.length - 1]?.syllables.length ?? 0;
}
