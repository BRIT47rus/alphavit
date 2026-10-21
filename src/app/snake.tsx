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
import { useFocusEffect } from 'expo-router';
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
import type { GestureResponderEvent } from 'react-native';import Animated, {
  useSharedValue,
  useAnimatedStyle,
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
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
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

// ─────────────────────────────────────────────────────────
// ТИПЫ
// ─────────────────────────────────────────────────────────

/** Слово игры: картинка всегда из LETTER_VARIANTS (data/alphabet.ts) */
type GameWord = {
  word: string; // 'КОТ'
  emoji: string; // '🐱' — декоративное, рядом со словом на карточке
  image: number; // require(...)
};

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

/** Этап 2: вид награды событийного кубика */
type EventCubeKind = 'stars' | 'speed' | 'multiplier' | 'grow' | 'target' | 'skin';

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
 * а разворачивается на 180° (без смерти, как у всего поля) */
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
// ⚠️ Пути сверены с LETTER_VARIANTS в src/data/alphabet.ts вручную:
//   СЛОН = c1.jpg (c2 — это Сова), СЫР/МЯЧ/РАК/ЛИСА/УТКА убраны —
//   для них в ассетах нет картинок с нужными словами
//   (r3 = «Ракета», m3 = «Мороженое», l3 = «Леопард», u1 = «Утенок»,
//    у «Ы» вообще только эмодзи 🧀).
const WORDS: GameWord[] = [
  // 3-буквенные (простые)
  { word: 'КОТ', emoji: '🐱', image: require('../../assets/images/words/k2.jpg') },
  { word: 'ДОМ', emoji: '🏠', image: require('../../assets/images/words/d1.jpeg') },
  { word: 'ЛЕВ', emoji: '🦁', image: require('../../assets/images/words/l1.jpg') },
  { word: 'ЖУК', emoji: '🐞', image: require('../../assets/images/words/j1.jpg') },
  { word: 'ШАР', emoji: '🎈', image: require('../../assets/images/words/sh2.jpg') },
  { word: 'ЮЛА', emoji: '🪀', image: require('../../assets/images/words/yu2.jpg') },

  // 4-буквенные (сложнее)
  { word: 'ВОЛК', emoji: '🐺', image: require('../../assets/images/words/v2.jpg') },
  { word: 'РЫБА', emoji: '🐟', image: require('../../assets/images/words/r1.jpg') },
  { word: 'СЛОН', emoji: '🐘', image: require('../../assets/images/words/c1.jpg') },
  { word: 'ТИГР', emoji: '🐯', image: require('../../assets/images/words/t1.jpg') },
  { word: 'ГРИБ', emoji: '🍄', image: require('../../assets/images/words/g1.jpeg') },
  { word: 'ЕНОТ', emoji: '🦝', image: require('../../assets/images/words/e2.jpeg') },
  { word: 'СОВА', emoji: '🦉', image: require('../../assets/images/words/c2.jpg') },
  { word: 'ХЛЕБ', emoji: '🍞', image: require('../../assets/images/words/h1.jpg') },
  { word: 'ЗАЯЦ', emoji: '🐇', image: require('../../assets/images/words/z2.jpg') },
  { word: 'ТОРТ', emoji: '🎂', image: require('../../assets/images/words/t2.jpg') },
  { word: 'ЧАСЫ', emoji: '⌚', image: require('../../assets/images/words/ch1.jpg') },
  { word: 'ЁЖИК', emoji: '🦔', image: require('../../assets/images/words/ye1.jpg') },
  { word: 'ЖАБА', emoji: '🐸', image: require('../../assets/images/words/j2.jpg') },
  { word: 'ЦИРК', emoji: '🎪', image: require('../../assets/images/words/ce3.jpg') },
  { word: 'ЮБКА', emoji: '👗', image: require('../../assets/images/words/yu1.jpg') },
  { word: 'ЗМЕЯ', emoji: '🐍', image: require('../../assets/images/words/z3.jpg') },

  // 6.5: добавленные слова — ТОЛЬКО те, для которых картинка есть в
  // LETTER_VARIANTS (пути сверены со src/data/alphabet.ts):
  // СОК/ЛУК/РАК/СЫР/МЁД/КИТ/ДУБ/ЧАЙ/ЛЁД/КОЗА/ЛАМА и т.п. НЕ добавлены —
  // картинок в ассетах нет.
  { word: 'ЁЛКА', emoji: '🌲', image: require('../../assets/images/words/ye2.jpg') },
  { word: 'ЩУКА', emoji: '🐟', image: require('../../assets/images/words/sha1.jpg') },
  { word: 'МЫШКА', emoji: '🐭', image: require('../../assets/images/words/m1.jpg') },
  { word: 'ЗЕБРА', emoji: '🦓', image: require('../../assets/images/words/z1.jpg') },
  { word: 'ЖИРАФ', emoji: '🦒', image: require('../../assets/images/words/je1.jpeg') },
  { word: 'НОСКИ', emoji: '🧦', image: require('../../assets/images/words/n1.jpg') },
  { word: 'ОЛЕНЬ', emoji: '🦌', image: require('../../assets/images/words/o3.jpg') },
  { word: 'ПЕТУХ', emoji: '🐓', image: require('../../assets/images/words/p2.jpg') },
  { word: 'КОРОВА', emoji: '🐮', image: require('../../assets/images/words/k1.jpg') },
  { word: 'ЧАЙНИК', emoji: '🫖', image: require('../../assets/images/words/ch3.jpg') },
  { word: 'ОБЛАКО', emoji: '☁️', image: require('../../assets/images/words/o1.jpg') },
  { word: 'ЭСКИМО', emoji: '🍦', image: require('../../assets/images/words/ee1.jpg') },
];

// ─────────────────────────────────────────────────────────
// УРОВНИ СЛОВ И СКИНЫ (3.1, 3.2)
// ⚠️ WORDS не расширяется — уровни только фильтруют по длине.
// ─────────────────────────────────────────────────────────

type WordLevel = 1 | 2 | 3;

/** Уровень ограничивает максимальную длину слова: 1 → 3 буквы, 2 → 4, 3 → все */
const LEVEL_MAX_LEN: Record<WordLevel, number> = { 1: 3, 2: 4, 3: 99 };

/** Слово будущего раунда: фильтр по уровню, без повтора предыдущего (3.1) */
function pickRandomWord(exclude: GameWord | undefined, maxLen: number): GameWord {
  const byLen = WORDS.filter((w) => w.word.length <= maxLen);
  let pool = byLen.filter((w) => w.word !== exclude?.word);
  if (pool.length === 0) pool = byLen;
  if (pool.length === 0) pool = WORDS;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

const LEVEL_KEY = '@alphabet_snake_level';
const SKIN_KEY = '@alphabet_snake_skin';

type Skin = 'classic' | 'rainbow' | 'fire' | 'ice';

const SKINS: { key: Skin; label: string }[] = [
  { key: 'classic', label: 'Классика' },
  { key: 'rainbow', label: 'Радуга' },
  { key: 'fire', label: 'Огонь' },
  { key: 'ice', label: 'Лёд' },
];

/**
 * Этап 2: события из зелёного блока — тап по кубику 🎁 запускает случайное
 * событие: временный эффект на N секунд (durationMs > 0) или до естественного
 * конца (durationMs = 0: до конца раунда / до N съеденных букв).
 * Эти события ЖИВУТ В ПАНЕЛИ и не зависят от кубиков на холсте
 * (stars/speed/multiplier) — те остаются как были.
 */
type SnakeEventKey =
  | 'winter'
  | 'lightning'
  | 'disco'
  | 'colorChange'
  | 'magnet'
  | 'starRain';

type SnakeEvent = {
  key: SnakeEventKey;
  label: string; // озвучка + бейдж активного события
  emoji: string;
  durationMs: number; // 0 — до конца раунда / до израсходования
};

const SNAKE_EVENTS: SnakeEvent[] = [
  { key: 'winter', label: 'Зима!', emoji: '❄️', durationMs: 8000 },
  { key: 'lightning', label: 'Молния!', emoji: '⚡', durationMs: 5000 },
  { key: 'disco', label: 'Дискотека!', emoji: '🎉', durationMs: 6000 },
  { key: 'colorChange', label: 'Новый цвет!', emoji: '🐛', durationMs: 0 },
  { key: 'magnet', label: 'Магнит!', emoji: '✨', durationMs: 0 },
  { key: 'starRain', label: 'Звёзды!', emoji: '🌟', durationMs: 10000 },
];

/** Этап 2: сколько звёзд роняет «звёздный дождь» (по 1 ⭐ за каждую) */
const STAR_RAIN_COUNT = 5;
/** Этап 3: стены — шанс 40 % на раунд, спавн через 4 с, живут 15 с;
 * голова при столкновении разворачивается на 180° */
const WALL_CHANCE = 0.4;
const WALL_SPAWN_DELAY_MS = 4000;
const WALL_LIFETIME_MS = 15000;
/** Этап 2: кубик события появляется раз в 8–12 с (правка F: было 15–20) и живёт 8 с */
const EVENT_SPAWN_MIN_MS = 8000;
const EVENT_SPAWN_JITTER_MS = 4000;
const EVENT_CUBE_LIFETIME_MS = 8000;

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
async function loadSnakeSkin(): Promise<Skin> {
  try {
    const v = await AsyncStorage.getItem(SKIN_KEY);
    if (v === 'rainbow' || v === 'fire' || v === 'ice' || v === 'classic') return v;
  } catch {}
  return 'classic';
}
async function saveSnakeSkin(skin: Skin): Promise<void> {
  try {
    await AsyncStorage.setItem(SKIN_KEY, skin);
  } catch {}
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
/** 1.4: с каждой съеденной буквой шаг быстрее на 20 мс; пол — не ниже 380
 *  (требование «децим не сложнее»; базовая скорость 450/380 не менялась) */
const SPEED_STEP_MS = 20;
const SPEED_MIN_MS = 380;
/** 1.5: кот выходит на 4-буквенных словах (или в 50% коротких) через 3 с,
 *  шагает быстро — раз в 1,2 с; поймал — замерли на 1 с */
const CAT_SPAWN_DELAY_MS = 3000;
const CAT_STEP_MS = 1200;
const CAT_FREEZE_MS = 1000;
/** 7.4 (соревнование с котом): включать только после настройки «сложность»
 *  в родительском контроле — для 2–4 лет слишком стрессово */
const CAT_COMPETITION_ENABLED = false;
/** 7.2: шанс, что буква будет «подарком» 🎁 */
const SURPRISE_CHANCE = 0.15;
/** 7.2: бонус за съеденный подарок */
const SURPRISE_STARS = 1;
/**
 * Этап 2: событийный кубик 🎁 — шанс 40 % на раунд (правка F: было 25 %);
 * появляется через 3 с, живёт 8 с; тапы до порога вида → награда
 * (6 видов — см. CUBE_VIEW).
 */
const CUBE_CHANCE = 0.4;
const CUBE_SPAWN_DELAY_MS = 3000;
const CUBE_LIFETIME_MS = 8000;
/** Сколько тапов нужно на каждый вид кубика */
const CUBE_TAPS_BY_KIND: Record<EventCubeKind, number> = {
  stars: 5,
  speed: 5,
  multiplier: 5,
  grow: 5,
  target: 3,
  skin: 2,
};
/** Как кубик выглядит (эмодзи + фон) — токены theme.ts */
const CUBE_VIEW: Record<EventCubeKind, { emoji: string; bg: string }> = {
  stars: { emoji: '⭐', bg: APP_THEME.accentGold },
  speed: { emoji: '⚡', bg: APP_THEME.accentAmber },
  multiplier: { emoji: '✨', bg: APP_THEME.accentPink },
  grow: { emoji: '🎈', bg: APP_THEME.accentBlue },
  target: { emoji: '🎯', bg: APP_THEME.accentGreen },
  skin: { emoji: '🎨', bg: APP_THEME.accentPurple },
};
/** Кубик «скорость»: множитель тика (быстрее — шаг короче) и длительность буста */
const CUBE_SPEED_BOOST = 0.7;
const CUBE_SPEED_BOOST_MS = 5000;
/** Кубик «шарик»: на сколько сегментов растёт змейка и на сколько долго */
const CUBE_GROW_LEN = 2;
const CUBE_GROW_MS = 5000;
/** Кубик «множитель»: сколько съеденных букв дают +2 ⭐ каждая */
const CUBE_MULTIPLIER_LETTERS = 3;
const CUBE_MULTIPLIER_STARS = 2;
/** Кубик «мишень»: бонус ⭐ за следующую съеденную букву (двойной счёт) */
const CUBE_TARGET_STARS = 2;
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
  multiplier: 'win',
  grow: 'star',
  target: 'win',
  skin: 'click',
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
const PRAISE_PHRASES: Praise[] = [
  { text: 'Молодец!', pitch: 1.3 },
  { text: 'Супер!', pitch: 1.4 },
  { text: 'Ух ты!', pitch: 1.5 },
  { text: 'Здорово!', pitch: 1.35 },
  { text: 'Отлично!', pitch: 1.3 },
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

/** 1.4: покачивание кота — «дыхание» scale; при шаге — лёгкий боб */
function CatSprite({ cat, cell, reduceMotion }: { cat: Point; cell: number; reduceMotion: boolean }) {
  const bob = useSharedValue(0);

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

  const catStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  return (
    <View
      pointerEvents="none"
      accessibilityLabel="Кот"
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

  // 2.3: внешний жёлтый glow — синхронизирован с пульсом через ту же
  // sharedValue (без отдельного таймера). При reduceMotion — статичный.
  const glowSpotStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 0.4, transform: [{ scale: 1.2 }] };
    }
    return {
      opacity: interpolate(pulse.value, [1, 1.12], [0.3, 0.6]),
      transform: [{ scale: interpolate(pulse.value, [1, 1.12], [1.2, 1.5]) }],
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
      {/* Жёлтый glow-ореол за кругом (2.3) — дыхание, синхронное с пульсом */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -d * 0.25,
            top: -d * 0.25,
            width: d * 1.5,
            height: d * 1.5,
            borderRadius: d * 0.75,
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

/**
 * Этап 5: бейдж погоды в шапке — маленький эмодзи текущей погоды;
 * появление — плавное проявление 400 мс (исчезает вместе с исчезновением
 * стейта: бейдж размонтируется, когда погода сбросится).
 */
function WeatherBadge({ emoji, fontSize }: { emoji: string; fontSize: number }) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) });
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.Text
      style={[{ fontSize }, style]}
      accessibilityLabel={`Погода: ${emoji}`}
    >
      {emoji}
    </Animated.Text>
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

// ─────────────────────────────────────────────────────────
// ГЛАВНЫЙ КОМПОНЕНТ
// ─────────────────────────────────────────────────────────

export default function SnakeScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  // ─── Размеры сетки и холста ────────────────────────────
  const GRID = r.isSmall ? 10 : r.isTablet ? 14 : 12; // клеток
  const speedMs = r.isSmall ? 450 : 380; // медленный ход — для детей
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
  const [initialSnake] = useState(() => createInitialSnake(boardSize, cellSize));
  const [snake, setSnake] = useState<PixelPoint[]>(initialSnake);
  const [targetWord, setTargetWord] = useState<GameWord>(() => pickRandomWord(undefined, 99));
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
  const [isSurprise, setSurprise] = useState(false); // 7.2: буква-подарок 🎁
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
  const [streak, setStreak] = useState(0); // Этап 3: серия 🔥
  // Этап 2: события зелёного блока
  const [activeEvent, setActiveEvent] = useState<SnakeEvent | null>(null);
  const [eventCubeVisible, setEventCubeVisible] = useState(false);
  const [eventCubeId, setEventCubeId] = useState(0);
  const [lightningCubeVisible, setLightningCubeVisible] = useState(false); // правка C: кубик-молния
  const [speedBoostActive, setSpeedBoostActive] = useState(false); // индикация «⚡ ×2» в шапке
  const [starRain, setStarRain] = useState<Point[]>([]); // звёзды дождя на поле
  const [walls, setWalls] = useState<Wall[]>([]); // Этап 3: стены на поле
  const [flashVisible, setFlashVisible] = useState(false); // вспышка молнии
  const [discoColorIdx, setDiscoColorIdx] = useState(0); // кадр перелива дискотеки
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
  const multiplierLeftRef = useRef(0); // сколько ещё букв дают +2 ⭐
  const growLeftRef = useRef(0); // кубик «шарик»: пока >0 — змейка длиннее на 2 круга
  const growTokenRef = useRef(0); // повторные шарики не сокращают друг друга
  const scoreMultiplierLeftRef = useRef(0); // кубик «мишень»: бонус за следующую букву
  const savedSkinRef = useRef<Skin>('classic'); // скин владельца (из AsyncStorage)
  const magnetRef = useRef<Point | null>(null); // Этап 3: позиция магнита для логики
  const magnetStickyRef = useRef(0); // сколько ещё букв спавнятся близко к голове
  const streakRef = useRef(0); // Этап 3: серия 🔥 (буквы без луж/паутины/кота)
  // Этап 2: зеркала событий зелёного блока
  const activeEventRef = useRef<SnakeEvent | null>(null);
  const starRainRef = useRef<Point[]>([]); // звёзды дождя для логики тика
  const wallsRef = useRef<Wall[]>([]); // Этап 3: стены для логики тика/спавнов
  const sessionCountRef = useRef(0); // Этап 6: зеркало sessionCount (гейт погоды)
  // Правка B: «Найди букву Y» озвучивается только при самом первом входе —
  // все последующие applyRound (новые раунды/перемешать) говорят только слово
  const isFirstRoundRef = useRef(true);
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

  // 1.2: «луч направления» — кружок перед головой по текущему углу
  // (превью следующего шага; рендер обновляется вместе со змейкой)
  const raySize = cellSize * 0.35;
  const rayPos: PixelPoint = {
    x: snake[0].x + Math.cos(angleRef.current) * cellSize * 0.95,
    y: snake[0].y + Math.sin(angleRef.current) * cellSize * 0.95,
  };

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
  const isSurpriseRef = useRef(false); // 7.2: зеркало isSurprise для логики (правило AGENTS)
  const musicPlayerRef = useRef<AudioPlayer | null>(null); // 3.1: фоновая музыка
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
  const grantTimeRef = useRef(0); // 5.1: начало жеста (короткий тап = гладьба)
  const helperTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null); // 5.2

  // ─── Анти-джиттер: движение змейки через shared values ─
  // Тик (frameCallback) кладёт сюда целевые клетки всех сегментов —
  // useAnimatedReaction в каждом сегменте стартует tween БЕЗ ожидания
  // React-рендера (старт ±1 кадр вместо гуляющих 20–80 мс — это и
  // убирает рывки).
  // Правка B: змейка в пикселях — цели для useAnimatedReaction приходят
  // напрямую (без умножения на cellSize)
  const segmentTargets = useSharedValue<PixelPoint[]>(initialSnake);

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

  // Этап 4: фон погод — по одному плееру на погоду (луп). Файлы пока нет
  // (WEATHER_SOUND_FILES из null) — функции тихо ничего не делают.
  const weatherPlayersRef = useRef<Partial<Record<SnakeWeatherKey, AudioPlayer>>>({});
  const startWeatherSound = useCallback((key: SnakeWeatherKey) => {
    const file = WEATHER_SOUND_FILES[key];
    if (!file) return; // файла нет — тихо, без крэша (TODO у константы)
    try {
      // предыдущая погода молчит
      Object.values(weatherPlayersRef.current).forEach((p) => {
        try {
          p.pause();
        } catch {}
      });
      let player = weatherPlayersRef.current[key];
      if (!player) {
        player = createAudioPlayer(file);
        weatherPlayersRef.current[key] = player;
      }
      player.loop = true;
      player.play();
    } catch {
      // погодный фон — не критичен, любые ошибки игнорируем
    }
  }, []);
  const stopWeatherSound = useCallback(() => {
    try {
      Object.values(weatherPlayersRef.current).forEach((p) => p?.pause());
    } catch {}
  }, []);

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

  // (Танец змейки при победе убран: при завершении слова змейка просто
  // останавливается — handleWordComplete переводит стейт в 'transitioning',
  // tickEnabled=false и тик замирает на последней позиции. Конфетти и
  // карточка остались как были.)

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
        ...starRainRef.current,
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
      // 7.2: иногда буква превращается в подарок 🎁 (+1 ⭐ при съедании)
      const surprise = Math.random() < SURPRISE_CHANCE;
      isSurpriseRef.current = surprise;
      setSurprise(surprise);
      startHintTimer(); // на новую букву — новый отсчёт подсказки
    },
    [GRID, startHintTimer],
  );

  // ─── Этап 3: серия 🔥 — препятствия/застревания/кот её рвут ─
  const breakStreak = useCallback(() => {
    if (streakRef.current > 0) {
      streakRef.current = 0;
      setStreak(0);
    }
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
            const newSessionCount = sessionCount + 1;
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
    [schedule, clearHintTimer, sessionCount],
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

      // Этап 3: кубик «двойные звёзды» — каждая из следующих букв даёт +2 ⭐
      if (multiplierLeftRef.current > 0) {
        multiplierLeftRef.current -= 1;
        playSfx('star');
        (async () => {
          const total = await addStars(CUBE_MULTIPLIER_STARS);
          setStars(total);
        })();
      }

      // Этап 2: кубик «мишень» 🎯 — бонус +2 ⭐ за ЭТУ букву (двойной счёт;
      // награда разовая, перезаряжается новым тапом кубика)
      if (scoreMultiplierLeftRef.current > 0) {
        scoreMultiplierLeftRef.current -= 1;
        playSfx('star');
        (async () => {
          const total = await addStars(CUBE_TARGET_STARS);
          setStars(total);
        })();
      }

      // Этап 3: серия 🔥 — буква подряд без препятствий/кота; награды на 5 и 10
      streakRef.current += 1;
      const newStreak = streakRef.current;
      setStreak(newStreak);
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
        setStreak(0);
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
        // 7.2: съеден подарок — бонус ⭐ и особая озвучка
        Speech.stop();
        if (isSurpriseRef.current) {
          Speech.speak('Подарок!', { language: 'ru-RU', pitch: 1.5, rate: 0.95 });
          (async () => {
            const total = await addStars(SURPRISE_STARS);
            setStars(total);
          })();
        }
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
      // Правка B: новая змейка в ПИКСЕЛЯХ (центр холста), угол → 0 (вправо)
      snakeRef.current = initialSnake;
      setSnake(initialSnake);
      // Анти-джиттер: сброс UI-движка — сегменты поедут/телепортируются
      // в стартовые позиции (проверка «прыжка» решит), аккумулятор с нуля
      segmentTargets.value = initialSnake;
      tweenDuration.value = speedMs;
      tickDurationSV.value = speedMs;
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

      // 1.1: лужицы — 2 на коротких словах, 3 на длинных; не на змейке и не друг
      // на друге. Этап 3: каждая вторая-в-пятая (20 %) — паутина 🕸️: она не
      // замедляет, а прилипает; паук не ходит (moving только у лужиц)
      const obstacleCount = w.word.length >= 4 ? 3 : 2;
      // типы без паутины — sticky выбирается отдельно (свой шанс 20 %)
      const types = (Object.keys(OBSTACLE_EMOJI) as ObstacleType[]).filter(
        (t) => t !== 'sticky',
      );
      const list: Obstacle[] = [];
      for (let i = 0; i < obstacleCount; i++) {
        const cell = randomFreeCell(
          [...initialSnake, ...list.map((o) => ({ x: o.x, y: o.y }))],
          GRID,
        );
        const sticky = Math.random() < OBSTACLE_STICKY_CHANCE;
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
      // 3 буквы спавнятся рядом с головой
      setMagnetPos(null);
      magnetRef.current = null;
      magnetStickyRef.current = 0;

      // 1.5: кот — на 4-буквенных словах всегда, на коротких — в половине раундов
      setCat(null);
      catRef.current = null;
      const token = roundTokenRef.current;
      if (w.word.length >= 4 || Math.random() < 0.5) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [...initialSnake, ...obRef.current.map((o) => ({ x: o.x, y: o.y }))],
            GRID,
          );
          catRef.current = c;
          setCat(c);
          Speech.stop();
          Speech.speak('Мяу!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
        }, CAT_SPAWN_DELAY_MS);
      }

      // Этап 3: спавн магнита — после кота, чтобы не занимать его клетку
      if (w.word.length >= 4 && Math.random() < MAGNET_CHANCE) {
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
      // лужицы/кот/магнит — стены их не занимают), живут 15 с, исчезают сами
      if (Math.random() < WALL_CHANCE) {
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
            ...starRainRef.current,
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
      multiplierLeftRef.current = 0;
      growLeftRef.current = 0;
      scoreMultiplierLeftRef.current = 0;
      skinRef.current = savedSkinRef.current;
      setSkin(savedSkinRef.current);
      // Этап 2: панельные события тоже с чистого листа
      setActiveEvent(null);
      setEventCubeVisible(false);
      setEventCubeId(0);
      setFlashVisible(false);
      setStarRain([]);
      starRainRef.current = [];
      // Правка C: кубик-молния и индикация буста не переживают раунд
      setLightningCubeVisible(false);
      setSpeedBoostActive(false);

      // Этап 3: стены прошлого раунда не живут
      setWalls([]);
      wallsRef.current = [];

      // 2.1: пара порталов 🌪️ — на 4+ буквенных словах с шансом 30 %
      setPortals(null);
      portalsRef.current = null;
      if (w.word.length >= 4 && Math.random() < PORTAL_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...initialSnake,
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

      // 2.5: бонусная звезда ⭐ — шанс 30 %, появляется чуть позже раунда
      if (Math.random() < BONUS_CHANCE) {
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

      // Этап 2: событийный кубик 🎁 — шанс 25 % на раунд; появляется через 3 с
      // (за это время уже встали лужицы/портал/бонус), живёт 8 с или до порога
      // тапов своего вида
      if (Math.random() < CUBE_CHANCE) {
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
      // правка B: снапшот змейки в клетках
      spawnLetter(1, snakeCells());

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
    [reduceMotion, snakeEnter, spawnLetter, schedule, GRID,
     segmentTargets, tweenDuration, tickDurationSV, tickAccum, speedMs, animateWeather, cellSize],
  );

  // ─── Новый раунд (2.7): старая змейка растворяется, потом новая плавно выезжает.
  // При reduceMotion — мгновенно, без фаз.
  const startRound = useCallback(
    (word?: GameWord) => {
      const w = word ?? pickRandomWord(wordRef.current, LEVEL_MAX_LEN[wordLevelRef.current]); // 3.1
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
    [gameState, showCard, resetHint],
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
      setSpeedBoostActive(true);
      schedule(() => {
        if (speedBoostTokenRef.current === boostToken) {
          speedBoostRef.current = 1;
          setSpeedBoostActive(false);
        }
      }, CUBE_SPEED_BOOST_MS);
      Speech.stop();
      Speech.speak('Быстрее!', { language: 'ru-RU', pitch: 1.5, rate: 1.0 });
    } else {
      // «Двойные звёзды»: следующие 3 съеденные буквы дают +2 ⭐ каждая
      multiplierLeftRef.current = CUBE_MULTIPLIER_LETTERS;
      Speech.stop();
      Speech.speak('Двойные звёзды!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
    }
    if (cube.kind === 'grow') {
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
    } else if (cube.kind === 'target') {
      // «Мишень»: за следующую съеденную букву — бонус +2 ⭐ (двойной счёт)
      scoreMultiplierLeftRef.current = 1;
      Speech.stop();
      Speech.speak('Двойные очки!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
    } else if (cube.kind === 'skin') {
      // «Перекраска»: случайный скин (не текущий) на раунд; сохранённый
      // вернётся при applyRound — ни один скин не перезатирается
      const other = SKINS.filter((s) => s.key !== skinRef.current);
      const nextSkin = other[Math.floor(Math.random() * other.length)]!.key;
      skinRef.current = nextSkin;
      setSkin(nextSkin);
      Speech.stop();
      Speech.speak('Новый цвет!', { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
    }

    // Удалить сработавший кубик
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
    const board = document.querySelector<HTMLElement>('[aria-label^="Холст игры"]');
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
    tickEnabled.value = focused && gameState === 'playing' && !showCard && !bonusModal;
    if (tickEnabled.value) tickAccum.value = 0;
  }, [focused, gameState, showCard, bonusModal, tickEnabled, tickAccum]);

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

      // Этап 3: стена — головой в клетку стены не заезжаем. Разворот на 180°:
      // сегменты не растут, tween не трогаем — следующий тик пойдёт обратно
      const hitWall = wallsRef.current.find((w) =>
        w.cells.some((c) => near(newHead, cellCenter(c, cellSize), cellSize * 0.7)),
      );
      if (hitWall) {
        angleRef.current = normalizeAngle(angleRef.current + Math.PI);
        headAngleShared.value = angleRef.current; // глаза разворачиваются
        playSfx('wrong'); // хаптика Warning внутри playSfx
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

      // Этап 2: звёздный дождь — голова собрала одну из звёзд события (+1 ⭐)
      if (starRainRef.current.length > 0) {
        const hitIdx = starRainRef.current.findIndex((p) =>
          near(newHead, cellCenter(p, cellSize), cellSize * 0.7),
        );
        if (hitIdx >= 0) {
          const rest = starRainRef.current.filter((_, i) => i !== hitIdx);
          starRainRef.current = rest;
          setStarRain(rest);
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
      const base = slowNextRef.current
        ? Math.round(currentSpeed * SLOW_FACTOR)
        : currentSpeed;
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
     breakStreak, freezeSticky, spawnLetter, boardSize, cellSize, headAngleShared],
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
          ...starRainRef.current.map((p) => `${p.x},${p.y}`),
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

  // ─── Этап 2: зеркала событий (правило AGENTS) ──────────
  useEffect(() => {
    activeEventRef.current = activeEvent;
  }, [activeEvent]);
  useEffect(() => {
    starRainRef.current = starRain;
  }, [starRain]);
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

  // ─── Этап 2: спавн кубика события 🎁 в зелёной панели ──
  // Раз в 15–20 с (пока играем, зоны есть, кубика нет и событие не активно).
  // schedule() — авто-очистка при уходе с экрана; смена раунда/пауза просто
  // перезапускает эффект (deps), недоживший таймер отменяется в cleanup.
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;
    if (!hasSideRoom) return; // зоны событий нет (узкий экран)
    if (eventCubeVisible || activeEvent) return; // уже есть кубик / событие

    const token = roundTokenRef.current;
    const spawnTimer = schedule(
      () => {
        if (roundTokenRef.current !== token) return;
        setEventCubeId(Date.now());
        setEventCubeVisible(true);
        // Кубик живёт 8 с — если не тапнули, исчезает сам
        schedule(() => setEventCubeVisible(false), EVENT_CUBE_LIFETIME_MS);
      },
      EVENT_SPAWN_MIN_MS + Math.random() * EVENT_SPAWN_JITTER_MS,
    );
    return () => {
      if (spawnTimer) clearTimeout(spawnTimer);
    };
  }, [focused, gameState, showCard, eventCubeVisible, activeEvent, hasSideRoom, schedule]);

  // ─── Правка C: спавн кубика-молнии ⚡ (ускорение ×2) ────
  // Раз в 12–18 с, живёт 6 с; независим от панельных событий и hasSideRoom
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

  // ─── Этап 2: дискотека — фон холста переливается (300 мс шаг) ──
  // reduceMotion — без перелива (остовётся только радужный скин)
  useEffect(() => {
    if (activeEvent?.key !== 'disco' || reduceMotion) return;
    const id = setInterval(() => {
      setDiscoColorIdx((i) => i + 1); // звука в updater нет — его зовёт schedule
    }, 300);
    return () => clearInterval(id);
  }, [activeEvent, reduceMotion]);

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
  const startMusic = useCallback(() => {
    if (!MUSIC_FILE) return; // файла нет — тихо, без крэша (TODO выше)
    try {
      if (!musicPlayerRef.current) {
        musicPlayerRef.current = createAudioPlayer(MUSIC_FILE);
      }
      musicPlayerRef.current.loop = true;
      musicPlayerRef.current.play();
    } catch {
      // музыка — не критична, любые ошибки игнорируем
    }
  }, []);
  const stopMusic = useCallback(() => {
    try {
      musicPlayerRef.current?.pause();
    } catch {}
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
      (async () => {
        const [scores, total] = await Promise.all([getBestScores(), getStars()]);
        setBestScore(scores.snakeWords ?? 0);
        setStars(total);
      })();
      return () => {
        setFocused(false);
        Speech.stop();
        stopMusic(); // 3.1: вышли с экрана — музыка стоп
        resetWeather(); // и частицы погоды тоже гаснут (не крутится в фоне)
      };
    }, [startMusic, stopMusic, resetWeather]),
  );

  // «Перемешать» — новое слово, если ребёнок застрял
  const handleShuffle = useCallback(() => {
    playSfx('click');
    startRound();
  }, [startRound]);

  // 6.1 «Пропустить слово» — смена слова БЕЗ наград (если застрял)
  const handleSkip = useCallback(() => {
    playSfx('click');
    Speech.stop();
    Speech.speak('Пропускаем слово', { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
    startRound();
  }, [startRound]);

  // Тап по карточке — сразу к следующему слову
  const skipCard = useCallback(() => {
    playSfx('click');
    startRound();
  }, [startRound]);

  // ─── Этап 2: события зелёного блока ────────────────────
  /** Применить эффект события (вызывается один раз при запуске) */
  const applyEventEffect = (e: SnakeEvent) => {
    if (e.key === 'winter') {
      // Зима: змейка в ледяном скине + голубая заливка холста (рендер ниже)
      skinRef.current = 'ice';
      setSkin('ice');
    } else if (e.key === 'lightning') {
      // Молния: вспышка, лужи телепортируются, змейка на 20 % быстрее
      playSfx('wrong');
      if (!reduceMotion) {
        setFlashVisible(true);
        schedule(() => setFlashVisible(false), 300);
      }
      setSpeedBoostActive(true); // индикация буста в шапке
      const placed: Point[] = []; // уже занятые новыми лужами клетки
      const newObs = obRef.current.map((o) => {
        const taken = [
          ...snakeCells(),
          ...(letterPosRef.current ? [letterPosRef.current] : []),
          ...(portalsRef.current ?? []),
          ...(magnetRef.current ? [magnetRef.current] : []),
          ...(bonusRef.current ? [bonusRef.current] : []),
          ...starRainRef.current,
          ...wallsRef.current.flatMap((w) => w.cells), // Этап 3: не в стене
          ...placed,
        ];
        const p = randomFreeCell(taken, GRID);
        placed.push(p);
        return { ...o, x: p.x, y: p.y };
      });
      obRef.current = newObs;
      setObstacles(newObs);
      speedBoostRef.current = 0.8; // сбросится в resetEventEffect
    } else if (e.key === 'disco') {
      // Дискотека: радужный скин + перелив фона (интервал в useEffect ниже)
      skinRef.current = 'rainbow';
      setSkin('rainbow');
      setDiscoColorIdx(0);
      // «Win» в ритме — 5 раз за 6 с (каждые ~1.2 с), schedule сам чистится
      for (let k = 1; k <= 5; k++) schedule(() => playSfx('win'), k * 1200);
    } else if (e.key === 'colorChange') {
      // Смена цвета: случайный скин (не текущий) — до конца раунда
      const other = SKINS.filter((s) => s.key !== skinRef.current);
      const next = other[Math.floor(Math.random() * other.length)]!;
      skinRef.current = next.key;
      setSkin(next.key);
    } else if (e.key === 'magnet') {
      // Магнит: следующие 3 буквы появляются в 2 клетках от головы
      magnetStickyRef.current = 3;
    } else if (e.key === 'starRain') {
      // Звёздный дождь: 5 ⭐ на свободных клетках, каждая = +1 ⭐
      const stars: Point[] = [];
      for (let i = 0; i < STAR_RAIN_COUNT; i++) {
        const taken = [
          ...snakeCells(),
          ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
          ...(letterPosRef.current ? [letterPosRef.current] : []),
          ...(portalsRef.current ?? []),
          ...(magnetRef.current ? [magnetRef.current] : []),
          ...(bonusRef.current ? [bonusRef.current] : []),
          ...stars,
        ];
        stars.push(randomFreeCell(taken, GRID));
      }
      starRainRef.current = stars;
      setStarRain(stars);
    }
  };

  /** Откатить эффект (по таймеру события; durationMs=0 не откатывается) */
  const resetEventEffect = (e: SnakeEvent) => {
    if (e.key === 'lightning') {
      speedBoostRef.current = 1;
      setSpeedBoostActive(false);
    } else if (e.key === 'winter' || e.key === 'disco') {
      // временные скины возвращают скин владельца (эталон)
      skinRef.current = savedSkinRef.current;
      setSkin(savedSkinRef.current);
    } else if (e.key === 'starRain') {
      // несобранные звёзды исчезают
      starRainRef.current = [];
      setStarRain([]);
    }
    // magnet/colorChange — durationMs 0: живут до естественного конца
  };

  /** Тап по кубику события в зелёной панели */
  const handleEventCubeTap = () => {
    if (!eventCubeVisible) return;
    playSfx('win'); // хаптика Success внутри playSfx — Haptics не дублируем

    // Случайное событие, не совпадающее с текущим
    const available = SNAKE_EVENTS.filter(
      (e) => e.key !== activeEventRef.current?.key,
    );
    const newEvent = available[Math.floor(Math.random() * available.length)]!;

    setActiveEvent(newEvent);
    setEventCubeVisible(false); // кубик израсходован
    setEventCubeId(0);

    Speech.stop();
    Speech.speak(newEvent.label, { language: 'ru-RU', pitch: 1.4, rate: 0.95 });

    applyEventEffect(newEvent);

    // Авто-окончание (только у timed-событий); guard по ключу — на случай,
    // пока событие активно, стартовало другое
    if (newEvent.durationMs > 0) {
      schedule(() => {
        if (activeEventRef.current?.key !== newEvent.key) return;
        setActiveEvent(null);
        resetEventEffect(newEvent);
      }, newEvent.durationMs);
    }
  };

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
    setSpeedBoostActive(true); // индикация «⚡ ×2» в шапке
    schedule(() => {
      if (speedBoostTokenRef.current !== boostToken) return;
      speedBoostRef.current = 1;
      setSpeedBoostActive(false);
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

  // Этап 5: цвет подписи «Живот:» подстраивается под погоду
  const BELLY_WEATHER_COLORS: Partial<Record<SnakeWeatherKey, string>> = {
    rain: APP_THEME.accentBlue,
    snow: APP_THEME.accentCyan,
    night: APP_THEME.accentGold,
    autumn: APP_THEME.accentOrange,
  };
  const bellyLabelColor =
    (weather && BELLY_WEATHER_COLORS[weather.key]) || APP_THEME.textSecondary;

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

      {/* 3.2 Смена скина змейки — тап циклически переключает (и сохраняет) */}
      <TouchableOpacity
        onPress={() => {
          playSfx('click');
          const idx = SKINS.findIndex((s) => s.key === skinRef.current);
          const next = SKINS[(idx + 1) % SKINS.length]!;
          skinRef.current = next.key;
          setSkin(next.key);
          savedSkinRef.current = next.key; // эталон для отката кубика-«перекраски»
          void saveSnakeSkin(next.key);
        }}
        activeOpacity={0.75}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[
          styles.shuffleButton,
          { width: btnSize, height: btnSize, borderRadius: btnSize / 2 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Скин змейки"
        accessibilityHint={`Сейчас: ${SKINS.find((s) => s.key === skinRef.current)?.label ?? 'Классика'}. Тап — следующий скин`}
      >
        <Text style={{ fontSize: btnSize * 0.5 }}>🎨</Text>
      </TouchableOpacity>
    </>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* ─── Шапка: назад + «живот» + счётчики + перемешать ─── */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: r.padding }]}>
          <BackButton />

          {/* Прогресс слова: «К _ _» — собранное цветное, остаток серым */}
          <View style={styles.belly}>
            <Text
              style={[
                styles.bellyLabel,
                { fontSize: r.s(r.isSmall ? 11 : 13), color: bellyLabelColor },
              ]}
            >
              Живот:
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
          </View>

          {/* Счётчики: слова за сессию, рекорд, звёзды */}
          <View style={styles.statsRow}>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.accentGreen }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.surface }]}>
                ✅ {sessionCount}
              </Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.accentGold }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.textDark }]}>
                🏅 {bestScore}
              </Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.surfaceLight }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.starDark }]}>
                ⭐ {stars}
              </Text>
            </View>

            {/* Этап 3: серия 🔥 — сколько букв подряд без луж/паутины/кота */}
            {streak >= 2 && (
              <Text
                style={{
                  fontSize: statFontSize + 2,
                  fontWeight: 'bold',
                  marginLeft: SIZES.paddingXs,
                }}
                accessibilityLabel={`Серия: ${streak}`}
              >
                🔥 ×{streak}
              </Text>
            )}

            {/* Этап 5: маленький эмодзи текущей погоды — проявляется плавно */}
            {weather && (
              <WeatherBadge emoji={weather.emoji} fontSize={statFontSize + 4} />
            )}

            {/* Правка E: игровые кнопки ушли из шапки — на широких экранах
                в зелёной панели, на узких во floating-колонке справа.
                В шапке остались только счётчики и индикатор скорости */}

            {/* 6.4 Индикатор скорости: 🐢 медленно / 🐇 средне / ⚡ быстро */}
            <Text
              style={{ fontSize: statFontSize + 4, marginLeft: SIZES.paddingXs }}
              accessibilityLabel={`Скорость: ${currentSpeed} мс`}
            >
              {currentSpeed > 420 ? '🐢' : currentSpeed >= 380 ? '🐇' : '⚡'}
            </Text>

            {/* Правка C: индикация активного буста скорости (молния/кубик) */}
            {speedBoostActive && (
              <Text
                style={{
                  fontSize: statFontSize + 2,
                  fontWeight: 'bold',
                  color: APP_THEME.accentAmber,
                }}
                accessibilityLabel="Ускорение включено"
              >
                ⚡ ×2
              </Text>
            )}

            {/* Этап 3: индикатор стен — говорят, что стены часть игры */}
            {walls.length > 0 && (
              <Text
                style={{ fontSize: statFontSize + 3, marginLeft: SIZES.paddingXs }}
                accessibilityLabel="На поле стены"
              >
                🧱
              </Text>
            )}
          </View>
        </View>

        {/* 1.5 Прогресс до награды: N/10 слов за сессию (под шапкой) */}
        <View
          pointerEvents="none"
          style={{ paddingHorizontal: r.padding, paddingTop: SIZES.paddingXs }}
        >
          <View style={styles.wordBarTrack}>
            <View
              style={[
                styles.wordBarFill,
                { width: `${((sessionCount % WORDS_FOR_BONUS) / WORDS_FOR_BONUS) * 100}%` },
              ]}
            />
          </View>
          <Text
            style={{
              fontSize: Math.max(9, statFontSize - 2),
              color: APP_THEME.textSecondary,
              textAlign: 'right',
              marginTop: 2,
            }}
          >
            {sessionCount % WORDS_FOR_BONUS}/10 слов
          </Text>
        </View>

        {/* ─── Холст ─────────────────────────────────────── */}
        <View style={styles.boardArea}>
          <View
            style={[
              styles.board,
              { width: boardSize, height: boardSize },
              boardBg && { backgroundColor: boardBg }, // фон погоды
            ]}
            {...panResponder.panHandlers}
            accessibilityRole="none"
            accessibilityLabel={`Холст игры. Змейка собирает слово ${targetWord.word}. Нужная буква — ${currentTargetChar}. Уже в змейке: ${lettersInSnake}`}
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

            {/* 1.2: «луч направления» (правка B) — кружок перед головой
                по текущему углу; обновляется вместе с ходом змейки */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: rayPos.x - raySize / 2,
                top: rayPos.y - raySize / 2,
                width: raySize,
                height: raySize,
                borderRadius: raySize / 2,
                backgroundColor: APP_THEME.accentGreen,
                opacity: 0.3,
              }}
            />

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

            {/* Целевая буква (7.2: сюрприз выглядит как 🎁, какая буква — узнаем при съедании) */}
            {letterPos && (
              <TargetLetter
                pos={letterPos}
                letter={isSurprise ? '🎁' : currentTargetChar}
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

            {/* 2.5 Бонусная звезда ⭐ */}
            {bonusPos && (
              <StarBonus pos={bonusPos} cell={cellSize} reduceMotion={reduceMotion} />
            )}

            {/* Этап 2: звёздный дождь — звёзды события (каждая = +1 ⭐) */}
            {starRain.map((p, i) => (
              <StarBonus key={`starRain-${eventCubeId}-${i}`} pos={p} cell={cellSize} reduceMotion={reduceMotion} />
            ))}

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

            {/* Этап 2: событийные кубики 🎁 (6 видов) — тапы ловит PanResponder
                холста (pointerEvents="none" на кубике), порог тапов вида → награда */}
            {eventCubes.map((c) => (
              <View
                key={c.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: c.x * cellSize,
                  top: c.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 60,
                }}
              >
                <View
                  style={{
                    width: cellSize * 0.9,
                    height: cellSize * 0.9,
                    borderRadius: cellSize * 0.2,
                    backgroundColor: CUBE_VIEW[c.kind].bg, // цвет по виду награды
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...SIZES.shadowMd,
                  }}
                >
                  <Text style={{ fontSize: cellSize * 0.55 }}>{CUBE_VIEW[c.kind].emoji}</Text>
                </View>
                {/* Точки прогресса под кубиком: ● ● ● ○ ○. «Выключенная»
                    точка — textSoft (не hairline: ночью холст тёмный,
                    hairline там невидим) */}
                <View
                  style={{
                    position: 'absolute',
                    bottom: -10,
                    flexDirection: 'row',
                    gap: 2,
                  }}
                >
                  {Array.from({ length: c.tapsNeeded }, (_, i) => (
                    <View
                      key={i}
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 2.5,
                        backgroundColor:
                          i < c.taps ? APP_THEME.accentGreen : APP_THEME.textSoft,
                      }}
                    />
                  ))}
                </View>
              </View>
            ))}

            {/* 1.5 Кот-погоня: идёт к голове, покачивается; догнал — замерли */}
            {cat && <CatSprite cat={cat} cell={cellSize} reduceMotion={reduceMotion} />}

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

            {/* Этап 2: визуальные следы активного события (поверх холста) */}
            {activeEvent?.key === 'winter' && (
              // Зима — лёгкая голубая заливка
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: APP_THEME.iceHead, opacity: 0.15 },
                ]}
              />
            )}
            {activeEvent?.key === 'disco' && !reduceMotion && (
              // Дискотека — фон переливается радугой (шаг 300 мс)
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor:
                      APP_THEME.rainbowColors[
                        discoColorIdx % APP_THEME.rainbowColors.length
                      ]!,
                    opacity: 0.15,
                  },
                ]}
              />
            )}
            {flashVisible && (
              // Молния — белая вспышка 300 мс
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
              {/* Правка A: основная часть панели (зона событий, джойстик,
                  бейдж) — по центру; кнопки и молния прижаты к НИЗУ панели
                  (синий бокс на скриншоте) */}
              <View style={[styles.controlPanelBody, { gap: r.s(12) }]}>
                {/* Этап 2: зона событий зелёного блока — раз в 15–20 с тут
                    появляется кубик 🎁; тап запускает случайное событие */}
                <View
                  style={[
                    styles.eventsZone,
                    { width: eventZoneSize, height: eventZoneSize },
                  ]}
                >
                  {eventCubeVisible ? (
                    <TouchableOpacity
                      key={eventCubeId}
                      onPress={handleEventCubeTap}
                      activeOpacity={0.8}
                      style={styles.eventCube}
                      accessibilityRole="button"
                      accessibilityLabel="Кубик события. Нажми, чтобы запустить случайное событие"
                    >
                      <EventCubePulse reduceMotion={reduceMotion}>
                        <Text style={{ fontSize: r.s(r.isSmall ? 32 : 40) }}>🎁</Text>
                      </EventCubePulse>
                    </TouchableOpacity>
                  ) : (
                    // Пустой слот: показывает эмодзи активного события (или точку)
                    <View style={styles.eventCubeEmpty}>
                      <Text style={{ fontSize: r.s(24), opacity: 0.45 }}>
                        {activeEvent ? activeEvent.emoji : '·'}
                      </Text>
                    </View>
                  )}
                </View>

                <Joystick
                  size={panelJoystick}
                  onChange={(dir) => {
                    if (dir !== null) handleAngleChange(dir);
                  }}
                  disabled={!focused || gameState !== 'playing' || showCard}
                  reduceMotion={reduceMotion}
                  themeColor={APP_THEME.accentBlue}
                />

                {/* Этап 2: бейдж активного события — эмодзи + название */}
                {activeEvent && (
                  <View style={styles.activeEventBadge}>
                    <Text style={{ fontSize: r.s(24) }}>{activeEvent.emoji}</Text>
                    <Text
                      style={[
                        styles.activeEventLabel,
                        { fontSize: r.s(r.isSmall ? 10 : 12) },
                      ]}
                      numberOfLines={1}
                    >
                      {activeEvent.label}
                    </Text>
                  </View>
                )}
              </View>

              {/* Правка A: нижняя группа панели — кнопки (44px) и молния */}
              <View style={[styles.controlPanelBottom, { gap: r.s(10) }]}>
                {renderGameButtons(r.s(44))}

                {/* Правка C: кубик-молния ⚡ — под кнопками, тап =
                    ускорение ×2 на 5 с; скрывается, когда израсходован */}
                {lightningCubeVisible && (
                  <TouchableOpacity
                    key={`lightning-${eventCubeId}`}
                    onPress={handleLightningTap}
                    activeOpacity={0.8}
                    style={[styles.lightningCube, { width: eventZoneSize, height: eventZoneSize }]}
                    accessibilityRole="button"
                    accessibilityLabel="Кубик молнии. Нажми, чтобы змейка помчалась быстрее"
                  >
                    <EventCubePulse reduceMotion={reduceMotion}>
                      <Text style={{ fontSize: r.s(r.isSmall ? 28 : 34) }}>⚡</Text>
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
            {/* Правка C: молния ⚡ — под кнопками в той же колонке */}
            {lightningCubeVisible && (
              <TouchableOpacity
                onPress={handleLightningTap}
                activeOpacity={0.8}
                style={[styles.lightningCube, { width: r.s(52), height: r.s(52) }]}
                accessibilityRole="button"
                accessibilityLabel="Кубик молнии. Нажми, чтобы змейка помчалась быстрее"
              >
                <EventCubePulse reduceMotion={reduceMotion}>
                  <Text style={{ fontSize: r.s(28) }}>⚡</Text>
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

        {/* ─── Карточка победы ───────────────────────────── */}
        {showCard && (
          <TouchableOpacity
            style={styles.cardOverlay}
            activeOpacity={1}
            onPress={skipCard}
            accessibilityRole="button"
            accessibilityLabel="Следующее слово"
          >
            <Animated.View style={[styles.card, cardStyle]}>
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
              <View style={styles.cardWordRow}>
                <Text
                  style={{
                    fontSize: r.s(48),
                    fontWeight: 'bold',
                    color: LETTER_COLORS[targetWord.word[0]] ?? APP_THEME.accentBlue,
                  }}
                >
                  {targetWord.word[0]}
                </Text>
                <Text style={{ fontSize: r.s(32), color: APP_THEME.textSecondary }}>—</Text>
                <Text
                  style={{
                    fontSize: r.s(28),
                    fontWeight: 'bold',
                    color: APP_THEME.textPrimary,
                  }}
                >
                  {targetWord.word}
                </Text>
                <Text style={{ fontSize: r.s(28) }}>{targetWord.emoji}</Text>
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

  // «Живот» — собранные буквы слова
  belly: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    marginHorizontal: SIZES.paddingMd,
  },
  bellyLabel: {
    color: APP_THEME.textSecondary,
    marginRight: SIZES.paddingXs,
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

  // Этап 2: зона событий панели (размер — из рендера, r-зависимый)
  eventsZone: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCube: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    backgroundColor: APP_THEME.accentOrange,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  eventCubeEmpty: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    backgroundColor: APP_THEME.glassFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeEventBadge: {
    alignItems: 'center',
    gap: 2,
  },
  activeEventLabel: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'center',
  },

  // Правка C: кубик-молния (размер — из рендера, r-зависимый)
  lightningCube: {
    borderRadius: 16,
    backgroundColor: APP_THEME.accentAmber,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowLg,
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
