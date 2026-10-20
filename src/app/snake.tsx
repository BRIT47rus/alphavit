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
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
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
type Obstacle = { id: number; x: number; y: number; type: ObstacleType };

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

/** Слово без повтора предыдущего (для «Перемешать» и авто-смены) */
function pickRandomWord(exclude?: GameWord): GameWord {
  const pool = exclude ? WORDS.filter((w) => w.word !== exclude.word) : WORDS;
  const list = pool.length > 0 ? pool : WORDS;
  return list[Math.floor(Math.random() * list.length)];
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
/** 1.4: с каждой съеденной буквой шаг быстрее на 20 мс (минимум 300) */
const SPEED_STEP_MS = 20;
const SPEED_MIN_MS = 300;
/** 1.5: кот выходит на 4-буквенных словах через 5 с, шагает раз в 3 с, поймал — замерли на 1 с */
const CAT_SPAWN_DELAY_MS = 5000;
const CAT_STEP_MS = 3000;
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
/** Когда уйти на новое слово (500 + 2500 = 3000 от момента победы) */
const NEXT_ROUND_MS = 3000;
/** Длительность вспышки ✨ при съедании */
const SPARK_MS = 700;

/** След (2.1): через сколько кружок следа растворяется и сколько их может висеть */
const TRAIL_MS = 400;
const TRAIL_MAX = 9;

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
}) {
  const pad = (cell - diameter) / 2;
  const x = useSharedValue(pos.x * cell + pad);
  const y = useSharedValue(pos.y * cell + pad);

  useEffect(() => {
    const tx = pos.x * cell + pad;
    const ty = pos.y * cell + pad;
    // Прыжок через край (wrap-around) или «Уменьшить движение» — без анимации
    const jumped =
      Math.abs(tx - x.value) > cell * 1.5 || Math.abs(ty - y.value) > cell * 1.5;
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
}: {
  uX: SharedValue<number>;
  uY: SharedValue<number>;
  sign: number;
  diameter: number;
  eyeD: number;
  pupilD: number;
  fwd: number;
  side: number;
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
  const [targetWord, setTargetWord] = useState<GameWord>(() => pickRandomWord());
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

  // 1.4: с каждой съеденной буквой шаг быстрее на SPEED_STEP_MS (не ниже SPEED_MIN_MS)
  const currentSpeed = Math.max(SPEED_MIN_MS, speedMs - (collectedCount - 1) * SPEED_STEP_MS);

  // ─── Refs для таймера и обработчиков (правило AGENTS: ──
  // состояние, нужное обработчикам, живёт в ref — иначе замыкания врём)
  const snakeRef = useRef<Point[]>(INITIAL_SNAKE);
  const directionRef = useRef<Direction>('right');
  const pendingDirRef = useRef<Direction>('right'); // буфер поворота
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

  // Плавное появление змейки при старте раунда
  const snakeEnter = useSharedValue(0);
  const snakeEnterStyle = useAnimatedStyle(() => ({
    opacity: snakeEnter.value,
    transform: [{ scale: 0.8 + 0.2 * snakeEnter.value }],
  }));

  // Появление карточки победы: scale 0 → 1.1 → 1
  const cardScale = useSharedValue(0);
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: cardScale.value }] }));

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

  /** Любой ввод управления = «ребёнок активен» — откладываем подсказку */
  const resetHint = useCallback(() => {
    startHintTimer();
  }, [startHintTimer]);

  // ─── Спавн целевой буквы ───────────────────────────────
  const spawnLetter = useCallback(
    (letterIndex: number, snakeSnapshot: Point[]) => {
      // Случайная клетка, свободная от змейки и лужиц (100 попыток — с запасом)
      const taken = [...snakeSnapshot, ...obRef.current];
      const pos = randomFreeCell(taken, GRID);
      letterPosRef.current = pos;
      setLetterPos(pos);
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
    playSfx('wrong');
    Speech.stop();
    Speech.speak('Мяу! Догоню!', { language: 'ru-RU', pitch: 1.3, rate: 0.9 });
    setGameState('cat-caught'); // таймеры движения и кота встают (стейт-гейт)
    const token = roundTokenRef.current;
    schedule(() => {
      if (roundTokenRef.current !== token) return;
      setGameState('playing'); // отошли — можно играть
    }, CAT_FREEZE_MS);
  }, [schedule]);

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
            setSessionCount((s) => s + 1);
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
    [schedule, clearHintTimer],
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
    [reduceMotion, schedule, handleWordComplete, spawnLetter],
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
      pendingDirRef.current = 'right';
      setDirection('right');
      letterPosRef.current = null;
      setLetterPos(null);
      setGameState('playing');
      setShowCard(false);
      setSpark(null);
      setTrails([]); // 2.1: старый след не переживает смену раунда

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
        });
      }
      obRef.current = list;
      setObstacles(list);
      slowNextRef.current = false; // замедление прошлого раунда не переживает сброс

      // 1.5: кот живёт только на 4-буквенных словах, выходит через паузу
      setCat(null);
      catRef.current = null;
      const token = roundTokenRef.current;
      if (w.word.length >= 4) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [...INITIAL_SNAKE, ...obRef.current.map((o) => ({ x: o.x, y: o.y }))],
            GRID,
          );
          catRef.current = c;
          setCat(c);
        }, CAT_SPAWN_DELAY_MS);
      }

      // 7.3: ночной режим — случайно, один раунд
      const night = Math.random() < NIGHT_CHANCE;
      setNightMode(night);

      // Плавное появление новой змейки (при reduceMotion — сразу видна)
      if (reduceMotion) {
        snakeEnter.value = 1;
      } else {
        snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
      }

      // Разместить первую целевую букву (индекс 1 — вторая буква слова)
      spawnLetter(1, INITIAL_SNAKE);

      // Озвучить задание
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
      const w = word ?? pickRandomWord(wordRef.current);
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

  // ─── Управление направлением ───────────────────────────
  const handleDirectionChange = useCallback(
    (newDir: Direction) => {
      if (gameState !== 'playing' || showCard) return;
      resetHint(); // ребёнок активен — откладываем подсказку
      // Направление не изменилось — ничего не делаем: плавное руление
      // (удержание пальца/мыши) шлёт события непрерывно, и без этой
      // проверки «click» тикал бы на каждый mousemove
      if (pendingDirRef.current === newDir) return;
      pendingDirRef.current = newDir; // применится на следующем шаге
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
      onStartShouldSetPanResponder: (evt) =>
        (evt.nativeEvent as { button?: number }).button !== 2, // не захватываем ПКМ
      onMoveShouldSetPanResponder: (evt) =>
        !rmbHoldingRef.current, // движение при удержании — наш жест
      // Нажали — сразу ведём к точке касания (и «тап», и «удержание»)
      onPanResponderGrant: steer,
      // Держим и ведём — рулим непрерывно, пока палец не отпущен
      onPanResponderMove: steer,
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

      // 1. Применяем буфер направления (разворот на 180° запрещён,
      //    включая встречные диагонали — например, up-left ↔ down-right)
      const newDir = pendingDirRef.current;
      const cur = directionRef.current;
      const isOpposite = OPPOSITE_PAIRS[newDir] === cur;
      if (!isOpposite && newDir !== cur) {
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

      // 3. Съел ли букву?
      const lp = letterPosRef.current;
      const ate = !!lp && newHead.x === lp.x && newHead.y === lp.y;

      // Новая змейка: голова + круги с буквами + один пустой «следующий» круг.
      // При съедании длина растёт СРАЗУ в этом кадре: съеденная буква
      // «падает» в следующий круг, а в хвосте тут же появляется новый пустой.
      // Побочные эффекты — ТОЛЬКО вне updater-функции setState (правило AGENTS).
      const collectedNow = collectedRef.current + (ate ? 1 : 0);
      const targetLen = snakeLength(collectedNow, wordRef.current.word.length);
      const prevSnake = snakeRef.current;
      const newSnake = [newHead, ...prevSnake].slice(0, targetLen);
      snakeRef.current = newSnake;
      setSnake(newSnake);

      // 2.1 След: хвост ушёл из клетки → оставляем растворяющийся кружок
      // на его прежнем месте (при съедании хвост стоит — след не нужен).
      if (!reduceMotion && newSnake.length === prevSnake.length) {
        trailIdRef.current += 1;
        const tId = trailIdRef.current;
        const tail = prevSnake[prevSnake.length - 1];
        setTrails((arr) =>
          [...arr, { id: tId, pos: tail, color: APP_THEME.accentGreen }].slice(-TRAIL_MAX),
        );
        // Родитель сам убирает кружок, когда тот растворился
        schedule(() => setTrails((arr) => arr.filter((t) => t.id !== tId)), TRAIL_MS + 60);
      }

      // 1.1: голова вступила в лужицу — следующий шаг медленнее
      if (obRef.current.some((o) => o.x === newHead.x && o.y === newHead.y)) {
        slowNextRef.current = true;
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

      // Следующая пауза: лужа замедляет на 1,5 шага
      const delay = slowNextRef.current
        ? Math.round(currentSpeed * SLOW_FACTOR)
        : currentSpeed;
      slowNextRef.current = false;
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, currentSpeed);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, currentSpeed, GRID, handleEat, reduceMotion, schedule, freezeFromCat]);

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
      } else {
        cardScale.value = withSequence(
          withTiming(1.1, { duration: 220, easing: Easing.out(Easing.quad) }),
          withSpring(1, { damping: 8, stiffness: 180 }),
        );
      }
    } else {
      cardScale.value = 0;
    }
  }, [showCard, reduceMotion, cardScale]);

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
          </View>
        </View>

        {/* ─── Холст ─────────────────────────────────────── */}
        <View style={styles.boardArea}>
          <View
            style={[
              styles.board,
              { width: boardSize, height: boardSize },
              nightMode && { backgroundColor: APP_THEME.nightBoardBg }, // 7.3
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
                        nightMode && { backgroundColor: APP_THEME.nightGrid }, // 7.3
                      ]}
                    />
                    <View
                      style={[
                        styles.gridLineV,
                        { left: (i + 1) * cellSize },
                        nightMode && { backgroundColor: APP_THEME.nightGrid }, // 7.3
                      ]}
                    />
                  </React.Fragment>
                ))}
              </View>
            )}

            {/* Змейка (появляется плавно при старте раунда) */}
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
                    pos={seg}
                    cell={cellSize}
                    diameter={Math.max(
                      6,
                      i === 0 ? segBase : hasLetter ? segBase * 0.92 : segBase * 0.8,
                    )}
                    color={
                      i === 0
                        ? APP_THEME.accentGreen // голова с глазами
                        : hasLetter
                          ? LETTER_COLORS[ch ?? ''] ?? APP_THEME.accentEmerald // цвет буквы
                          : APP_THEME.accentEmerald // пустой «следующий» круг
                    }
                    letter={ch}
                    isHead={i === 0}
                    direction={direction}
                    tweenMs={speedMs}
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

            {/* 1.1 Лужицы-замедлители (оставаются до смены раунда) */}
            {obstacles.map((o) => (
              <View
                key={o.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: o.x * cellSize,
                  top: o.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0.6,
                }}
              >
                <Text style={{ fontSize: cellSize * 0.6 }}>{OBSTACLE_EMOJI[o.type]}</Text>
              </View>
            ))}

            {/* 1.5 Кот-погоня: медленно идёт к голове; догнал — змейка замирает */}
            {cat && (
              <View
                pointerEvents="none"
                accessibilityLabel="Кот"
                style={{
                  position: 'absolute',
                  left: cat.x * cellSize,
                  top: cat.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: cellSize * 0.9 }}>🐱</Text>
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
