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
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  cancelAnimation,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { LETTER_COLORS } from '../utils/studyColors';
import { readableTextOn } from '../utils/contrast';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import {
  addStars,
  getBestScores,
  getStars,
  incrementBestScore,
} from '../utils/storage';

// ─────────────────────────────────────────────────────────
// ТИПЫ
// ─────────────────────────────────────────────────────────

/** Слово игры: картинка всегда из LETTER_VARIANTS (data/alphabet.ts) */
type GameWord = {
  word: string; // 'КОТ'
  emoji: string; // '🐱' — декоративное, рядом со словом на карточке
  image: number; // require(...)
};

/** Координата в сетке холста: 0..GRID-1 */
type Point = { x: number; y: number };

/** След за змейкой (2.1): исчезающий кружок на месте ушедшего хвоста */
type Trail = { id: number; pos: Point; color: string };

/** Лужицы-замедлители (1.1): проехал — следующий шаг в 1,5 раза дольше */
type ObstacleType = 'water' | 'stone' | 'mud';
type Obstacle = { id: number; x: number; y: number; type: ObstacleType; moving: boolean };

/**
 * Направление движения змейки: 4 стороны + 4 диагонали.
 * Диагонали приходят из вектора «голова → тап/курсор».
 */
type Direction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right';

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
 * Единичный вектор направления (для глаз головы). Для диагоналей —
 * нормализованный (1/√2 ≈ 0.707), поэтому перпендикуляр и смещения
 * работают для всех 8 направлений одинаково.
 */
function dirToUnit(d: Direction): { x: number; y: number } {
  switch (d) {
    case 'up':
      return { x: 0, y: -1 };
    case 'down':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
    case 'up-left':
      return { x: -0.707, y: -0.707 };
    case 'up-right':
      return { x: 0.707, y: -0.707 };
    case 'down-left':
      return { x: -0.707, y: 0.707 };
    case 'down-right':
      return { x: 0.707, y: 0.707 };
  }
}

/**
 * Противоположные направления (запрет разворота на 180°).
 * Диагональ — противоположна встречной диагонали.
 */
const OPPOSITE_PAIRS: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
  'up-left': 'down-right',
  'up-right': 'down-left',
  'down-left': 'up-right',
  'down-right': 'up-left',
};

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
 * Преобразует вектор (dx, dy) «от головы к точке тапа/курсора»
 * в 8-направление. Угол разбит на 8 секторов по 45°.
 * Возвращает null, если вектор слишком мал (тап прямо на голове).
 */
function vectorToDirection(dx: number, dy: number, minDist: number): Direction | null {
  if (Math.hypot(dx, dy) < minDist) return null;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
  if (angle >= -22.5 && angle < 22.5) return 'right';
  if (angle >= 22.5 && angle < 67.5) return 'down-right';
  if (angle >= 67.5 && angle < 112.5) return 'down';
  if (angle >= 112.5 && angle < 157.5) return 'down-left';
  if (angle >= 157.5 || angle < -157.5) return 'left';
  if (angle >= -157.5 && angle < -112.5) return 'up-left';
  if (angle >= -112.5 && angle < -67.5) return 'up';
  if (angle >= -67.5 && angle < -22.5) return 'up-right';
  return 'right';
}

// ─────────────────────────────────────────────────────────
// КОНСТАНТЫ
// ─────────────────────────────────────────────────────────

/** Стартовая змейка: голова + 2 сегмента (максимум — всегда 3) */
const INITIAL_SNAKE: Point[] = [
  { x: 5, y: 5 }, // голова
  { x: 4, y: 5 },
  { x: 3, y: 5 },
];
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
/** 7.3: шанс ночного режима на раунд */
const NIGHT_CHANCE = 0.2;
/**
 * 3.1: фоновая мелодия. Файла пока НЕТ — graceful fallback: функции
 * startMusic/stopMusic ничего не делают, пока тут null.
 * TODO: добавить require('.../assets/sounds/snake_bg.mp3'), когда будет файл.
 */
const MUSIC_FILE: number | null = null;

/** 1.3: символы брызг при наезде на лужицу/камешек/грязь */
const SPLASH_MS = 500;
const SPLASH_CHARS: Record<ObstacleType, string[]> = {
  water: ['💧', '💦', '💧'],
  stone: ['🪨', '💥', '🪨'],
  mud: ['🟤', '💨', '🟤'],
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
/** 3.3: магический кружок 🌈 → сезонная тема на раунд */
const MAGIC_CHANCE = 0.4;
const MAGIC_SPAWN_DELAY_MS = 3000;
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

/** Глаза (2.2): за сколько при повороте глаза «доезжают» до новой стороны */
const EYE_TURN_MS = 100;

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
 * Один сегмент змейки. Позиция «сама доезжает» до клетки за время хода —
 * движение получается плавным, а на wrap-around (переход через край)
 * сегмент телепортируется мгновенно, чтобы не «скользить» через весь холст.
 */
function SnakeSegment({
  pos,
  cell,
  diameter,
  color,
  isHead,
  direction,
  tweenMs,
  reduceMotion,
  letter,
  blink,
  spawnFrom,
}: {
  pos: Point;
  cell: number;
  diameter: number;
  color: string;
  isHead: boolean;
  direction: Direction;
  tweenMs: number;
  reduceMotion: boolean;
  /** Буква слова, уже «съеденная» этим кругом (undefined — пустой круг) */
  letter?: string;
  /** 5.1: ребёнок гладит голову — глаза закрыты */
  blink?: boolean;
  /** 4.3: откуда «въезжает» новый сегмент при росте (клетка соседа) */
  spawnFrom?: Point;
}) {
  const pad = (cell - diameter) / 2;
  // 4.3: новый сегмент стартует с клетки предыдущего (мягкое «въезжание»);
  // при reduceMotion — сразу на конечной позиции
  const fromX = spawnFrom && !reduceMotion ? spawnFrom.x * cell + pad : pos.x * cell + pad;
  const fromY = spawnFrom && !reduceMotion ? spawnFrom.y * cell + pad : pos.y * cell + pad;
  const x = useSharedValue(fromX);
  const y = useSharedValue(fromY);

  // 1.4: useLayoutEffect — tween стартует до отрисовки кадра, без 16–50 мс задержки
  useLayoutEffect(() => {
    const tx = pos.x * cell + pad;
    const ty = pos.y * cell + pad;
    // Прыжок через край (wrap-around) или «Уменьшить движение» — без анимации
    const jumped =
      Math.abs(tx - x.value) > cell * 1.5 || Math.abs(ty - y.value) > cell * 1.5;
    // 4.1: явно гасим предыдущий tween (страховка от дребезга прогресса)
    cancelAnimation(x);
    cancelAnimation(y);
    if (reduceMotion || jumped) {
      x.value = tx;
      y.value = ty;
      return;
    }
    x.value = withTiming(tx, { duration: tweenMs, easing: Easing.linear });
    y.value = withTiming(ty, { duration: tweenMs, easing: Easing.linear });
  }, [pos.x, pos.y, cell, pad, tweenMs, reduceMotion, x, y]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  // ── Глаза головы: «доезжают» при повороте (2.2) ──
  // Единичный вектор направления живёт в sharedValues: при смене
  // направления оси доезжают плавно (100 мс), а глаза/зрачки следят
  // за вектором через useAnimatedStyle внутри AnimatedEye.
  const headU = dirToUnit(direction);
  const eyeUx = useSharedValue(headU.x);
  const eyeUy = useSharedValue(headU.y);
  useEffect(() => {
    const u = dirToUnit(direction);
    if (reduceMotion) {
      eyeUx.value = u.x; // сразу в конечную точку — без анимации
      eyeUy.value = u.y;
      return;
    }
    eyeUx.value = withTiming(u.x, { duration: EYE_TURN_MS, easing: Easing.linear });
    eyeUy.value = withTiming(u.y, { duration: EYE_TURN_MS, easing: Easing.linear });
  }, [direction, reduceMotion, eyeUx, eyeUy]);

  const half = diameter / 2;
  const fwd = diameter * 0.2; // смещение глаза вперёд по направлению
  const side = diameter * 0.2; // и в стороны
  const eyeD = Math.max(4, diameter * 0.3);
  const pupilD = eyeD * 0.5;
  const eyes = isHead
    ? [1, -1].map((sign) => (
        <AnimatedEye
          key={sign}
          uX={eyeUx}
          uY={eyeUy}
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
}

/**
 * Один глаз головы (2.2): позиция глаза и зрачка зависит от SharedValue
 * единичного вектора направления — при повороте они «доезжают»
 * плавно (100 мс), а не прыгают мгновенно.
 */
function AnimatedEye({
  uX,
  uY,
  sign,
  diameter,
  eyeD,
  pupilD,
  fwd,
  side,
  blink,
}: {
  uX: SharedValue<number>;
  uY: SharedValue<number>;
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
    const ux = uX.value;
    const uy = uY.value;
    const px = -uy; // перпендикуляр — работает и для диагоналей
    const py = ux;
    return {
      left: half + ux * fwd + px * side * sign - eyeD / 2,
      top: half + uy * fwd + py * side * sign - eyeD / 2,
    };
  });
  const pupilStyle = useAnimatedStyle(() => ({
    left: (eyeD - pupilD) / 2 + uX.value * pupilD * 0.35,
    top: (eyeD - pupilD) / 2 + uY.value * pupilD * 0.35,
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
function TrailDot({ pos, cell, color }: { pos: Point; cell: number; color: string }) {
  const d = cell * 0.5;
  const pad = (cell - d) / 2;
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
          left: pos.x * cell + pad,
          top: pos.y * cell + pad,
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

/** 5.1: сердечко, вылетающее вверх из головы при гладьбе */
function HeartFly({ pos, cell, offset }: { pos: Point; cell: number; offset: number }) {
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
          left: pos.x * cell + cell / 2 + offset,
          top: pos.y * cell - cell * 0.2,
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
 */
function HintArrow({
  from,
  to,
  cell,
  boardSize,
  reduceMotion,
}: {
  from: Point;
  to: Point;
  cell: number;
  boardSize: number;
  reduceMotion: boolean;
}) {
  const fromCx = from.x * cell + cell / 2;
  const fromCy = from.y * cell + cell / 2;
  const toCx = to.x * cell + cell / 2;
  const toCy = to.y * cell + cell / 2;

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

  // ─── Состояние игры ────────────────────────────────────
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>('right'); // только для рендера (глаза)
  const [targetWord, setTargetWord] = useState<GameWord>(() => pickRandomWord(undefined, 99));
  const [collectedCount, setCollectedCount] = useState(1); // первая буква уже в животе
  const [letterPos, setLetterPos] = useState<Point | null>(null);
  const [gameState, setGameState] = useState<GameState>('playing');
  const [showCard, setShowCard] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [stars, setStars] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [hintVisible, setHintVisible] = useState(false);
  const [spark, setSpark] = useState<{ id: number; pos: Point } | null>(null);
  const [focused, setFocused] = useState(false);
  const [trails, setTrails] = useState<Trail[]>([]); // 2.1: след за змейкой
  const [confettiTrigger, setConfettiTrigger] = useState(0); // 2.5: конфетти при победе
  const [obstacles, setObstacles] = useState<Obstacle[]>([]); // 1.1: лужицы
  const [cat, setCat] = useState<Point | null>(null); // 1.5: кот-погоня
  const [nightMode, setNightMode] = useState(false); // 7.3: ночной раунд
  const [isSurprise, setSurprise] = useState(false); // 7.2: буква-подарок 🎁
  const [splash, setSplash] = useState<{ id: number; pos: Point; type: ObstacleType } | null>(
    null,
  ); // 1.3: брызги лужицы
  const [bonusModal, setBonusModal] = useState<'words' | 'level' | null>(null); // 1.5/3.1: модалка наград
  const [portals, setPortals] = useState<[Point, Point] | null>(null); // 2.1: пара порталов
  const [letterHidePuff, setLetterHidePuff] = useState<{ id: number; pos: Point } | null>(
    null,
  ); // 2.3: «пуф» на месте спрятавшейся буквы
  const [bonusPos, setBonusPos] = useState<Point | null>(null); // 2.5: бонусная ⭐
  const [wordLevel, setWordLevel] = useState<WordLevel>(1); // 3.1: уровень слов
  const [skin, setSkin] = useState<Skin>('classic'); // 3.2: скин змейки
  const [season, setSeason] = useState<(typeof APP_THEME.seasons)[number]['key'] | null>(
    null,
  ); // 3.3: сезонная тема на раунд
  const [magicOrb, setMagicOrb] = useState<Point | null>(null); // 3.3: магический 🌈
  const [petBlink, setPetBlink] = useState(false); // 5.1: глаза закрыты (гладим)
  const [hearts, setHearts] = useState<{ id: number; pos: Point }[]>([]); // 5.1: сердечки
  const [helperPose, setHelperPose] = useState<'idle' | 'pointing' | 'happy' | 'sad'>(
    'idle',
  ); // 5.2: ёжик-помощник

  // 1.4: с каждой съеденной буквой шаг быстрее на SPEED_STEP_MS (не ниже 380)
  const currentSpeed = Math.max(SPEED_MIN_MS, speedMs - (collectedCount - 1) * SPEED_STEP_MS);

  // 1.2: соседняя по направлению клетка — подсказка, куда сейчас шагнёт голова
  // (unit-вектор округляем до ±1/0 — работает и для диагоналей; re-render идёт
  // при смене direction, поэтому ref не нужен)
  const nextCell: Point = {
    x: (snake[0].x + Math.round(dirToUnit(direction).x) + GRID) % GRID,
    y: (snake[0].y + Math.round(dirToUnit(direction).y) + GRID) % GRID,
  };
  const nextCellSize = cellSize * 0.4;

  // ─── Refs для таймера и обработчиков (правило AGENTS: ──
  // состояние, нужное обработчикам, живёт в ref — иначе замыкания врём)
  const snakeRef = useRef<Point[]>(INITIAL_SNAKE);
  const directionRef = useRef<Direction>('right');
  const dirQueueRef = useRef<Direction[]>([]); // очередь направлений (макс 3) — 1.1
  const letterPosRef = useRef<Point | null>(null);
  const collectedRef = useRef(1);
  const wordRef = useRef(targetWord);
  const roundTokenRef = useRef(0); // отмена «запланированных» действий старого раунда
  const sparkIdRef = useRef(0);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirHandlerRef = useRef<(d: Direction) => void>(() => {});
  const rmbHoldingRef = useRef(false); // зажата ли правая кнопка мыши (web)
  const trailIdRef = useRef(0); // id кружков следа
  const praiseIdxRef = useRef(-1); // индекс прошлой похвалы (3.4: без повтора подряд)
  const obRef = useRef<Obstacle[]>([]); // зеркало obstacles для логики (правило AGENTS)
  const catRef = useRef<Point | null>(null); // позиция кота для логики
  const slowNextRef = useRef(false); // 1.1: следующий шаг замедлен (голова в луже)
  const isSurpriseRef = useRef(false); // 7.2: зеркало isSurprise для логики (правило AGENTS)
  const musicPlayerRef = useRef<AudioPlayer | null>(null); // 3.1: фоновая музыка
  const stepCounterRef = useRef(0); // 3.2: счётчик шагов (для «шорк», когда появится файл)
  // 1.1: настоящая задержка текущего шага — обновляется в tick ДО setSnake
  const stepDelayRef = useRef(speedMs);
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

  // 4.2: «танец» змейки при победе — полный оборот полотна за 1 с
  const danceRot = useSharedValue(0);
  const snakeDanceStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${danceRot.value}deg` }],
  }));
  useEffect(() => {
    if (!confettiTrigger) return;
    if (reduceMotion) {
      danceRot.value = 0;
      return;
    }
    danceRot.value = 0;
    danceRot.value = withTiming(360, { duration: 1000, easing: Easing.inOut(Easing.quad) });
  }, [confettiTrigger, reduceMotion, danceRot]);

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
      // Случайная клетка, свободная от змейки и лужиц (100 попыток — с запасом)
      const taken = [...snakeSnapshot, ...obRef.current];
      const pos = randomFreeCell(taken, GRID);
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

  // ─── Кот поймал голову (1.5): змея замерла на секунду ──
  const freezeFromCat = useCallback(() => {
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
  }, [schedule, resetHint]);

  // ─── 5.1 Погладить змейку: короткий тап по голове ──────
  const handlePet = useCallback(() => {
    playSfx('click'); // хаптика Light внутри
    Speech.stop();
    Speech.speak('Шшш!', { language: 'ru-RU', pitch: 1.3, rate: 0.95 }); // «шипит от радости»
    // Глаза моргают
    setPetBlink(true);
    schedule(() => setPetBlink(false), PET_BLINK_MS);
    // Сердечки ×2 из головы (второе со смещением, чтобы не липли)
    if (!reduceMotion) {
      heartIdRef.current += 1;
      const h1 = heartIdRef.current;
      const head = snakeRef.current[0];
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

      // 5.2: ёжик радуется каждой съеденной букве (@1.3с), потом снова «ждёт»
      setHelperPose('happy');
      schedule(() => resetHint(), HELPER_HAPPY_MS);

      // Вспышка ✨ в точке съедания (без искр при reduceMotion)
      if (!reduceMotion) {
        sparkIdRef.current += 1;
        const id = sparkIdRef.current;
        setSpark({ id, pos });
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
            spawnLetter(next, snakeRef.current);
          },
          EAT_SPAWN_DELAY_MS,
        );
      }
    },
    [reduceMotion, schedule, handleWordComplete, spawnLetter, resetHint],
  );

  // ─── Применение нового раунда (после fade-out старой змейки, 2.7) ──
  const applyRound = useCallback(
    (w: GameWord) => {
      wordRef.current = w;
      setTargetWord(w);
      collectedRef.current = 1; // первая буква уже «в животе»
      setCollectedCount(1);
      snakeRef.current = INITIAL_SNAKE;
      setSnake(INITIAL_SNAKE);
      directionRef.current = 'right';
      dirQueueRef.current = []; // 1.1: очередь направлений обнуляется на новом раунде
      setDirection('right');
      letterPosRef.current = null;
      setLetterPos(null);
      setGameState('playing');
      setShowCard(false);
      setBonusModal(null); // модалки наград не переживают смену раунда (1.5/3.1)
      setSpark(null);
      setTrails([]); // 2.1: старый след не переживает смену раунда
      setHearts([]); // 5.1: старые сердечки — тоже
      setHelperPose('idle'); // 5.2: ёжик с чистого листа

      // 1.1: лужицы — 2 на коротких словах, 3 на длинных; не на змейке и не друг на друге
      const obstacleCount = w.word.length >= 4 ? 3 : 2;
      const types = Object.keys(OBSTACLE_EMOJI) as ObstacleType[];
      const list: Obstacle[] = [];
      for (let i = 0; i < obstacleCount; i++) {
        const cell = randomFreeCell(
          [...INITIAL_SNAKE, ...list.map((o) => ({ x: o.x, y: o.y }))],
          GRID,
        );
        list.push({
          id: i + 1,
          x: cell.x,
          y: cell.y,
          type: types[Math.floor(Math.random() * types.length)]!,
          // 2.2: 20 % лужиц «живые» — двигаются
          moving: Math.random() < MOVING_CHANCE,
        });
      }
      obRef.current = list;
      setObstacles(list);
      slowNextRef.current = false; // замедление прошлого раунда не переживает сброс

      // 1.5: кот — на 4-буквенных словах всегда, на коротких — в половине раундов
      setCat(null);
      catRef.current = null;
      const token = roundTokenRef.current;
      if (w.word.length >= 4 || Math.random() < 0.5) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [...INITIAL_SNAKE, ...obRef.current.map((o) => ({ x: o.x, y: o.y }))],
            GRID,
          );
          catRef.current = c;
          setCat(c);
          Speech.stop();
          Speech.speak('Мяу!', { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
        }, CAT_SPAWN_DELAY_MS);
      }

      // 7.3: ночной режим — случайно, один раунд
      const night = Math.random() < NIGHT_CHANCE;
      setNightMode(night);

      // 2.3: «пуф» пряток и 2.5 бонусная звезда прошлого раунда не живут
      setLetterHidePuff(null);
      setBonusPos(null);
      bonusRef.current = null;

      // 2.1: пара порталов 🌪️ — на 4+ буквенных словах с шансом 30 %
      setPortals(null);
      portalsRef.current = null;
      if (w.word.length >= 4 && Math.random() < PORTAL_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...INITIAL_SNAKE,
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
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
            ...snakeRef.current,
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(portalsRef.current ?? []),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
          ];
          const c = randomFreeCell(taken, GRID);
          bonusRef.current = c;
          setBonusPos(c);
        }, BONUS_SPAWN_DELAY_MS);
      }

      // 3.3: сезонный сброс — тема живёт ОДИН раунд; магический 🌈 с шансом 40 %
      setSeason(null);
      setMagicOrb(null);
      magicRef.current = null;
      if (Math.random() < MAGIC_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...snakeRef.current,
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(portalsRef.current ?? []),
            ...(bonusRef.current ? [bonusRef.current] : []),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
          ];
          const c = randomFreeCell(taken, GRID);
          magicRef.current = c;
          setMagicOrb(c);
        }, MAGIC_SPAWN_DELAY_MS);
      }

      // Плавное появление новой змейки (при reduceMotion — сразу видна)
      if (reduceMotion) {
        snakeEnter.value = 1;
      } else {
        snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
      }

      // Разместить первую целевую букву (индекс 1 — вторая буква слова)
      spawnLetter(1, INITIAL_SNAKE);

      // Озвучить задание; TODO (4.4): перед речью — playSfx('hiss') «шшш»,
      // когда появится файл (сейчас fallback-звука шипения нет — молчим)
      Speech.stop();
      Speech.speak(`Собери слово ${w.word}. Найди букву ${w.word[1]}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
      // 3.3: пропеть первую целевую букву веселей (Speech ставит её в очередь)
      Speech.speak(w.word[1], { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
    },
    [reduceMotion, snakeEnter, spawnLetter, schedule, GRID],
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

  // ─── Управление направлением (1.1: очередь из 3) ───────
  const handleDirectionChange = useCallback(
    (newDir: Direction) => {
      if (gameState !== 'playing' || showCard) return;
      resetHint(); // ребёнок активен — откладываем подсказку
      // Дедупликация: не толкаем направление, если оно уже последнее
      // в очереди или совпадает с текущим ходом. Иначе плавное руление
      // (удержание пальца/мыши) заваливало бы очередь спамом,
      // и «click» тикал бы на каждый mousemove
      const last =
        dirQueueRef.current[dirQueueRef.current.length - 1] ?? directionRef.current;
      if (last === newDir) return;
      if (dirQueueRef.current.length >= 3) {
        dirQueueRef.current.shift(); // очередь ограничена тремя командами
      }
      dirQueueRef.current.push(newDir); // применится на ближайших шагах
      playSfx('click'); // лёгкая вибрация уже внутри playSfx
    },
    [gameState, showCard, resetHint],
  );

  // Каналы управления (свайп/тап/ПКМ) зовут единый обработчик направления
  useEffect(() => {
    dirHandlerRef.current = handleDirectionChange;
  }, [handleDirectionChange]);

  // Касания на холсте — «УДЕРЖАНИЕ»: направление задаётся в момент
  // нажатия и обновляется НА ЛЕТУ, пока палец/кнопка не отпущены.
  // Тап (нажал-отпустил) тоже работает: на grant направление идёт к точке
  // касания. ПКМ (web) сюда не попадает — её обрабатывает DOM-обработчик
  // ниже. Пока держишь — змейка непрерывно «рулится» к точке касания:
  // по мере её движения вектор цели перестраивается, и змейка может
  // плавно вести курс во все стороны (360°, дискретно по 8 секторам).
  const panResponder = useMemo(() => {
    // Общий «рулёжный» шаг: вектор «голова → точка касания» → 8-направление.
    // Натив даёт locationX/Y, web-события — offsetX/Y (оба варианта).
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
      const dx = lx! - (head.x + 0.5) * cellSize;
      const dy = ly! - (head.y + 0.5) * cellSize;
      // Слишком близко к голове — направление неясно, пропускаем
      // (иначе змейка дёргается, когда палец стоит рядом с ней)
      const dir = vectorToDirection(dx, dy, cellSize * 0.5);
      if (dir) dirHandlerRef.current(dir);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: (evt) => {
        // 5.1: штемпель начала жеста — короткий тап (<100 мс) = гладьба
        grantTimeRef.current = Date.now();
        return (evt.nativeEvent as { button?: number }).button !== 2; // не захватываем ПКМ
      },
      onMoveShouldSetPanResponder: (evt) =>
        !rmbHoldingRef.current, // движение при удержании — наш жест
      // Нажали — сразу ведём к точке касания (и «тап», и «удержание»)
      onPanResponderGrant: steer,
      // Держим и ведём — рулим непрерывно, пока палец не отпущен
      onPanResponderMove: steer,
      // 5.1: отпустили — если жест был коротким и попал в голову, гладим
      onPanResponderRelease: (evt) => {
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

    // Направление «от головы змейки к курсору» — 8 направлений
    // (диагонали работают: курсор в углу квадрата вокруг головы)
    const toDir = (clientX: number, clientY: number): Direction | null => {
      const rect = board.getBoundingClientRect();
      const head = snakeRef.current[0];
      const dx = clientX - (rect.left + (head.x + 0.5) * cellSize);
      const dy = clientY - (rect.top + (head.y + 0.5) * cellSize);
      // Мышь точнее пальца — порог чуть меньше, чем у тапа (0.4 против 0.5)
      return vectorToDirection(dx, dy, cellSize * 0.4);
    };

    let lastDir: Direction | null = null; // не спамим сменой направления на каждый mousemove

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 2) return; // только правая кнопка мыши
      e.preventDefault();
      rmbHoldingRef.current = true;
      lastDir = null;
      const d = toDir(e.clientX, e.clientY);
      if (d) {
        lastDir = d;
        dirHandlerRef.current(d);
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!rmbHoldingRef.current) return;
      const d = toDir(e.clientX, e.clientY);
      if (d && d !== lastDir) {
        lastDir = d;
        dirHandlerRef.current(d);
      }
    };
    const stop = () => {
      rmbHoldingRef.current = false;
      lastDir = null;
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

  // ─── Таймер движения змейки ────────────────────────────
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;

    // Рекурсивный timeout вместо setInterval: пауза перед следующим шагом
    // зависит от скорости (1.4) и лужиц (1.1) — фиксированный интервал не годится
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = () => {
      // 3.2: счётчик шагов — звук «шорк» появится, когда будет файл
      // (TODO: добавить в sounds.ts SOUND_FILES.step и играть тут каждый 3-й шаг)
      stepCounterRef.current += 1;

      // 1. Очередь направлений (1.1): берём первую команду. Противоположные
      //    (в т.ч. встречные диагонали, OPPOSITE_PAIRS) — выбрасываем: если
      //    в очереди ещё есть команды, превую валидную возьмём на след. шаге.
      const cur = directionRef.current;
      const newDir = dirQueueRef.current.shift();
      if (newDir && OPPOSITE_PAIRS[newDir] !== cur && newDir !== cur) {
        directionRef.current = newDir;
        setDirection(newDir); // обновить глаза головы
      }

      // 2. Новая голова. Wrap-around: выход за край → появляемся с другой
      //    стороны (для диагоналей — сразу по обеим осям). Смерти НЕТ:
      //    ни от стен, ни от своего хвоста (для детей).
      const head = snakeRef.current[0];
      const d = directionRef.current;
      const newHead: Point = { x: head.x, y: head.y };
      // Ось X: влево — для left и левых диагоналей, вправо — для правых
      if (d === 'left' || d === 'up-left' || d === 'down-left') {
        newHead.x = (head.x - 1 + GRID) % GRID;
      } else if (d === 'right' || d === 'up-right' || d === 'down-right') {
        newHead.x = (head.x + 1) % GRID;
      }
      // Ось Y: вверх — для up и верхних диагоналей, вниз — для нижних
      if (d === 'up' || d === 'up-left' || d === 'up-right') {
        newHead.y = (head.y - 1 + GRID) % GRID;
      } else if (d === 'down' || d === 'down-left' || d === 'down-right') {
        newHead.y = (head.y + 1) % GRID;
      }

      // 3. Съел ли букву? (ЕЩЁ не съели: сначала портал & бонуса)

      // 2.1 Портал: голова вошла в одну из двух завязанных клеток —
      // выход из другой (телепорт «перепрыгнет» через anim в SnakeSegment).
      const pr = portalsRef.current;
      if (pr) {
        const [a, b] = pr;
        const out: Point | null =
          newHead.x === a.x && newHead.y === a.y
            ? b
            : newHead.x === b.x && newHead.y === b.y
              ? a
              : null;
        if (out) {
          newHead.x = out.x;
          newHead.y = out.y;
          playSfx('star');
          // искры в клетке выхода
          if (!reduceMotion) {
            sparkIdRef.current += 1;
            const sId = sparkIdRef.current;
            setSpark({ id: sId, pos: out });
            schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
          }
        }
      }

      // 2.5 Бонусная звезда: попали головой — +1 ⭐
      const bonus = bonusRef.current;
      if (bonus && newHead.x === bonus.x && newHead.y === bonus.y) {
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

      // 3.3 Магический кружок 🌈: съели — сезонная тема до конца раунда
      const orb = magicRef.current;
      if (orb && newHead.x === orb.x && newHead.y === orb.y) {
        magicRef.current = null;
        setMagicOrb(null);
        const s = APP_THEME.seasons[Math.floor(Math.random() * APP_THEME.seasons.length)]!;
        setSeason(s.key);
        playSfx('star');
        Speech.stop();
        Speech.speak(s.name, { language: 'ru-RU', pitch: 1.4, rate: 0.95 });
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: newHead });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
      }

      const lp = letterPosRef.current;
      const ate = !!lp && newHead.x === lp.x && newHead.y === lp.y;

      // Новая змейка: голова + круги с буквами + один пустой «следующий» круг.
      // При съедании длина растёт СРАЗУ в этом кадре: съеденная буква
      // «падает» в следующий круг, а в хвосте тут же появляется новый пустой.
      const collectedNow = collectedRef.current + (ate ? 1 : 0);
      const targetLen = snakeLength(collectedNow, wordRef.current.word.length);
      const prevSnake = snakeRef.current;
      const newSnake = [newHead, ...prevSnake].slice(0, targetLen);

      // 1.1/1.2 (ГЛАВНОЕ): реальная задержка ЭТОГО шага вычисляется ДО
      // обновления состояния и пишется в ref — рендер возьмёт её в tweenMs
      // (×1.1 запас) ещё до планирования следующего шага. Никаких пауз.
      const nextDelay = slowNextRef.current
        ? Math.round(currentSpeed * SLOW_FACTOR)
        : currentSpeed;
      stepDelayRef.current = nextDelay;
      slowNextRef.current = false; // флаг использован — расходуем

      snakeRef.current = newSnake;
      setSnake(newSnake);

      // 2.1 След: хвост ушёл из клетки → оставляем растворяющийся кружок
      // на его прежнем месте (при съедании хвост стоит — след не нужен).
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

      // 1.1 Лужа: голова въехала в клетку — шаг, который выезжает из неё,
      // замедлен (флаг прочитается в следующем tick при расчёте nextDelay)
      const ob = obRef.current.find((o) => o.x === newHead.x && o.y === newHead.y);
      if (ob) {
        slowNextRef.current = true;
        playSfx('star'); // хаптика Success внутри playSfx — не дублируем Haptics
        if (!reduceMotion) {
          splashIdRef.current += 1;
          const sId = splashIdRef.current;
          setSplash({ id: sId, pos: newHead, type: ob.type });
          schedule(() => setSplash((s) => (s && s.id === sId ? null : s)), SPLASH_MS);
        }
      }

      // 1.5: голова въехала в клетку с котом — замерли
      const catCell = catRef.current;
      if (catCell && newHead.x === catCell.x && newHead.y === catCell.y) {
        freezeFromCat();
      }

      if (ate && lp) {
        letterPosRef.current = null;
        setLetterPos(null);
        handleEat(lp);
      }

      // Следующий шаг приходит через эту же задержку — синхронно с tween
      timer = setTimeout(tick, nextDelay);
    };
    timer = setTimeout(tick, currentSpeed);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, currentSpeed, GRID, handleEat, reduceMotion, schedule, freezeFromCat]);

  // ─── Подвижные лужицы (2.2): шаг раз в 2 с, краб-ходом ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const stepObstacles = () => {
      const list = obRef.current;
      if (list.some((o) => o.moving)) {
        // Что нельзя занимать: змейка, буква, порталы, кот, бонус-звезда, другие лужицы
        const occupied = new Set<string>([
          ...snakeRef.current.map((p) => `${p.x},${p.y}`),
          ...(letterPosRef.current
            ? [`${letterPosRef.current.x},${letterPosRef.current.y}`]
            : []),
          ...(portalsRef.current ?? []).map((p) => `${p.x},${p.y}`),
          ...(catRef.current ? [`${catRef.current.x},${catRef.current.y}`] : []),
          ...(bonusRef.current ? [`${bonusRef.current.x},${bonusRef.current.y}`] : []),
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
          setLetterHidePuff({ id: pId, pos: lp });
          schedule(() => setLetterHidePuff((p) => (p && p.id === pId ? null : p)), SPARK_MS);
        }
        spawnLetter(collectedRef.current, snakeRef.current);
      }
      timer = setTimeout(checkHide, 1000);
    };
    timer = setTimeout(checkHide, 2000);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, reduceMotion, spawnLetter, schedule]);

  // ─── Кот-погоня (1.5): медленно идёт к голове ──────────
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || !cat || reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const stepCat = () => {
      const c = catRef.current;
      if (!c) return;
      const head = snakeRef.current[0];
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
          spawnLetter(collectedRef.current, snakeRef.current);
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
  }, [focused, gameState, showCard, cat, reduceMotion, freezeFromCat, spawnLetter]);

  // ─── Монтирование: первая буква + плавное появление ────
  useEffect(() => {
    if (reduceMotion) {
      snakeEnter.value = 1;
    } else {
      snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
    }
    spawnLetter(1, INITIAL_SNAKE);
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
      };
    }, [startMusic, stopMusic]),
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

  // ─── Раскладка холста ──────────────────────────────────
  const segBase = cellSize * 0.85; // диаметр головы
  // Уже собранные буквы — они же отображены в кругах змейки
  const lettersInSnake = targetWord.word.slice(0, collectedCount);
  // 7.3: ночью целевая буква — светящаяся жёлтая
  const letterColor = nightMode
    ? APP_THEME.glowYellow
    : letterPos
      ? LETTER_COLORS[targetWord.word[collectedCount]] ?? APP_THEME.accentYellow
      : APP_THEME.accentYellow;
  const currentTargetChar = targetWord.word[collectedCount] ?? '';

  // ─── 3.3 Сезонная тема: тема поверх ночи; цвет головы/пустых кругов змейки
  const seasonData = APP_THEME.seasons.find((s) => s.key === season) ?? null;
  const boardBg = seasonData
    ? seasonData.bg
    : nightMode
      ? APP_THEME.nightBoardBg
      : null;
  const gridColor = seasonData
    ? seasonData.grid
    : nightMode
      ? APP_THEME.nightGrid
      : null;

  // ─── 3.2/3.3 Цвет сегмента змейки: скин (или тема сезона) ──
  const rainbowLen = APP_THEME.rainbowColors.length;
  const colorForSegment = (i: number, hasLetter: boolean, ch: string | undefined): string => {
    // Сезонная тема перекрашивает голову и пустые круги
    if (seasonData) return seasonData.snakeColor;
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

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* ─── Шапка: назад + «живот» + счётчики + перемешать ─── */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: r.padding }]}>
          <BackButton />

          {/* Прогресс слова: «К _ _» — собранное цветное, остаток серым */}
          <View style={styles.belly}>
            <Text style={[styles.bellyLabel, { fontSize: r.s(r.isSmall ? 11 : 13) }]}>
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

            {/* «Перемешать» — новое слово */}
            <TouchableOpacity
              onPress={handleShuffle}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[
                styles.shuffleButton,
                { width: shuffleSize, height: shuffleSize, borderRadius: shuffleSize / 2 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Другое слово"
              accessibilityHint="Перемешать и начать новое слово"
            >
              <Text style={{ fontSize: shuffleSize * 0.5 }}>🔄</Text>
            </TouchableOpacity>

            {/* 6.1 «Пропустить слово» — новое слово без наград */}
            <TouchableOpacity
              onPress={handleSkip}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[
                styles.shuffleButton,
                { width: shuffleSize, height: shuffleSize, borderRadius: shuffleSize / 2 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Пропустить слово"
              accessibilityHint="Начать другое слово без награды"
            >
              <Text style={{ fontSize: shuffleSize * 0.5 }}>⏭️</Text>
            </TouchableOpacity>

            {/* 6.4 Индикатор скорости: 🐢 медленно / 🐇 средне / ⚡ быстро */}
            <Text
              style={{ fontSize: statFontSize + 4, marginLeft: SIZES.paddingXs }}
              accessibilityLabel={`Скорость: ${currentSpeed} мс`}
            >
              {currentSpeed > 420 ? '🐢' : currentSpeed >= 380 ? '🐇' : '⚡'}
            </Text>

            {/* 3.2 Смена скина змейки — тап циклически переключает */}
            <TouchableOpacity
              onPress={() => {
                playSfx('click');
                const idx = SKINS.findIndex((s) => s.key === skinRef.current);
                const next = SKINS[(idx + 1) % SKINS.length]!;
                skinRef.current = next.key;
                setSkin(next.key);
                void saveSnakeSkin(next.key);
              }}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[
                styles.shuffleButton,
                { width: shuffleSize, height: shuffleSize, borderRadius: shuffleSize / 2 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Скин змейки"
              accessibilityHint={`Сейчас: ${SKINS.find((s) => s.key === skinRef.current)?.label ?? 'Классика'}. Тап — следующий скин`}
            >
              <Text style={{ fontSize: shuffleSize * 0.5 }}>🎨</Text>
            </TouchableOpacity>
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
              boardBg && { backgroundColor: boardBg }, // 7.3 ночь / 3.3 сезонная тема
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
                        gridColor && { backgroundColor: gridColor }, // 7.3/3.3
                      ]}
                    />
                    <View
                      style={[
                        styles.gridLineV,
                        { left: (i + 1) * cellSize },
                        gridColor && { backgroundColor: gridColor }, // 7.3/3.3
                      ]}
                    />
                  </React.Fragment>
                ))}
              </View>
            )}

            {/* 1.2: точка следующего шага — маленький кружок по курсу головы */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: nextCell.x * cellSize + (cellSize - nextCellSize) / 2,
                top: nextCell.y * cellSize + (cellSize - nextCellSize) / 2,
                width: nextCellSize,
                height: nextCellSize,
                borderRadius: nextCellSize / 2,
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

            {/* Змейка (появляется плавно при старте раунда) */}
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                snakeEnterStyle,
                // 4.2: танец — полный оборот при победе (на worklet)
                snakeDanceStyle,
              ]}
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
                    pos={seg}
                    cell={cellSize}
                    diameter={Math.max(
                      6,
                      i === 0 ? segBase : hasLetter ? segBase * 0.92 : segBase * 0.8,
                    )}
                    // 4.3: голова монтируется заново каждый tick (key = индекс) —
                    // даём ей «въезд» из ПРЕДЫДУЩЕЙ позиции (это snake[1] после
                    // сдвига); хвост — от соседа слева. Wrap/портал дают >1.5·cell
                    // и телепортируются мгновенно (проверка jumped в сегменте)
                    spawnFrom={
                      i === 0
                        ? snake[1]
                        : i === snake.length - 1 && snake.length > 1
                          ? snake[i - 1]
                          : undefined
                    }
                    color={colorForSegment(i, hasLetter, ch)} // 3.2 скин / 3.3 сезон
                    letter={ch}
                    isHead={i === 0}
                    direction={direction}
                    blink={petBlink} // 5.1: глаза закрыты, пока гладят
                    tweenMs={Math.round(stepDelayRef.current * 1.1)} // 1.3: tween с запасом 10% — overlap без пауз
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

            {/* 3.3 Магический кружок 🌈 */}
            {magicOrb && (
              <MagicOrb pos={magicOrb} cell={cellSize} reduceMotion={reduceMotion} />
            )}

            {/* 1.5 Кот-погоня: идёт к голове, покачивается; догнал — замерли */}
            {cat && <CatSprite cat={cat} cell={cellSize} reduceMotion={reduceMotion} />}

            {/* 2.3 «Пуф» на месте спрятавшейся буквы */}
            {letterHidePuff && (
              <View
                key={letterHidePuff.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: letterHidePuff.pos.x * cellSize,
                  top: letterHidePuff.pos.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <EatSpark cell={cellSize} chars={['💨', '💨']} />
              </View>
            )}

            {/* Вспышка ✨ при съедании */}
            {spark && (
              <View
                key={spark.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: spark.pos.x * cellSize,
                  top: spark.pos.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <EatSpark cell={cellSize} chars={SPARK_CHARS} />
              </View>
            )}

            {/* 5.1 Сердечки от гладьбы (позиция = клетка головы) */}
            {hearts.map((h, i) => (
              <HeartFly
                key={`${h.id}-${i}`}
                pos={h.pos}
                cell={cellSize}
                offset={i === 0 ? 0 : -cellSize * 0.5}
              />
            ))}

            {/* 1.3 Брызги наезда на лужицу */}
            {splash && (
              <View
                key={splash.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: splash.pos.x * cellSize,
                  top: splash.pos.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <SplashEffect cell={cellSize} chars={SPLASH_CHARS[splash.type]} />
              </View>
            )}

            {/* Подсказка-стрелка (через 10 с бездействия) */}
            {hintVisible && letterPos && snake[0] && (
              <HintArrow
                from={snake[0]}
                to={letterPos}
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
          </View>
        </View>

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
