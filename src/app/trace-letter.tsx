/**
 * «Нарисуй и угадай букву» — свободная рисовалка для детей 2–7 лет.
 *
 * Механика:
 * 1. Пустой холст с эмодзи-шаблоном (виден, пока включён 💡) + задание «Нарисуй: [слово]»
 * 2. Ребёнок рисует свободно (без ограничений)
 * 3. При 10%+ заполнении — плавно появляется кнопка «Далее» НАД холстом + видео wink
 * 4. Тап «Далее» → холст переворачивается → картинка-отгадка + первая буква и слово
 *    (голос называет букву и отгадку: «С, Слон!»)
 * 5. Кнопка остаётся на месте — та же зелёная «Далее» (тоже над холстом)
 * 6. Тап «Далее» → холст переворачивается обратно → новое задание
 *
 * Озвучка (TTS ru-RU, ребёнок не умеет читать): при каждом новом задании голос
 * «Нарисуй …», при сдаче — «Б, Бегемот!» (буква + слово).
 */

import { Speech } from '../utils/speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Svg, { G, Path, Rect, Ellipse, Circle } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { playSfx, refreshSoundSettings, stopActionSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME, DRAW_PALETTE } from '../utils/theme';
import { DEEP_LETTER_COLORS, LETTER_COLORS, hexToRgba } from '../utils/studyColors';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  withSpring,
  withSequence,
  withRepeat,
  interpolate,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  PanResponder,
  Modal,
  Platform,
  type ViewStyle,
} from 'react-native';
// expo-image: картинка отгадки без «дыры»; RN-Image из react-native-svg (штампы) не тронут
import { Image } from 'expo-image';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у wink-видео
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import { useTimers } from '../hooks/useTimers';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';

// ─── Видео wink ─────────────────────────────────────────
const WINK_VIDEO = require('../../assets/images/events/wink.mp4');

// ─── Задания для рисования ───────────────────────────────
// Каждое задание: слово для подписи и озвучки на обороте («Это Слон!»),
// форма для задания «Нарисуй …» (вин. падеж), эмодзи-подсказка,
// картинка-отгадка на обороте карточки (пути из data/alphabet.ts)
type Task = {
  word: string;
  say: string; // «Нарисуй слона» — для голоса
  emoji: string;
  image: number; // require(...)
};

// 18 заданий: животные и простые предметы.
// Сложные для рисования слова убраны.
const TASKS: Task[] = [
  // Животные (14)
  { word: 'Слон', say: 'слона', emoji: '🐘', image: require('../../assets/images/words/c1.jpg') },
  { word: 'Кот', say: 'кота', emoji: '🐱', image: require('../../assets/images/words/k2.jpg') },
  { word: 'Собака', say: 'собаку', emoji: '🐶', image: require('../../assets/images/words/c3.jpg') },
  { word: 'Заяц', say: 'зайца', emoji: '🐰', image: require('../../assets/images/words/z2.jpg') },
  { word: 'Медведь', say: 'медведя', emoji: '🐻', image: require('../../assets/images/words/m2.jpg') },
  { word: 'Лиса', say: 'лису', emoji: '🦊', image: require('../../assets/images/words/l3.jpg') },
  { word: 'Ёжик', say: 'ёжика', emoji: '🦔', image: require('../../assets/images/words/ye1.jpg') },
  { word: 'Тигр', say: 'тигра', emoji: '🐯', image: require('../../assets/images/words/t1.jpg') },
  { word: 'Лев', say: 'льва', emoji: '🦁', image: require('../../assets/images/words/l1.jpg') },
  { word: 'Панда', say: 'панду', emoji: '🐼', image: require('../../assets/images/words/p1.jpg') },
  { word: 'Жираф', say: 'жирафа', emoji: '🦒', image: require('../../assets/images/words/je1.jpeg') },
  { word: 'Зебра', say: 'зебру', emoji: '🦓', image: require('../../assets/images/words/z1.jpg') },
  { word: 'Сова', say: 'сову', emoji: '🦉', image: require('../../assets/images/words/c2.jpg') },
  { word: 'Пингвин', say: 'пингвина', emoji: '🐧', image: require('../../assets/images/words/p1.jpg') },

  // Простые предметы (4) — неодушевлённые: вин. падеж = им.
  { word: 'Дом', say: 'дом', emoji: '🏠', image: require('../../assets/images/words/d1.jpeg') },
  { word: 'Цветок', say: 'цветок', emoji: '🌸', image: require('../../assets/images/words/ce1.jpg') },
  { word: 'Гриб', say: 'гриб', emoji: '🍄', image: require('../../assets/images/words/g1.jpeg') },
  { word: 'Яблоко', say: 'яблоко', emoji: '🍎', image: require('../../assets/images/words/ya1.jpg') },
];

// Случайное задание (не повторяет предыдущее)
function pickRandomTask(excludeWord?: string): Task {
  const pool = excludeWord
    ? TASKS.filter((t) => t.word !== excludeWord)
    : TASKS;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ─── Штрихи ──────────────────────────────────────────────
type Stroke = {
  points: number[][]; // нормализованные координаты 0..1
  color: string;
  width: number;
  mode?: BrushMode; // режим кисти, которым нарисован штрих (неон рисуется с свечением)
  seq?: number; // порядок добавления — для ластика и общего «Отменить»
};

// Толщина кисти: ползунок масштабирует долю меньшей стороны холста в этих пределах
const BRUSH_MIN = 0.015;
const BRUSH_MAX = 0.1;

// Режимы кисти
type BrushMode = 'solid' | 'rainbow' | 'neon' | 'pastel';

// Точки → SVG path «M x0 y0 L x1 y1 …» (x — от ширины, y — от высоты холста).
// Одиночная точка растягивается на 0.5px — strokeLinecap round гарантированно
// нарисует «каплю» во всех браузерах.
function strokePath(points: number[][], w: number, h: number): string {
  if (points.length === 0) return '';
  let d = '';
  points.forEach((pt, i) => {
    const x = pt[0] * w;
    const y = pt[1] * h;
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  });
  if (points.length === 1) {
    const x = points[0][0] * w;
    const y = points[0][1] * h;
    d += ` L ${x + 0.5} ${y}`;
  }
  return d;
}

// ─── Радужная кисть: перелив цвета ВДОЛЬ штриха ──────────
// Прореживание точек штриха до maxPoints (равномерно по индексам) —
// чтобы радуга не плодила сотни сегментов SVG.
function resamplePoints(points: number[][], maxPoints: number): number[][] {
  if (points.length <= maxPoints) return points;
  const out: number[][] = [];
  const step = (points.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round(i * step);
    out.push(points[idx]);
  }
  return out;
}

// Штрих радужной кисти — сегменты, каждый своего цвета из RAINBOW_STOPS
// по положению вдоль штриха (начало — красный, конец — фиолетовый).
// Сегментов немного (≤25), SVG остаётся лёгким.
function renderRainbowStroke(
  points: number[][],
  width: number,
  w: number,
  h: number,
  keyPrefix: string,
): ReactNode {
  // Одиночный тап: короткая «капля» первого цвета — как в strokePath
  if (points.length === 1) {
    const x = points[0][0] * w;
    const y = points[0][1] * h;
    return (
      <G key={keyPrefix}>
        <Path
          d={`M ${x} ${y} L ${x + 0.5} ${y}`}
          stroke={RAINBOW_STOPS[0]}
          strokeWidth={width}
          fill="none"
          strokeLinecap="round"
        />
      </G>
    );
  }
  if (points.length < 2) return null;
  // Сэмплируем до 25 точек — достаточно для плавной радуги
  const pts = resamplePoints(points, 25);
  const segs = pts.length - 1;
  const elements: ReactNode[] = [];
  for (let i = 0; i < segs; i++) {
    const t = segs === 1 ? 0.5 : i / (segs - 1);
    const stopIdx = Math.min(RAINBOW_STOPS.length - 1, Math.floor(t * RAINBOW_STOPS.length));
    const color = RAINBOW_STOPS[stopIdx];
    const x1 = pts[i][0] * w;
    const y1 = pts[i][1] * h;
    const x2 = pts[i + 1][0] * w;
    const y2 = pts[i + 1][1] * h;
    elements.push(
      <Path
        key={`${keyPrefix}-${i}`}
        d={`M ${x1} ${y1} L ${x2} ${y2}`}
        stroke={color}
        strokeWidth={width}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    );
  }
  return <G key={keyPrefix}>{elements}</G>;
}

// ─── Подсчёт заполнения холста ────────────────────────────
// Сетка 10×10 = 100 клеток. Для каждого штриха отмечаем клетки,
// через которые он проходит (с учётом толщины кисти).
const GRID_SIZE = 10;

function countFilledCells(
  strokes: Stroke[],
  stamps: Stamp[],
  boardW: number,
  boardH: number,
): number {
  const cells = new Set<string>();
  const cellSize = 1 / GRID_SIZE;
  for (const stroke of strokes) {
    for (const [px, py] of stroke.points) {
      const cellX = Math.floor(px / cellSize);
      const cellY = Math.floor(py / cellSize);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const cx = cellX + dx;
          const cy = cellY + dy;
          if (cx >= 0 && cx < GRID_SIZE && cy >= 0 && cy < GRID_SIZE) {
            cells.add(`${cx},${cy}`);
          }
        }
      }
    }
  }
  // Штамп (формочка/эмодзи) — считаем заполненной всю область его прямоугольника
  for (const st of stamps) {
    if (boardW <= 0 || boardH <= 0) continue;
    const x0 = Math.max(0, Math.min(1, (st.x - st.size / 2) / boardW));
    const x1 = Math.max(0, Math.min(1, (st.x + st.size / 2) / boardW));
    const y0 = Math.max(0, Math.min(1, (st.y - st.size / 2) / boardH));
    const y1 = Math.max(0, Math.min(1, (st.y + st.size / 2) / boardH));
    const cx0 = Math.max(0, Math.floor(x0 / cellSize));
    const cx1 = Math.min(GRID_SIZE - 1, Math.ceil(x1 / cellSize) - 1);
    const cy0 = Math.max(0, Math.floor(y0 / cellSize));
    const cy1 = Math.min(GRID_SIZE - 1, Math.ceil(y1 / cellSize) - 1);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        cells.add(`${cx},${cy}`);
      }
    }
  }
  return cells.size;
}

// ─── Штампы: формочки и эмодзи-наклейки ──────────────────
type ShapeKind =
  | 'square'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'oval'
  | 'diamond'
  | 'hexagon'
  | 'pentagon'
  | 'cross'
  | 'trapezoid'
  | 'semicircle';
type StampKind = ShapeKind | 'emoji';

type Stamp = {
  id: number;
  kind: StampKind;
  value: string; // для эмодзи — сам эмодзи, для формочки — её вид
  x: number; // центр, px относительно холста
  y: number;
  size: number;
  color: string;
  width: number; // толщина обводки формочки
  seq: number; // порядок добавления — для общего «Отменить»
  rotation: number; // угол наклона в градусах 0..360
  editing: boolean; // true — штамп активен: можно тащить и настраивать панелью
};

// Набор формочек (только обводка) и эмодзи-наклеек
const STAMP_SHAPES: ShapeKind[] = [
  'circle',
  'square',
  'triangle',
  'star',
  'heart',
  'oval',
  'diamond',
  'hexagon',
  'pentagon',
  'cross',
  'trapezoid',
  'semicircle',
];
const SHAPE_LABELS: Record<ShapeKind, string> = {
  circle: 'Круг',
  square: 'Квадрат',
  triangle: 'Треугольник',
  star: 'Звезда',
  heart: 'Сердце',
  oval: 'Овал',
  diamond: 'Ромб',
  hexagon: 'Шестиугольник',
  pentagon: 'Пятиугольник',
  cross: 'Крестик',
  trapezoid: 'Трапеция',
  semicircle: 'Полукруг',
};

// Эмодзи-наклейки — предметы, природа и зверята (не смайлики), с подписями для a11y
const STAMP_EMOJI: { char: string; label: string }[] = [
  { char: '🍄', label: 'Гриб' },
  { char: '🌲', label: 'Ёлка' },
  { char: '🌳', label: 'Дерево' },
  { char: '🏠', label: 'Дом' },
  { char: '🌈', label: 'Радуга' },
  { char: '🌸', label: 'Цветок' },
  { char: '☀️', label: 'Солнце' },
  { char: '⭐', label: 'Звезда' },
  { char: '☁️', label: 'Облако' },
  { char: '🍎', label: 'Яблоко' },
  { char: '🚗', label: 'Машинка' },
  { char: '🦋', label: 'Бабочка' },
  { char: '🎈', label: 'Шарик' },
  { char: '🎁', label: 'Подарок' },
  { char: '⚽', label: 'Мяч' },
  { char: '🚀', label: 'Ракета' },
  { char: '🐞', label: 'Божья коровка' },
  { char: '🐰', label: 'Заяц' },
  { char: '🐱', label: 'Кот' },
  { char: '🐻', label: 'Мишка' },
  { char: '🦊', label: 'Лиса' },
  { char: '🐧', label: 'Пингвин' },
];
// Эмодзи на странице палитры (остальное — по кнопке «Ещё»)
// Быстрые цвета для формочек удалены — цвет выбирается в панели под штампом

// 5-конечная звезда, вписанная в size×size
function starPath(size: number): string {
  const cx = size / 2;
  const cy = size * 0.53;
  const R = size * 0.48;
  const r = R * 0.45;
  let d = '';
  for (let i = 0; i < 10; i++) {
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    const x = cx + rad * Math.cos(ang);
    const y = cy + rad * Math.sin(ang);
    d += `${i === 0 ? 'M' : ' L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
}

// Сердечко из кубических кривых
function heartPath(size: number): string {
  const s = size;
  return (
    `M ${s * 0.5} ${s * 0.86}` +
    ` C ${s * 0.08} ${s * 0.56}, ${s * 0.1} ${s * 0.14}, ${s * 0.32} ${s * 0.14}` +
    ` C ${s * 0.43} ${s * 0.14}, ${s * 0.5} ${s * 0.25}, ${s * 0.5} ${s * 0.31}` +
    ` C ${s * 0.5} ${s * 0.25}, ${s * 0.57} ${s * 0.14}, ${s * 0.68} ${s * 0.14}` +
    ` C ${s * 0.9} ${s * 0.14}, ${s * 0.92} ${s * 0.56}, ${s * 0.5} ${s * 0.86} Z`
  );
}

// Крестик («плюс»)
function crossPath(size: number): string {
  const s = size;
  return (
    `M ${s * 0.37} ${s * 0.06} H ${s * 0.63} V ${s * 0.37} H ${s * 0.94} V ${s * 0.63}` +
    ` H ${s * 0.63} V ${s * 0.94} H ${s * 0.37} V ${s * 0.63} H ${s * 0.06} V ${s * 0.37} H ${s * 0.37} Z`
  );
}

// Трапеция
function trapezoidPath(size: number): string {
  const s = size;
  return `M ${s * 0.24} ${s * 0.2} H ${s * 0.76} L ${s * 0.94} ${s * 0.8} H ${s * 0.06} Z`;
}

// Полукруг («купол»)
function semicirclePath(size: number): string {
  const r = size * 0.44;
  const cx = size * 0.5;
  const cy = size * 0.66;
  return `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(cx + r).toFixed(1)} ${cy.toFixed(1)} Z`;
}

// Тонкая обводка формочки — не зависит от толщины кисти, растёт с размером фигуры
function shapeStrokeWidth(size: number): number {
  return Math.max(2, Math.min(8, Math.round(size * 0.035)));
}

// Правильный n-угольник (треугольник/ромб/шестиугольник), вписан в size×size
function regularPolygonPath(size: number, n: number): string {
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.46;
  let d = '';
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const x = cx + R * Math.cos(ang);
    const y = cy + R * Math.sin(ang);
    d += `${i === 0 ? 'M' : ' L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
}

// Иконка формочки (и превью в палитре, и штамп на холсте) — только обводка
function ShapeGlyph({ shape, size, color, strokeWidth }: {
  shape: ShapeKind;
  size: number;
  color: string;
  strokeWidth: number;
}) {
  const inset = strokeWidth / 2 + 1;
  return (
    <Svg width={size} height={size}>
      {shape === 'square' && (
        <Rect
          x={inset}
          y={inset}
          width={size - inset * 2}
          height={size - inset * 2}
          rx={size * 0.12}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      )}
      {shape === 'circle' && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - inset}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      )}
      {shape === 'oval' && (
        <Ellipse
          cx={size / 2}
          cy={size / 2}
          rx={size / 2 - inset}
          ry={(size / 2 - inset) * 0.72}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      )}
      {shape === 'triangle' && (
        <Path
          d={regularPolygonPath(size, 3)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'diamond' && (
        <Path
          d={regularPolygonPath(size, 4)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'hexagon' && (
        <Path
          d={regularPolygonPath(size, 6)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'star' && (
        <Path d={starPath(size)} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" />
      )}
      {shape === 'heart' && (
        <Path d={heartPath(size)} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" />
      )}
      {shape === 'pentagon' && (
        <Path
          d={regularPolygonPath(size, 5)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'cross' && (
        <Path
          d={crossPath(size)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'trapezoid' && (
        <Path
          d={trapezoidPath(size)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'semicircle' && (
        <Path
          d={semicirclePath(size)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}

// ─── Ползунок размера штампов ────────────────────────────
// Дорожка + ручка. Тап по дорожке и перетаскивание меняют размер,
// превью слева растёт вместе со значением — ребёнок видит результат.
function SizeSlider({ value, onChange, disabled, preview, label }: {
  value: number; // 0..1
  onChange: (v: number) => void;
  disabled: boolean;
  preview: ReactNode;
  label: string;
}) {
  const KNOB = 18; // диаметр ручки, px
  const trackRef = useRef<View | null>(null);
  const [trackW, setTrackW] = useState(0);

  // Значение из координаты пальца: центр ручки следует за пальцем
  const valueFrom = (pageX: number, bx: number, bw: number): number =>
    Math.min(1, Math.max(0, (pageX - bx - KNOB / 2) / Math.max(1, bw - KNOB)));

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled,
        onMoveShouldSetPanResponder: () => !disabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          trackRef.current?.measureInWindow((bx, _by, bw) => {
            onChange(valueFrom(evt.nativeEvent.pageX, bx, bw));
          });
        },
        onPanResponderMove: (evt) => {
          // Мерьём на каждом движении: дорожка может смещаться
          // (например, панель штампа сдвигается при изменении размера)
          trackRef.current?.measureInWindow((bx, _by, bw) => {
            onChange(valueFrom(evt.nativeEvent.pageX, bx, bw));
          });
        },
      }),
    [disabled, onChange],
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, width: '100%' }}>
      {/* Превью — растёт вместе со значением ползунка */}
      <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
        {preview}
      </View>
      {/* Дорожка с ручкой */}
      <View
        ref={trackRef}
        {...panResponder.panHandlers}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
        style={{ flex: 1, height: 32, justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}
      >
        <View style={{ height: 8, borderRadius: 4, backgroundColor: APP_THEME.hairline }} />
        <View
          style={{
            position: 'absolute',
            left: value * Math.max(0, trackW - KNOB),
            top: (32 - KNOB) / 2,
            width: KNOB,
            height: KNOB,
            borderRadius: KNOB / 2,
            backgroundColor: APP_THEME.surface,
            borderWidth: 3,
            borderColor: APP_THEME.accentBlue,
            ...SIZES.shadowSm,
          }}
        />
      </View>
    </View>
  );
}

// ─── Водяной знак на пустом холсте — лёгкая пульсация ────
function WatermarkHint({ emoji, size, reduceMotion }: {
  emoji: string;
  size: number;
  reduceMotion: boolean;
}) {
  const pulse = useSharedValue(0.32);
  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 0.32; // без анимации — статичная полупрозрачность
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.32, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [reduceMotion, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, pulseStyle]}
    >
      <Text style={{ fontSize: size, lineHeight: size * 1.1 }}>{emoji}</Text>
    </Animated.View>
  );
}

// ─── Подсказка «Рисуй пальцем!» удалена 2026-10-30 ───────
// (текст на пустом холсте + её озвучка `risuipalcem` — запрос владельца:
// ребёнок сам трогает холст, надпись только перекрывала шаблон)

// ─── Вкладка панели инструментов — плавная смена цвета ───
function TabButton({ icon, label, height, iconSize, active, disabled, onPress }: {
  icon: string;
  label: string;
  height: number;
  iconSize: number;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const progress = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(active ? 1 : 0, { duration: 200 });
  }, [active, progress]);

  const boxStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [APP_THEME.surface, APP_THEME.accentBlue]),
  }));
  const iconStyle = useAnimatedStyle(() => ({
    // Активный таб — синий фон: белая иконка даёт 2.95:1, тёмная — 4.29:1.
    color: interpolateColor(progress.value, [0, 1], [APP_THEME.textSecondary, APP_THEME.textDark]),
  }));

  return (
    <Animated.View
      style={[styles.toolBtn, styles.tabBtn, { height }, boxStyle, { opacity: disabled ? 0.6 : 1 }]}
    >
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active, disabled }}
        hitSlop={4}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <Animated.Text style={[{ fontSize: iconSize }, iconStyle]}>{icon}</Animated.Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Кружок цвета в палитре: активный — крупнее, с белой обводкой ──
function SwatchButton({ color, label, size, active, disabled, onPress }: {
  color: string;
  label: string;
  size: number;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const activeScale = useSharedValue(active ? 1.15 : 1);
  useEffect(() => {
    activeScale.value = withSpring(active ? 1.15 : 1, { damping: 10 });
  }, [active, activeScale]);

  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: activeScale.value }] }));

  return (
    <Animated.View
      style={[
        scaleStyle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          // Активный — белая обводка + тень: видно на любой подложке
          borderWidth: 3,
          borderColor: active ? APP_THEME.surface : 'transparent',
          ...(active ? SIZES.shadowMd : {}),
        },
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`Цвет: ${label}`}
        accessibilityState={{ selected: active, disabled }}
        hitSlop={4}
        style={[
          styles.swatch,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            // Белому кружку нужна рамка — иначе сливается с карточкой
            borderColor: color === APP_THEME.surface ? APP_THEME.hairline : 'transparent',
          },
        ]}
      />
    </Animated.View>
  );
}

// Штамп на холсте: формочка или эмодзи. Активный (editing) перетаскивается
// и настраивается панелью под ним; зафиксированный — статичная картинка.
function StampView({ stamp, boardW, boardH, panelW, panelH, reduceMotion, disabled, onChange, onSizeChange, onRotationChange, onColorChange, onApply, onDelete, onWidthChange }: {
  stamp: Stamp;
  boardW: number;
  boardH: number;
  panelW: number;
  panelH: number;
  reduceMotion: boolean;
  disabled: boolean;
  onChange: (id: number, x: number, y: number) => void;
  onSizeChange: (id: number, size: number) => void;
  onRotationChange: (id: number, rotation: number) => void;
  onColorChange: (id: number, color: string) => void;
  onApply: (id: number) => void;
  onDelete: (id: number) => void;
  onWidthChange: (id: number, width: number) => void;
}) {
  const posRef = useRef({ x: stamp.x, y: stamp.y });
  posRef.current = { x: stamp.x, y: stamp.y };
  const startRef = useRef({ x: stamp.x, y: stamp.y });
  // Палец вышел за пределы холста — штамп помечен на удаление
  const dragOutRef = useRef(false);
  // Фактическая высота панели: оценка panelH нужна только до первого layout'а
  const [measuredPanelH, setMeasuredPanelH] = useState(0);

  // Кружки палитры: подбираем размер и зазор так, чтобы влезло целое число колонок
  // (было жёстко 20×20 без запаса — для детского пальца слишком мелко)
  const colorCols = panelW >= 160 ? 5 : 4;
  const colorGap = Math.max(4, Math.round(panelW / 30));
  const colorSize = Math.min(
    30,
    Math.floor((panelW - 16 - colorGap * (colorCols - 1)) / colorCols),
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Тащить можно только активный (editing) штамп
        onStartShouldSetPanResponder: () => !disabled && stamp.editing,
        onMoveShouldSetPanResponder: () => !disabled && stamp.editing,
        // Жест не отдаём холсту — иначе штрих начнётся под наклейкой
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRef.current = { ...posRef.current };
          dragOutRef.current = false;
        },
        onPanResponderMove: (_, g) => {
          if (disabled || !stamp.editing) return;
          const rawX = startRef.current.x + g.dx;
          const rawY = startRef.current.y + g.dy;
          // Отпустил за краем холста — штамп будет удалён
          dragOutRef.current = rawX < 0 || rawX > boardW || rawY < 0 || rawY > boardH;
          const half = stamp.size / 2;
          const x = Math.min(Math.max(rawX, half), Math.max(half, boardW - half));
          const y = Math.min(Math.max(rawY, half), Math.max(half, boardH - half));
          onChange(stamp.id, x, y);
        },
        onPanResponderRelease: () => {
          if (dragOutRef.current) onDelete(stamp.id);
          dragOutRef.current = false;
        },
      }),
    [stamp.id, stamp.size, stamp.editing, boardW, boardH, disabled, onChange, onDelete],
  );

  // Пределы размера штампа (для нормализации ползунка)
  const boardBase = Math.min(boardW, boardH);
  const minSize = Math.round(boardBase * 0.08);
  const maxSize = Math.round(boardBase * 0.5);

  // Пределы толщины обводки формочки: от 1px до 15% размера фигуры (минимум 8px)
  const minStrokeWidth = 1;
  const maxStrokeWidth = Math.max(8, Math.round(stamp.size * 0.15));

  // Появление штампа — пружинка (reduceMotion — сразу конечное состояние)
  const enterScale = useSharedValue(reduceMotion ? 1 : 0.3);
  useEffect(() => {
    if (reduceMotion) {
      enterScale.value = 1;
      return;
    }
    enterScale.value = withSequence(
      withTiming(1.15, { duration: 180, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 8, stiffness: 200 }),
    );
  }, [reduceMotion, enterScale]);

  const enterStyle = useAnimatedStyle(() => ({ transform: [{ scale: enterScale.value }] }));

  // Панель редактирования — slide down + fade
  const panelOpacity = useSharedValue(0);
  const panelTranslateY = useSharedValue(-10);
  useEffect(() => {
    if (!stamp.editing) return;
    if (reduceMotion) {
      panelOpacity.value = 1;
      panelTranslateY.value = 0;
      return;
    }
    panelOpacity.value = withTiming(1, { duration: 200 });
    panelTranslateY.value = withSpring(0, { damping: 12 });
  }, [stamp.editing, reduceMotion, panelOpacity, panelTranslateY]);

  const panelAnimStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ translateY: panelTranslateY.value }],
  }));

  // Панель под штампом; если снизу не влезает — над штампом.
  // По горизонтали зажата в границы холста, по вертикали — тоже (иначе у штампа
  // у верхнего края панель уезжала за холст и была недоступна).
  const stampLeft = stamp.x - stamp.size / 2;
  const stampTop = stamp.y - stamp.size / 2;
  const panelHeight = measuredPanelH > 0 ? measuredPanelH : panelH;
  const spaceBelow = boardH - (stampTop + stamp.size) - 8;
  const spaceAbove = stampTop - 8;
  const panelBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove;
  const panelLeft = Math.max(4, Math.min(stamp.x - panelW / 2, boardW - panelW - 4)) - stampLeft;
  const desiredTop = panelBelow ? stamp.size + 8 : -(panelHeight + 8);
  const panelTop = Math.max(
    4 - stampTop,
    Math.min(desiredTop, boardH - stampTop - panelHeight - 4),
  );

  return (
    <View
      style={{
        position: 'absolute',
        left: stampLeft,
        top: stamp.y - stamp.size / 2,
        width: stamp.size,
        height: stamp.size,
        // Активный штамп — поверх остальных (его панель перекрывает соседей)
        zIndex: stamp.editing ? 100 : 1,
      }}
    >
      {/* Сам штамп — появляется с пружинкой, вращается, перетаскивается */}
      <Animated.View style={[{ flex: 1 }, enterStyle]}>
        <View
          {...panResponder.panHandlers}
          accessibilityLabel={
            stamp.kind === 'emoji'
              ? `Эмодзи ${stamp.value}`
              : `Формочка ${SHAPE_LABELS[stamp.value as ShapeKind]}`
          }
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: `${stamp.rotation}deg` }],
          }}
        >
          {stamp.kind === 'emoji' ? (
            <Text style={{ fontSize: stamp.size * 0.92, lineHeight: stamp.size, textAlign: 'center' }}>
              {stamp.value}
            </Text>
          ) : (
            <ShapeGlyph
              shape={stamp.value as ShapeKind}
              size={stamp.size}
              color={stamp.color}
              strokeWidth={stamp.width}
            />
          )}
        </View>
      </Animated.View>

      {/* Панель контролов — НЕ вращается, появляется slide-down'ом; скрыта при флипе */}
      {stamp.editing && !disabled && (
        <Animated.View
          onLayout={(e) => {
            const height = Math.round(e.nativeEvent.layout.height);
            if (height > 0 && height !== measuredPanelH) setMeasuredPanelH(height);
          }}
          style={[
            panelAnimStyle,
            {
              position: 'absolute',
              top: panelTop,
              left: panelLeft,
              width: panelW,
              backgroundColor: APP_THEME.surface,
              borderRadius: 16,
              padding: 8,
              paddingTop: 16, // запас под цветную полоску сверху
              borderWidth: 2,
              borderColor: APP_THEME.accentBlue,
              boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 16, color: APP_THEME.shadowXlColor }],
            },
          ]}
        >
          {/* Цветная полоска сверху панели */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              backgroundColor: APP_THEME.accentBlue,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
            }}
          />
          {/* Размер */}
          <Text style={{ fontSize: 10, color: APP_THEME.textSecondary, marginBottom: 2 }}>
            Размер
          </Text>
          <SizeSlider
            value={(stamp.size - minSize) / (maxSize - minSize)}
            onChange={(v) => onSizeChange(stamp.id, minSize + v * (maxSize - minSize))}
            disabled={false}
            label="Размер штампа"
            preview={null}
          />

          {/* Наклон */}
          <Text style={{ fontSize: 10, color: APP_THEME.textSecondary, marginTop: 6, marginBottom: 2 }}>
            Наклон: {Math.round(stamp.rotation)}°
          </Text>
          <SizeSlider
            value={stamp.rotation / 360}
            onChange={(v) => onRotationChange(stamp.id, v * 360)}
            disabled={false}
            label="Угол наклона"
            preview={null}
          />

          {/* Толщина обводки — только для формочек (эмодзи не имеют обводки).
              Меняется мгновенно; превью-точка растёт вместе с толщиной */}
          {stamp.kind !== 'emoji' && (
            <>
              <Text
                style={{
                  fontSize: 10,
                  color: APP_THEME.textSecondary,
                  marginTop: 6,
                  marginBottom: 2,
                  textAlign: 'center',
                }}
              >
                Толщина: {Math.round(stamp.width)} px
              </Text>
              <SizeSlider
                value={(stamp.width - minStrokeWidth) / (maxStrokeWidth - minStrokeWidth)}
                onChange={(v) =>
                  onWidthChange(stamp.id, Math.round(minStrokeWidth + v * (maxStrokeWidth - minStrokeWidth)))
                }
                disabled={false}
                label="Толщина обводки"
                preview={
                  <View
                    style={{
                      width: Math.min(26, Math.max(3, Math.round(stamp.width))),
                      height: Math.min(26, Math.max(3, Math.round(stamp.width))),
                      borderRadius: Math.min(13, Math.max(1, Math.round(stamp.width / 2))),
                      backgroundColor: stamp.color,
                    }}
                  />
                }
              />
            </>
          )}

          {/* Цвет — только для формочек, эмодзи всегда цветные.
              Меняется мгновенно, как и ползунки */}
          {stamp.kind !== 'emoji' && (
            <>
              <Text
                style={{
                  fontSize: 10,
                  color: APP_THEME.textSecondary,
                  marginTop: 6,
                  marginBottom: 4,
                  textAlign: 'center',
                }}
              >
                Цвет
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: colorGap,
                  marginBottom: 4,
                }}
              >
                {DRAW_PALETTE.map((c) => (
                  <TouchableOpacity
                    key={c.label}
                    onPress={() => onColorChange(stamp.id, c.color)}
                    hitSlop={7}
                    style={{
                      width: colorSize,
                      height: colorSize,
                      borderRadius: colorSize / 2,
                      backgroundColor: c.color,
                      // Активный цвет — рамка темнее и толще; у белого рамка видна всегда
                      borderWidth: stamp.color === c.color ? 2 : 1,
                      borderColor:
                        stamp.color === c.color ? APP_THEME.textDark : APP_THEME.hairline,
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Цвет: ${c.label}`}
                    accessibilityState={{ selected: stamp.color === c.color }}
                  />
                ))}
              </View>
            </>
          )}

          {/* Готово — зафиксировать */}
          <TouchableOpacity
            onPress={() => onApply(stamp.id)}
            style={{
              marginTop: 8,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: APP_THEME.accentGreen,
              alignItems: 'center',
            }}
            accessibilityRole="button"
            accessibilityLabel="Применить размер и наклон"
          >
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textDark }}>
              ✓ Готово
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

// ─── Модалка «Обведи букву» — тренировка формы буквы ─────
// Упрощённая версия: бледная буква-шаблон + рисование поверх (без проверки)
function TraceModal({ visible, letter, color, reduceMotion, onClose }: {
  visible: boolean;
  letter: string;
  color: string;
  reduceMotion: boolean;
  onClose: () => void;
}) {
  const [strokes, setStrokes] = useState<number[][][]>([]);
  const [live, setLive] = useState<number[][] | null>(null);
  const liveRef = useRef<number[][] | null>(null);
  const areaRef = useRef<View | null>(null);
  const sizeRef = useRef({ w: 1, h: 1 });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const { w, h } = sizeRef.current;
          const pts = [[locationX / w, locationY / h]];
          liveRef.current = pts;
          setLive(pts);
        },
        onPanResponderMove: (evt) => {
          const liveNow = liveRef.current;
          if (!liveNow) return;
          const { w, h } = sizeRef.current;
          const { locationX, locationY } = evt.nativeEvent;
          const last = liveNow[liveNow.length - 1];
          const nx = locationX / w;
          const ny = locationY / h;
          if (last && Math.hypot(nx - last[0], ny - last[1]) < 0.01) return;
          const pts = [...liveNow, [nx, ny]];
          liveRef.current = pts;
          setLive(pts);
        },
        onPanResponderRelease: () => {
          const liveNow = liveRef.current;
          if (liveNow && liveNow.length > 1) {
            setStrokes((prev) => [...prev, liveNow]);
          }
          liveRef.current = null;
          setLive(null);
        },
      }),
    [],
  );

  const reset = useCallback(() => {
    setStrokes([]);
    setLive(null);
    liveRef.current = null;
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: APP_THEME.overlayLight,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: '86%',
            maxWidth: 460,
            backgroundColor: APP_THEME.surface,
            borderRadius: 24,
            padding: 14,
            alignItems: 'center',
            ...SIZES.shadowLg,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textSecondary }}>
            Обведи букву
          </Text>

          {/* Область буквы: бледный шаблон + штрихи поверх */}
          <View
            ref={areaRef}
            {...panResponder.panHandlers}
            accessibilityLabel={`Шаблон буквы ${letter}. Обведи её пальцем`}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              sizeRef.current = { w: Math.max(1, width), h: Math.max(1, height) };
            }}
            style={{
              width: '100%',
              height: 240,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 8,
              borderRadius: 16,
              backgroundColor: APP_THEME.surfaceLight,
              overflow: 'hidden',
            }}
          >
            <Text
              style={{
                fontSize: 190,
                lineHeight: 210,
                fontWeight: 'bold',
                color: hexToRgba(color, 0.25),
              }}
            >
              {letter}
            </Text>
            <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
              {[...strokes, ...(live ? [live] : [])].map((pts, i) => (
                <Path
                  key={i}
                  d={strokePath(pts, sizeRef.current.w, sizeRef.current.h)}
                  stroke={color}
                  strokeWidth={8}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </Svg>
          </View>

          {/* Кнопки */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity
              onPress={reset}
              accessibilityRole="button"
              accessibilityLabel="Стереть всё"
              style={{
                paddingVertical: 8,
                paddingHorizontal: 18,
                borderRadius: 14,
                backgroundColor: APP_THEME.surfaceMuted,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textPrimary }}>
                🧽 Сначала
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Готово, закрыть тренировку"
              style={{
                paddingVertical: 8,
                paddingHorizontal: 18,
                borderRadius: 14,
                backgroundColor: APP_THEME.accentGreen,
                ...SIZES.shadowSm,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textDark }}>
                ✓ Готово
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Источник штампа в палитре: тап — поставить в центр холста,
// перетаскивание — бросить на холст в точке отпускания.
// height не задан — кнопка растягивается на высоту ряда (авто-заполнение панели).
// index — порядковый номер: превью «дышат» по очереди, друг за другом
function StampSource({ preview, label, height, index, reduceMotion, disabled, onTap, onDragStart, onDragMove, onDrop, onDragCancel }: {
  preview: ReactNode;
  label: string;
  height?: number;
  index?: number;
  reduceMotion?: boolean;
  disabled: boolean;
  onTap: () => void;
  onDragStart: () => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDrop: (pageX: number, pageY: number, moved: boolean) => void;
  onDragCancel: () => void;
}) {
  // «Дыхание» превью: каждый следующий штамп начинает пульсировать позже
  const breathe = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return; // без анимации — статичные кнопки
    const delay = (index ?? 0) * 150;
    breathe.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.06, { duration: 800 }),
          withTiming(1, { duration: 800 }),
        ),
        -1,
        false,
      ),
    );
  }, [index, reduceMotion, breathe]);

  const breatheStyle = useAnimatedStyle(() => ({ transform: [{ scale: breathe.value }] }));
  const movedRef = useRef(false);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => !disabled,
        onMoveShouldSetPanResponderCapture: () => !disabled,
        onPanResponderGrant: () => {
          movedRef.current = false;
          if (!disabled) onDragStart();
        },
        onPanResponderMove: (evt, g) => {
          if (disabled) return;
          if (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6) movedRef.current = true;
          if (movedRef.current) onDragMove(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderRelease: (evt) => {
          onDrop(evt.nativeEvent.pageX, evt.nativeEvent.pageY, movedRef.current);
        },
        onPanResponderTerminate: () => {
          onDragCancel();
        },
      }),
    [disabled, onDragStart, onDragMove, onDrop, onDragCancel],
  );

  return (
    <View
      {...panResponder.panHandlers}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.stampSource, { height, opacity: disabled ? 0.6 : 1 }]}
    >
      {/* Превью «дышит» — пульс по очереди с соседями */}
      <Animated.View style={breatheStyle}>{preview}</Animated.View>
    </View>
  );
}

// Разбить массив на ряды по size (для сетки палитры)
function chunkArray<T>(arr: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < arr.length; i += size) rows.push(arr.slice(i, i + size));
  return rows;
}

// Веб: запрет выделения текста/фигур при перетаскивании
// (иначе эмодзи «выделяются» синей рамкой, как текст)
const NO_SELECT = Platform.select({ web: { userSelect: 'none' } }) as unknown as ViewStyle;

// Опорные точки спектра для радужной кисти — в APP_THEME.rainbowStops (AGENTS пр. 1).
// Штрих разбивается на ~24 сегмента, каждый — своего цвета из этих опорных точек.
const RAINBOW_STOPS = APP_THEME.rainbowStops;

// ─── Экран ───────────────────────────────────────────────
export default function TraceLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();

  // Текущее задание
  const [currentTask, setCurrentTask] = useState<Task>(() => pickRandomTask());
  // Первая буква слова — для показа на обороте карточки и озвучки («С, Слон!»)
  const firstLetter = currentTask.word[0].toUpperCase();
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalTraced, setTotalTraced] = useState(0);

  // Рисовалка
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  // Цвет по умолчанию — первый непрозрачный НЕ белый (иначе штрих невидим на холсте)
  const [selectedColor, setSelectedColor] = useState(
    (DRAW_PALETTE.find((c) => c.color !== APP_THEME.surface) ?? DRAW_PALETTE[0]).color,
  );
  // Толщина кисти — ползунок 0..1 между BRUSH_MIN и BRUSH_MAX
  const [brushScale, setBrushScale] = useState(0.4);
  // Режим кисти: обычная / радуга / неон / пастель
  const [brushMode, setBrushMode] = useState<BrushMode>('solid');
  // Эмодзи-шаблон на холсте (💡): «что рисуем» — виден ВСЕГДА, пока включён,
  // даже когда ребёнок уже начал рисовать (шаблон — ориентир для обвода)
  const [showTemplate, setShowTemplate] = useState(true);
  // Открыта тренировка «Обведи букву» (какая буква)
  const [traceLetter, setTraceLetter] = useState<string | null>(null);
  // Вкладка панели инструментов: цвета и кисти / формочки / эмодзи-наклейки
  const [toolTab, setToolTab] = useState<'colors' | 'shapes' | 'emoji'>('colors');
  // Активный (редактируемый) штамп — под ним панель с ползунками размера и наклона
  const [editingStampId, setEditingStampId] = useState<number | null>(null);
  // Измеренная высота контента вкладки (для адаптивной пагинации).
  // До первого onLayout = 0 — считаем, что всё влезает (fallback)
  const [availableH, setAvailableH] = useState(0);
  // Страницы палитр формочек и эмодзи (листаются кнопкой «Ещё»)
  const [shapePage, setShapePage] = useState(0);
  const [emojiPage, setEmojiPage] = useState(0);
  // Штампы (формочки и эмодзи), добавленные на холст
  const [stamps, setStamps] = useState<Stamp[]>([]);
  // Ластик — режим стирания штрихов и штампов касанием
  const [eraserOn, setEraserOn] = useState(false);
  // Недавние цвета кисти — до 5 штук
  const [recentColors, setRecentColors] = useState<string[]>([]);
  // «Призрак» при перетаскивании штампа из палитры (координаты окна)
  const [ghost, setGhost] = useState<Stamp | null>(null);

  // Переворот карточки и заполнение
  const [flipped, setFlipped] = useState(false);
  // Идёт анимация переворота: в покое стороны рендерятся БЕЗ 3D-трансформа —
  // иначе веб-браузер растеризует слой и холст виден «в мыло» (blur)
  const [flipActive, setFlipActive] = useState(false);
  const [fillPercent, setFillPercent] = useState(0);

  // Таймеры экрана (очищаются при размонтировании — внутри хука)
  const { schedule } = useTimers();

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);

  // Плотная посадка холста: зазор до соседних элементов всего 2–4px
  const TIGHT_GAP = r.s(r.isSmall ? 2 : 4);
  // Доступная высота под шапкой (SafeAreaView без своих отступов)
  const availH = r.height - topBarH - TIGHT_GAP * 2;

  // ── Панель инструментов (справа) ──
  const cardPadX = r.s(r.isSmall ? 6 : 8);
  const cardPadV = r.s(r.isSmall ? 8 : 10);
  const tabsH = r.s(r.isSmall ? 28 : 32);
  const dividerH = r.s(r.isSmall ? 5 : 7) * 2 + 1;
  const sectionGap = r.s(r.isSmall ? 6 : 8);
  const gridGap = r.s(r.isSmall ? 4 : 6);
  // Блок кисти-ползунка: подпись + ползунок (32) + ряд кнопок режимов (42–48) + зазоры
  const brushBlockH = r.s(12) + r.s(4) + 32 + r.s(6) + r.s(r.isSmall ? 42 : 48) + sectionGap;
  // Второй разделитель (между кружками и кистью) с отступами
  const divider2H = r.s(r.isSmall ? 5 : 7) * 2 + 1;
  // Резерв под ряд «Недавние» (появляется после первого выбранного цвета)
  const recentReserveH = recentColors.length > 0 ? r.s(30) : 0;
  // Высота области контента: точная — из onLayout, до измерения — оценка из окна
  const measuredContentH =
    availableH > 0 ? availableH : availH - cardPadV * 2 - tabsH - dividerH;
  const colorsAreaH = measuredContentH - brushBlockH - divider2H - recentReserveH;
  // Кружки палитры: перебираем число колонок (3/4/5) и берём то,
  // где кружок крупнее — при 19 цветах на телефоне 5 колонок крупнее, чем 3
  const paletteLayout = [3, 4, 5].reduce<{ cols: number; size: number }>(
    (best, cols) => {
      const rows = Math.ceil(DRAW_PALETTE.length / cols);
      const byH = Math.floor((colorsAreaH - gridGap * (rows - 1)) / rows);
      const size = Math.max(14, Math.min(r.s(r.isSmall ? 30 : 36), byH));
      return size > best.size ? { cols, size } : best;
    },
    { cols: 3, size: 0 },
  );
  const swatchSize = paletteLayout.size;
  const brushSize = swatchSize;

  // Левая колонка — компактная (задание + кнопки), лишнее место — холсту
  const leftColW = r.s(r.isSmall ? 132 : 162);
  // Кнопки инструментов ↩️ 🗑️ 💡 — компактные круглые
  const toolBtnSize = r.s(r.isSmall ? 30 : 36);
  // Правая колонка: ряд из N кружков + поля карточки инструментов + запас
  const rightColW =
    swatchSize * paletteLayout.cols + gridGap * (paletteLayout.cols - 1) + cardPadX * 2 + r.s(8);

  // Холст — ПРЯМОУГОЛЬНИК на всё доступное место между колонками:
  // по ширине — минус внешние поля и зазоры (TIGHT_GAP ×4) и обе колонки;
  // по высоте — всё между шапкой и нижним краем (availH выше).
  const availW = r.width - TIGHT_GAP * 4 - leftColW - rightColW;

  let boardW = availW;
  let boardH = availH;

  // На вебе ограничиваем высоту: 700px, а на очень широком окне — 0.75 высоты
  if (r.isWeb) {
    boardH = Math.min(boardH, r.width > 1200 ? r.height * 0.75 : 700);
  }
  // Соотношение сторон ≤2:1 — холст не превращается в «полосу»
  boardW = Math.min(boardW, boardH * 2);
  boardH = Math.min(boardH, boardW * 2.2);

  // Минимум для маленьких экранов — но никогда не больше доступного места
  boardW = Math.max(boardW, Math.min(240, availW));
  boardH = Math.max(boardH, Math.min(240, availH));
  boardW = Math.floor(boardW);
  boardH = Math.floor(boardH);

  // ── Полоса под кнопкой «Далее» НАД холстом (стрелка-подсказка на макете) ──
  // Холст опускается ниже на высоту кнопки: она не перекрывает область
  // рисования, тапы мимо кнопки (box-none) проходят к градиенту/холсту.
  const nextBtnH = r.s((r.isSmall ? 14 : 16) * 2) + r.s(r.isSmall ? 26 : 32); // паддинги + строка текста
  const btnStripH = r.s(8) + nextBtnH + r.s(6); // отступ сверху + кнопка + зазор до холста
  boardH = Math.max(180, boardH - btnStripH);
  // Пропорции пересчитываются под новую высоту (холст не превращается в «полосу»)
  boardW = Math.floor(Math.min(boardW, boardH * 2));
  boardH = Math.floor(Math.min(boardH, boardW * 2.2));
  // База для относительных размеров (сторона, если бы холст был квадратом)
  const boardBase = Math.min(boardW, boardH);

  // Толщина кисти — из ползунка
  const brushFactor = BRUSH_MIN + brushScale * (BRUSH_MAX - BRUSH_MIN);
  const brushWidth = Math.max(3, Math.round(boardBase * brushFactor));

  // Refs для PanResponder
  const boardWRef = useRef(boardW);
  boardWRef.current = boardW;
  const boardHRef = useRef(boardH);
  boardHRef.current = boardH;
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const brushWidthRef = useRef(brushWidth);
  brushWidthRef.current = brushWidth;
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;
  const pendingStrokeRef = useRef<Stroke | null>(null);
  // Штрихи: зеркало для ластика
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  // Ластик: зеркало для PanResponder холста
  const eraserOnRef = useRef(eraserOn);
  eraserOnRef.current = eraserOn;
  // Режим кисти: зеркало для PanResponder холста
  const brushModeRef = useRef(brushMode);
  brushModeRef.current = brushMode;
  // Штампы: зеркало для PanResponder холста + общая история (штрихи и штампы)
  const stampsRef = useRef(stamps);
  stampsRef.current = stamps;
  const historyRef = useRef<{ type: 'stroke' | 'stamp'; seq: number }[]>([]);
  const seqRef = useRef(0);
  const stampIdRef = useRef(1);
  // Контейнер холста — для перевода координат окна в координаты холста
  const boardRef = useRef<View | null>(null);

  // Голосовые последовательности: задание («Нарисуй» + слово) и отгадка
  // (буква + слово). cleanup экрана их отменяет — фраза не дочитывается в меню.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const revealVoiceRef = useRef<VoiceSequenceHandle | null>(null);

  // Видео wink
  const winkPlayer = useVideoPlayer(WINK_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // Анимация переворота карточки
  const flipValue = useSharedValue(0);

  // Анимация появления кнопки «Далее» (scale + opacity)
  const submitScale = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('trace-letter');
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalTraced(b.traceLetters ?? 0));

      return () => {
        winkPlayer?.pause();
        // Последовательности (задание/отгадка) живут на своих таймерах — гасим их
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        revealVoiceRef.current?.cancel();
        revealVoiceRef.current = null;
        Speech.stop(); // ушли с экрана — прибор замолкает
        stopActionSound();
      };
    }, [winkPlayer]),
  );

  // Подсчёт заполнения при изменении штрихов и штампов
  useEffect(() => {
    const filled = countFilledCells(strokes, stamps, boardW, boardH);
    const percent = (filled / (GRID_SIZE * GRID_SIZE)) * 100;
    setFillPercent(percent);
  }, [strokes, stamps, boardW, boardH]);

  // Размер нового штампа — 20% меньшей стороны холста
  // (дальше ребёнок меняет его ползунком в панели под штампом)
  const defaultStampSize = Math.round(boardBase * 0.2);

  // Панель редактирования активного штампа (под ним на холсте)
  const stampPanelW = r.s(r.isSmall ? 160 : 180);
  const stampPanelH = 360; // оценочная высота панели (размер+наклон+толщина+цвет) — для clamp и зоны захвата

  // ── Адаптивная пагинация палитр (формочки/эмодзи) ──
  // Кнопки фиксированной высоты; сколько рядов влезает — столько и на странице
  const stampBtnH = r.s(r.isSmall ? 52 : 60);
  const rowH = stampBtnH + gridGap;
  const pagerH = r.s(r.isSmall ? 24 : 28) + sectionGap;
  // Ряды без pager: если всё влезает — «Ещё» не показываем вовсе
  const maxRowsAll = availableH > 0 ? Math.floor(availableH / rowH) : 99;
  const maxItemsAll = maxRowsAll * 2;
  const shapesFitAll = STAMP_SHAPES.length <= maxItemsAll;
  const emojisFitAll = STAMP_EMOJI.length <= maxItemsAll;
  // Если не влезает — резервируем место под pager и считаем размер страницы
  const maxRowsPager = availableH > 0 ? Math.floor((availableH - pagerH - gridGap) / rowH) : 99;
  const maxItemsPerPage = Math.max(4, maxRowsPager * 2);
  const shapesPerPage = shapesFitAll ? STAMP_SHAPES.length : Math.max(4, maxItemsPerPage);
  const emojisPerPage = emojisFitAll ? STAMP_EMOJI.length : Math.max(6, maxItemsPerPage);

  // Можно ли сдать (10%+ заполнение и не перевёрнуто)
  const canSubmit = fillPercent >= 10 && !flipped;

  // Плавно показываем/скрываем кнопку «Далее»
  useEffect(() => {
    if (reduceMotion) {
      submitScale.value = canSubmit ? 1 : 0;
    } else {
      submitScale.value = canSubmit
        ? withSpring(1, { damping: 10, stiffness: 180, mass: 0.7 })
        : withTiming(0, { duration: 200 });
    }
  }, [canSubmit, reduceMotion, submitScale]);

  // «Дыхание» кнопки «Далее» — мягко подсказывает: рисунок готов
  const pulseScale = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !canSubmit) {
      pulseScale.value = withTiming(1, { duration: 150 });
      return;
    }
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [canSubmit, reduceMotion, pulseScale]);

  // Голосовое задание — при старте экрана и при каждом новом задании
  // (ребёнок не умеет читать). Склейка: «Нарисуй» (actions/) + слово из
  // words/ в ИМЕНИТЕЛЬНОМ падеже — `say` («слона») в карте слов нет, ключи
  // там именительные («слон»). Нет записи (лиса, панда) — TTS-фолбэк хелпера.
  useEffect(() => {
    schedule(() => {
      taskVoiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'narisui', fallback: 'Нарисуй' },
        { kind: 'word', word: currentTask.word },
      ]);
    }, 650);
  }, [currentTask.word, currentTask.say, schedule]);

  // Видео wink: запускаем/ставим на паузу в зависимости от canSubmit и flipped
  useEffect(() => {
    if (!winkPlayer) return;
    if (flipped) {
      try {
        winkPlayer.pause();
      } catch {}
    } else if (canSubmit) {
      try {
        winkPlayer.loop = true;
        winkPlayer.muted = true;
        winkPlayer.play();
      } catch {}
    }
  }, [winkPlayer, flipped, canSubmit]);

  // ─── Рисование (PanResponder без ограничений) ──────────
  // Тач на штампе? — холст не должен перехватывать жест (штамп тащится сам).
  // У активного штампа зона шире — вместе с панелью контролов
  const hitStamp = (x: number, y: number): boolean => {
    // Ластик главнее: холст всегда перехватывает жест, чтобы стереть объект
    if (eraserOnRef.current) return false;
    return stampsRef.current.some((st) => {
      if (st.editing) {
        const panelAbove = st.y + st.size / 2 + stampPanelH + 8 > boardHRef.current;
        const top = panelAbove ? st.y - st.size / 2 - stampPanelH - 8 : st.y - st.size / 2;
        const bottom = panelAbove ? st.y - st.size / 2 : st.y + st.size / 2 + stampPanelH + 8;
        return (
          x >= st.x - stampPanelW / 2 - 4 &&
          x <= st.x + stampPanelW / 2 + 4 &&
          y >= top &&
          y <= bottom
        );
      }
      return Math.abs(x - st.x) <= st.size / 2 && Math.abs(y - st.y) <= st.size / 2;
    });
  };

  const commitStroke = useCallback(() => {
    const stroke = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (stroke && stroke.points.length > 0) {
      seqRef.current += 1;
      const seq = seqRef.current;
      historyRef.current.push({ type: 'stroke', seq });
      setStrokes((prev) => [...prev, { ...stroke, seq }]);
    }
    setLiveStroke(null);
  }, []);

  // Ластик: удалить штамп или штрих под пальцем (штрих при этом не создаётся)
  const eraseAt = useCallback(
    (locationX: number, locationY: number) => {
      const w = boardWRef.current || 1;
      const h = boardHRef.current || 1;
      const nx = locationX / w;
      const ny = locationY / h;
      // 1. Штампы — приоритет верхним (идём с конца массива)
      for (let i = stampsRef.current.length - 1; i >= 0; i--) {
        const st = stampsRef.current[i];
        if (Math.hypot(locationX - st.x, locationY - st.y) <= st.size / 2) {
          historyRef.current = historyRef.current.filter((e) => e.seq !== st.seq);
          if (st.editing) setEditingStampId(null);
          setStamps((prev) => prev.filter((s) => s.id !== st.id));
          playSfx('click');
          haptic(Haptics.ImpactFeedbackStyle.Light);
          return;
        }
      }
      // 2. Штрихи — по расстоянию до точек (минимальный радиус захвата — 2% холста)
      for (let i = strokesRef.current.length - 1; i >= 0; i--) {
        const st = strokesRef.current[i];
        const radius = Math.max(0.02, (st.width / w) * 0.8);
        if (st.points.some(([px, py]) => Math.hypot(px - nx, py - ny) < radius)) {
          historyRef.current = historyRef.current.filter(
            (e) => !(e.type === 'stroke' && e.seq === st.seq),
          );
          setStrokes((prev) => prev.filter((s) => s.seq !== st.seq));
          playSfx('click');
          haptic(Haptics.ImpactFeedbackStyle.Light);
          return;
        }
      }
    },
    [haptic],
  );

  // Поставить штамп: тап — в центр с лёгким случайным сдвигом,
  // перетаскивание — в точку броска (координаты холста)
  const addStamp = useCallback(
    (kind: StampKind, value: string, atX?: number, atY?: number) => {
      if (flippedRef.current) return;
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      const size = Math.round(Math.min(boardWRef.current, boardHRef.current) * 0.2);
      const half = size / 2;
      const baseX =
        atX ?? boardWRef.current / 2 + (Math.random() - 0.5) * boardWRef.current * 0.24;
      const baseY =
        atY ?? boardHRef.current / 2 + (Math.random() - 0.5) * boardHRef.current * 0.24;
      const x = Math.min(Math.max(baseX, half), Math.max(half, boardWRef.current - half));
      const y = Math.min(Math.max(baseY, half), Math.max(half, boardHRef.current - half));
      seqRef.current += 1;
      historyRef.current.push({ type: 'stamp', seq: seqRef.current });
      const newId = stampIdRef.current++;
      // Все прежние штампы автофиксируются, новый — активный (под ним панель)
      setStamps((prev) => [
        ...prev.map((s) => ({ ...s, editing: false })),
        {
          id: newId,
          kind,
          value,
          x,
          y,
          size,
          color: colorRef.current,
          width: shapeStrokeWidth(size),
          seq: seqRef.current,
          rotation: 0,
          editing: true,
        },
      ]);
      setEditingStampId(newId);
    },
    [haptic],
  );

  // Перетаскивание штампа по холсту
  const updateStamp = useCallback((id: number, x: number, y: number) => {
    setStamps((prev) => prev.map((st) => (st.id === id ? { ...st, x, y } : st)));
  }, []);

  // Размер активного штампа (ползунок в панели) — с удержанием в границах холста
  const updateStampSize = useCallback((id: number, newSize: number) => {
    setStamps((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const size = Math.round(newSize);
        const half = size / 2;
        const x = Math.min(Math.max(s.x, half), Math.max(half, boardWRef.current - half));
        const y = Math.min(Math.max(s.y, half), Math.max(half, boardHRef.current - half));
        return { ...s, size, x, y };
      }),
    );
  }, []);

  // Наклон активного штампа
  const updateStampRotation = useCallback((id: number, rotation: number) => {
    setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, rotation } : s)));
  }, []);

  // Толщина обводки активной формочки (ползунок в панели) — мгновенно, как цвет
  const updateStampWidth = useCallback((id: number, width: number) => {
    setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, width } : s)));
  }, []);

  // Удаление штампа перетаскиванием за край холста
  const deleteStamp = useCallback((id: number) => {
    const removed = stampsRef.current.find((st) => st.id === id);
    if (!removed) return;
    historyRef.current = historyRef.current.filter((e) => e.seq !== removed.seq);
    if (removed.editing) setEditingStampId(null);
    setStamps((prev) => prev.filter((st) => st.id !== id));
    playSfx('click');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }, []);

  // Недавние цвета кисти — до 5 штук, наверх списка
  const pushRecentColor = useCallback((color: string) => {
    setRecentColors((prev) => {
      const filtered = prev.filter((c) => c !== color);
      return [color, ...filtered].slice(0, 5);
    });
  }, []);

  // Цвет активной формочки (кружки в панели под ней) — меняется мгновенно
  const updateStampColor = useCallback(
    (id: number, color: string) => {
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s)));
    },
    [haptic],
  );

  // «✓ Готово» — зафиксировать штамп (панель скрыта, перетаскивание выключено)
  const applyStamp = useCallback(
    (id: number) => {
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, editing: false } : s)));
      setEditingStampId(null);
    },
    [haptic],
  );

  // Призрак следует за пальцем при перетаскивании из палитры
  const handleStampDragMove = useCallback((pageX: number, pageY: number) => {
    setGhost((g) => (g ? { ...g, x: pageX, y: pageY } : g));
  }, []);

  // Отпускание штампа из палитры: без движения — тап (в центр),
  // бросок над холстом — в точку броска, мимо — отменяем
  const handleStampDrop = useCallback(
    (kind: StampKind, value: string, pageX: number, pageY: number, moved: boolean) => {
      setGhost(null);
      if (flippedRef.current) return;
      if (!moved) {
        addStamp(kind, value);
        return;
      }
      boardRef.current?.measureInWindow((bx, by, bw, bh) => {
        if (pageX >= bx && pageX <= bx + bw && pageY >= by && pageY <= by + bh) {
          addStamp(kind, value, pageX - bx, pageY - by);
        }
      });
    },
    [addStamp],
  );

  // Заготовка обработчиков для источника штампа в палитре
  const stampHandlers = useCallback(
    (kind: StampKind, value: string) => ({
      onTap: () => addStamp(kind, value),
      onDragStart: () =>
        setGhost({
          id: -1,
          seq: -1,
          kind,
          value,
          x: -9999,
          y: -9999,
          size: defaultStampSize,
          color: colorRef.current,
          width: shapeStrokeWidth(defaultStampSize),
          rotation: 0,
          editing: false,
        }),
      onDragMove: handleStampDragMove,
      onDrop: (pageX: number, pageY: number, moved: boolean) =>
        handleStampDrop(kind, value, pageX, pageY, moved),
      onDragCancel: () => setGhost(null),
    }),
    [addStamp, handleStampDragMove, handleStampDrop, defaultStampSize],
  );

  const drawResponder = useMemo(
    () =>
      PanResponder.create({
        // Capture-фазы: первый тап обязан начать штрих — ничего не отдаём наверх.
        // Исключение — тач на штампе: он перехватывает жест сам (перетаскивание)
        onStartShouldSetPanResponderCapture: (evt) => {
          if (flippedRef.current) return false;
          const { locationX, locationY } = evt.nativeEvent;
          return !hitStamp(locationX, locationY);
        },
        onMoveShouldSetPanResponderCapture: (evt) => {
          if (flippedRef.current) return false;
          const { locationX, locationY } = evt.nativeEvent;
          return !hitStamp(locationX, locationY);
        },
        onStartShouldSetPanResponder: () => !flippedRef.current,
        onMoveShouldSetPanResponder: () => !flippedRef.current,
        // Жест не отбирается: штрих не рвётся и не «проглатывается» первым тапом
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          if (flippedRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const w = boardWRef.current || 1;
          const h = boardHRef.current || 1;
          const nx = locationX / w;
          const ny = locationY / h;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          // Ластик активен — стираем объект под пальцем, штрих не создаём
          if (eraserOnRef.current) {
            eraseAt(locationX, locationY);
            return;
          }
          // Режим кисти: радуга (цвета отрисуются сегментами вдоль штриха —
          // цвет сохранять не важно), неон (толще + звонкий звук),
          // пастель (цвет с прозрачностью 0.6)
          let strokeColor = colorRef.current;
          let strokeWidth = brushWidthRef.current;
          if (brushModeRef.current === 'rainbow') {
            strokeColor = RAINBOW_STOPS[0]; // любой, не важно — рисуем сегментами
          } else if (brushModeRef.current === 'neon') {
            strokeWidth = Math.round(strokeWidth * 1.2);
            playSfx('star');
          } else if (brushModeRef.current === 'pastel') {
            strokeColor = hexToRgba(colorRef.current, 0.6);
          }
          const stroke: Stroke = {
            points: [[nx, ny]],
            color: strokeColor,
            width: strokeWidth,
            mode: brushModeRef.current,
          };
          pendingStrokeRef.current = stroke;
          setLiveStroke(stroke);
        },
        onPanResponderMove: (evt) => {
          const stroke = pendingStrokeRef.current;
          if (!stroke || flippedRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const w = boardWRef.current || 1;
          const h = boardHRef.current || 1;
          const nx = locationX / w;
          const ny = locationY / h;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          const last = stroke.points[stroke.points.length - 1];
          if (last && Math.hypot(nx - last[0], ny - last[1]) < 0.005) return;
          stroke.points.push([nx, ny]);
          setLiveStroke({ ...stroke, points: [...stroke.points] });
        },
        onPanResponderRelease: () => commitStroke(),
        onPanResponderTerminate: () => commitStroke(),
      }),
    [commitStroke, eraseAt],
  );

  // ─── Переворот карточки ────────────────────────────────
  // 3D-трансформ (perspective + rotateY) держится ТОЛЬКО на время анимации:
  // постоянный 3D-слой на вебе заставляет браузер растеризовать SVG-холст и
  // линии становятся размытыми. В покое — статичные плоские стороны.
  const flipCard = useCallback(
    (toBack: boolean) => {
      setFlipped(toBack);
      if (reduceMotion) {
        flipValue.value = toBack ? 1 : 0;
        setFlipActive(false); // без анимации — сразу статичная сторона
      } else {
        setFlipActive(true); // на время анимации включаем 3D-слой
        flipValue.value = withTiming(toBack ? 1 : 0, {
          duration: 600,
          easing: Easing.inOut(Easing.ease),
        });
        schedule(() => setFlipActive(false), 650);
      }
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
    },
    [reduceMotion, flipValue, haptic, schedule],
  );

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipValue.value, [0, 1], [0, 180])}deg` },
    ],
    backfaceVisibility: 'hidden' as const,
    opacity: flipValue.value < 0.5 ? 1 : 0,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipValue.value, [0, 1], [180, 360])}deg` },
    ],
    backfaceVisibility: 'hidden' as const,
    opacity: flipValue.value >= 0.5 ? 1 : 0,
  }));

  const submitBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: submitScale.value * pulseScale.value }],
    opacity: submitScale.value,
  }));

  // Пружинное появление буквы на обороте (чуть позже начала flip-анимации)
  const letterScale = useSharedValue(0);
  useEffect(() => {
    if (!flipped) return;
    if (reduceMotion) {
      letterScale.value = 1; // без анимации — сразу в конечном состоянии
      return;
    }
    letterScale.value = 0;
    letterScale.value = withDelay(300, withSpring(1, { damping: 8, stiffness: 140 }));
  }, [flipped, reduceMotion, letterScale]);

  const letterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: letterScale.value }],
  }));

  // ─── Оборот карточки: картинка «выпрыгивает», звёздочки крутятся ──
  const imgScale = useSharedValue(0.8);
  useEffect(() => {
    if (!flipped) {
      imgScale.value = 0.8;
      return;
    }
    if (reduceMotion) {
      imgScale.value = 1;
      return;
    }
    imgScale.value = withDelay(
      300,
      withSequence(withTiming(1.05, { duration: 250 }), withSpring(1, { damping: 8 })),
    );
  }, [flipped, reduceMotion, imgScale]);

  const revealImgStyle = useAnimatedStyle(() => ({ transform: [{ scale: imgScale.value }] }));

  const starRotate = useSharedValue(0);
  useEffect(() => {
    if (!flipped || reduceMotion) return;
    starRotate.value = withRepeat(
      withTiming(360, { duration: 4000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [flipped, reduceMotion, starRotate]);

  const starStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${starRotate.value}deg` }] }));

  // ─── Момент достижения 10%: звук + вибро ──
  // (белая вспышка на кнопке удалена: на вебе rAF мог замереть во время
  // withSequence — flashOpacity застревал на 0.3–0.5 и «заливал» кнопку
  // белым прямоугольником без текста. Сигнал о 10% — звук и пружинка).
  const wasCanSubmit = useRef(false);
  useEffect(() => {
    if (canSubmit && !wasCanSubmit.current) {
      playSfx('star');
      haptic(Haptics.ImpactFeedbackStyle.Medium);
    }
    wasCanSubmit.current = canSubmit;
  }, [canSubmit, haptic]);

  // ─── Кнопки ────────────────────────────────────────────
  const handleUndo = useCallback(() => {
    if (flipped) return;
    playSfx('click');
    const last = historyRef.current[historyRef.current.length - 1];
    if (!last) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    historyRef.current.pop();
    if (last.type === 'stroke') {
      setStrokes((prev) => prev.slice(0, -1));
    } else {
      // Если удалили активный штамп — закрываем его панель редактирования
      const removed = stamps.find((st) => st.seq === last.seq);
      if (removed?.editing) setEditingStampId(null);
      setStamps((prev) => prev.filter((st) => st.seq !== last.seq));
    }
  }, [flipped, stamps, haptic]);

  const handleClear = useCallback(() => {
    if (flipped) return;
    playSfx('click');
    if (historyRef.current.length === 0) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes([]);
    setStamps([]);
    setLiveStroke(null);
    pendingStrokeRef.current = null;
    historyRef.current = [];
  }, [flipped, haptic]);

  // «Сдать» — перевернуть на картинку-отгадку
  const handleSubmit = useCallback(() => {
    if (flipped) return;
    flipCard(true);
    // Все штампы фиксируются — на обороте ничего не редактируется
    setStamps((prev) => prev.map((s) => ({ ...s, editing: false })));
    setEditingStampId(null);
    setEraserOn(false); // ластик при сдаче выключается
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    // Ребёнок может не уметь читать — голос называет букву и отгадку: «С, Слон!»
    // (400ms — чтобы основная часть flip-анимации успела пройти).
    // Склейка двух записей: буква из bukvi/, слово из words/ (иначе TTS).
    schedule(() => {
      revealVoiceRef.current = playVoiceSequence([
        { kind: 'letter', letter: firstLetter },
        { kind: 'word', word: currentTask.word },
      ]);
    }, 400);

    (async () => {
      const total = await addStars(1);
      setStars(total);
      const next = await incrementBestScore('traceLetters', 1);
      setTotalTraced(next);
      setSessionCount((s) => s + 1);
    })();
  }, [currentTask.word, firstLetter, flipped, flipCard, schedule]);

  // «Далее» — перевернуть обратно и новое задание
  const handleSkip = useCallback(() => {
    // Отгадка прошлого задания не должна дозвучивать поверх нового
    revealVoiceRef.current?.cancel();
    revealVoiceRef.current = null;
    flipCard(false);
    setStrokes([]);
    setStamps([]);
    setEditingStampId(null);
    setLiveStroke(null);
    setFillPercent(0);
    historyRef.current = [];
    setCurrentTask(pickRandomTask(currentTask.word));
  }, [currentTask.word, flipCard]);

  // ─── SVG: штрихи + живой штрих ─────────────────────────
  const strokesNodes = useMemo(() => {
    const all = liveStroke ? [...strokes, liveStroke] : strokes;
    return all.map((st, i) => {
      const d = strokePath(st.points, boardW, boardH);
      // Радуга — сегменты с плавным переливом цвета вдоль штриха
      if (st.mode === 'rainbow') {
        return renderRainbowStroke(st.points, st.width, boardW, boardH, `rb-${i}`);
      }
      // Неон: широкая полупрозрачная «свечение» + яркая сердцевина
      if (st.mode === 'neon') {
        return (
          <G key={i}>
            <Path
              d={d}
              stroke={hexToRgba(st.color, 0.3)}
              strokeWidth={st.width * 2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={d}
              stroke={st.color}
              strokeWidth={st.width}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );
      }
      return (
        <Path
          key={i}
          d={d}
          stroke={st.color}
          strokeWidth={st.width}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [strokes, liveStroke, boardW, boardH]);

  const isEmpty = strokes.length === 0 && stamps.length === 0;

  // Подсказка «Рисуй пальцем!» (текст на пустом холсте + её озвучка) удалена
  // 2026-10-30 по запросу владельца: ребёнок и так трогает холст, а надпись
  // перекрывала эмодзи-шаблон. Сама идея 5-секундной подсказки не возвращается.


  // ─── Содержимое сторон карточки ────────────────────────
  // Лицевая сторона: холст с водяным знаком, штрихами и штампами
  const frontContent = (
    <View
      {...drawResponder.panHandlers}
      accessibilityRole="image"
      accessibilityLabel={`Холст для рисования. Нарисуй ${currentTask.word}`}
      style={[styles.board, { width: boardW, height: boardH, borderRadius: r.s(20) }]}
    >
      <Svg width={boardW} height={boardH}>
        <G>{strokesNodes}</G>
      </Svg>

      {/* Эмодзи-шаблон «что рисуем» — виден всегда, пока включён 💡
          (ребёнок обводит его; бледность 0.35 не заглушает штрихи) */}
      {showTemplate && (
        <WatermarkHint emoji={currentTask.emoji} size={boardBase * 0.68} reduceMotion={reduceMotion} />
      )}

      {/* Подсказка «Рисуй пальцем!» удалена 2026-10-30 (запрос владельца) */}

      {/* Штампы — поверх штрихов; активный редактируется панелью под ним */}
      {stamps.map((st) => (
        <StampView
          key={st.id}
          stamp={st}
          boardW={boardW}
          boardH={boardH}
          panelW={stampPanelW}
          panelH={stampPanelH}
          reduceMotion={reduceMotion}
          disabled={flipped}
          onChange={updateStamp}
          onSizeChange={updateStampSize}
          onRotationChange={updateStampRotation}
          onColorChange={updateStampColor}
          onWidthChange={updateStampWidth}
          onApply={applyStamp}
          onDelete={deleteStamp}
        />
      ))}
    </View>
  );

  // Оборот: картинка-отгадка + первая буква, тире и слово + звёздочки-декор
  const backContent = (
    <>
      {/* Декоративные звёздочки по углам */}
      {/* Вращающиеся звёздочки по углам */}
      <Animated.View style={[styles.revealStar, { top: r.s(10), left: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(22) }}>✨</Text>
      </Animated.View>
      <Animated.View style={[styles.revealStar, { top: r.s(10), right: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(22) }}>✨</Text>
      </Animated.View>

      {/* Картинка с золотым свечением + пружинка появления после флипа */}
      <Animated.View
        style={[
          revealImgStyle,
          {
            borderRadius: r.s(14),
            boxShadow: [
              { offsetX: 0, offsetY: 0, blurRadius: 20, color: hexToRgba(APP_THEME.accentGold, 0.5) },
            ],
          },
        ]}
      >
        <Image
          source={currentTask.image}
          style={{
            width: boardBase * 0.55,
            height: boardBase * 0.55,
            borderRadius: r.s(14),
          }}
          contentFit="contain"
          placeholder={APP_THEME.surfaceMuted}
          transition={0}
        />
      </Animated.View>

      {/* Первая буква — тире — слово (буква огромная, своего цвета из study) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: r.s(16),
          gap: r.s(12),
        }}
        accessibilityLabel={`${firstLetter}. ${currentTask.word}`}
      >
        {/* Буква — с пружинным появлением */}
        <Animated.Text
          style={[
            letterStyle,
            {
              fontSize: boardBase * 0.22,
              lineHeight: boardBase * 0.24,
              fontWeight: 'bold',
              // доска белая → тёмный оттенок палитры (≥6:1)
              color: DEEP_LETTER_COLORS[firstLetter] ?? APP_THEME.textPrimary,
            },
          ]}
        >
          {firstLetter}
        </Animated.Text>

        {/* Разделитель */}
        <Text style={{ fontSize: boardBase * 0.12, color: APP_THEME.textSecondary }}>—</Text>

        {/* Слово-отгадка */}
        <Text
          style={{
            fontSize: boardBase * 0.13,
            fontWeight: 'bold',
            color: APP_THEME.textPrimary,
          }}
        >
          {currentTask.word}
        </Text>
      </View>

      {/* Тренировка «Обведи букву» — упрощённая модалка с шаблоном */}
      <TouchableOpacity
        onPress={() => setTraceLetter(firstLetter)}
        style={{
          marginTop: r.s(10),
          backgroundColor: APP_THEME.accentBlue,
          paddingHorizontal: r.s(16),
          paddingVertical: r.s(7),
          borderRadius: r.s(16),
          ...SIZES.shadowSm,
        }}
        accessibilityRole="button"
        accessibilityLabel={`Обвести букву ${firstLetter}`}
      >
        <Text style={{ fontSize: r.s(r.isSmall ? 13 : 16), fontWeight: 'bold', color: APP_THEME.textDark }}>
          ✏️ Обведи букву
        </Text>
      </TouchableOpacity>

      {/* Вращающиеся звёздочки снизу */}
      <Animated.View style={[styles.revealStar, { bottom: r.s(14), left: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(18) }}>⭐</Text>
      </Animated.View>
      <Animated.View style={[styles.revealStar, { bottom: r.s(14), right: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(18) }}>⭐</Text>
      </Animated.View>
    </>
  );

  // Страницы палитр формочек и эмодзи (адаптивные — по числу вмещающихся рядов)
  const shapePages = chunkArray(STAMP_SHAPES, shapesPerPage);
  const emojiPages = chunkArray(STAMP_EMOJI, emojisPerPage);

  // При resize/повороте страницы сбрасываются — нельзя остаться на несуществующей
  useEffect(() => {
    setShapePage(0);
    setEmojiPage(0);
  }, [maxItemsPerPage, shapesPerPage, emojisPerPage]);

  // Листалка палитры: точки-страницы + кнопка «Ещё» (ребёнок не читает — точки)
  const renderPager = (count: number, index: number, onNext: () => void, label: string) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: r.s(8),
        width: '100%',
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: r.s(r.isSmall ? 5 : 6),
            height: r.s(r.isSmall ? 5 : 6),
            borderRadius: r.s(r.isSmall ? 3 : 4),
            backgroundColor: i === index ? APP_THEME.textDark : APP_THEME.hairline,
          }}
        />
      ))}
      <TouchableOpacity
        onPress={onNext}
        disabled={flipped}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.toolBtn,
          {
            height: r.s(r.isSmall ? 24 : 28),
            borderRadius: r.s(14),
            paddingHorizontal: r.s(10),
            opacity: flipped ? 0.5 : 1,
          },
        ]}
      >
        <Text
          style={{
            fontSize: r.s(r.isSmall ? 12 : 14),
            fontWeight: 'bold',
            color: APP_THEME.textPrimary,
          }}
        >
          Ещё ▶️
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={[styles.safeArea, NO_SELECT]}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: r.s(r.isSmall ? 55 : 72),
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreValue, { fontSize: r.s(r.isSmall ? 14.4 : 18) }]}>
              ✅ {sessionCount}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: r.s(r.isSmall ? 55 : 72),
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text
              style={[
                styles.scoreValue,
                { fontSize: r.s(r.isSmall ? 14.4 : 18), color: APP_THEME.starDark },
              ]}
            >
              🏅 {totalTraced}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: r.s(r.isSmall ? 55 : 72),
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text
              style={[
                styles.scoreValue,
                { fontSize: r.s(r.isSmall ? 14.4 : 18), color: APP_THEME.starDark },
              ]}
            >
              ⭐ {stars}
            </Text>
          </View>

          {/*
            Выход из тупика. «Далее» появляется только при `canSubmit`
            (заполнено ≥10 % буквы): если у ребёнка не выходит обвести,
            раньше единственным выходом был «Назад» в меню — раунд бросался.
            Кнопка есть всегда, звёзд не даёт (награда — только за обводку).
          */}
          <TouchableOpacity
            onPress={() => {
              playSfx('click');
              void Speech.stop();
              handleSkip();
            }}
            style={{
              width: r.s(44),
              height: r.s(44),
              alignItems: 'center',
              justifyContent: 'center',
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel="Другое задание — пропустить это"
          >
            <Text style={{ fontSize: r.s(22) }}>🔄</Text>
          </TouchableOpacity>

          <MusicButton />
        </View>

        {/* Основная строка: задание и кнопки слева | холст | палитра справа.
            Плотная посадка: внешние поля и зазоры — TIGHT_GAP (2–4px) */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            paddingHorizontal: TIGHT_GAP,
            gap: TIGHT_GAP,
          }}
        >
          {/* Левая колонка: задание, ластик+wink, инструменты */}
          <View
            style={[
              styles.sideColumn,
              // Без кнопки «Далее» колонка стала короче — чуть больше
              // воздуха между заданием, ластиком и рядом инструментов
              { width: leftColW, gap: r.s(r.isSmall ? 10 : 14) },
            ]}
          >
            {/* Задание — карточка с эмодзи и словом */}
            <View
              style={[
                styles.taskCard,
                {
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  paddingHorizontal: r.s(10),
                  borderRadius: r.s(r.isSmall ? 16 : 20),
                  width: '100%',
                },
              ]}
            >
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 44 : 56),
                  lineHeight: r.s(r.isSmall ? 52 : 64),
                }}
              >
                {currentTask.emoji}
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 12 : 14),
                  color: APP_THEME.textSecondary,
                  fontWeight: '600',
                  marginTop: r.s(4),
                }}
              >
                Нарисуй:
              </Text>
              <Text
                numberOfLines={2}
                style={{
                  fontSize: r.s(r.isSmall ? 16 : 20),
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  textAlign: 'center',
                }}
              >
                {currentTask.word}
              </Text>
            </View>

            {/* Ластик + видео wink в одном ряду */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: r.s(8) }}>
              {/* Ластик — стирает штрихи и штампы касанием */}
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  setEraserOn((v) => !v);
                }}
                disabled={flipped || isEmpty}
                accessibilityRole="button"
                accessibilityLabel="Ластик — стирать штрихи и наклейки"
                accessibilityState={{ selected: eraserOn, disabled: flipped || isEmpty }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: r.s(44),
                    height: r.s(44),
                    borderRadius: r.s(22),
                    backgroundColor: eraserOn ? APP_THEME.accentOrange : APP_THEME.surface,
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 20) }}>🧽</Text>
              </TouchableOpacity>

              {/* Видео wink — играет, пока доступна сдача (круглое, r.s(44)) */}
              {canSubmit && !reduceMotion && (
                <View
                  style={{
                    width: r.s(44),
                    height: r.s(44),
                    borderRadius: r.s(22),
                    overflow: 'hidden',
                    borderWidth: 2,
                    borderColor: APP_THEME.surface,
                    ...SIZES.shadowSm,
                  }}
                >
                  <VideoWithPoster
                    player={winkPlayer}
                    poster={EVENT_POSTERS.wink}
                    style={{ width: r.s(44), height: r.s(44) }}
                    contentFit="cover"
                  />
                </View>
              )}
            </View>

            {/* Отменить / Очистить / Шаблон 💡 */}
            <View style={{ flexDirection: 'row', gap: r.s(4) }}>
              <TouchableOpacity
                onPress={handleUndo}
                disabled={flipped || isEmpty}
                accessibilityRole="button"
                accessibilityLabel="Отменить последний штрих"
                accessibilityState={{ disabled: flipped || isEmpty }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>↩️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClear}
                disabled={flipped || isEmpty}
                accessibilityRole="button"
                accessibilityLabel="Очистить холст"
                accessibilityState={{ disabled: flipped || isEmpty }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>🗑️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  setShowTemplate((v) => !v);
                }}
                disabled={flipped}
                accessibilityRole="button"
                accessibilityLabel="Шаблон-подсказка: что рисуем"
                accessibilityState={{ selected: showTemplate, disabled: flipped }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    backgroundColor: showTemplate ? APP_THEME.accentGold : APP_THEME.surface,
                    opacity: flipped ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>💡</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Центр — холст с переворотом */}
          <View style={styles.boardArea}>
            {/* Кнопка «Далее» — НАД холстом, в полосе над его верхним краем
                (туда указывает стрелка-подсказка). box-none: тапы мимо кнопки
                проходят дальше, рисованию она не мешает */}
            <Animated.View
              pointerEvents="box-none"
              style={[
                {
                  position: 'absolute',
                  top: r.s(8),
                  left: 0,
                  right: 0,
                  alignItems: 'center',
                  zIndex: 100,
                },
              ]}
            >
              {canSubmit && !flipped && (
                <Animated.View style={submitBtnStyle}>
                  <TouchableOpacity
                    onPress={handleSubmit}
                    style={[
                      styles.overlayBtn,
                      {
                        paddingVertical: r.s(r.isSmall ? 14 : 16),
                        paddingHorizontal: r.s(r.isSmall ? 32 : 40),
                        borderRadius: r.s(r.isSmall ? 26 : 32),
                      },
                    ]}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Далее"
                  >
                    <Text
                      style={[styles.overlayBtnText, { fontSize: r.s(r.isSmall ? 18 : 22) }]}
                    >
                      Далее
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* «Далее» после сдачи — там же над холстом, той же зелёной:
                  ребёнок снова видит «куда жать» на самом рисунке */}
              {flipped && (
                <TouchableOpacity
                  onPress={handleSkip}
                  style={[
                    styles.overlayBtn,
                    {
                      paddingVertical: r.s(r.isSmall ? 14 : 16),
                      paddingHorizontal: r.s(r.isSmall ? 32 : 40),
                      borderRadius: r.s(r.isSmall ? 26 : 32),
                    },
                  ]}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Далее"
                >
                  <Text
                    style={[styles.overlayBtnText, { fontSize: r.s(r.isSmall ? 18 : 22) }]}
                  >
                    Далее
                  </Text>
                </TouchableOpacity>
              )}
            </Animated.View>

            {/* Холст — под полосой с кнопкой (marginTop = высота полосы):
                кнопка не перекрывает область рисования */}
            <View
              ref={boardRef}
              style={{
                position: 'relative',
                width: boardW,
                height: boardH,
                marginTop: btnStripH,
              }}
            >
            {flipActive ? (
              // В анимации: обе стороны с 3D-трансформом (perspective + rotateY)
              <>
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    frontStyle,
                    styles.cardFace,
                    { borderRadius: r.s(20) },
                  ]}
                >
                  {frontContent}
                </Animated.View>
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    backStyle,
                    styles.cardFace,
                    styles.revealCard,
                    { borderRadius: r.s(20) },
                  ]}
                >
                  {backContent}
                </Animated.View>
              </>
            ) : (
              // В покое — плоские стороны без 3D-трансформа: браузер не создаёт
              // compositing-слой, SVG остаётся резким (нет blur при первом тапе)
              flipped ? (
                <View style={[styles.cardFace, styles.revealCard, { borderRadius: r.s(20) }]}>
                  {backContent}
                </View>
              ) : (
                <View style={[styles.cardFace, { borderRadius: r.s(20) }]}>
                  {frontContent}
                </View>
              )
            )}
          </View>
          </View>

          {/* Правая колонка: вкладки — цвета/формочки/эмодзи; при сдаче недоступна, но видна */}
          <View style={[styles.sideColumn, { width: rightColW }]}>
            <View
              style={[
                styles.toolsCard,
                {
                  width: '100%', // карточка — ровно по колонке, контент её не разъезжает
                  height: '100%', // карточка — на всю высоту колонки (не обрезается)
                  paddingHorizontal: cardPadX,
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  borderRadius: r.s(r.isSmall ? 14 : 18),
                  opacity: flipped ? 0.4 : 1,
                },
              ]}
            >
              {/* Переключатель набора инструментов — активная вкладка синееет плавно */}
              <View style={{ flexDirection: 'row', gap: r.s(4), width: '100%' }}>
                {(
                  [
                    { key: 'colors', icon: '🖌️', label: 'Цвета и кисти' },
                    { key: 'shapes', icon: '⭐', label: 'Формочки' },
                    { key: 'emoji', icon: '😀', label: 'Эмодзи-наклейки' },
                  ] as const
                ).map((t) => (
                  <TabButton
                    key={t.key}
                    icon={t.icon}
                    label={t.label}
                    height={tabsH}
                    iconSize={r.s(r.isSmall ? 13 : 16)}
                    active={toolTab === t.key}
                    disabled={flipped}
                    onPress={() => {
                      playSfx('click');
                      setToolTab(t.key);
                      setEraserOn(false); // смена вкладки выключает ластик
                    }}
                  />
                ))}
              </View>

              {/* Разделитель */}
              <View style={[styles.toolsDivider, { marginVertical: r.s(r.isSmall ? 5 : 7) }]} />

              {/* Размер штампов — отдельный блок под вкладками (для формочек и эмодзи) */}
              {/* Убран: размер теперь меняется ползунками в панели под штампом на холсте */}

              {/* Контент вкладки — распределён по всей оставшейся высоте карточки.
                  onLayout меряет высоту — для адаптивной пагинации (сколько рядов влезает) */}
              <View
                style={{ flex: 1, justifyContent: 'space-evenly', gap: gridGap, width: '100%' }}
                onLayout={(e) => setAvailableH(e.nativeEvent.layout.height)}
              >

              {/* Цвета и кисти — 13 кружков (белый первый) + 3 кисти */}
              {toolTab === 'colors' && (
                <>
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Недавние цвета — до 5 последних выбранных */}
                  {recentColors.length > 0 && (
                    <View
                      style={{
                        flexDirection: 'row',
                        gap: gridGap,
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: '100%',
                      }}
                    >
                      <Text style={{ fontSize: r.s(10), color: APP_THEME.textSecondary }}>
                        Недавние:
                      </Text>
                      {recentColors.map((c) => (
                        <TouchableOpacity
                          key={c}
                          onPress={() => {
                            playSfx('click');
                            colorRef.current = c; // синхронно — до перерисовки
                            setSelectedColor(c);
                            setEraserOn(false);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel="Недавний цвет"
                          hitSlop={4}
                          style={{
                            width: swatchSize * 0.7,
                            height: swatchSize * 0.7,
                            borderRadius: swatchSize * 0.35,
                            backgroundColor: c,
                            borderWidth: 2,
                            borderColor: APP_THEME.hairline,
                          }}
                        />
                      ))}
                    </View>
                  )}

                  {/* Кружки — размер подогнан под доступную высоту без обрезов */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(DRAW_PALETTE, paletteLayout.cols).map((row, ri) => (
                      <View
                        key={ri}
                        style={{ flexDirection: 'row', justifyContent: 'center', gap: gridGap }}
                      >
                        {row.map((c) => {
                          const isActive = selectedColor === c.color;
                          return (
                            <SwatchButton
                              key={c.label}
                              color={c.color}
                              label={c.label}
                              size={swatchSize}
                              active={isActive}
                              disabled={flipped}
                              onPress={() => {
                                playSfx('click');
                                colorRef.current = c.color; // синхронно — до перерисовки
                                setSelectedColor(c.color);
                                pushRecentColor(c.color);
                                setEraserOn(false);
                              }}
                            />
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </View>

                  {/* Разделитель */}
                  <View style={[styles.toolsDivider, { marginVertical: r.s(r.isSmall ? 5 : 7) }]} />

                  {/* Толщина кисти — ползунок с превью-точкой текущего цвета */}
                  <View style={{ width: '100%' }}>
                    <Text
                      style={{
                        fontSize: r.s(r.isSmall ? 10 : 12),
                        color: APP_THEME.textSecondary,
                        marginBottom: r.s(4),
                        textAlign: 'center',
                      }}
                    >
                      Толщина кисти
                    </Text>
                    <SizeSlider
                      value={brushScale}
                      onChange={setBrushScale}
                      disabled={flipped}
                      label="Толщина кисти"
                      preview={
                        <View
                          style={{
                            width: Math.min(26, Math.max(6, Math.round(brushWidth * 1.2))),
                            height: Math.min(26, Math.max(6, Math.round(brushWidth * 1.2))),
                            borderRadius: Math.min(13, Math.max(3, Math.round(brushWidth * 0.6))),
                            backgroundColor: selectedColor,
                          }}
                        />
                      }
                    />
                  </View>

                  {/* Режимы кисти: обычная / радуга / неон / пастель — крупные тапы для детских пальцев */}
                  <View style={{ flexDirection: 'row', gap: r.s(6), width: '100%' }}>
                    {(['solid', 'rainbow', 'neon', 'pastel'] as const).map((mode) => {
                      const isActive = brushMode === mode;
                      const icons = { solid: '●', rainbow: '🌈', neon: '✨', pastel: '○' } as const;
                      const names = { solid: 'Обычная', rainbow: 'Радуга', neon: 'Неон', pastel: 'Пастель' } as const;
                      return (
                        <TouchableOpacity
                          key={mode}
                          onPress={() => {
                            playSfx('click');
                            setBrushMode(mode);
                          }}
                          disabled={flipped}
                          accessibilityRole="button"
                          accessibilityLabel={`Кисть: ${names[mode]}`}
                          accessibilityState={{ selected: isActive, disabled: flipped }}
                          hitSlop={4}
                          style={{
                            flex: 1,
                            height: r.s(r.isSmall ? 42 : 48),
                            borderRadius: r.s(14),
                            backgroundColor: isActive ? APP_THEME.accentBlue : APP_THEME.surface,
                            borderWidth: 2,
                            borderColor: 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: r.s(r.isSmall ? 18 : 22),
                              color: isActive ? APP_THEME.surface : APP_THEME.textPrimary,
                            }}
                          >
                            {icons[mode]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Формочки — только обводка; тап ставит в центр, drag — куда бросили */}
              {toolTab === 'shapes' && (
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Страница формочек — 2 колонки, кнопки фиксированной высоты */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(shapePages[shapePage] ?? shapePages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flexDirection: 'row', gap: gridGap }}>
                        {row.map((sh, ci) => (
                          <StampSource
                            key={sh}
                            label={`Формочка: ${SHAPE_LABELS[sh]}`}
                            height={stampBtnH}
                            index={ri * 2 + ci}
                            reduceMotion={reduceMotion}
                            disabled={flipped}
                            preview={
                              <ShapeGlyph
                                shape={sh}
                                size={r.s(r.isSmall ? 28 : 34)}
                                color={selectedColor}
                                strokeWidth={Math.max(3, Math.round(swatchSize * 0.12))}
                              />
                            }
                            {...stampHandlers(sh, sh)}
                          />
                        ))}
                      </View>
                    ))}
                  </View>

                  {/* Листалка — только если формы НЕ влезают целиком */}
                  {!shapesFitAll &&
                    shapePages.length > 1 &&
                    renderPager(
                      shapePages.length,
                      shapePage,
                      () => setShapePage((p) => (p + 1) % shapePages.length),
                      'Ещё формочки',
                    )}
                </View>
              )}

              {/* Эмодзи-наклейки (предметы) — тап ставит в центр, drag — куда бросили */}
              {toolTab === 'emoji' && (
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Страница палитры эмодзи — 2 колонки, кнопки фиксированной высоты */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(emojiPages[emojiPage] ?? emojiPages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flexDirection: 'row', gap: gridGap }}>
                        {row.map((e, ci) => (
                          <StampSource
                            key={e.char}
                            label={`Эмодзи ${e.label}`}
                            height={stampBtnH}
                            index={ri * 2 + ci}
                            reduceMotion={reduceMotion}
                            disabled={flipped}
                            preview={
                              <Text
                                style={{
                                  fontSize: r.s(r.isSmall ? 24 : 30),
                                  lineHeight: r.s(r.isSmall ? 29 : 36),
                                }}
                              >
                                {e.char}
                              </Text>
                            }
                            {...stampHandlers('emoji', e.char)}
                          />
                        ))}
                      </View>
                    ))}
                  </View>

                  {/* Листалка — только если эмодзи НЕ влезают целиком */}
                  {!emojisFitAll &&
                    emojiPages.length > 1 &&
                    renderPager(
                      emojiPages.length,
                      emojiPage,
                      () => setEmojiPage((p) => (p + 1) % emojiPages.length),
                      'Ещё эмодзи',
                    )}
                </View>
              )}
              </View>
            </View>
          </View>
        </View>

        {/* Тренировка «Обведи букву» — упрощённая модалка с шаблоном */}
        {traceLetter && (
          <TraceModal
            visible
            letter={traceLetter}
            color={LETTER_COLORS[traceLetter] ?? APP_THEME.accentBlue}
            reduceMotion={reduceMotion}
            onClose={() => setTraceLetter(null)}
          />
        )}

        {/* Призрак штампа при перетаскивании из палитры (касания не перехватывает) */}
        {ghost && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View
              style={{
                position: 'absolute',
                left: ghost.x - ghost.size / 2,
                top: ghost.y - ghost.size / 2,
                width: ghost.size,
                height: ghost.size,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0.9,
              }}
            >
              {ghost.kind === 'emoji' ? (
                <Text
                  style={{
                    fontSize: ghost.size * 0.92,
                    lineHeight: ghost.size,
                    textAlign: 'center',
                  }}
                >
                  {ghost.value}
                </Text>
              ) : (
                <ShapeGlyph
                  shape={ghost.value as ShapeKind}
                  size={ghost.size}
                  color={ghost.color}
                  strokeWidth={ghost.width}
                />
              )}
            </View>
          </View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  // Карточка задания — полупрозрачная белая карточка: эмодзи + слово
  taskCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.glassSolid,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
    ...SIZES.shadowSm,
  },

  // Колонки сбоку от холста — содержимое по центру вертикали
  sideColumn: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  boardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cardFace: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },

  board: {
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowMd,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: APP_THEME.hairline,
  },

  // Обратная сторона карточки — радостный «успех»
  revealCard: {
    backgroundColor: APP_THEME.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowLg,
  },
  revealStar: {
    position: 'absolute',
  },

  // Карточка для палитры + кистей
  toolsCard: {
    backgroundColor: APP_THEME.glassSolid,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
    ...SIZES.shadowSm,
  },
  toolsDivider: {
    height: 1,
    backgroundColor: APP_THEME.hairline,
  },

  swatch: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
  swatchActive: {
    borderColor: APP_THEME.textDark,
    transform: [{ scale: 1.1 }],
  },
  brushBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    ...SIZES.shadowSm,
  },

  toolBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },

  // Кнопки «Далее» над холстом (обе — зелёные, текст белый).
  // База без адаптивных размеров: padding/radius/fontSize приходят
  // через style={[styles.overlayBtn, {...}]} — r доступен только в компоненте
  overlayBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowLg,
  },
  overlayBtnText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },

  // Переключатель вкладок панели инструментов (цвета/формочки/эмодзи)
  tabBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: 'transparent',
  },

  // Кнопка-источник штампа в палитре (формочка или эмодзи-наклейка)
  stampSource: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: 'transparent',
    ...SIZES.shadowSm,
  },
});
