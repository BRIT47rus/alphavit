import { APP_THEME } from '../utils/theme';
import type { SoundName } from '../utils/sounds';
import {
  randomFreeCell,
  type EventCubeKind,
  type GridSize,
  type ObstacleType,
  type Point,
  type WordLevel,
} from '../utils/snakeEngine';
import type { SnakeWeatherKey } from './snakeWeather';

/**
 * Константы-механики змейки «Собери слово» — вынесены из экрана
 * `src/app/snake.tsx` (этап 5): таблицы уровней, шансы спавна предметов,
 * карта вида кубиков, аудио-карты погод. Тайминги жизни одного раунда
 * (карточка, полет звезды, подсказка, музыкальный старт…) остаются на экране.
 */

// ─────────────────────────────────────────────────────────
// БОМБЫ (волна v2, блок E)
// ─────────────────────────────────────────────────────────

/**
 * Вероятность, что очередной спавн целевой буквы добавит на поле бомбу 💣.
 * Максимум одна бомба на поле: пока бомба не съедена, ролл не делается
 * (проверка bombRef на экране). Значение зафиксировано волной v2 (2026-11-16).
 */
export const BOMB_SPAWN_CHANCE = 0.15;

/**
 * Чистый спавн бомбы: роллится `BOMB_SPAWN_CHANCE`; при успехе возвращает
 * случайную свободную клетку, иначе null. Занятые клетки (змейка, буква,
 * лужи, стены, порталы, бонусы, кубики) вызывающая сторона передаёт в `taken`.
 */
export function spawnBomb(
  taken: Point[],
  grid: GridSize,
  rand: () => number = Math.random,
): Point | null {
  if (rand() >= BOMB_SPAWN_CHANCE) return null;
  return randomFreeCell(taken, grid);
}

// ─────────────────────────────────────────────────────────
// СОБАКА 🐕 — предмет на поле и погоня за котом (волна v3, блок D)
// ─────────────────────────────────────────────────────────

/** Тиков погони без поимки — после этого оба исчезают (Q5) */
export const DOG_ESCAPE_TICKS = 15;

/**
 * Предмет-собака на поле: ТОЛЬКО когда на поле есть кот (иначе null).
 * Клетка — свободная; кот добавляется в занятые здесь.
 */
export function spawnDogItem(
  taken: Point[],
  grid: GridSize,
  catPos: Point | null,
): Point | null {
  if (!catPos) return null;
  return randomFreeCell([...taken, catPos], grid);
}

/** Шаг собаки к коту: 1 клетка по доминирующей оси (Q5) */
export function updateDog(dog: Point, catPos: Point | null): Point {
  if (!catPos) return dog;
  const dx = catPos.x - dog.x;
  const dy = catPos.y - dog.y;
  if (dx === 0 && dy === 0) return dog; // уже догнала
  const next = { ...dog };
  if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) next.x += Math.sign(dx);
  else next.y += Math.sign(dy);
  return next;
}

/** Поимка: клетки совпали — оба исчезают */
export function caughtDog(dog: Point, catPos: Point | null): boolean {
  return catPos != null && dog.x === catPos.x && dog.y === catPos.y;
}

/**
 * Кот убегает от собаки: шаг по доминирующей оси ОТ собаки; упёрся в край —
 * шаг по другой оси; зажат в углу — стоит на месте (собака догонит).
 */
export function updateFleeingCat(cat: Point, dog: Point, grid: GridSize): Point {
  const dx = cat.x - dog.x;
  const dy = cat.y - dog.y;
  const first: 'x' | 'y' = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  const second: 'x' | 'y' = first === 'x' ? 'y' : 'x';
  for (const axis of [first, second]) {
    const step = axis === 'x' ? Math.sign(dx) : Math.sign(dy);
    if (step === 0) continue;
    if (axis === 'x') {
      const nx = cat.x + step;
      if (nx < 0 || nx >= grid.cols) continue;
      return { x: nx, y: cat.y };
    }
    const ny = cat.y + step;
    if (ny < 0 || ny >= grid.rows) continue;
    return { x: cat.x, y: ny };
  }
  return cat;
}

// ─────────────────────────────────────────────────────────
// ЗМЕЙКА-ПОДРУГА 🐍 — помогает собирать буквы (волна v3, блок E)
// ─────────────────────────────────────────────────────────

/** Шанс, что очередной спавн буквы добавит предмет-подругу 🐍 */
export const FRIEND_SPAWN_CHANCE = 0.1;
/** Тиков на доставку — потом подруга исчезает (Q6) */
export const FRIEND_TIMEOUT_TICKS = 20;
/** Сколько клеток хвоста у подруги-спрайта */
export const FRIEND_TRAIL_LEN = 2;
/**
 * Темп подруги: 0.5 клетки/тик змейки (Q6 — иначе бесполезна). Шаг подруги —
 * каждые 2 тика кота/змейки; значение вычисляется под CAT_STEP_MS ниже
 * (см. FRIEND_STEP_MS export рядом с CAT_STEP_MS).
 */

/**
 * Предмет-подруга на поле: шанс FRIEND_SPAWN_CHANCE; «не более одной»
 * гарантирует вызывающий (не зовёт, пока предмет/подруга на поле).
 */
export function spawnFriendItem(
  taken: Point[],
  grid: GridSize,
  rand: () => number = Math.random,
): Point | null {
  if (rand() >= FRIEND_SPAWN_CHANCE) return null;
  return randomFreeCell(taken, grid);
}

/**
 * Шаг подруги к цели: первый шаг кратчайшего пути (BFS), обходя `blockers`
 * (стены, лужи, змейка). Путь не найден или стоим на цели — возвращает from.
 */
export function friendStep(
  from: Point,
  to: Point | null,
  blockers: Point[],
  grid: GridSize,
): Point {
  if (!to || (from.x === to.x && from.y === to.y)) return from;
  const key = (p: Point) => `${p.x},${p.y}`;
  const blocked = new Set(blockers.map(key));
  if (blocked.has(key(to))) return from; // цель непроходима — ждём
  const visited = new Set<string>([key(from)]);
  const parents = new Map<string, string>();
  const queue: Point[] = [from];
  let bestKey: string | null = null;
  while (queue.length > 0) {
    const p = queue.shift()!;
    if (p.x === to.x && p.y === to.y) {
      bestKey = key(p);
      break;
    }
    const neighbors: Point[] = [
      { x: p.x + 1, y: p.y },
      { x: p.x - 1, y: p.y },
      { x: p.x, y: p.y + 1 },
      { x: p.x, y: p.y - 1 },
    ];
    for (const n of neighbors) {
      if (n.x < 0 || n.y < 0 || n.x >= grid.cols || n.y >= grid.rows) continue;
      const k = key(n);
      if (visited.has(k) || blocked.has(k)) continue;
      visited.add(k);
      parents.set(k, key(p));
      queue.push(n);
    }
  }
  if (bestKey === null) return from; // пути нет — стоим (таймаут снимет)
  // Первый шаг пути: идём от цели назад, пока родитель не станет from
  let stepKey = bestKey;
  while (parents.get(stepKey) !== key(from)) {
    const up = parents.get(stepKey);
    if (!up) return from;
    stepKey = up;
  }
  const [x, y] = stepKey.split(',').map(Number);
  return { x: x!, y: y! };
}

/** Доставка: подруга в ≤ 1 клетке (манхэттен) от головы игрока */
export function friendDelivered(friendHead: Point, playerHead: Point): boolean {
  return Math.abs(friendHead.x - playerHead.x) + Math.abs(friendHead.y - playerHead.y) <= 1;
}

// ─────────────────────────────────────────────────────────
// УРОВНИ СЛОВ И МЕХАНИКИ (3.1, 3.2)
// ─────────────────────────────────────────────────────────

/** Уровень ограничивает максимальную длину слова: 1 → 3 буквы, 2 → 4, 3 → все */
export const LEVEL_MAX_LEN: Record<WordLevel, number> = { 1: 3, 2: 4, 3: 99 };

/**
 * 3.2: какие механики включены на каждом уровне слов. Первый раунд сессии
 * (3.1 онбординг) ВСЕГДА пустой — без кота/луж/кубиков/погоды, темп 600 мс.
 */
export const MECHANICS_BY_LEVEL: Record<
  WordLevel,
  {
    obstacles: number; // сколько лужиц
    stickyChance: number; // шанс паутины
    cat: boolean;
    walls: boolean;
    portals: boolean;
    cubes: boolean;
    weather: boolean;
  }
> = {
  1: { obstacles: 2, stickyChance: 0, cat: false, walls: false, portals: false, cubes: false, weather: false },
  2: { obstacles: 3, stickyChance: 0.2, cat: true, walls: false, portals: true, cubes: true, weather: true },
  3: { obstacles: 3, stickyChance: 0.2, cat: true, walls: true, portals: true, cubes: true, weather: true },
};

/** 3.1: пустой набор механик — раунд онбординга (голый холст) */
export const EMPTY_MECHANICS: {
  obstacles: number;
  stickyChance: number;
  cat: boolean;
  walls: boolean;
  portals: boolean;
  cubes: boolean;
  weather: boolean;
} = {
  obstacles: 0,
  stickyChance: 0,
  cat: false,
  walls: false,
  portals: false,
  cubes: false,
  weather: false,
};

/** Этап 3: стены — шанс 40 % на раунд, спавн через 4 с, живут 15 с;
 *  голова при столкновении отражается по нормали (3.4) */
export const WALL_CHANCE = 0.4;
export const WALL_SPAWN_DELAY_MS = 4000;
export const WALL_LIFETIME_MS = 15000;

/** 1.1: во сколько раз шаг по лужице медленнее */
export const SLOW_FACTOR = 1.5;
export const OBSTACLE_EMOJI: Record<ObstacleType, string> = {
  water: '💧',
  stone: '🪨',
  mud: '🟤',
  sticky: '🕸️',
};
/** Правка B: скорость — не менялись */
export const SPEED_STEP_MS = 20;
export const SPEED_MIN_MS = 380;
/** 3.3: на каком расстоянии (клетки) кот «близко» и когда мяукает предупреждение */
export const CAT_ALARM_DIST = 2;
export const CAT_WARN_DIST = 3;
/** 1.5: кот выходит на 4-буквенных словах (или в 50% коротких) через 3 с,
 *  шагает быстро — раз в 1,2 с; поймал — замерли на 1 с */
export const CAT_SPAWN_DELAY_MS = 3000;
export const CAT_STEP_MS = 1200;
/** Подруга: 0.5 клетки/тик змейки — шаг каждые 2 тика кота (Q6) */
export const FRIEND_STEP_MS = CAT_STEP_MS * 2;
export const CAT_FREEZE_MS = 1000;
/** 7.4 (соревнование с котом): включать только после настройки «сложность»
 *  в родительском контроле — для 2–4 лет слишком стрессово */
export const CAT_COMPETITION_ENABLED = false;
/**
 * Этап 2: кубик-событие на холсте — шанс 40 %, появляется через 3 с,
 * живёт 8 с; тапы до порога вида → награда (3 вида — см. CUBE_VIEW, 2.6).
 */
export const CUBE_CHANCE = 0.4;
export const CUBE_SPAWN_DELAY_MS = 3000;
export const CUBE_LIFETIME_MS = 8000;
/** Сколько тапов нужно на каждый вид кубика */
export const CUBE_TAPS_BY_KIND: Record<EventCubeKind, number> = {
  stars: 5,
  speed: 5,
  grow: 5,
};
/** Как кубик выглядит (эмодзи + фон + форма) — токены theme.ts.
 *  2.5: молния ⚡ — ромб (синий), ⭐ / 🎈 — квадрат «подарок» (свои цвета) */
export const CUBE_VIEW: Record<
  EventCubeKind,
  { emoji: string; bg: string; diamond?: boolean }
> = {
  stars: { emoji: '⭐', bg: APP_THEME.accentGold },
  speed: { emoji: '⚡', bg: APP_THEME.accentBlue, diamond: true },
  grow: { emoji: '🎈', bg: APP_THEME.accentOrange },
};
/** Кубик «скорость»: множитель тика (быстрее — шаг короче) и длительность буста */
export const CUBE_SPEED_BOOST = 0.7;
export const CUBE_SPEED_BOOST_MS = 5000;
/** Кубик «шарик»: на сколько сегментов растёт змейка и на сколько долго */
export const CUBE_GROW_LEN = 2;
export const CUBE_GROW_MS = 5000;
/**
 * Этап 3: магнит 🧲 — на 4+ буквенных словах шанс 20 %; съели — следующие
 * 3 буквы появляются в радиусе 2 клеток от головы (упрощённый «магнит»)
 */
export const MAGNET_CHANCE = 0.2;
export const MAGNET_SPAWN_DELAY_MS = 2000;
export const MAGNET_RADIUS = 2;
export const MAGNET_LETTERS = 3;
/** Этап 3: паутина 🕸️ — 20 % препятствий; не замедляет, прилипает на 1 с */
export const OBSTACLE_STICKY_CHANCE = 0.2;
export const STICKY_MS = 1000;
/** Этап 3: серия 🔥 — буквы подряд без луж/паутины/кота; звезда только на ×10
 *  (ребаланс 2026-11-13: награда за ×5 убрана, ×10 — было 5, стало 2) */
export const STREAK_HERO = 5;
export const STREAK_LEGEND = 10;
export const STREAK_STARS_LEGEND = 2;
/** 2.1: пороги всплывающего тоста 🔥 и его длительность (1,5 с) */
export const STREAK_TOAST_AT = [3, 5, 10];
export const STREAK_TOAST_MS = 1500;
/** 4.4/4.5: тост «новый бейдж» / «ежедневная награда» — крупнее и дольше */
export const GAME_TOAST_MS = 2600;
/** (7.3/сезоны заменены погодами: шансы и фильтр — см. data/snakeWeather.ts) */
/**
 * 3.1: фоновая мелодия. Файла пока НЕТ — graceful fallback: функции
 * startMusic/stopMusic ничего не делают, пока тут null.
 * TODO: добавить require('.../assets/sounds/snake_bg.mp3'), когда будет файл.
 */
export const MUSIC_FILE: number | null = null;

/**
 * Этап 4: фоновые звуки погод. Файлов пока НЕТ — graceful fallback:
 * startWeatherSound/stopWeatherSound ничего не играют, пока тут null.
 * TODO: положить короткие бесшовные луп-mp3 в assets/sounds/ и вписать
 * require(...) под каждую погоду (дождь — шум, ночь — сверчки и т.п.).
 */
export const WEATHER_SOUND_FILES: Record<SnakeWeatherKey, number | null> = {
  sunny: require('../../assets/sounds/weather_sunny.mp3'),
  rain: require('../../assets/sounds/weather_rain.mp3'),
  snow: require('../../assets/sounds/weather_snow.mp3'),
  fog: null, // файла нет (владелец записал 5 из 6) — тихо, без крэша
  autumn: require('../../assets/sounds/weather_autumn.mp3'),
  night: require('../../assets/sounds/weather_night.mp3'),
};

/**
 * Громкость погодных лупов — выровнена ПО ЗАМЕРУ (Mmax, ffprobe ebur128):
 * gain_dB = −28 − Mmax(файла), линейно. Без этого rain играл бы на 10 dB
 * громче night: записи владельца сделаны на разных уровнях. Цель −28 LUFS
 * Mmax = тихий фон поверх музыки;-playLoop НЕ читает SOUND_PARAMS — тут
 * таблица громкостей, как было у 0.25 ранее.
 */
export const WEATHER_LOOP_VOLUME: Record<SnakeWeatherKey, number> = {
  sunny: 0.274, // −16.77 → −28
  rain: 0.852, // −26.61 → −28
  snow: 0.199, // −13.98 → −28
  fog: 0.25, // файла нет — не играется (число не используется)
  autumn: 0.672, // −24.54 → −28
  night: 0.153, // −11.72 → −28
};

/**
 * 2026-11-03 (D4): ГОЛОС погоды — не лупы, а записи из actions/ (тот же
 * движок, что фразы). Все шесть есть на диске, ключ = имя файла без .mp3:
 *   sunny → solnechno.mp3 («Солнечно!» — как introLabel, не «Солнце!»)
 *   rain  → dojd.mp3      snow → sneg.mp3     fog → tuman.mp3
 *   autumn→ osen.mp3      night→ noch.mp3
 * ⚠️ Не путать с WEATHER_SOUND_FILES выше — там фоновые ЛУПЫ (weather_*.mp3),
 * это отдельный слой, он не трогается.
 */
export const WEATHER_VOICE_KEY: Record<SnakeWeatherKey, string> = {
  sunny: 'solnechno',
  rain: 'dojd',
  snow: 'sneg',
  fog: 'tuman',
  autumn: 'osen',
  night: 'noch',
};

/** Этап 4: звук срабатывания кубика — свой у каждого вида */
export const CUBE_SFX: Record<EventCubeKind, SoundName> = {
  stars: 'win',
  speed: 'win',
  grow: 'star',
};

/** 1.3: символы брызг при наезде на лужицу/камешек/грязь/паутину */
export const SPLASH_MS = 500;
export const SPLASH_CHARS: Record<ObstacleType, string[]> = {
  water: ['💧', '💦', '💧'],
  stone: ['🪨', '💥', '🪨'],
  mud: ['🟤', '💨', '🟤'],
  sticky: ['💨', '🕸️', '💨'],
};

/** 2.1: портал 🌪️ — пара связанных клеток; шанс на раунд (4+ букв) */
export const PORTAL_CHANCE = 0.3;
export const PORTAL_SPAWN_DELAY_MS = 2500;
/** 2.2: доля подвижных лужиц и их период */
export const MOVING_CHANCE = 0.2;
export const MOVING_STEP_MS = 2000;
/** 2.3: буква прячется, если её не съели за 8 с */
export const LETTER_HIDE_MS = 8000;
/** 2.5: бонусная звезда ⭐ на поле */
export const BONUS_CHANCE = 0.3;
export const BONUS_SPAWN_DELAY_MS = 1500;
/** 3.3: магический кружок 🌈 → смена погоды на раунд (этап 6: шанс и набор
 *  погод — по уровню слов; спавн через 3 с) */
export const MAGIC_SPAWN_DELAY_MS = 3000;
/** Этап 6: шанс погоды (появления 🌈) на раунд по уровню слов */
export const WEATHER_CHANCE_BY_LEVEL: Record<WordLevel, number> = {
  // Волна 3F: в ~2 раза чаще (было 0.2/0.35/0.5); 100 % не даём — погода
  // остаётся «событием». Первый раунд сессии погоды не получает,
  // WEATHERS_BY_LEVEL и speedMultiplier не тронуты.
  1: 0.4,
  2: 0.55,
  3: 0.7,
};
/**
 * Волна v4 (E): первый уровень слов — темп шага ×1.15 (≈ −13 % скорости):
 * база 380 мс → 437 мс. Уровни 2–3 не тронуты. Касается только шага змейки;
 * кот/собака/подруга живут на своих таймерах.
 */
export const LEVEL_1_STEP_FACTOR = 1.15;

/**
 * Волна v4 (C): дискотека при съедании буквы — не чаще раза в 500 мс
 * (быстрые серии букв не копят слои; новый праздник сбрасывает старый).
 */
export const DISCO_COOLDOWN_MS = 500;
export function discoAllowed(lastAt: number, now: number): boolean {
  return now - lastAt >= DISCO_COOLDOWN_MS;
}
/** Этап 6: доступные погоды по уровню слов — простые → все шесть */
export const WEATHERS_BY_LEVEL: Record<WordLevel, SnakeWeatherKey[]> = {
  1: ['sunny', 'rain'],
  2: ['sunny', 'rain', 'snow', 'fog'],
  3: ['sunny', 'rain', 'snow', 'fog', 'autumn', 'night'],
};
/** 5.1: гладим змейку (ёжик-помощник убран 2026-11-03 — он дублировал HintArrow) */
export const HEART_MS = 700; // полёт сердечка
/** 1.5: награда на каждые N собранных слов — модалка + ⭐ */
export const WORDS_FOR_BONUS = 10;
/** Ребаланс 2026-11-13: бонус модалки «Собрал 10 слов!» — было 5 ⭐ */
export const WORDS_BONUS_STARS = 3;
/** Длительность вспышки ✨ при съедании */
export const SPARK_MS = 700;

/** След (2.1): через сколько кружок следа растворяется и сколько их может висеть */
export const TRAIL_MS = 400;
export const TRAIL_MAX = 9;
/** 4.3: след — радужный, цвета по кругу (токены theme.ts) */
export const RAINBOW_LEN = APP_THEME.rainbowColors.length;

export const SPARK_CHARS = ['✨', '⭐', '🌟'];
