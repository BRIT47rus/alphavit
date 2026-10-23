/**
 * Змейка — «Собери слово» 🐍
 *
 * Упрощённая змейка для детей 2–7 лет: без смерти, без стен (wrap-around),
 * медленный ход. Змейка собирает буквы загаданного слова ПО ОЧЕРЕДИ:
 * первая буква уже «в животе», на холсте появляется следующая.
 * Съел все — карточка с картинкой слова, озвучка и +2 ⭐, потом новое слово.
 *
 * Платформы: iOS / Android / Web (Яндекс Игры).
 * Управление: УДЕРЖАНИЕ касания по холсту (палец/ЛКМ) — змейка рулится
 * к точке касания непрерывно, пока держишь; на вебе также зажатая ПКМ.
 * Направление — по вектору «голова → точка», 8 секторов (диагонали есть),
 * поэтому за счёт непрерывного руления змейка идёт в любую из 360°.
 * Разворот на 180° мгновенно — запрещён.
 */
import * as Speech from 'expo-speech';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import Confetti from '../components/study/Confetti'; // 2.5: общий конфетти из «Алфавита»
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  Image,
  Platform,
  StyleSheet,
  SafeAreaView,
  PanResponder,
  TouchableOpacity,
} from 'react-native';
import type { GestureResponderEvent, ViewStyle } from 'react-native';import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  useAnimatedReaction,
  useFrameCallback,
  runOnJS,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  withDelay,
  cancelAnimation,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import type { SharedValue, FrameInfo } from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { LETTER_COLORS } from '../utils/studyColors';
import { readableTextOn } from '../utils/contrast';
import { playSfx, refreshSoundSettings, type SoundName } from '../utils/sounds';
import { playLoop, type LoopHandle } from '../utils/audioEngine';
import { onPlatformPause } from '../utils/yandex';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import {
  addStars,
  getBestScores,
  getStars,
  incrementBestScore,
} from '../utils/storage';
import { pickSnakeWeather, type SnakeWeather, type SnakeWeatherKey } from '../data/snakeWeather';
import SnakeWeatherLayer from '../components/snake/WeatherLayer';
import Svg, { Circle } from 'react-native-svg'; // 2.5: круговой прогресс кубика
// Этап 4: слова, категории, альбом/бейджи/ежедневная награда и настройки
// родительской зоны живут в отдельных модулях
import type { GameWord } from '../data/snakeWords';
import { wordsForCategory, type SnakeCategory } from '../data/snakeCategories';
import {
  SNAKE_LEVEL_KEY as LEVEL_KEY,
  SNAKE_SKIN_KEY as SKIN_KEY,
  DEFAULT_SNAKE_PARENT,
  SNAKE_SPEED_FACTOR,
  SNAKE_DAILY_STARS,
  awardSnakeBadges,
  claimSnakeDailyReward,
  loadSnakeCategory,
  loadSnakeParentSettings,
  markWordCollected,
  type SnakeParentSettings,
} from '../utils/snakeStorage';

// ─────────────────────────────────────────────────────────
// ТИПЫ
// ─────────────────────────────────────────────────────────

// 4.1: слово и список слов живут в data/snakeWords.ts (их использует альбом)

/** Координата в сетке холста: 0..GRID-1 (для объектов: буква, лужи, стены…) */
type Point = { x: number; y: number };

/** Координата в ПИКСЕЛЯХ холста: 0..boardSize (внутренние точки змейки) */
type PixelPoint = { x: number; y: number };

/** Нормализовать угол в диапазон -PI..PI */
function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Правка B: вектор «голова → точка касания» в УГОЛ (радианы, 0 = вправо,
 * вниз = +PI/2). Без секторов — полный 360°. null — касание у самой головы.
 */
function vectorToAngle(dx: number, dy: number, minDist: number): number | null {
  if (Math.hypot(dx, dy) < minDist) return null;
  return Math.atan2(dy, dx);
}

/** Центр клетки в пикселях (объекты живут на сетке, змейка — в пикселях) */
function cellCenter(c: Point, cell: number): PixelPoint {
  return { x: c.x * cell + cell / 2, y: c.y * cell + cell / 2 };
}

/** Есть ли касание головой (dist < порога) */
function near(a: PixelPoint, b: PixelPoint, dist: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < dist;
}

/**
 * Кратчайшая дельта через край холста (для rope-follow через wrap):
 * например dx = boardSize - 2 → читается как -2 («перейди край»)
 */
function wrapDelta(d: number, size: number): number {
  if (d > size / 2) return d - size;
  if (d < -size / 2) return d + size;
  return d;
}

/** Стартовая змейка в пикселях: голова в центре, два сегмента позади (справа→влево, угол 0) */
function createInitialSnake(boardSize: number, cell: number): PixelPoint[] {
  const head = { x: boardSize / 2, y: boardSize / 2 };
  return [
    head,
    { x: head.x - cell, y: head.y },
    { x: head.x - cell * 2, y: head.y },
  ];
}

/** След за змейкой (2.1): исчезающий кружок на месте ушедшего хвоста */
type Trail = { id: number; pos: PixelPoint; color: string };

/** Лужицы-замедлители (1.1) + паутины (этап 3): прилипает на 1 с */
type ObstacleType = 'water' | 'stone' | 'mud' | 'sticky';
type Obstacle = { id: number; x: number; y: number; type: ObstacleType; moving: boolean };

/** Этап 2 (2.6): вид награды событийного кубика — ТРИ вида: ⭐ / ⚡ / 🎈 */
type EventCubeKind = 'stars' | 'speed' | 'grow';

/** Этап 3: событийный кубик 🎁 — ребёнок тапает N раз за время жизни → награда */
type EventCube = {
  id: number;
  x: number; // клетка на холсте
  y: number;
  taps: number; // сколько тапов уже отработано
  tapsNeeded: number;
  kind: EventCubeKind;
};

/** Этап 3: стены — фигуры из 2–5 клеток; голова в клетку стены не проходит,
 *  а отражается по нормали стены (3.4; без смерти, как у всего поля) */
type WallShape = 'line' | 'l-shape' | 'square' | 'zigzag';

type Wall = {
  id: number;
  cells: Point[];
};

/**
 * Направление движения (правка B): УГЛАМИ —
 * `angleRef`/`headAngleShared` (радианы, 0 = вправо). Никаких
 * дискретных направлений: полный 360°.
 */

type GameState = 'playing' | 'won' | 'transitioning' | 'cat-caught';

// ─────────────────────────────────────────────────────────
// СЛОВА
// ─────────────────────────────────────────────────────────
// ⚠️ Список слов вынесен в data/snakeWords.ts (4.1) — его использует также
// экран «Альбом слов». Пути картинок сверены с LETTER_VARIANTS в alphabet.ts.

// ─────────────────────────────────────────────────────────
// УРОВНИ СЛОВ И СКИНЫ (3.1, 3.2)
// ⚠️ WORDS не расширяется — уровни только фильтруют по длине.
// ─────────────────────────────────────────────────────────

type WordLevel = 1 | 2 | 3;

/** Уровень ограничивает максимальную длину слова: 1 → 3 буквы, 2 → 4, 3 → все */
const LEVEL_MAX_LEN: Record<WordLevel, number> = { 1: 3, 2: 4, 3: 99 };

/**
 * 3.2: какие механики включены на каждом уровне слов. Первый раунд сессии
 * (3.1 онбординг) ВСЕГДА пустой — без кота/луж/кубиков/погоды, темп 600 мс.
 */
const MECHANICS_BY_LEVEL: Record<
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
const EMPTY_MECHANICS: {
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

/** Слово будущего раунда: фильтр по уровню и категории, без повтора предыдущего (3.1/4.2) */
function pickRandomWord(
  exclude: GameWord | undefined,
  maxLen: number,
  category: SnakeCategory,
): GameWord {
  const base = wordsForCategory(category);
  const byLen = base.filter((w) => w.word.length <= maxLen);
  // В узкой категории слов нужной длины может не быть (еда — 4+ букв):
  // тогда уровень уступает категории, иначе ребёнок не увидит «свои» слова.
  const source = byLen.length > 0 ? byLen : base;
  let pool = source.filter((w) => w.word !== exclude?.word);
  if (pool.length === 0) pool = source;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

// 4.3: ключи уровня/скина — в utils/snakeStorage.ts (их пишет и родительская зона)
type Skin = 'classic' | 'rainbow' | 'fire' | 'ice';

/**
 * Этап 2 (2.6): панельные события (winter/lightning/disco/colorChange/
 * magnet/starRain) УДАЛЕНЫ — победа над «событийным шумом». Магнит остаётся
 * отдельным предметом на поле (magnetPos), молния — кубик-кнопка в панели.
 */

/** Этап 3: стены — шанс 40 % на раунд, спавн через 4 с, живут 15 с;
 * голова при столкновении отражается по нормали (3.4) */
const WALL_CHANCE = 0.4;
const WALL_SPAWN_DELAY_MS = 4000;
const WALL_LIFETIME_MS = 15000;

/** Загрузка/сохранение уровня и скина — try/catch безопасно (не критично для игры) */
async function loadSnakeLevel(): Promise<WordLevel> {
  try {
    const v = await AsyncStorage.getItem(LEVEL_KEY);
    const n = v ? parseInt(v, 10) : 1;
    return n === 2 || n === 3 ? (n as WordLevel) : 1;
  } catch {
    return 1;
  }
}
async function saveSnakeLevel(level: WordLevel): Promise<void> {
  try {
    await AsyncStorage.setItem(LEVEL_KEY, String(level));
  } catch {}
}
/** Скин только читается: переключается в родительской зоне (4.3) */
async function loadSnakeSkin(): Promise<Skin> {
  try {
    const v = await AsyncStorage.getItem(SKIN_KEY);
    if (v === 'rainbow' || v === 'fire' || v === 'ice' || v === 'classic') return v;
  } catch {}
  return 'classic';
}

/**
 * Случайная свободная клетка (не входящая в `taken`), 100 попыток — с запасом.
 * Используется для целевой буквы, лужиц (1.1) и кота (1.5).
 * gridMax — верхняя граница координат (исключительно).
 */
function randomFreeCell(taken: Point[], gridMax: number): Point {
  let pos: Point = { x: 0, y: 0 };
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = {
      x: Math.floor(Math.random() * gridMax),
      y: Math.floor(Math.random() * gridMax),
    };
    if (!taken.some((t) => t.x === candidate.x && t.y === candidate.y)) {
      pos = candidate;
      break;
    }
  }
  return pos;
}

/**
 * Этап 3: свободная клетка В РАДИУСЕ `radius` (чебышев) от `head` — магнитный
 * след. Смещения заворачиваются через край (wrap), как и ход змейки;
 * 100 попыток, иначе — обычная случайная клетка.
 */
function randomFreeCellNear(
  head: Point,
  radius: number,
  taken: Point[],
  gridMax: number,
): Point {
  for (let attempt = 0; attempt < 100; attempt++) {
    const dx = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
    const dy = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
    const candidate = {
      x: (head.x + dx + gridMax) % gridMax,
      y: (head.y + dy + gridMax) % gridMax,
    };
    if (!taken.some((t) => t.x === candidate.x && t.y === candidate.y)) {
      return candidate;
    }
  }
  return randomFreeCell(taken, gridMax);
}

/**
 * Этап 3: сгенерировать стену случайной формы (line / l-shape / square /
 * zigzag), чьи клетки свободны (нет в `taken`). Клетки заворачиваются через
 * край холста, как ход змейки. Стена валидна, если набралось ≥ 2 клеток.
 */
function createWall(gridMax: number, taken: Point[]): Wall | null {
  const shapes: WallShape[] = ['line', 'l-shape', 'square', 'zigzag'];
  const shape = shapes[Math.floor(Math.random() * shapes.length)]!;

  const start = randomFreeCell(taken, gridMax);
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
        ? { x: (start.x + i) % gridMax, y: start.y }
        : { x: start.x, y: (start.y + i) % gridMax };
      if (free(c)) cells.push(c);
    }
  } else if (shape === 'l-shape') {
    // L-образная: сторона + примыкающая клетка
    const dx = Math.random() < 0.5 ? 1 : -1;
    const dy = Math.random() < 0.5 ? 1 : -1;
    const c1 = { x: (start.x + dx + gridMax) % gridMax, y: start.y };
    const c2 = { x: start.x, y: (start.y + dy + gridMax) % gridMax };
    [c1, c2].forEach((c) => {
      if (free(c)) cells.push(c);
    });
  } else if (shape === 'square') {
    // Квадрат 2×2 (три новых клетки)
    const right = (start.x + 1) % gridMax;
    const down = (start.y + 1) % gridMax;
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
    const c1 = { x: (start.x + dx + gridMax) % gridMax, y: start.y };
    const c2 = { x: (start.x + dx + gridMax) % gridMax, y: (start.y + 1) % gridMax };
    [c1, c2].forEach((c) => {
      if (free(c)) cells.push(c);
    });
  }

  if (cells.length < 2) return null; // не получилась фигура — стены нет
  return { id: Date.now(), cells };
}

// ─────────────────────────────────────────────────────────
// КОНСТАНТЫ
// ─────────────────────────────────────────────────────────

/**
 * Длина змейки: голова + круги с уже собранными буквами + один пустой
 * зелёный круг — куда «упадёт» следующая съеденная буква.
 * Последняя буква слова закрывает последний круг (пустой хвост не нужен).
 */
const snakeLength = (collected: number, wordLen: number): number =>
  1 + collected + (collected < wordLen ? 1 : 0);

/** Через сколько показать стрелку-подсказку, если ребёнок не двигается */
const HINT_DELAY_MS = 10000;
/** Пауза перед спавном следующей буквы (чтобы вспышка съедания прошла) */
const EAT_SPAWN_DELAY_MS = 400;
/** Когда показать карточку победы */
const CARD_DELAY_MS = 500;
/** 3.7: звезда из карточки в чип ⭐ — размер, задержка старта и полёт */
const FLY_STAR_SIZE = 44;
const FLY_STAR_DELAY_MS = 400;
const FLY_STAR_MS = 600;
/** 2.5: фанфары (второй звук) после победного звука */
const STAR_FANFARE_MS = 200;
/** 1.1: во сколько раз шаг по лужице медленнее */
const SLOW_FACTOR = 1.5;
const OBSTACLE_EMOJI: Record<ObstacleType, string> = {
  water: '💧',
  stone: '🪨',
  mud: '🟤',
  sticky: '🕸️',
};
/** Правка B: скорость — не менялись */
const SPEED_STEP_MS = 20;
const SPEED_MIN_MS = 380;
/** Этап 3: мягкий старт — первый раунд разгоняется 600 мс → штатный за 2 с */
const SOFT_START_MS = 2000;
const SOFT_START_DELAY_MS = 600;
/**
 * 3.5: «ребёнок отвлёкся» — без ввода 3 с шаг вдвое медленнее, 6 с — движение
 * встаёт совсем (любой ввод возвращает игру). При reduceMotion не замедляем.
 */
const IDLE_SLOW_MS = 3000;
const IDLE_PAUSE_MS = 6000;
/** 3.3: на каком расстоянии (клетки) кот «близко» и когда мяукает предупреждение */
const CAT_ALARM_DIST = 2;
const CAT_WARN_DIST = 3;
/** 1.5: кот выходит на 4-буквенных словах (или в 50% коротких) через 3 с,
 *  шагает быстро — раз в 1,2 с; поймал — замерли на 1 с */
const CAT_SPAWN_DELAY_MS = 3000;
const CAT_STEP_MS = 1200;
const CAT_FREEZE_MS = 1000;
/** 7.4 (соревнование с котом): включать только после настройки «сложность»
 *  в родительском контроле — для 2–4 лет слишком стрессово */
const CAT_COMPETITION_ENABLED = false;
/** (7.2: механика буквы-сюрприза 🎁 удалена — цель всегда настоящая буква;
 *  🎁 остаётся только в карточке победы как награда) */
/**
 * Этап 2: кубик-событие на холсте — шанс 40 %, появляется через 3 с,
 * живёт 8 с; тапы до порога вида → награда (3 вида — см. CUBE_VIEW, 2.6).
 */
const CUBE_CHANCE = 0.4;
const CUBE_SPAWN_DELAY_MS = 3000;
const CUBE_LIFETIME_MS = 8000;
/** Сколько тапов нужно на каждый вид кубика */
const CUBE_TAPS_BY_KIND: Record<EventCubeKind, number> = {
  stars: 5,
  speed: 5,
  grow: 5,
};
/** Как кубик выглядит (эмодзи + фон + форма) — токены theme.ts.
 *  2.5: молния ⚡ — ромб (синий), ⭐ / 🎈 — квадрат «подарок» (свои цвета) */
const CUBE_VIEW: Record<
  EventCubeKind,
  { emoji: string; bg: string; diamond?: boolean }
> = {
  stars: { emoji: '⭐', bg: APP_THEME.accentGold },
  speed: { emoji: '⚡', bg: APP_THEME.accentBlue, diamond: true },
  grow: { emoji: '🎈', bg: APP_THEME.accentOrange },
};
/** Кубик «скорость»: множитель тика (быстрее — шаг короче) и длительность буста */
const CUBE_SPEED_BOOST = 0.7;
const CUBE_SPEED_BOOST_MS = 5000;
/** Кубик «шарик»: на сколько сегментов растёт змейка и на сколько долго */
const CUBE_GROW_LEN = 2;
const CUBE_GROW_MS = 5000;
/* 2.6: кубики «множитель»/«мишень»/«перекраска» удалены —
 * их константы и refs (multiplierLeft/scoreMultiplier) тоже. */
/**
 * Этап 3: магнит 🧲 — на 4+ буквенных словах шанс 20 %; съели — следующие
 * 3 буквы появляются в радиусе 2 клеток от головы (упрощённый «магнит»)
 */
const MAGNET_CHANCE = 0.2;
const MAGNET_SPAWN_DELAY_MS = 2000;
const MAGNET_RADIUS = 2;
const MAGNET_LETTERS = 3;
/** Этап 3: паутина 🕸️ — 20 % препятствий; не замедляет, прилипает на 1 с */
const OBSTACLE_STICKY_CHANCE = 0.2;
const STICKY_MS = 1000;
/** Этап 3: серия 🔥 — буквы подряд без луж/паутины/кота; награды на 5 и 10 */
const STREAK_HERO = 5;
const STREAK_LEGEND = 10;
const STREAK_STARS_HERO = 3;
const STREAK_STARS_LEGEND = 5;
/** 2.1: пороги всплывающего тоста 🔥 и его длительность (1,5 с) */
const STREAK_TOAST_AT = [3, 5, 10];
const STREAK_TOAST_MS = 1500;
/** 4.4/4.5: тост «новый бейдж» / «ежедневная награда» — крупнее и дольше */
const GAME_TOAST_MS = 2600;
/** (7.3/сезоны заменены погодами: шансы и фильтр — см. data/snakeWeather.ts) */
/**
 * 3.1: фоновая мелодия. Файла пока НЕТ — graceful fallback: функции
 * startMusic/stopMusic ничего не делают, пока тут null.
 * TODO: добавить require('.../assets/sounds/snake_bg.mp3'), когда будет файл.
 */
const MUSIC_FILE: number | null = null;

/**
 * Этап 4: фоновые звуки погод. Файлов пока НЕТ — graceful fallback:
 * startWeatherSound/stopWeatherSound ничего не играют, пока тут null.
 * TODO: положить короткие бесшовные луп-mp3 в assets/sounds/ и вписать
 * require(...) под каждую погоду (дождь — шум, ночь — сверчки и т.п.).
 */
const WEATHER_SOUND_FILES: Record<SnakeWeatherKey, number | null> = {
  sunny: null,
  rain: null, // TODO: require('../assets/sounds/weather_rain.mp3'),
  snow: null, // TODO: require('../assets/sounds/weather_snow.mp3'),
  fog: null,
  autumn: null, // TODO: require('../assets/sounds/weather_autumn.mp3'),
  night: null, // TODO: require('../assets/sounds/weather_night.mp3'),
};

/** Этап 4: звук срабатывания кубика — свой у каждого вида */
const CUBE_SFX: Record<EventCubeKind, SoundName> = {
  stars: 'win',
  speed: 'win',
  grow: 'star',
};

/** 1.3: символы брызг при наезде на лужицу/камешек/грязь/паутину */
const SPLASH_MS = 500;
const SPLASH_CHARS: Record<ObstacleType, string[]> = {
  water: ['💧', '💦', '💧'],
  stone: ['🪨', '💥', '🪨'],
  mud: ['🟤', '💨', '🟤'],
  sticky: ['💨', '🕸️', '💨'],
};

/** 2.1: портал 🌪️ — пара связанных клеток; шанс на раунд (4+ букв) */
const PORTAL_CHANCE = 0.3;
const PORTAL_SPAWN_DELAY_MS = 2500;
/** 2.2: доля подвижных лужиц и их период */
const MOVING_CHANCE = 0.2;
const MOVING_STEP_MS = 2000;
/** 2.3: буква прячется, если её не съели за 8 с */
const LETTER_HIDE_MS = 8000;
/** 2.5: бонусная звезда ⭐ на поле */
const BONUS_CHANCE = 0.3;
const BONUS_SPAWN_DELAY_MS = 1500;
/** 3.3: магический кружок 🌈 → смена погоды на раунд (этап 6: шанс и набор
 *  погод — по уровню слов; спавн через 3 с) */
const MAGIC_SPAWN_DELAY_MS = 3000;
/** Этап 6: шанс погоды (появления 🌈) на раунд по уровню слов */
const WEATHER_CHANCE_BY_LEVEL: Record<WordLevel, number> = { 1: 0.2, 2: 0.35, 3: 0.5 };
/** Этап 6: доступные погоды по уровню слов — простые → все шесть */
const WEATHERS_BY_LEVEL: Record<WordLevel, SnakeWeatherKey[]> = {
  1: ['sunny', 'rain'],
  2: ['sunny', 'rain', 'snow', 'fog'],
  3: ['sunny', 'rain', 'snow', 'fog', 'autumn', 'night'],
};
/** 5.1/5.2: гладим змему и помощник-ёжик в углу */
const PET_BLINK_MS = 300; // глаза закрыты при гладьбе
const HEART_MS = 700; // полёт сердечка
const HELPER_ALERT_MS = 5000; // бездействие → стрелка к букве
const HELPER_HAPPY_MS = 1300; // прыжки радости после съедания
/** Когда уйти на новое слово (500 + 2500 = 3000 от момента победы) */
const NEXT_ROUND_MS = 3000;
/** 1.5: награда на каждые N собранных слов — модалка + ⭐ */
const WORDS_FOR_BONUS = 10;
const WORDS_BONUS_STARS = 5;
/** 1.5: длительность бар-анимации ширины */
const WORD_BAR_MS = 600;
/** Длительность вспышки ✨ при съедании */
const SPARK_MS = 700;

/** След (2.1): через сколько кружок следа растворяется и сколько их может висеть */
const TRAIL_MS = 400;
const TRAIL_MAX = 9;
/** 4.3: след — радужный, цвета по кругу (токены theme.ts) */
const RAINBOW_LEN = APP_THEME.rainbowColors.length;

/** Похвала при победе (3.4): случайная фраза без повтора подряд */
type Praise = { text: string; pitch: number };
/**
 * 3.6: 12 фраз похвалы — ребёнок слышит разную реакцию, а не одну и ту же
 * (случайно, без повтора подряд). Питч — «голос» каждой фразы.
 */
const PRAISE_PHRASES: Praise[] = [
  { text: 'Молодец!', pitch: 1.3 },
  { text: 'Супер!', pitch: 1.4 },
  { text: 'Ух ты!', pitch: 1.5 },
  { text: 'Здорово!', pitch: 1.35 },
  { text: 'Отлично!', pitch: 1.3 },
  { text: 'Вот это да!', pitch: 1.45 },
  { text: 'Как здорово!', pitch: 1.3 },
  { text: 'Ты справился!', pitch: 1.25 },
  { text: 'Здорово получилось!', pitch: 1.3 },
  { text: 'Умница!', pitch: 1.4 },
  { text: 'Победа!', pitch: 1.5 },
  { text: 'Класс!', pitch: 1.45 },
];

/** Случайная похвала, не совпадающая с предыдущей (prev — её индекс) */
function nextPraise(prev: number): { praise: Praise; index: number } {
  let idx = Math.floor(Math.random() * PRAISE_PHRASES.length);
  if (idx === prev) idx = (idx + 1) % PRAISE_PHRASES.length;
  return { praise: PRAISE_PHRASES[idx]!, index: idx };
}

const SPARK_CHARS = ['✨', '⭐', '🌟'];

// ─────────────────────────────────────────────────────────
// ДОЧЕРНИЕ КОМПОНЕНТЫ ХОЛСТА
// ─────────────────────────────────────────────────────────

/**
 * Один сегмент змейки (анти-джиттер). Позиция живёт ТОЛЬКО в shared values:
 * тик обновляет массив targetsShared в UI-потоке, и каждый сегмент через
 * useAnimatedReaction мгновенно (±1 кадр, без ожидания React-рендера)
 * запускает tween к новой клетке. Wrap-around / портал (прыжок > 1,5 клетки)
 * — мгновенный телепорт, чтобы не «скользить» через весь холст.
 * Обёрнут в React.memo — рендер только при смене видимых пропсов
 * (позиция в пропсы больше не входит, поэтому тик НЕ перерисовывает сегменты).
 */
const SnakeSegment = React.memo(
  function SnakeSegmentInner({
    index,
    targetsShared,
    durationShared,
    headAngle,
    cell,
    diameter,
    color,
    isHead,
    reduceMotion,
    letter,
    blink,
  }: {
    /** Позиция сегмента в змейке: 0 — голова */
    index: number;
    /** Целевые ПИКСЕЛЬНЫЕ позиции всех сегментов — тик пишет их в UI-поток */
    targetsShared: SharedValue<PixelPoint[]>;
    /** Длительность tween текущего шага (мс) — ровно задержка шага */
    durationShared: SharedValue<number>;
    /** Общий угол головы (радианы) — глаза следят на worklet-е */
    headAngle: SharedValue<number>;
    cell: number;
    diameter: number;
    color: string;
    isHead: boolean;
    reduceMotion: boolean;
    /** Буква слова, уже «съеденная» этим кругом (undefined — пустой круг) */
    letter?: string;
    /** 5.1: ребёнок гладит голову — глаза закрыты */
    blink?: boolean;
  }) {
    const pad = (cell - diameter) / 2;

    // Инициализация — сразу на целевой пиксельной позиции: новый сегмент
    // (при росте змейки) появляется на месте, без «въезда»
    const x = useSharedValue(targetsShared.value[index]?.x ?? 0);
    const y = useSharedValue(targetsShared.value[index]?.y ?? 0);

    // ГЛАВНОЕ (анти-джиттер): реакция срабатывает МГНОВЕННО, как только тик
    // обновил targetsShared — tween стартует в UI-потоке с точностью ±1 кадр.
    // Раньше: tick → setState → render → useLayoutEffect → tween (20–80 мс
    // гуляющей задержки = рывки). Цели уже в пикселях — без cell-умножений.
    useAnimatedReaction(
      () => targetsShared.value[index],
      (curr) => {
        if (!curr) return;
        const tx = curr.x;
        const ty = curr.y;
        // Прыжок через край (wrap/портал > 1,5 клетки) или «Уменьшить
        // движение» — телепорт без анимации
        const jumped =
          Math.abs(tx - x.value) > cell * 1.5 ||
          Math.abs(ty - y.value) > cell * 1.5;
        cancelAnimation(x);
        cancelAnimation(y);
        if (reduceMotion || jumped) {
          x.value = tx;
          y.value = ty;
          return;
        }
        const dur = durationShared.value;
        x.value = withTiming(tx, { duration: dur, easing: Easing.linear });
        y.value = withTiming(ty, { duration: dur, easing: Easing.linear });
      },
    );

    const style = useAnimatedStyle(() => ({
      transform: [{ translateX: x.value }, { translateY: y.value }],
    }));

    // ── Глаза головы (правка B): смотрят по НЕПРЕРЫВНОМУ углу ──
    // headAngle — общий shared value: cos/sin считаются на worklet-е,
    // глаза следят за рулением мгновенно и плавно без ре-рендеров.
    const half = diameter / 2;
    const fwd = diameter * 0.2; // смещение глаза вперёд по направлению
    const side = diameter * 0.2; // и в стороны
    const eyeD = Math.max(4, diameter * 0.3);
    const pupilD = eyeD * 0.5;
    const eyes = isHead
      ? [1, -1].map((sign) => (
          <AnimatedEye
            key={sign}
            headAngle={headAngle}
            sign={sign}
            diameter={diameter}
            eyeD={eyeD}
            pupilD={pupilD}
            fwd={fwd}
            side={side}
            blink={blink ?? false} // 5.1: закрытые глаза при гладьбе
          />
        ))
      : null;

    return (
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: color,
            alignItems: 'center', // буква по центру круга
            justifyContent: 'center',
          },
          style,
        ]}
      >
        {eyes}
        {/* Собранная буква живёт прямо в круге змейки (контраст — WCAG) */}
        {letter !== undefined && (
          <Text
            style={{
              fontSize: Math.round(diameter * 0.55),
              fontWeight: 'bold',
              color: readableTextOn(color, APP_THEME.surface, APP_THEME.textDark),
            }}
          >
            {letter}
          </Text>
        )}
      </Animated.View>
    );
  },
  // Мемо-компаратор: позиция (pos) в пропсах больше не живёт — тик не
  // должен перерисовывать сегменты. targetsShared/durationShared/headAngle —
  // stable shared values (identity не меняется), их сравнивать не нужно.
  (prev, next) =>
    prev.index === next.index &&
    prev.cell === next.cell &&
    prev.diameter === next.diameter &&
    prev.color === next.color &&
    prev.isHead === next.isHead &&
    prev.letter === next.letter &&
    prev.blink === next.blink &&
    prev.reduceMotion === next.reduceMotion,
);

/**
 * Один глаз головы (2.2) — правка B: позиция глаза и зрачка считаются
 * на worklet-е из НЕПРЕРЫВНОГО угла (cos/sin shared value): при 360°
 * рулении глаза следят за направлением мгновенно и плавно.
 */
function AnimatedEye({
  headAngle,
  sign,
  diameter,
  eyeD,
  pupilD,
  fwd,
  side,
  blink,
}: {
  headAngle: SharedValue<number>;
  sign: number;
  diameter: number;
  eyeD: number;
  pupilD: number;
  fwd: number;
  side: number;
  /** 5.1: глаз закрыт (гладим голову) */
  blink: boolean;
}) {
  const half = diameter / 2;
  const eyeStyle = useAnimatedStyle(() => {
    const ux = Math.cos(headAngle.value);
    const uy = Math.sin(headAngle.value);
    const px = -uy; // перпендикуляр — работает и для любого угла
    const py = ux;
    return {
      left: half + ux * fwd + px * side * sign - eyeD / 2,
      top: half + uy * fwd + py * side * sign - eyeD / 2,
    };
  });
  const pupilStyle = useAnimatedStyle(() => ({
    left: (eyeD - pupilD) / 2 + Math.cos(headAngle.value) * pupilD * 0.35,
    top: (eyeD - pupilD) / 2 + Math.sin(headAngle.value) * pupilD * 0.35,
  }));

  if (blink) {
    // Закрытый глаз — узкая «полоска» без зрачка (позицию даёт eyeStyle)
    return (
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: eyeD,
            height: eyeD * 0.35,
            borderRadius: eyeD / 2,
            backgroundColor: APP_THEME.textDark,
          },
          eyeStyle,
        ]}
      />
    );
  }

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: eyeD,
          height: eyeD,
          borderRadius: eyeD / 2,
          backgroundColor: APP_THEME.surface,
        },
        eyeStyle,
      ]}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: pupilD,
            height: pupilD,
            borderRadius: pupilD / 2,
            backgroundColor: APP_THEME.playerBg, // чёрный зрачок (токен)
          },
          pupilStyle,
        ]}
      />
    </Animated.View>
  );
}

/**
 * Исчезающий кружок следа (2.1): полупрозрачная точка на месте хвоста,
 * растворяющаяся за TRAIL_MS. Родитель сам убирает её из массива.
 */
function TrailDot({ pos, cell, color }: { pos: PixelPoint; cell: number; color: string }) {
  // Правка B: pos в пикселях — кружок центрируем на точке хвоста
  const d = cell * 0.5;
  const opacity = useSharedValue(0.4);
  const scale = useSharedValue(1);

  useEffect(() => {
    opacity.value = withTiming(0, { duration: TRAIL_MS, easing: Easing.in(Easing.quad) });
    scale.value = withTiming(0.5, { duration: TRAIL_MS, easing: Easing.in(Easing.quad) });
  }, [opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: pos.x - d / 2,
          top: pos.y - d / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

/**
 * 1.4: покачивание кота — «дыхание» scale; при шаге — лёгкий боб.
 * 3.3: когда кот в 2 клетках — красная пульсирующая обводка (при
 * reduceMotion — статичная, без пульса).
 */
function CatSprite({
  cat,
  cell,
  reduceMotion,
  alarm,
}: {
  cat: Point;
  cell: number;
  reduceMotion: boolean;
  alarm: boolean;
}) {
  const bob = useSharedValue(0);
  const ringPulse = useSharedValue(0.8);

  useEffect(() => {
    if (reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.06, { duration: 500, easing: Easing.inOut(Easing.quad) }),
        withTiming(-cell * 0.04, { duration: 500, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, cell, reduceMotion]);

  // 3.3: пульс обводки — только если кот рядом и движение не уменьшено
  useEffect(() => {
    if (!alarm) {
      ringPulse.value = 0.8;
      return;
    }
    if (reduceMotion) {
      ringPulse.value = 0.9;
      return;
    }
    ringPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.35, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [alarm, reduceMotion, ringPulse]);

  const catStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringPulse.value,
  }));

  return (
    <View
      pointerEvents="none"
      accessibilityLabel={alarm ? 'Кот совсем рядом' : 'Кот'}
      style={{
        position: 'absolute',
        left: cat.x * cell,
        top: cat.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* 3.3: красная обводка-«опасность» */}
      {alarm && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: -cell * 0.12,
              top: -cell * 0.12,
              width: cell * 1.24,
              height: cell * 1.24,
              borderRadius: cell * 0.62,
              borderWidth: Math.max(2, cell * 0.08),
              borderColor: APP_THEME.danger,
            },
            ringStyle,
          ]}
        />
      )}
      <Animated.View style={catStyle}>
        <Text style={{ fontSize: cell * 0.9 }}>🐱</Text>
      </Animated.View>
    </View>
  );
}

/** 2.2: одна лужица; «живая» — потрескивается-покачивается на месте */
function ObstacleSprite({ o, cell, reduceMotion }: { o: Obstacle; cell: number; reduceMotion: boolean }) {
  const bob = useSharedValue(0);

  useEffect(() => {
    if (!o.moving || reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.07, { duration: 380, easing: Easing.inOut(Easing.quad) }),
        withTiming(-cell * 0.05, { duration: 380, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, o.moving, cell, reduceMotion]);

  const wob = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: o.x * cell,
        top: o.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.6,
      }}
    >
      <Animated.View style={wob}>
        <Text style={{ fontSize: cell * 0.6 }}>{OBSTACLE_EMOJI[o.type]}</Text>
      </Animated.View>
    </View>
  );
}

/** 2.5: бонусная звезда ⭐ на поле — пульсирует, как целевая буква */
function StarBonus({ pos, cell, reduceMotion }: { pos: Point; cell: number; reduceMotion: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 550, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 550, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.x * cell,
        top: pos.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text style={[{ fontSize: cell * 0.65 }, style]}>⭐</Animated.Text>
    </Animated.View>
  );
}

/** 3.3: магический кружок 🌈 — съел → сезонная тема на раунд; пульсирует */
function MagicOrb({ pos, cell, reduceMotion }: { pos: Point; cell: number; reduceMotion: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 450, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 450, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.x * cell,
        top: pos.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text style={[{ fontSize: cell * 0.65 }, style]}>🌈</Animated.Text>
    </Animated.View>
  );
}

/**
 * 4.1 Фоновые элементы холста: 2 облака ☁️ (плывут по горизонтали; только
 * на коротких словах — не задирать хвост при долгих сборах) и 1 бабочка 🦋
 * (кружит у края). При reduceMotion — статичные декорации.
 */
function BackgroundFx({
  boardSize,
  smallWord,
  reduceMotion,
}: {
  boardSize: number;
  smallWord: boolean;
  reduceMotion: boolean;
}) {
  const cloud1 = useSharedValue(-boardSize * 0.25);
  const cloud2 = useSharedValue(-boardSize * 0.25);
  const fly = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cloud1.value = boardSize * 0.08;
      cloud2.value = boardSize * 0.55;
      fly.value = 0;
      return;
    }
    if (smallWord) {
      // Облака «пила»: плывут справа налево, при выезде — снова справа
      cloud1.value = withRepeat(
        withTiming(-boardSize * 0.25, { duration: 9000, easing: Easing.inOut(Easing.quad) }),
        -1,
        false,
      );
      cloud2.value = withRepeat(
        withTiming(-boardSize * 0.25, { duration: 14000, easing: Easing.inOut(Easing.quad) }),
        -1,
        false,
      );
    }
    // Бабочка: покачивается по вертикали и «привязана» к правому краю,
    // лёгкий полёт по кругу через фазовый interpolate
    fly.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [cloud1, cloud2, fly, boardSize, smallWord, reduceMotion]);

  const cloud1Style = useAnimatedStyle(() => ({ translateX: cloud1.value }));
  const cloud2Style = useAnimatedStyle(() => ({ translateX: cloud2.value }));
  const flyStyle = useAnimatedStyle(() => ({
    left: interpolate(fly.value, [0, 1], [boardSize * 0.7, boardSize * 0.88]),
    top: interpolate(fly.value, [0, 1], [boardSize * 0.12, boardSize * 0.3]),
  }));

  const cloudFont = Math.max(16, boardSize * 0.07);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {smallWord && (
        <>
          <Animated.Text style={[{ position: 'absolute', left: boardSize, top: boardSize * 0.1, fontSize: cloudFont }, cloud1Style]}>
            ☁️
          </Animated.Text>
          <Animated.Text style={[{ position: 'absolute', left: boardSize, top: boardSize * 0.05, fontSize: cloudFont * 0.8 }, cloud2Style]}>
            ☁️
          </Animated.Text>
        </>
      )}
      <Animated.Text style={[{ position: 'absolute', fontSize: cloudFont * 0.75 }, flyStyle]}>
        🦋
      </Animated.Text>
    </View>
  );
}

/** 5.1: сердечко, вылетающее вверх из головы при гладьбе (правка B: pos в пикселях) */
function HeartFly({ pos, cell, offset }: { pos: PixelPoint; cell: number; offset: number }) {
  const y = useSharedValue(cell * 0.2);
  const opacity = useSharedValue(1);

  useEffect(() => {
    y.value = withTiming(-cell * 1.1, { duration: HEART_MS, easing: Easing.out(Easing.quad) });
    opacity.value = withTiming(0, { duration: HEART_MS, easing: Easing.in(Easing.quad) });
  }, [y, opacity, cell]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: pos.x + cell / 2 + offset,
          top: pos.y - cell * 0.2,
          fontSize: cell * 0.55,
        },
        style,
      ]}
    >
      ❤️
    </Animated.Text>
  );
}

/** 5.2: ёжик-помощник в углу холста; позы: idle/pointing/happy/sad */
function HelperPet({
  pose,
  cellSize,
  boardSize,
  letterPos,
  reduceMotion,
}: {
  pose: 'idle' | 'pointing' | 'happy' | 'sad';
  cellSize: number;
  boardSize: number;
  letterPos: Point | null;
  reduceMotion: boolean;
}) {
  const wiggle = useSharedValue(0);
  const eye = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      wiggle.value = 0;
      eye.value = 1;
      return;
    }
    const size = cellSize;
    if (pose === 'happy') {
      // Радость: прыжки
      wiggle.value = withRepeat(
        withSequence(
          withTiming(-size * 0.28, { duration: 260, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) }),
        ),
        -1,
        false,
      );
      eye.value = 1;
    } else if (pose === 'sad') {
      // «Жаль, что поймал» — покачал головой
      wiggle.value = withRepeat(
        withSequence(
          withTiming(-size * 0.1, { duration: 140, easing: Easing.inOut(Easing.quad) }),
          withTiming(size * 0.1, { duration: 140, easing: Easing.inOut(Easing.quad) }),
        ),
        4,
        true,
      );
      eye.value = 1;
    } else {
      wiggle.value = withRepeat(
        withSequence(
          withTiming(-size * 0.06, { duration: 700, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      );
      eye.value = 1;
    }
  }, [pose, reduceMotion, cellSize, wiggle, eye]);

  const petStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: wiggle.value }],
  }));

  // Стрелка к букве: угол от ёжика (стоит слева-внизу) до центра клетки буквы
  const helperCx = cellSize * 0.7;
  const helperCy = boardSize - cellSize * 0.7;
  const arrowAngle = letterPos
    ? (Math.atan2(
        letterPos.y * cellSize + cellSize / 2 - helperCy,
        letterPos.x * cellSize + cellSize / 2 - helperCx,
      ) *
        180) /
      Math.PI
    : 0;

  return (
    <View
      pointerEvents="none"
      accessibilityLabel={`Помощник: ${
        pose === 'pointing' ? 'указывает на букву' : pose === 'happy' ? 'радуется' : pose === 'sad' ? 'огорчён' : 'ждёт'
      }`}
      style={{
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: cellSize * 1.4,
        height: cellSize * 1.4,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View style={petStyle}>
        <Text style={{ fontSize: cellSize * 1.05 }}>🦔</Text>
      </Animated.View>
      {pose === 'pointing' && letterPos && (
        <Text
          style={{
            position: 'absolute',
            left: cellSize * 1.15,
            top: cellSize * 0.1,
            fontSize: cellSize * 0.6,
            transform: [{ rotate: `${arrowAngle}deg` }],
          }}
        >
          ➡️
        </Text>
      )}
    </View>
  );
}

/**
 * 5.1: подсказка-силуэт (2.6) рендерится отдельно в блоке холста.
 */

/**
 * Целевая буква на холсте: крупный круг с буквой, пульсирующая жёлтая
 * обводка (при «Уменьшить движение» — статичная).
 */
function TargetLetter({
  pos,
  letter,
  cell,
  color,
  reduceMotion,
}: {
  pos: Point;
  letter: string;
  cell: number;
  color: string;
  reduceMotion: boolean;
}) {
  const d = cell * 1.1; // чуть больше клетки — легче «поймать» змейкой
  const pulse = useSharedValue(1);
  const glow = useSharedValue(0.55);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      glow.value = 0.9;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 600, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    glow.value = withRepeat(
      withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [pulse, glow, reduceMotion]);

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  // 2.3 → 2.4: внешний жёлтый glow — синхронизирован с пульсом через ту же
  // sharedValue (без отдельного таймера). При reduceMotion — статичный.
  // 2.4: ореол КРУПНЕЕ (spread 1.7×) и ЯРЧЕ (пульс opacity 0.4 → 0.7) —
  // ребёнок 2–7 должен замечать цель мгновенно.
  const glowSpotStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 0.7, transform: [{ scale: 1.4 }] };
    }
    return {
      opacity: interpolate(pulse.value, [1, 1.12], [0.45, 0.7]),
      transform: [{ scale: interpolate(pulse.value, [1, 1.12], [1.3, 1.7]) }],
    };
  });

  // Контрастный цвет буквы на цветном фоне (WCAG, utils/contrast.ts)
  const textColor = readableTextOn(color, APP_THEME.surface, APP_THEME.textDark);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.letterCircle,
        {
          left: pos.x * cell + (cell - d) / 2,
          top: pos.y * cell + (cell - d) / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
        },
        circleStyle,
      ]}
    >
      {/* Жёлтый glow-ореол за кругом (2.3/2.4) — дыхание, крупнее и ярче */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -d * 0.35,
            top: -d * 0.35,
            width: d * 1.7,
            height: d * 1.7,
            borderRadius: d * 0.85,
            backgroundColor: APP_THEME.glowYellow,
          },
          glowSpotStyle,
        ]}
      />
      {/* Пульсирующая жёлтая обводка */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: d / 2,
            borderWidth: Math.max(2, cell * 0.07),
            borderColor: APP_THEME.glowYellow,
          },
          ringStyle,
        ]}
      />
      <Text style={{ fontSize: Math.round(cell * 0.6), fontWeight: 'bold', color: textColor }}>
        {letter}
      </Text>
    </Animated.View>
  );
}

/**
 * 2.9: буква победного слова — вылетает пружиной (withSpring, damping 8,
 * stiffness 160) со сдвигом 60 мс от предыдущей. При reduceMotion — сразу 1.
 */
function WordLetter({
  ch,
  index,
  size,
  reduceMotion,
}: {
  ch: string;
  index: number;
  size: number;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withDelay(
      index * 60,
      withSpring(1, { damping: 8, stiffness: 160, mass: 0.7 }),
    );
  }, [scale, index, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.Text
      style={[
        { fontSize: size, fontWeight: 'bold', color: LETTER_COLORS[ch] ?? APP_THEME.accentBlue },
        style,
      ]}
    >
      {ch}
    </Animated.Text>
  );
}

/** Одна искра взрыва ✨ (летит от центра клетки наружу) */
function SparkParticle({
  progress,
  angle,
  travel,
  char,
  size,
  center,
}: {
  progress: SharedValue<number>;
  angle: number;
  travel: number;
  char: string;
  size: number;
  center: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6, 1], [1, 0.9, 0]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, Math.cos(angle) * travel]) },
      { translateY: interpolate(progress.value, [0, 1], [0, Math.sin(angle) * travel]) },
      { scale: interpolate(progress.value, [0, 0.4, 1], [0.4, 1.15, 0.6]) },
    ],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        { position: 'absolute', left: center - size / 2, top: center - size / 2, fontSize: size },
        style,
      ]}
    >
      {char}
    </Animated.Text>
  );
}

/** Короткая вспышка ✨ в точке съедания буквы (не при reduceMotion) */
function EatSpark({ cell, chars }: { cell: number; chars: string[] }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: SPARK_MS, easing: Easing.out(Easing.quad) });
  }, [progress]);

  const travel = cell * 0.9;
  const size = Math.max(12, cell * 0.5);

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: cell, height: cell }}
    >
      {chars.map((ch, i) => (
        <SparkParticle
          key={i}
          progress={progress}
          angle={(Math.PI * 2 * i) / chars.length}
          travel={travel}
          char={ch}
          size={size}
          center={cell / 2}
        />
      ))}
    </View>
  );
}

/**
 * 1.3 Брызги наезда на лужицу: 3 символа (водяные/каменные/грязевые)
 * разлетаются из центра клетки — по образцу EatSpark.
 */
function SplashEffect({
  cell,
  chars,
}: {
  cell: number;
  chars: string[];
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: SPLASH_MS, easing: Easing.out(Easing.quad) });
  }, [progress]);

  const travel = cell * 0.7;
  const size = Math.max(12, cell * 0.45);

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: cell, height: cell }}
    >
      {chars.map((ch, i) => (
        <SparkParticle
          key={i}
          progress={progress}
          angle={(Math.PI * 2 * i) / chars.length - Math.PI / 2} // вверх
          travel={travel}
          char={ch}
          size={size}
          center={cell / 2}
        />
      ))}
    </View>
  );
}

/**
 * Стрелка-подсказка: стоит рядом с буквой со стороны змейки и указывает
 * на неё. Появляется, если ребёнок не нажимал управление 10 секунд.
 * Правка B: from/to в ПИКСЕЛЯХ (голова змейки и центр клетки буквы).
 */
function HintArrow({
  from,
  to,
  cell,
  boardSize,
  reduceMotion,
}: {
  from: PixelPoint;
  to: PixelPoint;
  cell: number;
  boardSize: number;
  reduceMotion: boolean;
}) {
  const fromCx = from.x;
  const fromCy = from.y;
  const toCx = to.x;
  const toCy = to.y;

  // Направление «от змейки к букве»
  const angle = Math.atan2(toCy - fromCy, toCx - fromCx);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const arrow = Math.max(20, Math.min(cell, 34));
  // Стрелка рядом с буквой, но со стороны змейки (букву не перекрывает)
  const cx = toCx - cosA * cell * 0.95;
  const cy = toCy - sinA * cell * 0.95;
  const left = Math.max(0, Math.min(boardSize - arrow, cx - arrow / 2));
  const top = Math.max(0, Math.min(boardSize - arrow, cy - arrow / 2));

  const bob = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.28, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 450, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, cell, reduceMotion]);

  // Покачивание вдоль оси стрелки — «иди сюда»
  const bobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cosA * bob.value }, { translateY: sinA * bob.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left, top, width: arrow, height: arrow, alignItems: 'center', justifyContent: 'center' },
        bobStyle,
      ]}
    >
      <Text
        style={{
          fontSize: arrow * 0.85,
          transform: [{ rotate: `${(angle * 180) / Math.PI}deg` }],
        }}
      >
        ➡️
      </Text>
    </Animated.View>
  );
}

/**
 * 2.4: ПОСТОЯННАЯ тонкая пунктирная линия от головы змейки к целевой букве
 * (opacity 0.25) — ребёнок всегда видит, куда искать, не дожидаясь
 * HintArrow через 10 с. Точки лежат по линейной интерполяции «голова →
 * центр буквы»; при reduceMotion — та же статичная линия.
 * Линия рисуется только когда буква дальше полутора клеток (вплотную — шум).
 */
function GuidelineDots({
  from,
  to,
  cell,
}: {
  from: PixelPoint;
  to: PixelPoint;
  cell: number;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < cell * 1.5) return null;

  const n = Math.max(4, Math.min(14, Math.round(dist / (cell * 0.45))));
  const dot = Math.max(3, cell * 0.09);

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { zIndex: 55 }]}
      accessibilityLabel="Линия-подсказка к букве"
    >
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / (n + 1);
        return (
          <View
            key={`dot-${i}`}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: from.x + dx * t - dot / 2,
              top: from.y + dy * t - dot / 2,
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: APP_THEME.textDark,
              opacity: 0.25,
            }}
          />
        );
      })}
    </View>
  );
}

/**
 * Этап 2, правка B: экранный джойстик — полупрозрачный круг с движущейся
 * «ручкой». Ведёшь пальцем от точки касания — змейке уходит НЕПРЕРЫВНЫЙ
 * УГОЛ (atan2(dx, dy) радианы, полный 360°); отпускаешь — змейка продолжает
 * ехать (команда `null` игнорируется). Работает независимо от PanResponder
 * холста: тапы мимо круга проходят сквозь контейнер (pointerEvents="box-none").
 */
function Joystick({
  size,
  onChange,
  disabled,
  reduceMotion,
  themeColor,
}: {
  size: number;
  /** Угол (радианы) по ходу ведения; null — мёртвая зона или палец отпущен */
  onChange: (angle: number | null) => void;
  disabled: boolean;
  /** «Уменьшить движение»: только внешний круг, без движущейся ручки */
  reduceMotion: boolean;
  themeColor: string;
}) {
  const [innerOffset, setInnerOffset] = useState({ x: 0, y: 0 });
  const outerR = size / 2;
  const innerR = outerR * 0.4;
  const maxOffset = outerR - innerR;
  const centerRef = useRef({ x: 0, y: 0 });

  // Свежий колбэк через ref (правило AGENTS): PanResponder мемоизирован
  // по disabled/size — его замыкания не должны зависеть от identity onChange
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Шаг рулёжки: вектор «центр → палец» непрерывным углом (atan2).
  // Мёртвая зона — 30 % радиуса: лёгкий тап в центре команды не даёт.
  const handleMove = useCallback(
    (pageX: number, pageY: number) => {
      const dx = pageX - centerRef.current.x;
      const dy = pageY - centerRef.current.y;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, maxOffset);
      const angle = Math.atan2(dy, dx);
      setInnerOffset({
        x: Math.cos(angle) * clampedDist,
        y: Math.sin(angle) * clampedDist,
      });
      if (dist < maxOffset * 0.3) {
        onChangeRef.current(null);
        return;
      }
      onChangeRef.current(dist < maxOffset * 0.4 ? null : angle);
    },
    [maxOffset],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => !disabled,
        onMoveShouldSetPanResponderCapture: () => !disabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          // Центр = точка касания («плавающее» руление в пределах круга)
          const { pageX, pageY } = evt.nativeEvent;
          if (pageX === undefined || pageY === undefined) return;
          centerRef.current = { x: pageX, y: pageY };
          handleMove(pageX, pageY);
        },
        onPanResponderMove: (evt) => {
          const { pageX, pageY } = evt.nativeEvent;
          if (pageX === undefined || pageY === undefined) return;
          handleMove(pageX, pageY);
        },
        onPanResponderRelease: () => {
          setInnerOffset({ x: 0, y: 0 }); // ручка пружинит в центр
          onChangeRef.current(null);
        },
        onPanResponderTerminate: () => {
          setInnerOffset({ x: 0, y: 0 });
          onChangeRef.current(null);
        },
      }),
    [disabled, handleMove],
  );

  return (
    <View
      {...panResponder.panHandlers}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: APP_THEME.glassSoft, // токен вместо «rgba(255,255,255,0.35)»
        borderWidth: 2,
        borderColor: themeColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityRole="adjustable"
      accessibilityLabel="Джойстик. Веди пальцем, чтобы управлять змейкой"
    >
      {!reduceMotion && (
        <View
          style={{
            width: innerR * 2,
            height: innerR * 2,
            borderRadius: innerR,
            backgroundColor: themeColor,
            opacity: 0.7,
            transform: [
              { translateX: innerOffset.x },
              { translateY: innerOffset.y },
            ],
          }}
        />
      )}
    </View>
  );
}

/**
 * Этап 3: пульсирующая стрелка у края холста — буква стоит в крайнем
 * столбце, значит возможен wrap-around: стрелка подсказывает, что «за
 * краем» есть выход с противоположной стороны. Без текста (ребёнок
 * не читает), только пульс; при «Уменьшить движение» — статичная.
 */
function EdgeLetterArrow({
  side,
  top,
  cell,
  reduceMotion,
}: {
  side: 'left' | 'right';
  top: number;
  cell: number;
  reduceMotion: boolean;
}) {
  const pulse = useSharedValue(0.5);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 0.9;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.45, { duration: 700, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const size = Math.max(16, cell * 0.45);

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top,
          fontSize: size,
          ...(side === 'left' ? { left: 2 } : { right: 2, transform: [{ rotate: '180deg' }] }),
        },
        style,
      ]}
    >
      ➡️
    </Animated.Text>
  );
}

// 2.1: бейдж погоды в шапке удалён (погода теперь интро-эмодзи на холсте).

/**
 * 2.1: всплывающий тост серии 🔥 («×3») — появляется на порогах 3/5/10,
 * держится STREAK_TOAST_MS и растворяется. При reduceMotion — статично.
 */
function StreakToast({ streak, reduceMotion }: { streak: number; reduceMotion: boolean }) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.6);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      scale.value = 1;
      return;
    }
    opacity.value = withSequence(
      withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) }),
      withDelay(STREAK_TOAST_MS - 200, withTiming(0, { duration: 350 })),
    );
    scale.value = withSpring(1, { damping: 10, stiffness: 160 });
  }, [opacity, scale, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: 8,
          paddingHorizontal: SIZES.paddingMd,
          paddingVertical: SIZES.paddingSm,
          borderRadius: SIZES.radiusXl,
          backgroundColor: APP_THEME.overlayDeep,
          zIndex: 90,
        },
        style,
      ]}
      accessibilityLabel={`Серия ${streak} букв подряд`}
    >
      <Text style={{ fontSize: 22, fontWeight: 'bold', color: APP_THEME.surface }}>
        🔥 ×{streak}
      </Text>
    </Animated.View>
  );
}

/**
 * 4.4/4.5: тост наград (ежедневная ⭐ / новый бейдж) — по центру сверху,
 * держится GAME_TOAST_MS. При reduceMotion — статично.
 */
function BoardToast({
  text,
  reduceMotion,
}: {
  text: string;
  reduceMotion: boolean;
}) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.7);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      scale.value = 1;
      return;
    }
    opacity.value = withSequence(
      withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }),
      withDelay(GAME_TOAST_MS - 260, withTiming(0, { duration: 380 })),
    );
    scale.value = withSpring(1, { damping: 9, stiffness: 150 });
  }, [opacity, scale, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: 56,
          paddingHorizontal: SIZES.paddingLg,
          paddingVertical: SIZES.paddingMd,
          borderRadius: SIZES.radiusXl,
          backgroundColor: APP_THEME.overlayDeep,
          ...SIZES.shadowLg,
          zIndex: 95,
        },
        style,
      ]}
      accessibilityLabel={text}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: APP_THEME.surface,
          textAlign: 'center',
        }}
      >
        {text}
      </Text>
    </Animated.View>
  );
}

/**
 * Этап 2: пульс кубика события (сичность 0.97 ↔ 1.06); «Уменьшить
 * движение» — кубик статичен. На тап не влияет (обёртка, не touchable).
 */
function EventCubePulse({
  reduceMotion,
  children,
}: {
  reduceMotion: boolean;
  children: React.ReactNode;
}) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    scale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 500, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.97, { duration: 500, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    return () => cancelAnimation(scale);
  }, [reduceMotion, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      style={[{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }, style]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Этап 2 (2.5): событийный кубик на холсте. Вид по типу: молния ⚡ — синий
 * РОМБ (rotate 45°, accentBlue), ⭐/🎈 — квадраты-«подарки» (gold/orange).
 * Прогресс тапов — КРУГОВОЕ кольцо: SVG-окружность с strokeDasharray,
 * strokeDashoffset анимируется Reanimated (по числу тапов).
 */
const CubeRing = Animated.createAnimatedComponent(Circle);

function EventCubeSprite({
  cube,
  cell,
  reduceMotion,
}: {
  cube: EventCube;
  cell: number;
  reduceMotion: boolean;
}) {
  const view = CUBE_VIEW[cube.kind];
  const size = cell * 0.9;
  const half = cell / 2;

  // Кольцо-прогресс: растёт с каждым тапом (0 → полная окружность)
  const ringR = cell * 0.55;
  const ringCircumference = 2 * Math.PI * ringR;
  const strokeWidth = Math.max(3, cell * 0.09);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(cube.taps / cube.tapsNeeded, {
      duration: 220,
      easing: Easing.out(Easing.quad),
    });
  }, [cube.taps, cube.tapsNeeded, progress]);
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: ringCircumference * (1 - progress.value),
  }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: cube.x * cell,
        top: cube.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
      }}
    >
      {/* Круговое кольцо прогресса (2.5) — вокруг кубика, отсчёт с «12 часов» */}
      <Svg
        pointerEvents="none"
        width={cell}
        height={cell}
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        {/* Серая подложка-дорожка (видна и ночью — textSoft) */}
        <Circle
          cx={half}
          cy={half}
          r={ringR}
          stroke={APP_THEME.textSoft}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${ringCircumference} ${ringCircumference}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${half} ${half})`}
        />
        {/* Заполненная часть — по числу тапов, пружинит с 30 % overshoot */}
        <CubeRing
          cx={half}
          cy={half}
          r={ringR}
          stroke={APP_THEME.accentGreen}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${ringCircumference} ${ringCircumference}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${half} ${half})`}
          animatedProps={ringProps}
        />
      </Svg>

      {/* Тело кубика: ромб (молния) или квадрат; эмодзи компенсирует поворот */}
      <EventCubePulse reduceMotion={reduceMotion}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size * (view.diamond ? 0.24 : 0.2),
            backgroundColor: view.bg,
            alignItems: 'center',
            justifyContent: 'center',
            transform: view.diamond ? [{ rotate: '45deg' }] : undefined,
            ...SIZES.shadowMd,
          }}
        >
          <Text
            style={{
              fontSize: cell * 0.55,
              transform: view.diamond ? [{ rotate: '-45deg' }] : undefined,
            }}
          >
            {view.emoji}
          </Text>
        </View>
      </EventCubePulse>
    </View>
  );
}

// ─────────────────────────────────────────────────────────
// ГЛАВНЫЙ КОМПОНЕНТ
// ─────────────────────────────────────────────────────────

/** Web: запрет выделения элементов при зажатой ЛКМ/двойных кликах
 *  (на нативе не применяется — Platform вернёт undefined) */
const NO_SELECT = Platform.select({ web: { userSelect: 'none' } }) as unknown as ViewStyle;

export default function SnakeScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  // ─── Размеры сетки и холста ────────────────────────────
  const GRID = r.isSmall ? 10 : r.isTablet ? 14 : 12; // клеток
  // 4.2/4.3: категория слов и настройки родительской зоны (читаются на фокусе)
  const [category, setCategory] = useState<SnakeCategory>('all');
  const categoryRef = useRef<SnakeCategory>('all');
  const [parentCfg, setParentCfg] = useState<SnakeParentSettings>(DEFAULT_SNAKE_PARENT);
  const parentCfgRef = useRef<SnakeParentSettings>(DEFAULT_SNAKE_PARENT);
  // 4.3: темп = базовый по устройству × множитель скорости из родительской зоны
  const speedMs = Math.round((r.isSmall ? 450 : 380) * SNAKE_SPEED_FACTOR[parentCfg.speed]);
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const availW = r.width - r.padding * 2;
  // D-pad больше нет — управление только касанием холста, вся высота
  // под шапкой отдаётся холсту (сетка станет крупнее)
  const availH = r.height - topBarH - r.s(6);
  // Холст — квадрат, кратный GRID, из «доступная ширина/высота × 0.9»
  const boardSize = Math.max(
    GRID * 6,
    Math.floor((Math.min(availW, availH) * 0.9) / GRID) * GRID,
  );
  const cellSize = boardSize / GRID;

  // ─── Зелёный блок управления (панель справа от холста) ─
  // На широких экранах (веб/планшет) по бокам холста остаётся пустое место —
  // туда встаёт панель: джойстик + игровые кнопки (+ зона событий — этап 2).
  // На узких телефонах панель не помещается — управление остаётся как было:
  // кнопки в шапке, джойстик плавает в правом нижнем углу.
  const panelPad = r.s(12);
  const panelJoystick = r.s(r.isSmall ? 110 : 128);
  const panelW = panelJoystick + panelPad * 2;
  const eventZoneSize = r.s(r.isSmall ? 60 : 72); // зона событий в панели
  const sideGap = (r.width - boardSize) / 2; // зазор справа от холста
  const hasSideRoom = sideGap >= panelW + r.s(8);

  // ─── Состояние игры ────────────────────────────────────
  // Правка B: змейка в ПИКСЕЛЬНЫХ координатах (0..boardSize), движение под
  // любым углом 360°. Сетка остаётся только для объектов (буква, лужи, стены…)
  // 1.2: initialSnake больше НЕ стейт (устаревал при повороте/resize —
  // cellSize менялся). Змейка пересоздаётся в applyRound на каждый раунд;
  // в первом рендере достаточно «свежей» змейки для текущего холста.
  const [snake, setSnake] = useState<PixelPoint[]>(() =>
    createInitialSnake(boardSize, cellSize),
  );
  const [targetWord, setTargetWord] = useState<GameWord>(() =>
    pickRandomWord(undefined, 99, 'all'),
  );
  const [collectedCount, setCollectedCount] = useState(1); // первая буква уже в животе
  const [letterPos, setLetterPos] = useState<Point | null>(null);
  const [gameState, setGameState] = useState<GameState>('playing');
  const [showCard, setShowCard] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [stars, setStars] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [hintVisible, setHintVisible] = useState(false);
  const [spark, setSpark] = useState<{ id: number; pos: PixelPoint } | null>(null);
  const [focused, setFocused] = useState(false);
  const [trails, setTrails] = useState<Trail[]>([]); // 2.1: след за змейкой
  const [confettiTrigger, setConfettiTrigger] = useState(0); // 2.5: конфетти при победе
  const [obstacles, setObstacles] = useState<Obstacle[]>([]); // 1.1: лужицы
  const [cat, setCat] = useState<Point | null>(null); // 1.5: кот-погоня
  // 3.3: расстояние кот→голова в клетках (манхэттен) — для красной обводки
  const [catDist, setCatDist] = useState<number | null>(null);
  const [splash, setSplash] = useState<{ id: number; pos: PixelPoint; type: ObstacleType } | null>(
    null,
  ); // 1.3: брызги лужицы
  const [bonusModal, setBonusModal] = useState<'words' | 'level' | null>(null); // 1.5/3.1: модалка наград
  const [portals, setPortals] = useState<[Point, Point] | null>(null); // 2.1: пара порталов
  const [letterHidePuff, setLetterHidePuff] = useState<{ id: number; pos: PixelPoint } | null>(
    null,
  ); // 2.3: «пуф» на месте спрятавшейся буквы
  const [bonusPos, setBonusPos] = useState<Point | null>(null); // 2.5: бонусная ⭐
  const [wordLevel, setWordLevel] = useState<WordLevel>(1); // 3.1: уровень слов
  const [skin, setSkin] = useState<Skin>('classic'); // 3.2: скин змейки
  // Погода (этап погод): замена ночей/сезонов — один стейт + зеркала/фейды
  const [weather, setWeather] = useState<SnakeWeather | null>(null);
  const [crossfadeColor, setCrossfadeColor] = useState<string>(APP_THEME.surface);
  const [introEmoji, setIntroEmoji] = useState<string | null>(null);
  const [magnetPos, setMagnetPos] = useState<Point | null>(null); // Этап 3: магнит 🧲
  // 2.1: серия 🔥 больше НЕ постоянный индикатор в шапке — всплывающий тост
  // на порогах 3/5/10 (стек слов-серии живёт в streakRef)
  const [streakToast, setStreakToast] = useState<number | null>(null);
  // 4.4/4.5: общий тост наград (ежедневная ⭐ и «новый бейдж») — стек не нужен
  const [gameToast, setGameToast] = useState<{ id: number; text: string } | null>(null);
  const toastIdRef = useRef(0);
  const [lightningCubeVisible, setLightningCubeVisible] = useState(false); // правка C: кубик-молния
  const [walls, setWalls] = useState<Wall[]>([]); // Этап 3: стены на поле
  const [flashVisible, setFlashVisible] = useState(false); // вспышка молнии
  const [magicOrb, setMagicOrb] = useState<Point | null>(null); // 3.3: магический 🌈
  const [petBlink, setPetBlink] = useState(false); // 5.1: глаза закрыты (гладим)
  const [hearts, setHearts] = useState<{ id: number; pos: PixelPoint }[]>([]); // 5.1: сердечки
  const [helperPose, setHelperPose] = useState<'idle' | 'pointing' | 'happy' | 'sad'>(
    'idle',
  ); // 5.2: ёжик-помощник
  const [eventCubes, setEventCubes] = useState<EventCube[]>([]); // Этап 3: кубики

  // Этап 3 (зеркала для логики — правило AGENTS): кубики, буст скорости
  // и счётчик букв под «двойные звёзды»
  const eventCubesRef = useRef<EventCube[]>([]);
  const speedBoostRef = useRef(1); // множитель тика (кубик «скорость», 0.7 на 5 с)
  const speedBoostTokenRef = useRef(0); // повторные бусты не сокращают друг друга
  const growLeftRef = useRef(0); // кубик «шарик»: пока >0 — змейка длиннее на 2 круга
  const growTokenRef = useRef(0); // повторные шарики не сокращают друг друга
  const savedSkinRef = useRef<Skin>('classic'); // скин владельца (из AsyncStorage)
  const magnetRef = useRef<Point | null>(null); // Этап 3: позиция магнита для логики
  const magnetStickyRef = useRef(0); // сколько ещё букв спавнятся близко к голове
  const streakRef = useRef(0); // Этап 3: серия 🔥 (буквы без луж/паутины/кота)
  // 2.1: тост серии живёт 1,5 с — id-токен, чтобы быстрые серии не «моргали»
  // старым числом после нескольких съеданий подряд
  const streakToastTokenRef = useRef(0);
  const wallsRef = useRef<Wall[]>([]); // Этап 3: стены для логики тика/спавнов
  const sessionCountRef = useRef(0); // Этап 6: зеркало sessionCount (гейт погоды)
  // Правка B: «Найди букву Y» озвучивается только при самом первом входе —
  // все последующие applyRound (новые раунды/перемешать) говорят только слово
  // Правка B: «Найди букву Y» озвучивается только при самом первом входе —
  // все последующие applyRound (новые раунды/перемешать) говорят только слово
  const isFirstRoundRef = useRef(true);
  // 3.1: онбординг — ПЕРВЫЙ раунд сессии всегда «пустой» (без кота/луж/
  // кубиков/погоды, темп 600 мс); снимается после первого собранного слова
  const isOnboardingRef = useRef(true);
  useEffect(() => {
    eventCubesRef.current = eventCubes;
  }, [eventCubes]);

  // 1.4: с каждой съеденной буквой шаг быстрее на SPEED_STEP_MS (не ниже 380)
  const currentSpeed = Math.max(SPEED_MIN_MS, speedMs - (collectedCount - 1) * SPEED_STEP_MS);

  // Правка B: направление змейки — УГОЛ (радианы) и его зеркала:
  // ref — для tickFn/обработчиков, shared value — для глаз головы (worklet),
  // никакого углового state: глаза анимируются на UI-потоке без ре-рендеров
  const angleRef = useRef(0);
  const headAngleShared = useSharedValue(0);

  // Этап 3: «луч направления» — стрелка перед головой по текущему углу
  // (превью следующего шага; рендер обновляется вместе со змейкой);
  // rotate в градусах — эмодзи ➡️ по умолчанию смотрит вправо (угол 0)
  const raySize = cellSize * 0.4;
  const rayPos: PixelPoint = {
    x: snake[0].x + Math.cos(angleRef.current) * cellSize * 0.95,
    y: snake[0].y + Math.sin(angleRef.current) * cellSize * 0.95,
  };
  const rayAngleDeg = (Math.atan2(
    Math.sin(angleRef.current),
    Math.cos(angleRef.current),
  ) * 180) / Math.PI;

  // Этап 3: мягкий старт — на первом раунде темп доезжает от 600 мс до
  // штатного за 2 с (линейно); ref хранит момент старта разгона (или null)
  const slowStartAtRef = useRef<number | null>(null);

  // ─── Refs для таймера и обработчиков (правило AGENTS: ──
  // состояние, нужное обработчикам, живёт в ref — иначе замыкания врум)
  const snakeRef = useRef<PixelPoint[]>(snake);
  const letterPosRef = useRef<Point | null>(null);
  const collectedRef = useRef(1);
  const wordRef = useRef(targetWord);
  const roundTokenRef = useRef(0); // отмена «запланированных» действий старого раунда
  const sparkIdRef = useRef(0);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirHandlerRef = useRef<(a: number | null) => void>(() => {});
  const rmbHoldingRef = useRef(false); // зажата ли правая кнопка мыши (web)
  const trailIdRef = useRef(0); // id кружков следа
  const praiseIdxRef = useRef(-1); // индекс прошлой похвалы (3.4: без повтора подряд)
  const obRef = useRef<Obstacle[]>([]); // зеркало obstacles для логики (правило AGENTS)
  const catRef = useRef<Point | null>(null); // позиция кота для логики
  const slowNextRef = useRef(false); // 1.1: следующий шаг замедлен (голова в луже)
  const musicLoopRef = useRef<LoopHandle | null>(null); // 3.1: фоновая музыка
  const stepCounterRef = useRef(0); // 3.2: счётчик шагов (для «шорк», когда появится файл)
  const splashIdRef = useRef(0); // 1.3: id всплесков
  const portalsRef = useRef<[Point, Point] | null>(null); // 2.1: зеркал портал для логики
  const letterSpawnAtRef = useRef(0); // 2.3: когда спавнилась буква (тика прятки)
  const puffIdRef = useRef(0); // 2.3: id «пуфов»
  const bonusRef = useRef<Point | null>(null); // 2.5: зеркало бонусной звезды
  const wordLevelRef = useRef<WordLevel>(1); // 3.1: зеркало уровня (startRound читает ref)
  const skinRef = useRef<Skin>('classic'); // 3.2: зеркало скина
  const magicRef = useRef<Point | null>(null); // 3.3: зеркало магического кружка
  const heartIdRef = useRef(0); // 5.1: id сердечек
  const petCountRef = useRef(0); // 3.8: счётчик поглаживаний (каждое 5-е — ⭐)
  const grantTimeRef = useRef(0); // 5.1: начало жеста (короткий тап = гладьба)
  const helperTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null); // 5.2
  // 2.4/3.5: когда был последний ввод (джойстик/холст/ПКМ) —
  // голос-подсказка «Ищи букву X» каждые 5 с бездействия и idle-пауза
  const lastInputAtRef = useRef(Date.now());
  // 3.3: «Кот близко!» озвучивается один раз за раунд (обнуляется в applyRound)
  const catWarnedRef = useRef(false);

  // ─── Анти-джиттер: движение змейки через shared values ─
  // Тик (frameCallback) кладёт сюда целевые клетки всех сегментов —
  // useAnimatedReaction в каждом сегменте стартует tween БЕЗ ожидания
  // React-рендера (старт ±1 кадр вместо гуляющих 20–80 мс — это и
  // убирает рывки).
  // Правка B: змейка в пикселях — цели для useAnimatedReaction приходят
  // напрямую (без умножения на cellSize)
  const segmentTargets = useSharedValue<PixelPoint[]>(
    createInitialSnake(boardSize, cellSize),
  );

  // Правка B: снапшот змейки в КЛЕТКАХ — для спавнов предметов
  // (буква/лужи/кубики и т.п. живут на сетке)
  const snakeCells = (): Point[] =>
    snakeRef.current.map((p) => ({
      x: Math.floor(p.x / cellSize),
      y: Math.floor(p.y / cellSize),
    }));
  // Длительность tween текущего шага — РОВНО задержка шага (без 1.1x:
  // старт теперь синхронный, наложение не нужно)
  const tweenDuration = useSharedValue(speedMs);
  // Тик-движок: аккумулятор кадровых дельт (шаг — когда набран интервал)
  const tickAccum = useSharedValue(0);
  /** Пауза платформы (game_api_pause): отдельный флаг, чтобы не путать с фокусом. */
  const platformPausedRef = useRef(false);
  const tickEnabled = useSharedValue(false); // тик крутится всегда, шагает только в игре
  const tickDurationSV = useSharedValue(speedMs); // длительность ТЕКУЩЕГО шага

  // ─── Погодный движок (копия подхода bubbles) ──────────
  const weatherRef = useRef<SnakeWeather | null>(null);
  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);
  const bgFade = useSharedValue(0); // crossfade фона при смене погоды
  const weatherFade = useSharedValue(0); // проявление частиц
  const weatherIntro = useSharedValue(0); // интро-эмодзи 0→пружинка→0
  const weatherSeqRef = useRef(0); // гонки быстрых смен погоды

  // Этап 4: фон погод — луп через audioEngine. Файлов пока нет
  // (WEATHER_SOUND_FILES из null) — функции тихо ничего не делают.
  const weatherLoopsRef = useRef<Partial<Record<SnakeWeatherKey, LoopHandle>>>({});
  const weatherSoundKeyRef = useRef<SnakeWeatherKey | null>(null);
  const stopWeatherSound = useCallback(() => {
    weatherSoundKeyRef.current = null;
    Object.values(weatherLoopsRef.current).forEach((h) => h?.stop());
    weatherLoopsRef.current = {};
  }, []);
  const startWeatherSound = useCallback(
    (key: SnakeWeatherKey) => {
      const file = WEATHER_SOUND_FILES[key];
      stopWeatherSound();
      weatherSoundKeyRef.current = key;
      if (!file) return; // файла нет — тихо, без крэша (TODO у константы)

      void playLoop(file, 0.25).then((handle) => {
        if (!handle) return;
        // погода успела смениться / ушли с экрана — не оставляем играть
        if (weatherSoundKeyRef.current !== key) {
          handle.stop();
          return;
        }
        weatherLoopsRef.current[key] = handle;
      });
    },
    [stopWeatherSound],
  );

  /**
   * Плавная смена погоды: частицы гаснут → фон перетекает крест-накрест →
   * новая погода и её интро-эмодзи проявляются. Шаги — через `schedule()`
   * (отменяются при уходе и при новой смене через weatherSeqRef).
   */
  const animateWeather = useCallback(
    (w: SnakeWeather | null) => {
      const seq = ++weatherSeqRef.current;
      const fadeOutMs = w ? 500 : 600;
      if (w) {
        // Голос называет погоду — дети не читают интро-эмодзи
        Speech.stop();
        Speech.speak(w.introLabel, { language: 'ru-RU', pitch: 1.1, rate: 0.95 });
      }
      weatherFade.value = withTiming(0, { duration: fadeOutMs });
      schedule(() => {
        if (seq !== weatherSeqRef.current) return;
        setCrossfadeColor(w ? w.boardBg ?? APP_THEME.surface : APP_THEME.surface);
        bgFade.value = withTiming(1, { duration: 400 });
        schedule(() => {
          if (seq !== weatherSeqRef.current) return;
          setWeather(w);
          bgFade.value = withTiming(0, { duration: 550 });
          if (w) {
            weatherFade.value = withTiming(1, { duration: 700 });
            startWeatherSound(w.key); // файл пока null — тихо (этап 4)
            setIntroEmoji(w.emoji);
            weatherIntro.value = 0;
            weatherIntro.value = withSequence(
              withSpring(1, { damping: 12, stiffness: 140, mass: 0.8 }),
              withDelay(700, withTiming(0, { duration: 400 })),
            );
            schedule(() => {
              if (seq === weatherSeqRef.current) setIntroEmoji(null);
            }, 1900);
          } else {
            stopWeatherSound(); // погода гаснет — фон замолкает
          }
        }, 400);
      }, fadeOutMs);
    },
    [schedule, bgFade, weatherFade, weatherIntro, startWeatherSound, stopWeatherSound],
  );

  const resetWeather = useCallback(() => {
    weatherSeqRef.current += 1;
    setWeather(null);
    setIntroEmoji(null);
    stopWeatherSound(); // уход с экрана — фон тоже молчит
    cancelAnimation(bgFade);
    cancelAnimation(weatherFade);
    cancelAnimation(weatherIntro);
    bgFade.value = 0;
    weatherFade.value = 0;
    weatherIntro.value = 0;
  }, [bgFade, weatherFade, weatherIntro, stopWeatherSound]);

  // Плавное появление змейки при старте раунда: 2.1 — ТОЛЬКО opacity,
  // scale убран (двойная трансформация + движение = рывки первых 300 мс)
  const snakeEnter = useSharedValue(0);
  const snakeEnterStyle = useAnimatedStyle(() => ({
    opacity: snakeEnter.value,
  }));

  // Появление карточки победы: scale 0 → 1.1 → 1
  const cardScale = useSharedValue(0);
  // 4.2: карточка вылетает снизу (translateY от центра вниз) с бентом
  const cardY = useSharedValue(0);
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }, { translateY: cardY.value }],
  }));

  // 2.3: полоса «до награды» — ширина через withTiming (600 мс), без текста
  const wordBarProgress = useSharedValue(0);
  useEffect(() => {
    const target = (sessionCount % WORDS_FOR_BONUS) / WORDS_FOR_BONUS;
    wordBarProgress.value = withTiming(target, { duration: WORD_BAR_MS });
  }, [sessionCount, wordBarProgress]);
  const wordBarFillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(
      interpolate(wordBarProgress.value, [0, 1], [0, 100]),
    )}%`,
  }));

  // (Танец змейки при победе убран: при завершении слова змейка просто
  // останавливается — handleWordComplete переводит стейт в 'transitioning',
  // tickEnabled=false и тик замирает на последней позиции. Конфетти и
  // карточка остались как были.)

  // ─── 3.7: звезда летит из карточки победы в чип ⭐ шапки ───
  // Координаты считаются в окне и переводятся в локальные через rootRef.
  const [flyVisible, setFlyVisible] = useState(false);
  const rootRef = useRef<View | null>(null);
  const cardViewRef = useRef<View | null>(null);
  const starChipRef = useRef<View | null>(null);
  const flyProgress = useSharedValue(0);
  const flyFrom = useSharedValue({ x: 0, y: 0 });
  const flyTo = useSharedValue({ x: 0, y: 0 });
  const flyStyle = useAnimatedStyle(() => {
    const p = flyProgress.value;
    const from = flyFrom.value;
    const to = flyTo.value;
    const x = from.x + (to.x - from.x) * p;
    // дуга: середина пути поднимается на 60 px
    const y = from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 60;
    return {
      opacity: p < 0.8 ? 1 : Math.max(0, 1 - (p - 0.8) / 0.2),
      transform: [{ translateX: x }, { translateY: y }, { scale: 1 - 0.4 * p }],
    };
  });

  const flyStarToChip = useCallback(() => {
    if (reduceMotion) return; // «Уменьшить движение» — без полётов
    const root = rootRef.current;
    const card = cardViewRef.current;
    const chip = starChipRef.current;
    if (!root || !card || !chip) return;
    root.measureInWindow((rx, ry) => {
      card.measureInWindow((cx, cy, cw, ch) => {
        chip.measureInWindow((sx, sy, sw, sh) => {
          const half = FLY_STAR_SIZE / 2;
          flyFrom.value = { x: cx + cw / 2 - rx - half, y: cy + ch / 2 - ry - half };
          flyTo.value = { x: sx + sw / 2 - rx - half, y: sy + sh / 2 - ry - half };
          setFlyVisible(true);
          flyProgress.value = 0;
          flyProgress.value = withTiming(
            1,
            { duration: FLY_STAR_MS, easing: Easing.inOut(Easing.quad) },
            (finished) => {
              if (finished) runOnJS(setFlyVisible)(false);
            },
          );
        });
      });
    });
  }, [reduceMotion, flyFrom, flyTo, flyProgress]);

  /** 4.4/4.5: показать тост наград с авто-скрытием (новый id — перезапуск) */
  const showGameToast = useCallback(
    (text: string) => {
      toastIdRef.current += 1;
      const id = toastIdRef.current;
      setGameToast({ id, text });
      schedule(() => {
        if (toastIdRef.current === id) setGameToast(null);
      }, GAME_TOAST_MS + 350);
    },
    [schedule],
  );

  // ─── Подсказка-стрелка: показать, если не двигался 10 с ─
  const clearHintTimer = useCallback(() => {
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

  const startHintTimer = useCallback(() => {
    clearHintTimer();
    setHintVisible(false);
    hintTimerRef.current = schedule(() => setHintVisible(true), HINT_DELAY_MS);
  }, [schedule, clearHintTimer]);

  /** Любой ввод управления = «ребёнок активен» — откладываем подсказку,
   *  ёжик возвращается в «ждёт» с новым 5-секундным окном (5.2) */
  const resetHint = useCallback(() => {
    startHintTimer();
    if (helperTimerRef.current) {
      clearTimeout(helperTimerRef.current);
      helperTimerRef.current = null;
    }
    setHelperPose('idle');
    helperTimerRef.current = schedule(() => {
      if (letterPosRef.current && !reduceMotion) setHelperPose('pointing');
    }, HELPER_ALERT_MS);
  }, [startHintTimer, schedule, reduceMotion]);

  // ─── Спавн целевой буквы ───────────────────────────────
  const spawnLetter = useCallback(
    (letterIndex: number, snakeSnapshot: Point[]) => {
      // Случайная клетка, свободная от змейки, лужиц и магнита (100 попыток)
      const taken = [
        ...snakeSnapshot,
        ...obRef.current,
        ...(magnetRef.current ? [magnetRef.current] : []),
        ...wallsRef.current.flatMap((w) => w.cells), // Этап 3: не в стене
      ];
      // Этап 3: магнитный след — пока есть заряды, буква появляется
      // в 2 клетках от головы (не надо искать по всему холсту)
      let pos: Point;
      if (magnetStickyRef.current > 0) {
        magnetStickyRef.current -= 1;
        pos = randomFreeCellNear(snakeSnapshot[0], MAGNET_RADIUS, taken, GRID);
      } else {
        pos = randomFreeCell(taken, GRID);
      }
      letterPosRef.current = pos;
      setLetterPos(pos);
      letterSpawnAtRef.current = Date.now(); // 2.3: отсчёт «пряток» буквы
      startHintTimer(); // на новую букву — новый отсчёт подсказки
    },
    [GRID, startHintTimer],
  );

  // ─── Этап 3: серия 🔥 — препятствия/застревания/кот её рвут ─
  // 2.1: постоянный индикатор убран — breakStreak трогает только ref
  const breakStreak = useCallback(() => {
    streakRef.current = 0;
  }, []);

  // ─── Кот поймал голову (1.5): змея замерла на секунду ──
  const freezeFromCat = useCallback(() => {
    breakStreak(); // серия не переживаетвстречу с котом
    playSfx('wrong'); // хаптика Warning внутри playSfx — не дублируем Haptics
    Speech.stop();
    Speech.speak('Мяу! Догоню!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
    setGameState('cat-caught'); // таймеры движения и кота встают (стейт-гейт)
    setHelperPose('sad'); // 5.2: ёжик сочувствует
    const token = roundTokenRef.current;
    schedule(() => {
      if (roundTokenRef.current !== token) return;
      setGameState('playing'); // отошли — можно играть
      resetHint(); // ёжик снова «ждёт» (+ новое окно подсказки)
    }, CAT_FREEZE_MS);
  }, [schedule, resetHint, breakStreak]);

  // ─── Этап 3: паутина 🕸️ прилипила — замерли на 1 с ────
  const freezeSticky = useCallback(() => {
    playSfx('wrong'); // хаптика Warning внутри
    Speech.stop();
    Speech.speak('Ой! Застрял!', { language: 'ru-RU', pitch: 1.2, rate: 0.9 });
    setGameState('cat-caught'); // общий стейт-гейт движения (все таймеры встают)
    const token = roundTokenRef.current;
    schedule(() => {
      if (roundTokenRef.current !== token) return;
      setGameState('playing');
      resetHint();
    }, STICKY_MS);
  }, [schedule, resetHint]);

  // ─── 5.1 Погладить змейку: короткий тап по голове ──────
  const handlePet = useCallback(() => {
    playSfx('click'); // хаптика Light внутри
    // Озвучка «Шшш!» убрана — гладьба звучит только кликом (правка A)
    // Глаза моргают
    setPetBlink(true);
    schedule(() => setPetBlink(false), PET_BLINK_MS);

    // 3.8: каждое 5-е поглаживание — маленькая награда ⭐ (и звёздный звук)
    petCountRef.current += 1;
    if (petCountRef.current % 5 === 0) {
      playSfx('star');
      (async () => {
        const total = await addStars(1);
        setStars(total);
      })();
    }
    // Сердечки ×2 из головы (второе со смещением, чтобы не липли)
    if (!reduceMotion) {
      heartIdRef.current += 1;
      const h1 = heartIdRef.current;
      const head = snakeRef.current[0]; // правка B: голова в пикселях
      setHearts((arr) => [
        ...arr,
        { id: h1, pos: head },
        { id: h1 + 0.5, pos: head },
      ]);
      schedule(
        () => setHearts((arr) => arr.filter((h) => h.id !== h1 && h.id !== h1 + 0.5)),
        HEART_MS + 60,
      );
      heartIdRef.current += 1; // следующая гладьба — другое id
    }
  }, [schedule, reduceMotion]);

  // Свежая ссылка на handlePet для PanResponder (memo deps — только cellSize)
  const handlePetRef = useRef<() => void>(() => {});
  useEffect(() => {
    handlePetRef.current = handlePet;
  }, [handlePet]);

  // ─── Слово собрано ─────────────────────────────────────
  const handleWordComplete = useCallback(
    (w: GameWord) => {
      // 3.1: первое слово собрано — онбординг закончен, со следующего раунда
      // включаются механики уровня (кот/лужи/кубики/погода)
      isOnboardingRef.current = false;
      setGameState('transitioning');
      setHintVisible(false);
      clearHintTimer();
      playSfx('win'); // звук + вибрация Success (playSfx сам дёргает хаптику)

      // 2.5: «фанфары» — второй звук чуть позже победного
      const token = roundTokenRef.current;
      schedule(() => {
        if (roundTokenRef.current !== token) return;
        playSfx('star');
      }, STAR_FANFARE_MS);

      // 2.5: конфетти (общий компонент из study; при reduceMotion — сам ничего не рисует)
      setConfettiTrigger((c) => c + 1);

      const praise = nextPraise(praiseIdxRef.current); // 3.4: фраза без повтора
      praiseIdxRef.current = praise.index;

      // Карточка победы
      schedule(
        () => {
          if (roundTokenRef.current !== token) return; // раунд уже сменили
          setShowCard(true);
          Speech.stop();
          // 3.4: похвала + слово — питч берётся у выбранной фразы
          Speech.speak(`${praise.praise.text} ${w.word}!`, {
            language: 'ru-RU',
            pitch: praise.praise.pitch,
            rate: 0.9,
          });

          // Награда: +2 ⭐ и счётчик слов (он же рекорд)
          (async () => {
            const total = await addStars(2);
            setStars(total);
            const nextBest = await incrementBestScore('snakeWords', 1);
            setBestScore(nextBest);
            // 4.1/4.5: слово → в альбом; новые бейджи — тостом
            const album = await markWordCollected(w.word);
            const freshBadges = await awardSnakeBadges({
              bestWords: nextBest,
              albumSize: album.length,
              stars: total,
            });
            if (freshBadges.length > 0) {
              showGameToast(`${freshBadges.map((b) => b.emoji).join(' ')} НОВЫЙ БЕЙДЖ!`);
            }
            // 1.5: через ref-зеркало — замыкание по стейту теряло быстрые
            // победы подряд (гонка двух завершений слов)
            const newSessionCount = sessionCountRef.current + 1;
            setSessionCount(newSessionCount);
            sessionCountRef.current = newSessionCount; // Этап 6: зеркало для гейта погоды
            // 1.5 + 3.1: каждые 10 слов — либо повышение уровня (пока не максимум),
            // либо бонусная модалка «Собрал 10 слов!»
            if (newSessionCount % WORDS_FOR_BONUS === 0) {
              if (wordLevelRef.current < 3) {
                const nextLevel = (wordLevelRef.current + 1) as WordLevel;
                wordLevelRef.current = nextLevel;
                setWordLevel(nextLevel);
                void saveSnakeLevel(nextLevel);
                const totalLvl = await addStars(3);
                setStars(totalLvl);
                setBonusModal('level');
                Speech.speak(`Уровень ${nextLevel}! Сложнее слова!`, {
                  language: 'ru-RU',
                  pitch: 1.3,
                  rate: 0.95,
                });
              } else {
                const totalBonus = await addStars(WORDS_BONUS_STARS);
                setStars(totalBonus);
                setBonusModal('words');
                Speech.speak('Ты собрал 10 слов!', {
                  language: 'ru-RU',
                  pitch: 1.4,
                  rate: 0.9,
                });
              }
            }
          })();

          // 3.7: карточка уже на экране — через 400 мс звезда летит в чип ⭐
          schedule(() => {
            if (roundTokenRef.current !== token) return;
            flyStarToChip();
          }, FLY_STAR_DELAY_MS);
        },
        CARD_DELAY_MS,
      );

      // Авто-переход к новому слову
      schedule(
        () => {
          if (roundTokenRef.current !== token) return;
          startRoundRef.current();
        },
        NEXT_ROUND_MS,
      );
    },
    [schedule, clearHintTimer, flyStarToChip, showGameToast], // 1.5: sessionCount больше не зависимость (читаем ref)
  );
  // startRound объявлен ниже — держим ссылку в ref, чтобы не получить
  // циклическое замыкание useCallback
  const startRoundRef = useRef<() => void>(() => {});

  // ─── Съедание буквы ────────────────────────────────────
  const handleEat = useCallback(
    (pos: Point) => {
      const w = wordRef.current;
      const next = collectedRef.current + 1;
      collectedRef.current = next;
      setCollectedCount(next);

      playSfx('correct'); // звук + вибрация Success
      // TODO (4.4): заменить на playSfx('chomp'), когда появится файл
      // (сейчас нет mp3 — fallback на 'correct', который уже играет)

      // Этап 3: серия 🔥 — буква подряд без препятствий/кота; награды на 5 и 10.
      // 2.1: на порогах 3/5/10 показываем всплывающий тост 🔥 (1,5 с)
      streakRef.current += 1;
      const newStreak = streakRef.current;
      if (STREAK_TOAST_AT.includes(newStreak)) {
        streakToastTokenRef.current += 1;
        const toastToken = streakToastTokenRef.current;
        setStreakToast(newStreak);
        // +350 мс — ждём и растворение тоста (fade-out 350 мс внутри)
        schedule(() => {
          if (streakToastTokenRef.current === toastToken) setStreakToast(null);
        }, STREAK_TOAST_MS + 350);
      }
      if (newStreak === STREAK_HERO) {
        playSfx('star');
        Speech.speak('Отлично! Серия!', { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
        (async () => {
          const total = await addStars(STREAK_STARS_HERO);
          setStars(total);
        })();
      } else if (newStreak === STREAK_LEGEND) {
        playSfx('win');
        Speech.speak('Невероятно!', { language: 'ru-RU', pitch: 1.5, rate: 1.0 });
        (async () => {
          const total = await addStars(STREAK_STARS_LEGEND);
          setStars(total);
        })();
        setConfettiTrigger((c) => c + 1); // конфетти + «танец» змейки
        streakRef.current = 0; // серия начата заново — следующая на новом витке
        setStreakToast(null);
      }

      // 5.2: ёжик радуется каждой съеденной букве (@1.3с), потом снова «ждёт»
      setHelperPose('happy');
      schedule(() => resetHint(), HELPER_HAPPY_MS);

      // Вспышка ✨ в точке съедания (без искр при reduceMotion);
      // правка B: pos теперь в ПИКСЕЛЯХ (центр клетки буквы)
      if (!reduceMotion) {
        sparkIdRef.current += 1;
        const id = sparkIdRef.current;
        setSpark({ id, pos: cellCenter(pos, cellSize) });
        schedule(() => setSpark((s) => (s && s.id === id ? null : s)), SPARK_MS);
      }

      const token = roundTokenRef.current;

      if (next >= w.word.length) {
        // Слово собрано — озвучим его целиком на карточке
        handleWordComplete(w);
      } else {
        Speech.stop();
        // 3.3: буква «пропевается» веселее (pitch 1.4, rate 1.0)
        Speech.speak(w.word[next - 1], { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
        // Следующая буква появляется чуть позже (пусть вспышка проиграет)
        schedule(
          () => {
            if (roundTokenRef.current !== token) return;
            spawnLetter(next, snakeCells());
          },
          EAT_SPAWN_DELAY_MS,
        );
      }
    },
    [reduceMotion, schedule, handleWordComplete, spawnLetter, resetHint, cellSize],
  );

  // ─── Применение нового раунда (после fade-out старой змейки, 2.7) ──
  const applyRound = useCallback(
    (w: GameWord) => {
      wordRef.current = w;
      setTargetWord(w);
      collectedRef.current = 1; // первая буква уже «в животе»
      setCollectedCount(1);
      // Правка B: новая змейка в ПИКСЕЛЯХ (центр холста), угол → 0 (вправо).
      // 1.2: змейка пересоздаётся НА КАЖДЫЙ раунд под актуальные boardSize/
      // cellSize — поворот/resize больше не оставляет устаревшие координаты.
      const freshSnake = createInitialSnake(boardSize, cellSize);
      snakeRef.current = freshSnake;
      setSnake(freshSnake);
      // Анти-джиттер: сброс UI-движка — сегменты поедут/телепортируются
      // в стартовые позиции (проверка «прыжка» решит), аккумулятор с нуля
      segmentTargets.value = freshSnake;
      // 3.1: онбординг — медленный темп 600 мс; дальше — штатная скорость
      const roundSpeed = isOnboardingRef.current ? 600 : speedMs;
      tweenDuration.value = roundSpeed;
      tickDurationSV.value = roundSpeed;
      tickAccum.value = 0;
      angleRef.current = 0;
      headAngleShared.value = 0;
      letterPosRef.current = null;
      setLetterPos(null);
      setGameState('playing');
      setShowCard(false);
      setBonusModal(null); // модалки наград не переживают смену раунда (1.5/3.1)
      setSpark(null);
      setTrails([]); // 2.1: старый след не переживает смену раунда
      setHearts([]); // 5.1: старые сердечки — тоже
      setHelperPose('idle'); // 5.2: ёжик с чистого листа
      catWarnedRef.current = false; // 3.3: «Кот близко!» — раз за раунд

      // 3.2: механики раунда — по уровню слов (или пустой онбординг, 3.1)
      const baseMech = isOnboardingRef.current
        ? EMPTY_MECHANICS
        : MECHANICS_BY_LEVEL[wordLevelRef.current];
      // 4.3: тумблеры родительской зоны гасят механики поверх уровня
      const cfg = parentCfgRef.current;
      const mech = {
        ...baseMech,
        cat: baseMech.cat && cfg.cat,
        cubes: baseMech.cubes && cfg.cubes,
        weather: baseMech.weather && cfg.weather,
      };

      // 1.1/3.2: лужицы — количество и шанс паутины из таблицы уровня;
      // не на змейке и не друг на друге
      const types = (Object.keys(OBSTACLE_EMOJI) as ObstacleType[]).filter(
        (t) => t !== 'sticky',
      );
      const list: Obstacle[] = [];
      for (let i = 0; i < mech.obstacles; i++) {
        const cell = randomFreeCell(
          [...freshSnake, ...list.map((o) => ({ x: o.x, y: o.y }))],
          GRID,
        );
        const sticky = Math.random() < mech.stickyChance;
        list.push({
          id: i + 1,
          x: cell.x,
          y: cell.y,
          type: sticky
            ? 'sticky'
            : types[Math.floor(Math.random() * types.length)]!,
          // 2.2: 20 % лужиц «живые» — двигаются (паутина стоит намертво)
          moving: !sticky && Math.random() < MOVING_CHANCE,
        });
      }
      obRef.current = list;
      setObstacles(list);
      slowNextRef.current = false; // замедление прошлого раунда не переживает сброс

      // Этап 3: магнит 🧲 — на 4+ буквенных словах шанс 20 %; съели —
      // 3 буквы спавнятся рядом с головой (3.2: только с включённой механикой)
      setMagnetPos(null);
      magnetRef.current = null;
      magnetStickyRef.current = 0;

      // 1.5 + 3.2: кот — только если уровень разрешает
      setCat(null);
      catRef.current = null;
      setCatDist(null);
      const token = roundTokenRef.current;
      if (mech.cat && (w.word.length >= 4 || Math.random() < 0.5)) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [...freshSnake, ...obRef.current.map((o) => ({ x: o.x, y: o.y }))],
            GRID,
          );
          catRef.current = c;
          setCat(c);
          // 3.3: стартовая дистанция до головы — обводка «опасно» с первого кадра
          const hp = freshSnake[0];
          const hx = Math.floor(hp.x / cellSize);
          const hy = Math.floor(hp.y / cellSize);
          setCatDist(Math.abs(c.x - hx) + Math.abs(c.y - hy));
          Speech.stop();
          Speech.speak('Мяу!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
        }, CAT_SPAWN_DELAY_MS);
      }

      // Этап 3: спавн магнита — после кота, чтобы не занимать его клетку
      // (3.1: в онбординге магнита нет)
      if (!isOnboardingRef.current && w.word.length >= 4 && Math.random() < MAGNET_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [
              ...snakeCells(),
              ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
              ...(letterPosRef.current ? [letterPosRef.current] : []),
              ...(portalsRef.current ?? []),
              ...(bonusRef.current ? [bonusRef.current] : []),
              ...(magicRef.current ? [magicRef.current] : []),
              ...(catRef.current ? [catRef.current] : []),
              ...(eventCubesRef.current.length
                ? eventCubesRef.current.map((c2) => ({ x: c2.x, y: c2.y }))
                : []),
            ],
            GRID,
          );
          magnetRef.current = c;
          setMagnetPos(c);
        }, MAGNET_SPAWN_DELAY_MS);
      }

      // Этап 3: стены — шанс 40 % на раунд; спавн через 4 с (когда уже встали
      // лужицы/кот/магнит — стены их не занимают), живут 15 с, исчезают сами.
      // 3.2: только если уровень разрешает стены
      if (mech.walls && Math.random() < WALL_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return; // раунд сменился
          // Что нельзя занимать стеной (включая окрестности головы радиус 2 —
          // улучшение 4: не рожать стену вплотную к змейке)
          const headPx = snakeRef.current[0];
          // Правка B: голова в пикселях → клетка для зоны-радиуса
          const head = {
            x: Math.floor(headPx.x / cellSize),
            y: Math.floor(headPx.y / cellSize),
          };
          const taken: Point[] = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
            ...(portalsRef.current ?? []),
            ...(bonusRef.current ? [bonusRef.current] : []),
            ...(magicRef.current ? [magicRef.current] : []),
            ...(catRef.current ? [catRef.current] : []),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...eventCubesRef.current.map((c) => ({ x: c.x, y: c.y })),
          ];
          for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -2; dy <= 2; dy++) {
              taken.push({
                x: (head.x + dx + GRID) % GRID,
                y: (head.y + dy + GRID) % GRID,
              });
            }
          }
          const wall = createWall(GRID, taken);
          if (wall) {
            wallsRef.current = [...wallsRef.current, wall];
            setWalls(wallsRef.current);
            playSfx('click'); // лёгкий сигнал появления (хаптика Light внутри)
            // Стена живёт 15 с — потом растворяется сама
            schedule(() => {
              if (roundTokenRef.current !== token) return;
              wallsRef.current = wallsRef.current.filter((w) => w.id !== wall.id);
              setWalls(wallsRef.current);
            }, WALL_LIFETIME_MS);
          }
        }, WALL_SPAWN_DELAY_MS);
      }

      // Погода живёт ОДИН раунд (как сезон раньше): при новом раунде —
      // плавное гашение частиц и возврат фона (animateWeather(null) молчит)
      animateWeather(null);

      // 2.3: «пуф» пряток и 2.5 бонусная звезда прошлого раунда не живут
      setLetterHidePuff(null);
      setBonusPos(null);
      bonusRef.current = null;

      // Этап 2: кубик/бонусы не переживают смену раунда; скин из
      // «перекраски» также откатывается к выбранному владельцем
      setEventCubes([]);
      eventCubesRef.current = [];
      speedBoostRef.current = 1;
      growLeftRef.current = 0;
      skinRef.current = savedSkinRef.current;
      setSkin(savedSkinRef.current);
      setFlashVisible(false);
      // Правка C: кубик-молния не переживает раунд (2.6: панельные события
      // и звёздный дождь удалены — их стейтов больше нет)
      setLightningCubeVisible(false);
      streakRef.current = 0; // серия 🔥 не переживает смену раунда
      setStreakToast(null);

      // Этап 3: стены прошлого раунда не живут
      setWalls([]);
      wallsRef.current = [];

      // 2.1: пара порталов 🌪️ — на 4+ буквенных словах с шансом 30 %
      // (3.2: только с включённым уровнем порталов)
      setPortals(null);
      portalsRef.current = null;
      if (mech.portals && w.word.length >= 4 && Math.random() < PORTAL_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...freshSnake,
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(catRef.current ? [catRef.current] : []),
            ...(magnetRef.current ? [magnetRef.current] : []),
          ];
          const a = randomFreeCell(taken, GRID);
          const b = randomFreeCell([...taken, a], GRID);
          const pr: [Point, Point] = [a, b];
          portalsRef.current = pr;
          setPortals(pr);
        }, PORTAL_SPAWN_DELAY_MS);
      }

      // 2.5: бонусная звезда ⭐ — шанс 30 %; появляется чуть позже раунда
      // (3.1: в онбординге бонусной звезды нет)
      if (!isOnboardingRef.current && Math.random() < BONUS_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(portalsRef.current ?? []),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
          ];
          const c = randomFreeCell(taken, GRID);
          bonusRef.current = c;
          setBonusPos(c);
        }, BONUS_SPAWN_DELAY_MS);
      }

      // 3.3: магический 🌈 — триггер смены погоды. Этап 6: на ПЕРВОМ раунде
      // (ещё ни одного собранного слова) погоды нет — ребёнок сперва
      // осваивает игру; шанс на раунд — по уровню слов (20/35/50 %)
      setMagicOrb(null);
      magicRef.current = null;
      if (
        mech.weather &&
        sessionCountRef.current > 0 &&
        Math.random() < WEATHER_CHANCE_BY_LEVEL[wordLevelRef.current]
      ) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(portalsRef.current ?? []),
            ...(bonusRef.current ? [bonusRef.current] : []),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
          ];
          const c = randomFreeCell(taken, GRID);
          magicRef.current = c;
          setMagicOrb(c);
        }, MAGIC_SPAWN_DELAY_MS);
      }

      // Этап 2: событийный кубик — шанс 40 % на раунд, появляется через 3 с,
      // живёт 8 с или до порога тапов своего вида (3.2: только по уровню)
      if (mech.cubes && Math.random() < CUBE_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
            ...(portalsRef.current ?? []),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...(bonusRef.current ? [bonusRef.current] : []),
            ...(magicRef.current ? [magicRef.current] : []),
            ...(catRef.current ? [catRef.current] : []),
          ];
          const pos = randomFreeCell(taken, GRID);
          // Точки прогресса свисают из-под клетки — не рождаем кубик
          // в самом нижнем ряду, чтобы они не обрезались рамкой холста
          if (pos.y > GRID - 2) pos.y = GRID - 2;
          const kinds = Object.keys(CUBE_VIEW) as EventCubeKind[];
          const kind = kinds[Math.floor(Math.random() * kinds.length)]!;
          const cube: EventCube = {
            id: Date.now(),
            x: pos.x,
            y: pos.y,
            taps: 0,
            tapsNeeded: CUBE_TAPS_BY_KIND[kind],
            kind,
          };
          setEventCubes([cube]);
          eventCubesRef.current = [cube];

          // Никто не дотапал — кубик сам исчезает (фильтр по id безопасен
          // в любом случае: applyRound перед этим уже чистит оба хранилища)
          schedule(() => {
            if (roundTokenRef.current !== token) return;
            setEventCubes((prev) => prev.filter((c) => c.id !== cube.id));
            eventCubesRef.current = eventCubesRef.current.filter(
              (c) => c.id !== cube.id,
            );
          }, CUBE_LIFETIME_MS);
        }, CUBE_SPAWN_DELAY_MS);
      }

      // Плавное появление новой змейки (при reduceMotion — сразу видна)
      if (reduceMotion) {
        snakeEnter.value = 1;
      } else {
        snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
      }

      // Разместить первую целевую букву (индекс 1 — вторая буква слова);
      // 1.2: снапшот из СВЕЖЕЙ змейки (не из замыкания-стейта)
      spawnLetter(
        1,
        freshSnake.map((p) => ({
          x: Math.floor(p.x / cellSize),
          y: Math.floor(p.y / cellSize),
        })),
      );

      // Озвучить задание.
      // Этап 4: тихое «шипение» змейки при старте раунда — свой звук появится
      // с mp3 (TODO: playSfx('hiss'), расширить SoundName в sounds.ts);
      // сейчас — мягкий короткий клик, не громче похвалы
      playSfx('click');
      Speech.stop();
      // Правка B: «Найди букву Y» — только при самом первом входе в игру;
      // в новых раундах ребёнок уже знает правила — говорим только слово
      Speech.speak(
        isFirstRoundRef.current
          ? `Собери слово ${w.word}. Найди букву ${w.word[1]}`
          : `Собери слово ${w.word}`,
        {
          language: 'ru-RU',
          pitch: 1.1,
          rate: 0.9,
        },
      );
      isFirstRoundRef.current = false;
      // 3.3: пропеть первую целевую букву веселей (Speech ставит её в очередь)
      Speech.speak(w.word[1], { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
    },
    [reduceMotion, snakeEnter, spawnLetter, schedule, GRID, boardSize,
     segmentTargets, tweenDuration, tickDurationSV, tickAccum, speedMs, animateWeather, cellSize],
  );

  // ─── Новый раунд (2.7): старая змейка растворяется, потом новая плавно выезжает.
  // При reduceMotion — мгновенно, без фаз.
  const startRound = useCallback(
    (word?: GameWord) => {
      const w =
        word ??
        pickRandomWord(
          wordRef.current,
          LEVEL_MAX_LEN[wordLevelRef.current],
          categoryRef.current,
        ); // 3.1 + 4.2
      roundTokenRef.current += 1; // отменяем отложенные действия прошлого раунда
      const token = roundTokenRef.current;

      if (reduceMotion) {
        applyRound(w);
        return;
      }

      // Фаза 1: растворить старую змейку (opacity 1 → 0, scale 1 → 0.8)
      snakeEnter.value = withTiming(0, { duration: 250, easing: Easing.in(Easing.quad) });
      // Фаза 2: на её место — сброс состояния и появление новой
      schedule(
        () => {
          if (roundTokenRef.current !== token) return; // раунд уже сменён как минимум один раз
          applyRound(w);
        },
        260,
      );
    },
    [reduceMotion, snakeEnter, applyRound, schedule],
  );

  // Прокидываем startRound в ref для handleWordComplete (см. выше)
  useEffect(() => {
    startRoundRef.current = () => startRound();
  }, [startRound]);

  // ─── Правка B: управление УГЛОМ (360°) ─────────────────
  // Каналы (джойстик/удержание холста/ПКМ) передают угол: atan2(dy, dx).
  // Разворот на 180° (перекрытие >135°) запрещён — согласовано с прежними
  // правилами «не развернись резко».
  const handleAngleChange = useCallback(
    (newAngle: number) => {
      if (gameState !== 'playing' || showCard) return;
      lastInputAtRef.current = Date.now(); // 2.4/3.5: ребёнок активен
      // 3.5: если тик стоял на idle-паузе — любой ввод возвращает движение
      if (!tickEnabled.value) {
        tickEnabled.value = focused && !bonusModal && !platformPausedRef.current;
        if (tickEnabled.value) tickAccum.value = 0;
      }
      resetHint(); // ребёнок активен — откладываем подсказку
      const diff = Math.abs(normalizeAngle(newAngle - angleRef.current));
      if (diff > Math.PI * 0.75) return; // резкий разворот запрещён
      angleRef.current = newAngle;
      headAngleShared.value = newAngle; // глаза головы следят на worklet-е
      if (diff >= 0.12) {
        // озвучка/клик только на значимом повороте (>~7°) — иначе
        // непрерывное руление заваливало бы «click» на каждый move
        playSfx('click'); // лёгкая вибрация уже внутри playSfx
      }
    },
    [gameState, showCard, resetHint, focused, bonusModal, tickEnabled, tickAccum],
  );

  // Каналы управления (свайп/тап/ПКМ) зовут единый обработчик угла
  useEffect(() => {
    dirHandlerRef.current = (a: number | null) => {
      if (a !== null) handleAngleChange(a);
    };
  }, [handleAngleChange]);

  // ─── Этап 3: событийные кубики 🎁 ──────────────────────
  // В какую клетку (если вообще в кубик) пришёл тап по холсту
  const hitCube = useCallback(
    (x: number, y: number): EventCube | null =>
      eventCubesRef.current.find((c) => {
        const cx = c.x * cellSize + cellSize / 2;
        const cy = c.y * cellSize + cellSize / 2;
        return Math.hypot(x - cx, y - cy) < cellSize * 0.7;
      }) ?? null,
    [cellSize],
  );

  // Тап по кубику: 1–4 тапа зажигают точки, 5-й — награда по типу
  const handleCubeTap = (cubeId: number) => {
    const cube = eventCubesRef.current.find((c) => c.id === cubeId);
    if (!cube) return;
    playSfx('click'); // хаптика Light внутри

    const nextTaps = cube.taps + 1;
    if (nextTaps < cube.tapsNeeded) {
      // Промежуточный тап — загорается очередная точка
      const updated = eventCubesRef.current.map((c) =>
        c.id === cubeId ? { ...c, taps: nextTaps } : c,
      );
      eventCubesRef.current = updated; // ref синхронно — для следующих тапов
      setEventCubes(updated);
      return;
    }

    // Сработал: взрыв ✨, свой звук вида (этап 4: grow/star, skin/click,
    // остальные — win; хаптика Success внутри playSfx — не дублируем Haptics)
    playSfx(CUBE_SFX[cube.kind]);
    if (!reduceMotion) {
      sparkIdRef.current += 1;
      const sId = sparkIdRef.current;
      // Правка B: искра в пикселях (центр клетки кубика)
      setSpark({ id: sId, pos: cellCenter({ x: cube.x, y: cube.y }, cellSize) });
      schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
    }

    if (cube.kind === 'stars') {
      (async () => {
        const total = await addStars(3);
        setStars(total);
      })();
      Speech.stop();
      Speech.speak('Три звезды!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
    } else if (cube.kind === 'speed') {
      // Ускорение на 5 с — множителем в tickFn: тик постоянно перезаписывает
      // tickDurationSV, прямой её сдвиг тут же отменился бы следующим тиком
      speedBoostTokenRef.current += 1;
      const boostToken = speedBoostTokenRef.current;
      speedBoostRef.current = CUBE_SPEED_BOOST;
      schedule(() => {
        if (speedBoostTokenRef.current === boostToken) {
          speedBoostRef.current = 1;
        }
      }, CUBE_SPEED_BOOST_MS);
      Speech.stop();
      Speech.speak('Быстрее!', { language: 'ru-RU', pitch: 1.5, rate: 1.0 });
    } else if (cube.kind === 'grow') {
      // «Шарик»: змейка временно длиннее на 2 круга (токен — повторный
      // шарик не сокращает ссылку первого)
      growTokenRef.current += 1;
      const growToken = growTokenRef.current;
      growLeftRef.current = CUBE_GROW_LEN;
      schedule(() => {
        if (growTokenRef.current === growToken) growLeftRef.current = 0;
      }, CUBE_GROW_MS);
      Speech.stop();
      Speech.speak('Расту!', { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
    }

    // Удалить сработавший кубик (РОВНО один раз, в конце)
    const rest = eventCubesRef.current.filter((c) => c.id !== cubeId);
    eventCubesRef.current = rest;
    setEventCubes(rest);
  };

  // Рефы для PanResponder (memo deps — только cellSize; правило AGENTS):
  // hitCube/handleCubeTap — свежие ссылки, кубик-флаг — «жест начался с кубика»
  const hitCubeRef = useRef(hitCube);
  const handleCubeTapRef = useRef<(id: number) => void>(() => {});
  const cubeTapFlagRef = useRef(false);
  useEffect(() => {
    hitCubeRef.current = hitCube;
  }, [hitCube]);
  useEffect(() => {
    handleCubeTapRef.current = handleCubeTap;
  });

  // Касания на холсте — «УДЕРЖАНИЕ»: направление задаётся в момент
  // нажатия и обновляется НА ЛЕТУ, пока палец/кнопка не отпущены.
  // Тап (нажал-отпустил) тоже работает: на grant направление идёт к точке
  // касания. ПКМ (web) сюда не попадает — её обрабатывает DOM-обработчик
  // ниже. Пока держишь — змейка непрерывно «рулится» к точке касания:
  // по мере её движения вектор цели перестраивается, и змейка может
  // плавно вести курс во все стороны (360°, дискретно по 8 секторам).
  const panResponder = useMemo(() => {
    // Правка B: «рулёжный» шаг — вектор «голова → точка касания» в ПИКСЕЛЯХ
    // → непрерывный угол (atan2). Натив даёт locationX/Y, web — offsetX/Y.
    const steer = (evt: GestureResponderEvent) => {
      const ne = evt.nativeEvent as unknown as {
        locationX?: number;
        locationY?: number;
        offsetX?: number;
        offsetY?: number;
      };
      const lx = Number.isFinite(ne.locationX) ? ne.locationX! : ne.offsetX;
      const ly = Number.isFinite(ne.locationY) ? ne.locationY! : ne.offsetY;
      if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
      const head = snakeRef.current[0];
      const dx = lx! - head.x;
      const dy = ly! - head.y;
      // Слишком близко к голове — направление неясно, пропускаем
      // (иначе змейка дёргается, когда палец стоит рядом с ней)
      const angle = vectorToAngle(dx, dy, cellSize * 0.5);
      if (angle !== null) dirHandlerRef.current(angle);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: (evt) => {
        // 5.1: штемпель начала жеста — короткий тап (<100 мс) = гладьба
        grantTimeRef.current = Date.now();
        const ne = evt.nativeEvent as unknown as {
          button?: number;
          locationX?: number;
          locationY?: number;
          offsetX?: number;
          offsetY?: number;
        };
        const lx = Number.isFinite(ne.locationX) ? ne.locationX! : ne.offsetX;
        const ly = Number.isFinite(ne.locationY) ? ne.locationY! : ne.offsetY;
        // Этап 3: тап по событийному кубику — захватываем жест (растёт
        // счётчик точек), но НЕ ведём змейку (grant/move пропустят) и не
        // считаем его гладьбой (флаг сбросится в Release)
        if (ne.button !== 2 && Number.isFinite(lx) && Number.isFinite(ly)) {
          const cube = hitCubeRef.current(lx!, ly!);
          if (cube) {
            cubeTapFlagRef.current = true;
            handleCubeTapRef.current(cube.id);
            return true;
          }
        }
        return ne.button !== 2; // не захватываем ПКМ
      },
      onMoveShouldSetPanResponder: (evt) =>
        !rmbHoldingRef.current, // движение при удержании — наш жест
      // Нажали — сразу ведём к точке касания (и «тап», и «удержание»);
      // жест, начавшийся с кубика, рулёжкой не является
      onPanResponderGrant: (evt) => {
        if (cubeTapFlagRef.current) return;
        steer(evt);
      },
      // Держим и ведём — рулим непрерывно, пока палец не отпущен
      onPanResponderMove: (evt) => {
        if (cubeTapFlagRef.current) return;
        steer(evt);
      },
      // 5.1: отпустили — если жест был коротким и попал в голову, гладим;
      // жест, начавшийся с кубика, — только тапы, без гладьбы и рулёжки
      onPanResponderRelease: (evt) => {
        if (cubeTapFlagRef.current) {
          cubeTapFlagRef.current = false;
          return;
        }
        if (rmbHoldingRef.current) return; // ПКМ — не гладим
        if (Date.now() - grantTimeRef.current > 120) return; // это руление
        const ne = evt.nativeEvent as unknown as {
          locationX?: number;
          locationY?: number;
          offsetX?: number;
          offsetY?: number;
        };
        const lx = Number.isFinite(ne.locationX) ? ne.locationX! : ne.offsetX;
        const ly = Number.isFinite(ne.locationY) ? ne.locationY! : ne.offsetY;
        if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
        const head = snakeRef.current[0];
        const dx = lx! - (head.x + 0.5) * cellSize;
        const dy = ly! - (head.y + 0.5) * cellSize;
        // Палец на голове (радиус 0.55·cell) — гладим
        if (Math.hypot(dx, dy) < cellSize * 0.55) handlePetRef.current();
      },
    });
  }, [cellSize]);

  // ─── Управление мышью (web): зажатая ПКМ → курсор ведёт змейку ──
  // Слушаем DOM напрямую (только на web): mousedown ПКМ на холсте —
  // «зажали», движения мыши меняют направление к курсору, mouseup/blur —
  // отпустили. Контекстное меню браузера на холсте блокируем — ПКМ тут
  // является элементом управления, а не меню.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    // 1.4: холст ищем по стабильному id (см. рендер board) — селектор по
    // aria-label ломался при любой правке текста подсказки
    const board = document.getElementById('snake-board');
    if (!board) return;

    // Правка B: направление «от головы змейки к курсору» — непрерывный угол
    // (atan2 в пикселях); никакого квантования в 8 секторов
    const toAngle = (clientX: number, clientY: number): number | null => {
      const rect = board.getBoundingClientRect();
      const head = snakeRef.current[0];
      const dx = clientX - (rect.left + head.x);
      const dy = clientY - (rect.top + head.y);
      // Мышь точнее пальца — порог чуть меньше, чем у тапа (0.4 против 0.5)
      return vectorToAngle(dx, dy, cellSize * 0.4);
    };

    let lastAngle: number | null = null; // не спамим кликами на каждый mousemove

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 2) return; // только правая кнопка мыши
      e.preventDefault();
      rmbHoldingRef.current = true;
      lastAngle = null;
      const a = toAngle(e.clientX, e.clientY);
      if (a !== null) {
        lastAngle = a;
        dirHandlerRef.current(a);
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!rmbHoldingRef.current) return;
      const a = toAngle(e.clientX, e.clientY);
      if (a !== null && (lastAngle === null || Math.abs(normalizeAngle(a - lastAngle)) >= 0.12)) {
        lastAngle = a;
        dirHandlerRef.current(a);
      }
    };
    const stop = () => {
      rmbHoldingRef.current = false;
      lastAngle = null;
    };
    const onContextMenu = (e: Event) => e.preventDefault(); // ПКМ = управление

    board.addEventListener('mousedown', onMouseDown);
    board.addEventListener('mousemove', onMouseMove);
    board.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mouseup', stop);
    window.addEventListener('blur', stop); // потеря фокуса — не оставляем «зажатой»

    return () => {
      board.removeEventListener('mousedown', onMouseDown);
      board.removeEventListener('mousemove', onMouseMove);
      board.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('blur', stop);
      stop();
    };
  }, [cellSize]);

  // ─── Логика шага змейки + frameCallback-движок тика ────
  // setTimeout-цикл УБРАН (анти-джиттер): таймер гулял на ±10–30 мс,
  // из-за этого tween стартовал в разное время после каждого setState.
  // Теперь кадровые дельты копятся в useFrameCallback (точность ±1 кадр),
  // а логика шага живёт в tickFn и пробрасывается в worklet через runOnJS.

  // Врата тика: frameCallback крутится всегда, но шагает только в игре.
  // Включение = новый забег — аккумулятор с нуля (без «хвоста» паузы).
  useEffect(() => {
    tickEnabled.value =
      focused && gameState === 'playing' && !showCard && !bonusModal && !platformPausedRef.current;
    if (tickEnabled.value) tickAccum.value = 0;
  }, [focused, gameState, showCard, bonusModal, tickEnabled, tickAccum]);

  // Пауза площадки: тик замирает, но раунд, скорость и позиция сохраняются.
  useEffect(
    () =>
      onPlatformPause((paused) => {
        platformPausedRef.current = paused;
        tickEnabled.value =
          !paused && focused && gameState === 'playing' && !showCard && !bonusModal;
        if (tickEnabled.value) tickAccum.value = 0;
      }),
    [focused, gameState, showCard, bonusModal, tickEnabled, tickAccum],
  );

  // Логика одного шага (без setTimeout — следующий тик наберёт frameCallback).
  // Свежая версия попадает в worklet автоматически: замыкание пересоздаётся
  // при смене любой из этих зависимостей.
  const tickFn = useCallback(() => {
      // 3.2: счётчик шагов — звук «шорк» появится, когда будет файл
      // (TODO: добавить в sounds.ts SOUND_FILES.step и играть тут каждый 3-й шаг)
      stepCounterRef.current += 1;

      // ── Правка B: движение в ПИКСЕЛЯХ под непрерывным углом ──
      // Один тик = один шаг cellSize (визуальная скорость как раньше:
      // клетка за 450/380 мс). Wrap-around в пикселях: выход за край —
      // появляемся с другой стороны. Смерти НЕТ (ни стены, ни хвост).
      const head = snakeRef.current[0];
      const step = cellSize;
      let newHead: PixelPoint = {
        x: head.x + Math.cos(angleRef.current) * step,
        y: head.y + Math.sin(angleRef.current) * step,
      };
      newHead.x = ((newHead.x % boardSize) + boardSize) % boardSize;
      newHead.y = ((newHead.y % boardSize) + boardSize) % boardSize;

      // Этап 3: стена — головой в клетку стены не заезжаем; отскок по нормали
      // (3.4, см. ниже): сегменты не растут, tween не трогаем — следующий тик
      // пойдёт отражённым углом
      const hitWall = wallsRef.current.find((w) =>
        w.cells.some((c) => near(newHead, cellCenter(c, cellSize), cellSize * 0.7)),
      );
      if (hitWall) {
        // 3.4: отскок по НОРМАЛИ стены (зеркальное отражение угла
        // 2·φнормали − угол) вместо «разворота на 180°»: змейка уходит
        // вдоль стены, а не бьётся в неё туда-обратно.
        let bestCell = hitWall.cells[0]!;
        let bestDist = Number.POSITIVE_INFINITY;
        for (const c of hitWall.cells) {
          const cc = cellCenter(c, cellSize);
          const d = Math.hypot(cc.x - head.x, cc.y - head.y);
          if (d < bestDist) {
            bestDist = d;
            bestCell = c;
          }
        }
        const center = cellCenter(bestCell, cellSize);
        const incoming = angleRef.current;
        let nx = head.x - center.x;
        let ny = head.y - center.y;
        let len = Math.hypot(nx, ny);
        if (len < 1e-3) {
          // голова ровно в центре клетки стены — нормаль против хода
          nx = -Math.cos(incoming);
          ny = -Math.sin(incoming);
          len = 1;
        }
        const normalAngle = Math.atan2(ny / len, nx / len);
        let bounced = normalizeAngle(2 * normalAngle - incoming);
        // Скользящий удар (почти вдоль стены, отражение почти не меняет
        // угол) — уводим на 90°, иначе змейка «залипнет» у стены.
        if (Math.abs(normalizeAngle(bounced - incoming)) < 0.25) {
          bounced = normalizeAngle(incoming + Math.PI / 2);
        }
        angleRef.current = bounced;
        headAngleShared.value = bounced; // глаза разворачиваются
        playSfx('bonk'); // 3.4: «бонк» + тяжёлая хаптика (не 'wrong')
        return; // этот шаг отменён; следующий — через интервал тика
      }

      // 3. Съел ли букву? (ЕЩЁ не съели: сначала портал & бонуса)

      // 2.1 Портал: голова рядом с одной из пары — вылет из другой
      // (телепорт «перепрыгнет» через anim в SnakeSegment)
      const pr = portalsRef.current;
      if (pr) {
        const [a, b] = pr;
        const ac = cellCenter(a, cellSize);
        const bc = cellCenter(b, cellSize);
        let out: Point | null = null;
        if (near(newHead, ac, cellSize * 0.7)) out = b;
        else if (near(newHead, bc, cellSize * 0.7)) out = a;
        if (out) {
          newHead = cellCenter(out, cellSize);
          playSfx('star');
          // искры в клетке выхода
          if (!reduceMotion) {
            sparkIdRef.current += 1;
            const sId = sparkIdRef.current;
            setSpark({ id: sId, pos: newHead });
            schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
          }
        }
      }

      // 2.5 Бонусная звезда: коснулся головой — +1 ⭐
      const bonus = bonusRef.current;
      if (bonus && near(newHead, cellCenter(bonus, cellSize), cellSize * 0.7)) {
        bonusRef.current = null;
        setBonusPos(null);
        playSfx('star');
        (async () => {
          const total = await addStars(1);
          setStars(total);
        })();
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: newHead });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
      }

      // 3.3 Магический кружок 🌈: коснулся — смена погоды до конца раунда.
      // Этап 6: выбираем из погод, доступных уровню слов (1 — ☀️🌧️,
      // 2 — +❄️🌫️, 3 — все шесть), и не повторяем текущую
      const orb = magicRef.current;
      if (orb && near(newHead, cellCenter(orb, cellSize), cellSize * 0.7)) {
        magicRef.current = null;
        setMagicOrb(null);
        const w = pickSnakeWeather(
          weatherRef.current?.key ?? null,
          WEATHERS_BY_LEVEL[wordLevelRef.current],
        );
        animateWeather(w);
        playSfx('star');
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: newHead });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
      }

      const lp = letterPosRef.current;
      const ate = !!lp && near(newHead, cellCenter(lp, cellSize), cellSize * 0.7);

      // ── Правка B: rope-follow — сегменты тянутся к предыдущему ──
      // Дельта считается через край (wrapDelta), чтобы хвост переезжал
      // wrap так же бесшовно, как раньше. При съедании хвост дублируется
      // (rope сам растянет копию на следующий шаг).
      const prevSnake = snakeRef.current;
      const newSnake: PixelPoint[] = [...prevSnake];
      newSnake[0] = newHead;
      for (let i = 1; i < newSnake.length; i++) {
        const prev = newSnake[i - 1];
        const cur = newSnake[i];
        const dx = wrapDelta(prev.x - cur.x, boardSize);
        const dy = wrapDelta(prev.y - cur.y, boardSize);
        const dist = Math.hypot(dx, dy);
        if (dist > cellSize) {
          const move = dist - cellSize;
          const nx = cur.x + (dx / dist) * move;
          const ny = cur.y + (dy / dist) * move;
          newSnake[i] = {
            x: ((nx % boardSize) + boardSize) % boardSize,
            y: ((ny % boardSize) + boardSize) % boardSize,
          };
        }
      }

      // Длина: baseLen + пустые круги роста; не длиннее prev+1 (рост по кругу)
      const collectedNow = collectedRef.current + (ate ? 1 : 0);
      const baseLen = snakeLength(collectedNow, wordRef.current.word.length);
      const targetLen = baseLen + (growLeftRef.current > 0 ? CUBE_GROW_LEN : 0);
      const cap = Math.min(targetLen, prevSnake.length + 1);
      while (newSnake.length < cap) {
        const tail = newSnake[newSnake.length - 1];
        newSnake.push({ x: tail.x, y: tail.y });
      }
      while (newSnake.length > targetLen) newSnake.pop();

      // 1.1/1.2 + Этап 3 + погоды: реальная задержка ЭТОГО шага (лужа —
      // дольше, буст кубика — короче, погода ≤1.25× дольше: снег/туман
      // «вяжут»). Она же — длительность tween (БЕЗ 1.1x) и интервал тика.
      let base = slowNextRef.current
        ? Math.round(currentSpeed * SLOW_FACTOR)
        : currentSpeed;

      // Этап 3: мягкий старт первого раунда — линейный разгон от 600 мс до
      // штатного темпа за 2 с; по завершении ref обнуляется и не мешает
      if (slowStartAtRef.current !== null) {
        const t = (Date.now() - slowStartAtRef.current) / SOFT_START_MS;
        if (t >= 1) {
          slowStartAtRef.current = null; // разгон закончен — живём штатно
        } else {
          base = Math.round(SOFT_START_DELAY_MS + (base - SOFT_START_DELAY_MS) * t);
        }
      }

      // 3.5: ребёнок отвлёкся (нет ввода) — шаг вдвое медленнее, затем полная
      // остановка. Любой ввод (handleAngleChange) снимает паузу. При
      // reduceMotion не замедляем — меньше движения комфортнее.
      if (!reduceMotion) {
        const idleFor = Date.now() - lastInputAtRef.current;
        if (idleFor > IDLE_PAUSE_MS) {
          tickEnabled.value = false;
          tickAccum.value = 0;
          return;
        }
        if (idleFor > IDLE_SLOW_MS) base = Math.round(base * 2);
      }

      const weatherFactor = weatherRef.current
        ? 1 / weatherRef.current.speedMultiplier
        : 1; // 0.8 → шаг на 25 % дольше
      const nextDelay = Math.round(base * weatherFactor * speedBoostRef.current);
      slowNextRef.current = false; // флаг использован — расходуем

      snakeRef.current = newSnake;
      setSnake(newSnake);

      // ГЛАВНОЕ (анти-джиттер): позиции уходят в UI-поток напрямую —
      // сегменты стартуют tween через useAnimatedReaction, не дожидаясь
      // рендера. Порядок важен: tweenDuration ДО segmentTargets, чтобы
      // реакция прочитала уже новую длительность шага.
      tweenDuration.value = nextDelay;
      tickDurationSV.value = nextDelay;
      segmentTargets.value = newSnake;

      // 2.1 След: хвост ушёл с места → растворяющийся кружок на прежней
      // точке (при съедании хвост стоит — след не нужен)
      if (!reduceMotion && newSnake.length === prevSnake.length) {
        trailIdRef.current += 1;
        const tId = trailIdRef.current;
        const tail = prevSnake[prevSnake.length - 1];
        setTrails((arr) =>
          [
            ...arr,
            {
              id: tId,
              pos: tail,
              // 4.3: радужный след — цвет по кругу из токенов
              color: APP_THEME.rainbowColors[tId % RAINBOW_LEN]!,
            },
          ].slice(-TRAIL_MAX),
        );
        // Родитель сам убирает кружок, когда тот растворился
        schedule(() => setTrails((arr) => arr.filter((t) => t.id !== tId)), TRAIL_MS + 60);
      }

      // 1.1 Лужа: коснулся центр клетки — следующий шаг выезда замедляем.
      // Этап 3: паутина 🕸️ не замедляет — прилипает на 1 с. Любое
      // препятствие рвёт серию 🔥.
      const ob = obRef.current.find((o) =>
        near(newHead, cellCenter(o, cellSize), cellSize * 0.6),
      );
      if (ob) {
        breakStreak();
        playSfx(ob.type === 'sticky' ? 'wrong' : 'star');
        if (!reduceMotion) {
          splashIdRef.current += 1;
          const sId = splashIdRef.current;
          setSplash({ id: sId, pos: newHead, type: ob.type });
          schedule(() => setSplash((s) => (s && s.id === sId ? null : s)), SPLASH_MS);
        }
        if (ob.type === 'sticky') {
          freezeSticky(); // «Ой! Застрял!» — змейка стоит 1 с
        } else {
          slowNextRef.current = true;
        }
      }

      // 1.5: коснулся кота — замерли
      const catCell = catRef.current;
      if (catCell && near(newHead, cellCenter(catCell, cellSize), cellSize * 0.7)) {
        freezeFromCat();
      }

      // Этап 3: голова наехала на магнит 🧲 — 3 буквы будут спавниться
      // близко к голове (текущая — сразу телепортируется поближе)
      const magnet = magnetRef.current;
      if (magnet && near(newHead, cellCenter(magnet, cellSize), cellSize * 0.7)) {
        magnetRef.current = null;
        setMagnetPos(null);
        magnetStickyRef.current = MAGNET_LETTERS;
        playSfx('star');
        Speech.stop();
        Speech.speak('Магнит!', { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: cellCenter(magnet, cellSize) });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
        if (letterPosRef.current) {
          spawnLetter(collectedRef.current, snakeCells()); // 1-й из 3 зарядов
        }
      }

      if (ate && lp) {
        letterPosRef.current = null;
        setLetterPos(null);
        handleEat(lp);
      }

      // Следующий шаг наберётся аккумулятором кадров в useFrameCallback —
      // длительность шага уже записана выше (tickDurationSV)
    },
    [currentSpeed, GRID, handleEat, reduceMotion, schedule, freezeFromCat,
     segmentTargets, tweenDuration, tickDurationSV, tickAccum, animateWeather,
     breakStreak, freezeSticky, spawnLetter, boardSize, cellSize, headAngleShared,
     tickEnabled],
  );

  // Движок тика: на каждый кадр копим дельту (первый кадр — 16 мс, фон —
  // не глубже 50 мс, чтобы не «догонять» скачком), набрали длительность —
  // шаг. runOnJS вызывает СВЕЖУЮ tickFn из замыкания — логика всегда
  // соответствует текущему состоянию игры.
  const frameTick = useCallback((frameInfo: FrameInfo) => {
    'worklet';
    if (!tickEnabled.value) return;
    const dt = Math.min(frameInfo.timeSincePreviousFrame ?? 16, 50);
    tickAccum.value += dt;
    if (tickAccum.value >= tickDurationSV.value) {
      tickAccum.value -= tickDurationSV.value;
      runOnJS(tickFn)();
    }
  }, [tickEnabled, tickAccum, tickDurationSV, tickFn]);
  useFrameCallback(frameTick, true);

  // ─── Подвижные лужицы (2.2): шаг раз в 2 с, краб-ходом ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const stepObstacles = () => {
      const list = obRef.current;
      if (list.some((o) => o.moving)) {
        // Что нельзя занимать: змейка, буква, порталы, кот, бонус-звезда,
        // магнит, другие лужицы
        const occupied = new Set<string>([
          ...snakeCells().map((c) => `${c.x},${c.y}`),
          ...(letterPosRef.current
            ? [`${letterPosRef.current.x},${letterPosRef.current.y}`]
            : []),
          ...(portalsRef.current ?? []).map((p) => `${p.x},${p.y}`),
          ...(catRef.current ? [`${catRef.current.x},${catRef.current.y}`] : []),
          ...(bonusRef.current ? [`${bonusRef.current.x},${bonusRef.current.y}`] : []),
          ...(magnetRef.current
            ? [`${magnetRef.current.x},${magnetRef.current.y}`]
            : []),
          // Этап 3: клетки стен не занимаются бродячими лужами
          ...wallsRef.current.flatMap((w) =>
            w.cells.map((c) => `${c.x},${c.y}`),
          ),
          ...list.map((o) => `${o.x},${o.y}`),
        ]);
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const;
        let changed = false;
        const nextList = list.map((o) => {
          if (!o.moving) return o;
          const d = dirs[Math.floor(Math.random() * dirs.length)]!;
          const nx = o.x + d[0];
          const ny = o.y + d[1];
          // Край холста или занято — лужица стоит на месте
          if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) return o;
          if (occupied.has(`${nx},${ny}`)) return o;
          occupied.delete(`${o.x},${o.y}`);
          occupied.add(`${nx},${ny}`);
          changed = true;
          return { ...o, x: nx, y: ny };
        });
        if (changed) {
          obRef.current = nextList;
          setObstacles(nextList);
        }
      }
      timer = setTimeout(stepObstacles, MOVING_STEP_MS);
    };
    timer = setTimeout(stepObstacles, MOVING_STEP_MS);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, reduceMotion]);

  // ─── Буква прячется (2.3): не съели за 8 с — телепорт с «пуфом» ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const checkHide = () => {
      const lp = letterPosRef.current;
      if (lp && Date.now() - letterSpawnAtRef.current >= LETTER_HIDE_MS) {
        // «Пуф» 💨 на старом месте, звук, озвучка — и буква в новом доме
        playSfx('click');
        Speech.stop();
        Speech.speak('Ищи букву!', { language: 'ru-RU', pitch: 1.2, rate: 0.9 });
        if (!reduceMotion) {
          puffIdRef.current += 1;
          const pId = puffIdRef.current;
          // Правка B: «пуф» в пикселях (центр клетки буквы)
          setLetterHidePuff({ id: pId, pos: cellCenter(lp, cellSize) });
          schedule(() => setLetterHidePuff((p) => (p && p.id === pId ? null : p)), SPARK_MS);
        }
        spawnLetter(collectedRef.current, snakeCells());
      }
      timer = setTimeout(checkHide, 1000);
    };
    timer = setTimeout(checkHide, 2000);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, reduceMotion, spawnLetter, schedule, cellSize]);

  // ─── 2.4: голос-подсказка каждые 5 сек бездействия («Ищи букву X») ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || bonusModal) return;
    const id = setInterval(() => {
      const idleMs = Date.now() - lastInputAtRef.current;
      if (idleMs < 5000) return;
      const lp = letterPosRef.current;
      const w = wordRef.current;
      if (!lp) return;
      const ch = w.word[collectedRef.current];
      if (!ch) return;
      Speech.stop(); // не накладываем речь саму на себя
      Speech.speak(`Ищи букву ${ch}`, { language: 'ru-RU', rate: 0.95, pitch: 1.1 });
    }, 5000);
    return () => clearInterval(id);
  }, [focused, gameState, showCard, bonusModal]);

  // ─── Этап 2 (2.6): зеркала панельных событий удалены вместе с событиями ──
  useEffect(() => {
    wallsRef.current = walls;
  }, [walls]);

  // Правка B: при смене раскладки (cellSize меняется — поворот/resize)
  // переносим змейку в новые пиксельные координаты (те же клетки)
  const cellSizeRef = useRef(cellSize);
  useEffect(() => {
    const prev = cellSizeRef.current;
    if (prev === cellSize) return;
    cellSizeRef.current = cellSize;
    const remapped = snakeRef.current.map((p) => ({
      x: Math.floor(p.x / prev) * cellSize + cellSize / 2,
      y: Math.floor(p.y / prev) * cellSize + cellSize / 2,
    }));
    snakeRef.current = remapped;
    setSnake(remapped);
    segmentTargets.value = remapped;
  }, [cellSize, segmentTargets]);

  // ─── Правка C: спавн кубика-молнии ⚡ (ускорение ×2) ────
  // Раз в 12–18 с, живёт 6 с; независим от hasSideRoom
  // (кубик рендерится и в зелёной панели, и во floating-колонке узких экранов)
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;
    if (lightningCubeVisible) return;

    const token = roundTokenRef.current;
    const spawnTimer = schedule(
      () => {
        if (roundTokenRef.current !== token) return;
        setLightningCubeVisible(true);
        // Кубик живёт 6 с — если не тапнули, исчезает сам
        schedule(() => setLightningCubeVisible(false), 6000);
      },
      12000 + Math.random() * 6000,
    );
    return () => {
      if (spawnTimer) clearTimeout(spawnTimer);
    };
  }, [focused, gameState, showCard, lightningCubeVisible, schedule]);

  // 2.6: эффект дискотеки удалён вместе с панельным событием.

  // ─── Кот-погоня (1.5): медленно идёт к голове ──────────
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || !cat || reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const stepCat = () => {
      const c = catRef.current;
      if (!c) return;
      // Правка B: голова в пикселях → клетка (для клеточной погони кота)
      const headPx = snakeRef.current[0];
      const head = {
        x: Math.floor(headPx.x / cellSize),
        y: Math.floor(headPx.y / cellSize),
      };
      // Простая погоня: шаг по доминирующей оси к голове
      const dx = head.x - c.x;
      const dy = head.y - c.y;
      const next: Point = { ...c };
      if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
        next.x = c.x + Math.sign(dx);
      } else if (dy !== 0) {
        next.y = c.y + Math.sign(dy);
      }
      catRef.current = next;
      setCat(next);

      // 3.3: дистанция до головы (манхэттен, клетки) — красная обводка при
      // CAT_ALARM_DIST; голос «Кот близко!» — ровно один раз за раунд, когда
      // кот входит в зону CAT_WARN_DIST.
      const dist = Math.abs(head.x - next.x) + Math.abs(head.y - next.y);
      setCatDist(dist);
      if (dist <= CAT_WARN_DIST && !catWarnedRef.current) {
        catWarnedRef.current = true;
        Speech.stop();
        Speech.speak('Кот близко!', { language: 'ru-RU', pitch: 1.25, rate: 0.95 });
      }

      // 7.4 (выключено до настройки «сложность»): кот может съесть букву первым —
      // буква телепортируется, змейка ничего не получает
      if (CAT_COMPETITION_ENABLED) {
        const lp = letterPosRef.current;
        if (lp && next.x === lp.x && next.y === lp.y) {
          playSfx('wrong');
          Speech.stop();
          Speech.speak('Кот съел букву!', { language: 'ru-RU', pitch: 1.2, rate: 0.9 });
          spawnLetter(collectedRef.current, snakeCells());
        }
      }

      // Кот догнал голову — змейка замирает (проверка и в шаге змейки)
      if (next.x === head.x && next.y === head.y) {
        freezeFromCat();
        return; // дальше шагает после разморозки (эффект перезапустится)
      }
      timer = setTimeout(stepCat, CAT_STEP_MS);
    };
    timer = setTimeout(stepCat, CAT_STEP_MS);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, cat, reduceMotion, freezeFromCat, spawnLetter, cellSize]);

  // ─── Монтирование: первая буква + плавное появление ────
  useEffect(() => {
    if (reduceMotion) {
      snakeEnter.value = 1;
    } else {
      snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
    }
    spawnLetter(1, snakeCells());
    // Этап 4: «шипение» в начале игры — пока fallback 'click' (см. applyRound)
    playSfx('click');
    // Этап 3: мягкий старт — первый раунд ползёт медленнее (600 мс) и
    // за 2 с разгоняется до штатного (450/380); при reduceMotion — сразу штатно
    if (!reduceMotion) slowStartAtRef.current = Date.now();
    Speech.speak(`Собери слово ${wordRef.current.word}. Найди букву ${wordRef.current.word[1]}`, {
      language: 'ru-RU',
      pitch: 1.1,
      rate: 0.9,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- эффект монтирования
  }, []);

  // ─── Анимация карточки победы ──────────────────────────
  useEffect(() => {
    if (showCard) {
      if (reduceMotion) {
        cardScale.value = 1; // без анимации при «Уменьшить движение»
        cardY.value = 0;
      } else {
        // 4.2: вылет снизу с bounce
        cardY.value = r.height * 0.35;
        cardY.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) });
        cardScale.value = withSequence(
          withTiming(1.1, { duration: 220, easing: Easing.out(Easing.quad) }),
          withSpring(1, { damping: 8, stiffness: 180 }),
        );
      }
    } else {
      cardScale.value = 0;
      cardY.value = 0;
    }
  }, [showCard, reduceMotion, cardScale, cardY, r.height]);

  // ─── Фон-музыка (3.1): graceful fallback, пока нет mp3 ─
  const musicTokenRef = useRef(0);
  const startMusic = useCallback(() => {
    if (!MUSIC_FILE) return; // файла нет — тихо, без крэша (TODO выше)
    const token = ++musicTokenRef.current;
    void playLoop(MUSIC_FILE, 0.18).then((handle) => {
      if (!handle) return;
      if (musicTokenRef.current !== token) {
        handle.stop(); // ушли с экрана, пока декодировалось
        return;
      }
      musicLoopRef.current?.stop();
      musicLoopRef.current = handle;
    });
  }, []);
  const stopMusic = useCallback(() => {
    musicTokenRef.current++;
    musicLoopRef.current?.stop();
    musicLoopRef.current = null;
  }, []);

  // ─── Фокус экрана: пауза вне фокуса, звук, данные ─────
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      refreshSoundSettings();
      startMusic(); // 3.1: фоновая мелодия (пока нет файла — тихо)
      // 3.1/3.2: подтягиваем уровень слов и скин из AsyncStorage
      void loadSnakeLevel().then((lv) => {
        wordLevelRef.current = lv;
        setWordLevel(lv);
      });
      void loadSnakeSkin().then((sk) => {
        skinRef.current = sk;
        setSkin(sk);
        savedSkinRef.current = sk; // эталон скина — кубик-«перекраска» его откатывает
      });
      // 4.2/4.3: категория слов и настройки родительской зоны — на каждый вход
      void loadSnakeCategory().then((c) => {
        categoryRef.current = c;
        setCategory(c);
      });
      void loadSnakeParentSettings().then((p) => {
        parentCfgRef.current = p;
        setParentCfg(p);
      });
      (async () => {
        const [scores, total] = await Promise.all([getBestScores(), getStars()]);
        setBestScore(scores.snakeWords ?? 0);
        setStars(total);
        // 4.4: ежедневная награда — один раз в день, +5 ⭐ с тостом
        const claimed = await claimSnakeDailyReward();
        if (claimed) {
          const afterDaily = await addStars(SNAKE_DAILY_STARS);
          setStars(afterDaily);
          showGameToast(`🎁 +${SNAKE_DAILY_STARS} ⭐`);
          schedule(() => {
            Speech.stop();
            Speech.speak('Подарок за сегодня! Пять звёзд!', {
              language: 'ru-RU',
              pitch: 1.3,
              rate: 0.95,
            });
          }, 900);
        }
      })();
      return () => {
        setFocused(false);
        Speech.stop();
        stopMusic(); // 3.1: вышли с экрана — музыка стоп
        resetWeather(); // и частицы погоды тоже гаснут (не крутится в фоне)
      };
    }, [startMusic, stopMusic, resetWeather, showGameToast, schedule]),
  );

  // «Перемешать» — новое слово, если ребёнок застрял
  // 1.6: пока открыта модалка награды (10 слов / уровень), панели жмём мимо
  const handleShuffle = useCallback(() => {
    if (bonusModal) return;
    playSfx('click');
    startRound();
  }, [startRound, bonusModal]);

  // 6.1 «Пропустить слово» — смена слова БЕЗ наград (если застрял)
  // 1.6: игнорируем, пока открыта модалка награды
  const handleSkip = useCallback(() => {
    if (bonusModal) return;
    playSfx('click');
    Speech.stop();
    Speech.speak('Пропускаем слово', { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
    startRound();
  }, [startRound, bonusModal]);

  // Тап по карточке — сразу к следующему слову
  // 1.6: тап «мимо» по модалке награды не закрывает её досрочно
  const skipCard = useCallback(() => {
    if (bonusModal) return;
    playSfx('click');
    startRound();
  }, [startRound, bonusModal]);

  // ─── Этап 2 (2.6): панельные события удалены (applyEventEffect/ —
  // resetEventEffect/handleEventCubeTap больше не нужны). Магнит 🧲 остаётся
  // отдельным предметом на поле (см. tickFn), молния — кубик-кнопка ниже.

  // ─── Правка C: тап по кубику-молнии ⚡ — ускорение ×2 на 5 с ──
  const handleLightningTap = () => {
    if (!lightningCubeVisible) return;
    playSfx('win'); // хаптика Success внутри playSfx — Haptics не дублируем
    setLightningCubeVisible(false); // кубик израсходован

    Speech.stop();
    Speech.speak('Молния! Быстрее!', { language: 'ru-RU', pitch: 1.5, rate: 1.0 });

    if (!reduceMotion) {
      // короткая белая вспышка — блик удара (200 мс)
      setFlashVisible(true);
      schedule(() => setFlashVisible(false), 200);
    }

    // Ускорение ×2: множитель тика 0.5 (nextDelay = base × 0.5).
    // Через общий speedBoostTokenRef: не затрёт и не будет затёрт
    // бустом speed-кубика, действующим в этот момент
    speedBoostTokenRef.current += 1;
    const boostToken = speedBoostTokenRef.current;
    speedBoostRef.current = 0.5; // ×2 к скорости; не ниже 0.4 по ТЗ
    schedule(() => {
      if (speedBoostTokenRef.current !== boostToken) return;
      speedBoostRef.current = 1;
    }, 5000);
  };

  // ─── Раскладка холста ──────────────────────────────────
  const segBase = cellSize * 0.85; // диаметр головы
  // Уже собранные буквы — они же отображены в кругах змейки
  const lettersInSnake = targetWord.word.slice(0, collectedCount);
  // Ночью (погода) целевая буква — светящаяся жёлтая, как в старом ночном режиме
  const letterColor = weather?.key === 'night'
    ? APP_THEME.glowYellow
    : letterPos
      ? LETTER_COLORS[targetWord.word[collectedCount]] ?? APP_THEME.accentYellow
      : APP_THEME.accentYellow;
  const currentTargetChar = targetWord.word[collectedCount] ?? '';

  // 2.2: подпись «Живот:» удалена — теперь эмодзи + буквы + счётчик N/M

  // Погоды: фон холста и сетка — от активной погоды (старые night/сезоны ушли)
  const boardBg = weather ? weather.boardBg : null;
  const gridColor = weather ? weather.gridColor : null;

  // ─── 3.2 Цвет сегмента змейки: скин ──
  const rainbowLen = APP_THEME.rainbowColors.length;
  const colorForSegment = (i: number, hasLetter: boolean, ch: string | undefined): string => {
    const rainbow = APP_THEME.rainbowColors[i % rainbowLen]!;
    if (skin === 'rainbow') return rainbow; // каждый круг — свой цвет
    if (i === 0) {
      if (skin === 'fire') return APP_THEME.fireHead;
      if (skin === 'ice') return APP_THEME.iceHead;
      return APP_THEME.accentGreen; // скин «Классика»
    }
    if (hasLetter) return LETTER_COLORS[ch ?? ''] ?? APP_THEME.accentEmerald; // цвет буквы — всегда
    if (skin === 'fire') {
      return i % 2 === 0 ? APP_THEME.fireBody : APP_THEME.fireBodyAlt;
    }
    if (skin === 'ice') {
      return i % 2 === 0 ? APP_THEME.iceBody : APP_THEME.iceBodyAlt;
    }
    return APP_THEME.accentEmerald; // пустой «следующий» круг
  };

  const bellyFontSize = r.s(r.isSmall ? 16 : 22);
  const statFontSize = r.s(r.isSmall ? 12 : 14);
  const shuffleSize = r.s(r.isSmall ? 30 : 34);

  // Этап: игровые кнопки («Перемешать»/«Пропустить»/«Скин») — рендерятся
  // либо в зелёной панели (широкие экраны), либо во floating-колонке справа
  // (узкие). Размер передаётся вызывающим: панель — 30/34, колонка — 44.
  const renderGameButtons = (btnSize: number) => (
    <>
      {/* «Перемешать» — новое слово */}
      <TouchableOpacity
        onPress={handleShuffle}
        activeOpacity={0.75}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[
          styles.shuffleButton,
          { width: btnSize, height: btnSize, borderRadius: btnSize / 2 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Другое слово"
        accessibilityHint="Перемешать и начать новое слово"
      >
        <Text style={{ fontSize: btnSize * 0.5 }}>🔄</Text>
      </TouchableOpacity>

      {/* 6.1 «Пропустить слово» — новое слово без наград */}
      <TouchableOpacity
        onPress={handleSkip}
        activeOpacity={0.75}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[
          styles.shuffleButton,
          { width: btnSize, height: btnSize, borderRadius: btnSize / 2 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Пропустить слово"
        accessibilityHint="Начать другое слово без награды"
      >
        <Text style={{ fontSize: btnSize * 0.5 }}>⏭️</Text>
      </TouchableOpacity>

      {/* 2.7: кнопка скина 🎨 убрана из панели — скин выбирается в
          родительской зоне (этап 4.3), ребёнку он выдаётся за достижения */}
    </>
  );

  return (
    <GradientBackground>
      {/* Web: userSelect none — при зажатой ЛКМ элементы не выделяются */}
      <SafeAreaView ref={rootRef} style={[styles.safeArea, NO_SELECT]}>
        {/* ─── Шапка: назад + «живот» + счётчики + перемешать ─── */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: r.padding }]}>
          <BackButton />

          {/* 2.2: прогресс слова БЕЗ текста: [🐱] [К][О][_] 2/3 —
              ребёнок не читает подписи, эмодзи и цвет несут смысл */}
          <View style={styles.belly}>
            <Text style={{ fontSize: r.s(r.isSmall ? 16 : 20), marginRight: SIZES.paddingXs }}>
              {targetWord.emoji}
            </Text>
            {targetWord.word.split('').map((ch, i) => (
              <Text
                key={`${ch}-${i}`}
                style={{
                  fontSize: bellyFontSize,
                  fontWeight: 'bold',
                  marginHorizontal: r.s(2),
                  color:
                    i < collectedCount
                      ? LETTER_COLORS[ch] ?? APP_THEME.accentBlue
                      : APP_THEME.textMuted,
                }}
              >
                {i < collectedCount ? ch : '_'}
              </Text>
            ))}
            <Text
              style={{
                fontSize: statFontSize,
                fontWeight: 'bold',
                marginLeft: SIZES.paddingXs,
                color: APP_THEME.textSecondary,
              }}
              accessibilityLabel={`Собрано ${collectedCount} из ${targetWord.word.length} букв`}
            >
              {collectedCount}/{targetWord.word.length}
            </Text>
          </View>

          {/* Счётчики (2.1: только ребёнку-понятные чипы): слова, рекорд,
              звёзды. Все «родительские» индикаторы (серия/погода/скорость/
              буст/стены) убраны — серия всплывает тостом 🔥 у холста */}
          <View style={styles.statsRow}>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.accentGreen }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.textDark }]}>
                ✅ {sessionCount}
              </Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.accentGold }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.textDark }]}>
                🏅 {bestScore}
              </Text>
            </View>
            <View
              ref={starChipRef}
              style={[styles.statBadge, { backgroundColor: APP_THEME.surfaceLight }]}
            >
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.starDark }]}>
                ⭐ {stars}
              </Text>
            </View>
          </View>
        </View>

        {/* 1.5 → 2.3: прогресс до награды — полоса (ширина анимируется)
            + маленькая иконка 🎁 справа. Текст «N/10 слов» убран.
            4.1/4.3: справа — входы в «Альбом слов» и родительскую зону */}
        <View
          style={{
            paddingHorizontal: r.padding,
            paddingTop: SIZES.paddingXs,
            flexDirection: 'row',
            alignItems: 'center',
            gap: SIZES.paddingSm,
          }}
        >
          <View style={[styles.wordBarTrack, { flex: 1 }]} pointerEvents="none">
            <Animated.View style={[styles.wordBarFill, wordBarFillStyle]} />
          </View>
          <Text
            style={{ fontSize: Math.max(12, statFontSize) }}
            accessibilityLabel={`Собрано ${sessionCount % WORDS_FOR_BONUS} из ${WORDS_FOR_BONUS} слов до награды`}
          >
            🎁
          </Text>
          <TouchableOpacity
            onPress={() => {
              playSfx('click');
              router.push('/word-album');
            }}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Альбом слов"
            accessibilityHint="Посмотреть все собранные слова"
          >
            <Text style={{ fontSize: Math.max(18, statFontSize + 4) }}>📖</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              playSfx('click');
              router.push('/parent-zone');
            }}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Для родителей"
            accessibilityHint="Настройки змейки: скорость, механики, сброс прогресса"
          >
            <Text style={{ fontSize: Math.max(18, statFontSize + 4) }}>🛡️</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Холст ─────────────────────────────────────── */}
        <View style={styles.boardArea}>
          <View
            style={[
              styles.board,
              { width: boardSize, height: boardSize },
              boardBg && { backgroundColor: boardBg }, // фон погоды
            ]}
            // 1.4: стабильный DOM-id на вебе — ПКМ-управление ищет холст
            // по id, а не по хрупкому aria-label-селектору
            id={Platform.OS === 'web' ? 'snake-board' : undefined}
            {...panResponder.panHandlers}
            accessibilityRole="none"
            accessibilityLabel={`Холст игры. Змейка собирает слово ${targetWord.word}. Нужная буква — ${currentTargetChar}. Уже в змейке: ${lettersInSnake}. Категория слов: ${category}`}
          >
            {/* 2.6: силуэт картинки слова на фоне — лёгкая фон-подсказка */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Image
                source={targetWord.image}
                resizeMode="contain"
                style={{
                  position: 'absolute',
                  width: boardSize * 0.6,
                  height: boardSize * 0.6,
                  left: boardSize * 0.2,
                  top: boardSize * 0.2,
                  opacity: reduceMotion ? 0.05 : 0.08,
                }}
              />
            </View>

            {/* Тонкая сетка (по условию — только без «Уменьшить движение») */}
            {!reduceMotion && (
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {Array.from({ length: GRID - 1 }, (_, i) => (
                  <React.Fragment key={i}>
                    <View
                      style={[
                        styles.gridLineH,
                        { top: (i + 1) * cellSize },
                        gridColor && { backgroundColor: gridColor }, // цвет погоды
                      ]}
                    />
                    <View
                      style={[
                        styles.gridLineV,
                        { left: (i + 1) * cellSize },
                        gridColor && { backgroundColor: gridColor }, // цвет погоды
                      ]}
                    />
                  </React.Fragment>
                ))}
              </View>
            )}

            {/* Этап 3: «луч направления» — маленькая стрелка ➡️ перед головой,
                повёрнутая по текущему углу; показывает, куда поедет змейка */}
            <Text
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: rayPos.x - raySize / 2,
                top: rayPos.y - raySize / 2,
                fontSize: raySize,
                opacity: 0.35,
                transform: [{ rotate: `${rayAngleDeg}deg` }],
              }}
            >
              ➡️
            </Text>

            {/* Этап 3 (DEV-отладка): текущий угол в градусах — только в dev,
                помогает понять, куда рулит ребёнок; в релизе не рисуется */}
            {__DEV__ && (
              <Text
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 4,
                  top: 4,
                  fontSize: 10,
                  fontWeight: 'bold',
                  color: APP_THEME.textSoft,
                  opacity: 0.8,
                }}
              >
                ∠ {((Math.round(normalizeAngle(angleRef.current) * 180 / Math.PI) + 360) % 360)}°
              </Text>
            )}

            {/* 2.1: всплывающий тост серии 🔥 (пороги 3/5/10) */}
            {streakToast !== null && (
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 8, zIndex: 90 }}>
                <StreakToast streak={streakToast} reduceMotion={reduceMotion} />
              </View>
            )}

            {/* 4.4/4.5: тост ежедневной награды и новых бейджей — рендерится
                на уровне корня (выше карточки победы), см. ниже */}

            {/* 4.1 Фоновые элементы (облака на коротких словах + бабочка) */}
            <BackgroundFx
              boardSize={boardSize}
              smallWord={targetWord.word.length <= 4}
              reduceMotion={reduceMotion}
            />

            {/* Этап 3: стены — обводка ячеек (под змейкой, над фоном) */}
            {walls.map((w) => (
              <View
                key={`wall-${w.id}`}
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
              >
                {w.cells.map((c, i) => (
                  <View
                    key={i}
                    style={{
                      position: 'absolute',
                      left: c.x * cellSize,
                      top: c.y * cellSize,
                      width: cellSize,
                      height: cellSize,
                      borderWidth: 3,
                      borderColor: APP_THEME.textDark,
                      borderRadius: cellSize * 0.15,
                      backgroundColor: APP_THEME.hairline, // rgba(0,0,0,0.08) — токен как в ТЗ
                    }}
                  />
                ))}
              </View>
            ))}

            {/* Змейка (появляется плавно при старте раунда); при победе
                просто останавливается — танец полотна убран */}
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, snakeEnterStyle]}
            >
            {/* 2.1 След (под змейкой) */}
            {trails.map((t) => (
              <TrailDot key={t.id} pos={t.pos} cell={cellSize} color={t.color} />
            ))}
            {snake.map((seg, i) => {
                // Круги тела держат буквы по порядку: индекс i → буква слова[i-1].
                // Если буква ещё не съедена — круг пустой (зелёный): это и есть
                // «следующий круг», куда она упадёт.
                const ch = i > 0 && i - 1 < collectedCount ? targetWord.word[i - 1] : undefined;
                const hasLetter = ch !== undefined;
                return (
                  <SnakeSegment
                    key={`seg-${i}`}
                    index={i}
                    // Анти-джиттер: позиция живёт ТОЛЬКО в shared values —
                    // тик обновляет targetsShared прямо в UI-потоке, сегменты
                    // едут через useAnimatedReaction (без перерендеров);
                    // правка B: цели в пикселях, глаза — по общему углу
                    targetsShared={segmentTargets}
                    durationShared={tweenDuration}
                    headAngle={headAngleShared}
                    cell={cellSize}
                    diameter={Math.max(
                      6,
                      i === 0 ? segBase : hasLetter ? segBase * 0.92 : segBase * 0.8,
                    )}
                    color={colorForSegment(i, hasLetter, ch)} // 3.2 скин
                    letter={ch}
                    isHead={i === 0}
                    blink={petBlink} // 5.1: глаза закрыты, пока гладят
                    reduceMotion={reduceMotion}
                  />
                );
              })}
            </Animated.View>

            {/* Целевая буква (1.3: всегда настоящая буква) + 2.4: постоянная
                пунктирная линия от головы к букве (opacity 0.25) */}
            {letterPos && (
              <GuidelineDots
                from={snake[0]}
                to={cellCenter(letterPos, cellSize)}
                cell={cellSize}
              />
            )}
            {letterPos && (
              <TargetLetter
                pos={letterPos}
                letter={currentTargetChar}
                cell={cellSize}
                color={letterColor}
                reduceMotion={reduceMotion}
              />
            )}

            {/* Этап 3: стрелки у края — буква в крайнем столбце: wrap змейка
                выйдет с противоположного края, стрелка держит ориентир */}
            {letterPos && (letterPos.x === 0 || letterPos.x === GRID - 1) && (
              <EdgeLetterArrow
                side={letterPos.x === 0 ? 'left' : 'right'}
                top={letterPos.y * cellSize + cellSize * 0.28}
                cell={cellSize}
                reduceMotion={reduceMotion}
              />
            )}

            {/* 1.1 Лужицы-замедлители (2.2: часть — подвижные) */}
            {obstacles.map((o) => (
              <ObstacleSprite key={o.id} o={o} cell={cellSize} reduceMotion={reduceMotion} />
            ))}

            {/* 2.1 Пара порталов 🌪️ */}
            {portals?.map((p, i) => (
              <View
                key={`portal-${i}`}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: p.x * cellSize,
                  top: p.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0.7,
                }}
              >
                <Text style={{ fontSize: cellSize * 0.7 }}>🌪️</Text>
              </View>
            ))}

            {/* 2.5 Бонусная звезда ⭐ (1.3: 🎁-сюрприз убран — цель всегда
                настоящая буква; «подарком» остаётся бонусная звезда на поле
                и эмодзи-награда в карточке победы) */}
            {bonusPos && (
              <StarBonus pos={bonusPos} cell={cellSize} reduceMotion={reduceMotion} />
            )}

            {/* 3.3 Магический кружок 🌈 */}
            {magicOrb && (
              <MagicOrb pos={magicOrb} cell={cellSize} reduceMotion={reduceMotion} />
            )}

            {/* Этап 3: магнит 🧲 — съели: 3 буквы появляются у головы */}
            {magnetPos && (
              <View
                pointerEvents="none"
                accessibilityLabel="Магнит"
                style={{
                  position: 'absolute',
                  left: magnetPos.x * cellSize,
                  top: magnetPos.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: cellSize * 0.85,
                    height: cellSize * 0.85,
                    borderRadius: cellSize * 0.2,
                    backgroundColor: APP_THEME.accentPurple,
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...SIZES.shadowSm,
                  }}
                >
                  <Text style={{ fontSize: cellSize * 0.55 }}>🧲</Text>
                </View>
              </View>
            )}

            {/* Этап 2 (2.6): событийные кубики на холсте — 3 вида ⭐/⚡/🎈.
                2.5: молния ⚡ — синий ромб, остальные — квадраты-«подарки»
                со своими цветами; прогресс тапов — КРУГОВОЙ ring вокруг
                кубика (вместо точечного). Тапы ловит PanResponder холста */}
            {eventCubes.map((c) => (
              <EventCubeSprite key={c.id} cube={c} cell={cellSize} reduceMotion={reduceMotion} />
            ))}

            {/* 1.5 Кот-погоня: идёт к голове, покачивается; догнал — замерли */}
            {cat && (
              <CatSprite
                cat={cat}
                cell={cellSize}
                reduceMotion={reduceMotion}
                alarm={catDist !== null && catDist <= CAT_ALARM_DIST}
              />
            )}

            {/* 2.3 «Пуф» на месте спрятавшейся буквы */}
            {letterHidePuff && (
              <View
                key={letterHidePuff.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  // Правка B: pos в пикселях — центрируем клетку эффекта
                  left: letterHidePuff.pos.x - cellSize / 2,
                  top: letterHidePuff.pos.y - cellSize / 2,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <EatSpark cell={cellSize} chars={['💨', '💨']} />
              </View>
            )}

            {/* Вспышка ✨ при съедании (правка B: пиксели) */}
            {spark && (
              <View
                key={spark.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: spark.pos.x - cellSize / 2,
                  top: spark.pos.y - cellSize / 2,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <EatSpark cell={cellSize} chars={SPARK_CHARS} />
              </View>
            )}

            {/* 5.1 Сердечки от гладьбы (позиция = голова, пиксели) */}
            {hearts.map((h, i) => (
              <HeartFly
                key={`${h.id}-${i}`}
                pos={h.pos}
                cell={cellSize}
                offset={i === 0 ? 0 : -cellSize * 0.5}
              />
            ))}

            {/* 1.3 Брызги наезда на лужицу (правка B: пиксели) */}
            {splash && (
              <View
                key={splash.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: splash.pos.x - cellSize / 2,
                  top: splash.pos.y - cellSize / 2,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <SplashEffect cell={cellSize} chars={SPLASH_CHARS[splash.type]} />
              </View>
            )}

            {/* Подсказка-стрелка (через 10 с бездействия) — правка B:
                from = голова в пикселях, to = центр клетки буквы */}
            {hintVisible && letterPos && (
              <HintArrow
                from={snakeRef.current[0]}
                to={cellCenter(letterPos, cellSize)}
                cell={cellSize}
                boardSize={boardSize}
                reduceMotion={reduceMotion}
              />
            )}

            {/* 4.2: маленькая картинка слова в правом нижнем углу — что собираем */}
            <View pointerEvents="none">
              <Image
                source={targetWord.image}
                resizeMode="cover"
                style={{
                  position: 'absolute',
                  right: 8,
                  bottom: 8,
                  width: boardSize * 0.15,
                  height: boardSize * 0.15,
                  opacity: 0.85,
                  borderRadius: SIZES.radiusSm,
                  borderWidth: 2,
                  borderColor: APP_THEME.hairline,
                }}
              />
            </View>

            {/* Погода: частицы + интро-эмодзи. Под кубиками (их zIndex 60),
                поверх игровых элементов словоборота. pointerEvents="none"
                внутри слоя — касания работают как раньше. */}
            {weather && (
              <SnakeWeatherLayer
                weather={weather}
                boardSize={boardSize}
                fade={weatherFade}
                introAnim={weatherIntro}
                introEmoji={introEmoji}
                reduceMotion={reduceMotion}
              />
            )}

            {/* Перекрёстная заливка при смене погоды: белый/погодный цвет
                вспыхивает на 400 мс, пока фон холста меняется */}
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: crossfadeColor, opacity: bgFade },
              ]}
            />

            {/* 2.6: оверлеи зимы/дискотеки удалены вместе с событиями */}
            {flashVisible && (
              // Молния (кубик-кнопка) — белая вспышка 300 мс
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: APP_THEME.surface, opacity: 0.9 },
                ]}
              />
            )}
          </View>

          {/* Зелёный блок управления — панель справа от холста (широкие экраны):
              зона событий (этап 2) + джойстик + игровые кнопки. На узких экранах
              панель не помещается (hasSideRoom = false) и управление остаётся
              в шапке и в плавающем джойстике */}
          {hasSideRoom && (
            <View
              style={[
                styles.controlPanel,
                {
                  right: r.s(8),
                  width: panelW,
                  padding: panelPad,
                  borderRadius: r.s(20),
                },
              ]}
            >
              {/* 2.6/правка A: зона панельных событий удалена — в панели
                  остался центр (джойстик) и низ (кнопки + молния) */}
              <View style={[styles.controlPanelBody, { gap: r.s(12) }]}>
                <Joystick
                  size={panelJoystick}
                  onChange={(dir) => {
                    if (dir !== null) handleAngleChange(dir);
                  }}
                  disabled={!focused || gameState !== 'playing' || showCard}
                  reduceMotion={reduceMotion}
                  themeColor={APP_THEME.accentBlue}
                />
              </View>

              {/* Правка A: нижняя группа панели — кнопки (44px) и молния */}
              <View style={[styles.controlPanelBottom, { gap: r.s(10) }]}>
                {renderGameButtons(r.s(44))}

                {/* Правка C + 2.5: кубик-молния ⚡ — СИНИЙ РОМБ (под кнопками,
                    тап = ускорение ×2 на 5 с), скрывается, когда израсходован */}
                {lightningCubeVisible && (
                  <TouchableOpacity
                    onPress={handleLightningTap}
                    activeOpacity={0.8}
                    style={[styles.lightningCube, { width: eventZoneSize, height: eventZoneSize }]}
                    accessibilityRole="button"
                    accessibilityLabel="Кубик молнии. Нажми, чтобы змейка помчалась быстрее"
                  >
                    <EventCubePulse reduceMotion={reduceMotion}>
                      <View
                        style={{
                          width: eventZoneSize * 0.72,
                          height: eventZoneSize * 0.72,
                          borderRadius: eventZoneSize * 0.17,
                          backgroundColor: APP_THEME.accentBlue,
                          alignItems: 'center',
                          justifyContent: 'center',
                          transform: [{ rotate: '45deg' }],
                          ...SIZES.shadowMd,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: r.s(r.isSmall ? 28 : 34),
                            transform: [{ rotate: '-45deg' }],
                          }}
                        >
                          ⚡
                        </Text>
                      </View>
                    </EventCubePulse>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Правка A: на узких экранах — floating-колонка справа; кнопки
            и молния прижаты к НИЗУ правого края (джойстик при этом сдвинут
            чуть левее, чтобы соседствовать с колонкой) */}
        {!hasSideRoom && (
          <View
            style={{
              position: 'absolute',
              top: topBarH + r.s(30),
              bottom: r.s(20),
              right: r.s(6),
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: r.s(8),
              zIndex: 50,
            }}
          >
            {renderGameButtons(r.s(44))}
            {/* Правка C + 2.5: молния ⚡ — синий РОМБ, под кнопками в колонке */}
            {lightningCubeVisible && (
              <TouchableOpacity
                onPress={handleLightningTap}
                activeOpacity={0.8}
                style={[styles.lightningCube, { width: r.s(52), height: r.s(52) }]}
                accessibilityRole="button"
                accessibilityLabel="Кубик молнии. Нажми, чтобы змейка помчалась быстрее"
              >
                <EventCubePulse reduceMotion={reduceMotion}>
                  <View
                    style={{
                      width: r.s(38),
                      height: r.s(38),
                      borderRadius: r.s(9),
                      backgroundColor: APP_THEME.accentBlue,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: [{ rotate: '45deg' }],
                      ...SIZES.shadowMd,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: r.s(24),
                        transform: [{ rotate: '-45deg' }],
                      }}
                    >
                      ⚡
                    </Text>
                  </View>
                </EventCubePulse>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Джойстик в углу — только на узких экранах (на широких он в панели);
            right сдвинут на ширину кнопочной колонки, чтобы соседствовать */}
        {!hasSideRoom && (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              right: r.padding + r.s(56),
              bottom: r.padding + r.s(20),
              alignItems: 'flex-end',
              zIndex: 50,
            }}
          >
            <Joystick
              size={r.s(r.isSmall ? 110 : 140)}
              onChange={(dir) => {
                if (dir !== null) handleAngleChange(dir);
              }}
              disabled={!focused || gameState !== 'playing' || showCard}
              reduceMotion={reduceMotion}
              themeColor={APP_THEME.accentBlue}
            />
          </View>
        )}

        {/* 5.2 Ёжик-помощник — вне сетки, у нижнего-левого края */}
        <HelperPet
          pose={helperPose}
          cellSize={cellSize}
          boardSize={boardSize}
          letterPos={letterPos}
          reduceMotion={reduceMotion}
        />

        {/* 2.5: конфетти при победе (общий компонент, сам проверяет reduceMotion) */}
        {confettiTrigger > 0 && (
          <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        )}

        {/* 3.7: звезда, летящая из карточки победы в чип ⭐ шапки */}
        {flyVisible && (
          <Animated.View pointerEvents="none" style={[styles.flyStar, flyStyle]}>
            <Text style={{ fontSize: r.s(34) }}>⭐</Text>
          </Animated.View>
        )}

        {/* 4.4/4.5: тост ежедневной награды / нового бейджа — выше карточки */}
        {gameToast && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              alignItems: 'center',
              zIndex: 300,
            }}
          >
            <BoardToast
              key={gameToast.id}
              text={gameToast.text}
              reduceMotion={reduceMotion}
            />
          </View>
        )}

        {/* ─── Карточка победы ───────────────────────────── */}
        {showCard && (
          <TouchableOpacity
            style={styles.cardOverlay}
            activeOpacity={1}
            onPress={skipCard}
            accessibilityRole="button"
            accessibilityLabel="Следующее слово"
          >
            <Animated.View ref={cardViewRef} style={[styles.card, cardStyle]}>
              {/* Этап 5: след погоды на карточке победы — маленький уголок */}
              {weather && (
                <Text
                  style={{
                    position: 'absolute',
                    top: r.s(8),
                    right: r.s(10),
                    fontSize: r.s(28),
                    opacity: 0.6,
                  }}
                >
                  {weather.emoji}
                </Text>
              )}
              <Image
                source={targetWord.image}
                style={{ width: Math.min(r.s(r.isSmall ? 170 : 220), Math.floor(r.height * 0.42)), height: Math.min(r.s(r.isSmall ? 170 : 220), Math.floor(r.height * 0.42)) }}
                resizeMode="contain"
              />
              {/* 2.9: слово целиком — КРУПНЫЕ буквы, каждая вылетает пружиной
                  (stagger 60 мс); эмодзи — в конце той же строки */}
              <View style={styles.cardWordRow}>
                {targetWord.word.split('').map((ch, i) => (
                  <WordLetter
                    key={`${ch}-${i}`}
                    ch={ch}
                    index={i}
                    size={r.s(r.isSmall ? 44 : 56)}
                    reduceMotion={reduceMotion}
                  />
                ))}
                <Text style={{ fontSize: r.s(r.isSmall ? 36 : 44) }}>{targetWord.emoji}</Text>
              </View>
              <Text style={{ fontSize: r.s(18), marginTop: r.s(12), color: APP_THEME.accentGold, fontWeight: 'bold' }}>
                +2 ⭐
              </Text>
            </Animated.View>
          </TouchableOpacity>
        )}

        {/* 1.5/3.1 Модалка наград — поверх карточки, тап = закрыть:
            «Уровень N!» (повышение) или «10 слов!» (максимум) */}
        {bonusModal && (
          <TouchableOpacity
            style={styles.cardOverlay}
            activeOpacity={1}
            onPress={() => {
              playSfx('click');
              setBonusModal(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Закрыть награду"
          >
            <Animated.View style={[styles.card, cardStyle]}>
              <Text style={{ fontSize: r.s(64) }}>{bonusModal === 'level' ? '🚀' : '🎉'}</Text>
              <Text
                style={{
                  fontSize: r.s(26),
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  textAlign: 'center',
                  marginTop: SIZES.paddingSm,
                }}
              >
                {bonusModal === 'level'
                  ? `Уровень ${wordLevel}! Сложнее слова!`
                  : 'Ты собрал 10 слов!'}
              </Text>
              <Text
                style={{
                  fontSize: r.s(22),
                  color: APP_THEME.accentGold,
                  fontWeight: 'bold',
                  marginTop: r.s(8),
                }}
              >
                {bonusModal === 'level' ? '+3 ⭐' : `+${WORDS_BONUS_STARS} ⭐`}
              </Text>
            </Animated.View>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

// ─────────────────────────────────────────────────────────
// СТИЛИ
// ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar },

  // 2.2: «Живот» — иконка слова + собранные буквы + счётчик N/M
  belly: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    marginHorizontal: SIZES.paddingMd,
  },

  // Счётчики справа
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBadge: {
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    borderRadius: SIZES.radiusSm,
    marginHorizontal: SIZES.paddingXs,
  },
  statText: {
    fontWeight: 'bold',
  },
  shuffleButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SIZES.paddingXs,
    ...SIZES.shadowSm,
  },

  // Холст
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Зелёный блок управления — панель справа от холста (широкие экраны);
  // правка A: контент — body по центру, кнопки прижаты вниз
  controlPanel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  controlPanelBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlPanelBottom: {
    alignItems: 'center',
  },

  // 2.6: стили зоны панельных событий удалены (событий больше нет)

  // Правка C + 2.5: кубик-молния (размер из рендера; фон — у внутреннего
  // ромба, обёртка прозрачна)
  lightningCube: {
    borderRadius: 16,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  board: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    overflow: 'hidden',
    ...SIZES.shadowLg,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: APP_THEME.hairline,
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: APP_THEME.hairline,
  },
  letterCircle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  // 1.5 Прогресс слов до награды
  wordBarTrack: {
    height: 6,
    borderRadius: SIZES.radiusSm / 2,
    backgroundColor: APP_THEME.surfaceLight,
    overflow: 'hidden',
  },
  wordBarFill: {
    height: '100%',
    borderRadius: SIZES.radiusSm / 2,
    backgroundColor: APP_THEME.accentGold,
  },

  // 3.7: летящая звезда (позиционируется transform-ом из window-координат)
  flyStar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: FLY_STAR_SIZE,
    height: FLY_STAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
  },

  // Карточка победы
  cardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: SIZES.paddingXl,
    paddingVertical: SIZES.paddingLg,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    maxWidth: '90%',
    ...SIZES.shadowXl,
  },
  cardWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    marginTop: SIZES.paddingLg,
  },
});
