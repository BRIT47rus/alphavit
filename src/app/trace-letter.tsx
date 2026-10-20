/**
 * «Нарисуй и угадай букву» — свободная рисовалка для детей 2–7 лет.
 *
 * Механика:
 * 1. Пустой холст с эмодзи-подсказкой (водяной знак) + задание «Нарисуй: [слово]»
 * 2. Ребёнок рисует свободно (без ограничений)
 * 3. При 10%+ заполнении — плавно появляется кнопка «Сдать» + видео wink
 * 4. Тап «Сдать» → холст переворачивается → картинка-отгадка + первая буква и слово
 *    (голос называет букву и отгадку: «С, Слон!»)
 * 5. Кнопка меняется на «Далее»
 * 6. Тап «Далее» → холст переворачивается обратно → новое задание
 *
 * Озвучка (TTS ru-RU, ребёнок не умеет читать): при каждом новом задании голос
 * «Нарисуй …», при сдаче — «Б, Бегемот!» (буква + слово).
 */

import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Svg, { G, Path, Rect, Ellipse, Circle, Text as SvgText } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME, DRAW_PALETTE } from '../utils/theme';
import { LETTER_COLORS } from '../utils/studyColors';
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
  Easing,
} from 'react-native-reanimated';

import {
  View,
  Text,
  Image,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  PanResponder,
} from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useTimers } from '../hooks/useTimers';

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
};

// Толщина кисти: ползунок масштабирует долю меньшей стороны холста в этих пределах
const BRUSH_MIN = 0.015;
const BRUSH_MAX = 0.1;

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
type ShapeKind = 'square' | 'circle' | 'triangle' | 'star' | 'heart' | 'oval' | 'diamond' | 'hexagon';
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
const STAMP_SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'heart', 'oval', 'diamond', 'hexagon'];
const SHAPE_LABELS: Record<ShapeKind, string> = {
  circle: 'Круг',
  square: 'Квадрат',
  triangle: 'Треугольник',
  star: 'Звезда',
  heart: 'Сердце',
  oval: 'Овал',
  diamond: 'Ромб',
  hexagon: 'Шестиугольник',
};

// Эмодзи-наклейки — предметы и природа (не смайлики), с подписями для a11y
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
];
// Эмодзи на странице палитры (остальное — по кнопке «Ещё»)
const EMOJI_PER_PAGE = 6;
// Формочек на странице палитры
const SHAPES_PER_PAGE = 4;

// Быстрые цвета для формочек (полная палитра — во вкладке «Цвета и кисти»)
const CORE_COLOR_LABELS = ['Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Голубой', 'Чёрный'];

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

// Штамп на холсте: формочка или эмодзи. Активный (editing) перетаскивается
// и настраивается панелью под ним; зафиксированный — статичная картинка.
function StampView({ stamp, boardW, boardH, panelW, panelH, disabled, onChange, onSizeChange, onRotationChange, onApply }: {
  stamp: Stamp;
  boardW: number;
  boardH: number;
  panelW: number;
  panelH: number;
  disabled: boolean;
  onChange: (id: number, x: number, y: number) => void;
  onSizeChange: (id: number, size: number) => void;
  onRotationChange: (id: number, rotation: number) => void;
  onApply: (id: number) => void;
}) {
  const posRef = useRef({ x: stamp.x, y: stamp.y });
  posRef.current = { x: stamp.x, y: stamp.y };
  const startRef = useRef({ x: stamp.x, y: stamp.y });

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
        },
        onPanResponderMove: (_, g) => {
          if (disabled || !stamp.editing) return;
          const half = stamp.size / 2;
          const x = Math.min(Math.max(startRef.current.x + g.dx, half), Math.max(half, boardW - half));
          const y = Math.min(Math.max(startRef.current.y + g.dy, half), Math.max(half, boardH - half));
          onChange(stamp.id, x, y);
        },
      }),
    [stamp.id, stamp.size, stamp.editing, boardW, boardH, disabled, onChange],
  );

  // Пределы размера штампа (для нормализации ползунка)
  const boardBase = Math.min(boardW, boardH);
  const minSize = Math.round(boardBase * 0.08);
  const maxSize = Math.round(boardBase * 0.5);

  // Панель под штампом; если снизу не влезает — над штампом.
  // По горизонтали зажата в границы холста.
  const stampLeft = stamp.x - stamp.size / 2;
  const panelBelow = stamp.y + stamp.size / 2 + panelH + 8 <= boardH;
  const panelLeft = Math.max(4, Math.min(stamp.x - panelW / 2, boardW - panelW - 4)) - stampLeft;
  const panelTop = panelBelow ? stamp.size + 8 : -(panelH + 8);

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
      {/* Сам штамп — вращается и перетаскивается своим жестом */}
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

      {/* Панель контролов — НЕ вращается вместе со штампом; скрыта при флипе */}
      {stamp.editing && !disabled && (
        <View
          style={{
            position: 'absolute',
            top: panelTop,
            left: panelLeft,
            width: panelW,
            backgroundColor: APP_THEME.surface,
            borderRadius: 12,
            padding: 8,
            borderWidth: 2,
            borderColor: APP_THEME.accentBlue,
            ...SIZES.shadowLg,
          }}
        >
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
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.surface }}>
              ✓ Готово
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// Источник штампа в палитре: тап — поставить в центр холста,
// перетаскивание — бросить на холст в точке отпускания.
// height не задан — кнопка растягивается на высоту ряда (авто-заполнение панели)
function StampSource({ preview, label, height, disabled, onTap, onDragStart, onDragMove, onDrop, onDragCancel }: {
  preview: ReactNode;
  label: string;
  height?: number;
  disabled: boolean;
  onTap: () => void;
  onDragStart: () => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDrop: (pageX: number, pageY: number, moved: boolean) => void;
  onDragCancel: () => void;
}) {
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
      {preview}
    </View>
  );
}

// Разбить массив на ряды по size (для сетки палитры)
function chunkArray<T>(arr: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < arr.length; i += size) rows.push(arr.slice(i, i + size));
  return rows;
}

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
  // Вкладка панели инструментов: цвета и кисти / формочки / эмодзи-наклейки
  const [toolTab, setToolTab] = useState<'colors' | 'shapes' | 'emoji'>('colors');
  // Активный (редактируемый) штамп — под ним панель с ползунками размера и наклона
  const [editingStampId, setEditingStampId] = useState<number | null>(null);
  // Страницы палитр формочек и эмодзи (листаются кнопкой «Ещё»)
  const [shapePage, setShapePage] = useState(0);
  const [emojiPage, setEmojiPage] = useState(0);
  // Штампы (формочки и эмодзи), добавленные на холст
  const [stamps, setStamps] = useState<Stamp[]>([]);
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
  // Блок кисти-ползунка: подпись + ползунок + зазор
  const brushBlockH = r.s(12) + r.s(4) + 32 + sectionGap;
  // Кружок цвета: хотим 30/36, но поджимаем под доступную высоту, чтобы ничего не обрезалось
  const paletteRows = Math.ceil(DRAW_PALETTE.length / 3);
  const cardInnerH = availH - cardPadV * 2 - tabsH - dividerH;
  const colorsAreaH = cardInnerH - brushBlockH;
  const swatchByH = Math.floor((colorsAreaH - gridGap * (paletteRows - 1)) / paletteRows);
  const swatchSize = Math.max(18, Math.min(r.s(r.isSmall ? 30 : 36), swatchByH));
  const brushSize = swatchSize;

  // Левая колонка — компактная (задание + кнопки), лишнее место — холсту
  const leftColW = r.s(r.isSmall ? 96 : 108);
  // Правая колонка: ряд из 3 кружков + поля карточки инструментов + запас
  const rightColW = swatchSize * 3 + gridGap * 2 + cardPadX * 2 + r.s(8);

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
  // Штампы: зеркало для PanResponder холста + общая история (штрихи и штампы)
  const stampsRef = useRef(stamps);
  stampsRef.current = stamps;
  const historyRef = useRef<{ type: 'stroke' | 'stamp'; seq: number }[]>([]);
  const seqRef = useRef(0);
  const stampIdRef = useRef(1);
  // Контейнер холста — для перевода координат окна в координаты холста
  const boardRef = useRef<View | null>(null);

  // Видео wink
  const winkPlayer = useVideoPlayer(WINK_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // Анимация переворота карточки
  const flipValue = useSharedValue(0);

  // Анимация появления кнопки «Сдать» (scale + opacity)
  const submitScale = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalTraced(b.traceLetters ?? 0));

      return () => {
        winkPlayer?.pause();
        Speech.stop(); // ушли с экрана — прибор замолкает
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
  const stampPanelW = r.s(r.isSmall ? 140 : 160);
  const stampPanelH = 155; // оценочная высота панели — для clamp и зоны захвата

  // Можно ли сдать (10%+ заполнение и не перевёрнуто)
  const canSubmit = fillPercent >= 10 && !flipped;

  // Плавно показываем/скрываем кнопку «Сдать»
  useEffect(() => {
    if (reduceMotion) {
      submitScale.value = canSubmit ? 1 : 0;
    } else {
      submitScale.value = canSubmit
        ? withSpring(1, { damping: 10, stiffness: 180, mass: 0.7 })
        : withTiming(0, { duration: 200 });
    }
  }, [canSubmit, reduceMotion, submitScale]);

  // «Дыхание» кнопки «Сдать» — мягко подсказывает: рисунок готов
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
  // (ребёнок не умеет читать). Форма вин. падежа: «Нарисуй слона».
  useEffect(() => {
    schedule(() => {
      Speech.stop();
      Speech.speak(`Нарисуй ${currentTask.say}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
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
  const hitStamp = (x: number, y: number): boolean =>
    stampsRef.current.some((st) => {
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

  const commitStroke = useCallback(() => {
    const stroke = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (stroke && stroke.points.length > 0) {
      seqRef.current += 1;
      historyRef.current.push({ type: 'stroke', seq: seqRef.current });
      setStrokes((prev) => [...prev, stroke]);
    }
    setLiveStroke(null);
  }, []);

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
          width: brushWidthRef.current,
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
          width: brushWidthRef.current,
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
          const stroke: Stroke = {
            points: [[nx, ny]],
            color: colorRef.current,
            width: brushWidthRef.current,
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
    [commitStroke],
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
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    // Ребёнок может не уметь читать — голос называет букву и отгадку: «С, Слон!»
    // (400ms — чтобы основная часть flip-анимации успела пройти)
    schedule(() => {
      Speech.stop();
      Speech.speak(`${firstLetter}, ${currentTask.word}!`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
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
    return all.map((st, i) => (
      <Path
        key={i}
        d={strokePath(st.points, boardW, boardH)}
        stroke={st.color}
        strokeWidth={st.width}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ));
  }, [strokes, liveStroke, boardW, boardH]);

  const isEmpty = strokes.length === 0 && stamps.length === 0;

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
        {/* Водяной знак — бледный эмодзи на пустом холсте */}
        {isEmpty && (
          <G opacity={0.18}>
            <SvgText
              x={boardW / 2}
              y={boardH / 2}
              fontSize={boardBase * 0.45}
              textAnchor="middle"
              alignmentBaseline="central"
            >
              {currentTask.emoji}
            </SvgText>
          </G>
        )}
        <G>{strokesNodes}</G>
      </Svg>

      {/* Штампы — поверх штрихов; активный редактируется панелью под ним */}
      {stamps.map((st) => (
        <StampView
          key={st.id}
          stamp={st}
          boardW={boardW}
          boardH={boardH}
          panelW={stampPanelW}
          panelH={stampPanelH}
          disabled={flipped}
          onChange={updateStamp}
          onSizeChange={updateStampSize}
          onRotationChange={updateStampRotation}
          onApply={applyStamp}
        />
      ))}
    </View>
  );

  // Оборот: картинка-отгадка + первая буква, тире и слово + звёздочки-декор
  const backContent = (
    <>
      {/* Декоративные звёздочки по углам */}
      <Text style={[styles.revealStar, { top: r.s(10), left: r.s(14), fontSize: r.s(22) }]}>
        ✨
      </Text>
      <Text style={[styles.revealStar, { top: r.s(10), right: r.s(14), fontSize: r.s(22) }]}>
        ✨
      </Text>

      {/* Картинка */}
      <Image
        source={currentTask.image}
        style={{
          width: boardBase * 0.55,
          height: boardBase * 0.55,
          borderRadius: r.s(14),
        }}
        resizeMode="contain"
      />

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
              color: LETTER_COLORS[firstLetter] ?? APP_THEME.accentBlue,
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

      <Text style={[styles.revealStar, { bottom: r.s(14), left: r.s(14), fontSize: r.s(18) }]}>
        ⭐
      </Text>
      <Text style={[styles.revealStar, { bottom: r.s(14), right: r.s(14), fontSize: r.s(18) }]}>
        ⭐
      </Text>
    </>
  );

  // Страницы палитр формочек и эмодзи
  const shapePages = chunkArray(STAMP_SHAPES, SHAPES_PER_PAGE);
  const emojiPages = chunkArray(STAMP_EMOJI, EMOJI_PER_PAGE);
  // Быстрые цвета для формочек (полная палитра — во вкладке «Цвета и кисти»)
  const shapeColors = DRAW_PALETTE.filter((c) => CORE_COLOR_LABELS.includes(c.label));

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
      <SafeAreaView style={styles.safeArea}>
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
          {/* Левая колонка: задание, кнопка, видео wink, инструменты */}
          <View
            style={[
              styles.sideColumn,
              { width: leftColW, gap: r.s(r.isSmall ? 8 : 10) },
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

            {/* Кнопка «Сдать» (пружина + дыхание) / «Далее» после сдачи */}
            {flipped ? (
              <TouchableOpacity
                onPress={handleSkip}
                style={[
                  styles.nextBtn,
                  {
                    paddingVertical: r.s(11),
                    borderRadius: r.s(24),
                    width: '100%',
                  },
                ]}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Следующее задание"
              >
                <Text
                  style={{
                    fontSize: r.s(r.isSmall ? 14 : 16),
                    fontWeight: 'bold',
                    color: APP_THEME.surface,
                  }}
                >
                  Далее ➡️
                </Text>
              </TouchableOpacity>
            ) : (
              <Animated.View style={[submitBtnStyle, { width: '100%' }]}>
                <TouchableOpacity
                  onPress={handleSubmit}
                  style={[
                    styles.submitBtn,
                    {
                      paddingVertical: r.s(11),
                      borderRadius: r.s(24),
                      width: '100%',
                    },
                  ]}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Сдать рисунок"
                >
                  <Text
                    style={{
                      fontSize: r.s(r.isSmall ? 14 : 16),
                      fontWeight: 'bold',
                      color: APP_THEME.surface,
                    }}
                  >
                    ✅ Сдать
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            )}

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
                <VideoView
                  player={winkPlayer}
                  style={{ width: r.s(44), height: r.s(44) }}
                  contentFit="cover"
                  nativeControls={false}
                />
              </View>
            )}

            {/* Отменить / Очистить */}
            <View style={{ flexDirection: 'row', gap: r.s(6) }}>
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
                    width: r.s(44),
                    height: r.s(44),
                    borderRadius: r.s(22),
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 22) }}>↩️</Text>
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
                    width: r.s(44),
                    height: r.s(44),
                    borderRadius: r.s(22),
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 22) }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Центр — холст с переворотом */}
          <View style={styles.boardArea}>
          <View
            ref={boardRef}
            style={{ position: 'relative', width: boardW, height: boardH }}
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
              {/* Переключатель набора инструментов */}
              <View style={{ flexDirection: 'row', gap: r.s(4), width: '100%' }}>
                {(
                  [
                    { key: 'colors', icon: '🖌️', label: 'Цвета и кисти' },
                    { key: 'shapes', icon: '⭐', label: 'Формочки' },
                    { key: 'emoji', icon: '😀', label: 'Эмодзи-наклейки' },
                  ] as const
                ).map((t) => {
                  const isActive = toolTab === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => {
                        playSfx('click');
                        setToolTab(t.key);
                      }}
                      disabled={flipped}
                      accessibilityRole="button"
                      accessibilityLabel={t.label}
                      accessibilityState={{ selected: isActive, disabled: flipped }}
                      hitSlop={4}
                      style={[
                        styles.toolBtn,
                        styles.tabBtn,
                        {
                          height: r.s(r.isSmall ? 28 : 32),
                          borderRadius: r.s(10),
                          borderColor: isActive ? APP_THEME.textDark : 'transparent',
                          opacity: flipped ? 0.6 : isActive ? 1 : 0.5,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: r.s(r.isSmall ? 13 : 16) }}>{t.icon}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Разделитель */}
              <View style={[styles.toolsDivider, { marginVertical: r.s(r.isSmall ? 5 : 7) }]} />

              {/* Размер штампов — отдельный блок под вкладками (для формочек и эмодзи) */}
              {/* Убран: размер теперь меняется ползунками в панели под штампом на холсте */}

              {/* Контент вкладки — распределён по всей оставшейся высоте карточки */}
              <View style={{ flex: 1, justifyContent: 'space-evenly', gap: gridGap, width: '100%' }}>

              {/* Цвета и кисти — 13 кружков (белый первый) + 3 кисти */}
              {toolTab === 'colors' && (
                <>
                  <View style={{ gap: gridGap }}>
                    {chunkArray(DRAW_PALETTE, 3).map((row, ri) => (
                      <View
                        key={ri}
                        style={{ flexDirection: 'row', justifyContent: 'center', gap: gridGap }}
                      >
                        {row.map((c) => {
                          const isActive = selectedColor === c.color;
                          return (
                            <TouchableOpacity
                              key={c.label}
                              onPress={() => {
                                playSfx('click');
                                colorRef.current = c.color; // синхронно — до перерисовки
                                setSelectedColor(c.color);
                              }}
                              disabled={flipped}
                              accessibilityRole="button"
                              accessibilityLabel={`Цвет: ${c.label}`}
                              accessibilityState={{ selected: isActive, disabled: flipped }}
                              hitSlop={4}
                              style={[
                                styles.swatch,
                                {
                                  width: swatchSize,
                                  height: swatchSize,
                                  borderRadius: swatchSize / 2,
                                  backgroundColor: c.color,
                                  // Белому кружку нужна рамка — иначе сливается с карточкой
                                  borderColor:
                                    c.color === APP_THEME.surface ? APP_THEME.hairline : 'transparent',
                                },
                                isActive && styles.swatchActive,
                              ]}
                            />
                          );
                        })}
                      </View>
                    ))}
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
                </>
              )}

              {/* Формочки — только обводка; тап ставит в центр, drag — куда бросили */}
              {toolTab === 'shapes' && (
                <View style={{ gap: sectionGap, width: '100%' }}>
                  {/* Быстрые цвета формочек (полная палитра — во вкладке 🖌️) */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(shapeColors, 3).map((row, ri) => (
                      <View
                        key={ri}
                        style={{ flexDirection: 'row', justifyContent: 'center', gap: gridGap }}
                      >
                        {row.map((c) => {
                          const isActive = selectedColor === c.color;
                          const mini = r.s(r.isSmall ? 26 : 30);
                          return (
                            <TouchableOpacity
                              key={c.label}
                              onPress={() => {
                                playSfx('click');
                                colorRef.current = c.color; // синхронно — до перерисовки
                                setSelectedColor(c.color);
                              }}
                              disabled={flipped}
                              accessibilityRole="button"
                              accessibilityLabel={`Цвет формочек: ${c.label}`}
                              accessibilityState={{ selected: isActive, disabled: flipped }}
                              hitSlop={4}
                              style={[
                                styles.swatch,
                                {
                                  width: mini,
                                  height: mini,
                                  borderRadius: mini / 2,
                                  backgroundColor: c.color,
                                  borderColor:
                                    c.color === APP_THEME.surface ? APP_THEME.hairline : 'transparent',
                                },
                                isActive && styles.swatchActive,
                              ]}
                            />
                          );
                        })}
                      </View>
                    ))}
                  </View>

                  {/* Страница формочек — 4 штуки, 2 колонки (кнопки заполняют высоту) */}
                  <View style={{ flex: 1, gap: gridGap, width: '100%' }}>
                    {chunkArray(shapePages[shapePage] ?? shapePages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flex: 1, flexDirection: 'row', gap: gridGap }}>
                        {row.map((sh) => (
                          <StampSource
                            key={sh}
                            label={`Формочка: ${SHAPE_LABELS[sh]}`}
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

                  {/* Листалка формочек */}
                  {renderPager(
                    shapePages.length,
                    shapePage,
                    () => setShapePage((p) => (p + 1) % shapePages.length),
                    'Ещё формочки',
                  )}
                </View>
              )}

              {/* Эмодзи-наклейки (предметы) — тап ставит в центр, drag — куда бросили */}
              {toolTab === 'emoji' && (
                <View style={{ gap: sectionGap, width: '100%' }}>
                  {/* Страница палитры эмодзи — 6 штук, 2 колонки (кнопки заполняют высоту) */}
                  <View style={{ flex: 1, gap: gridGap, width: '100%' }}>
                    {chunkArray(emojiPages[emojiPage] ?? emojiPages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flex: 1, flexDirection: 'row', gap: gridGap }}>
                        {row.map((e) => (
                          <StampSource
                            key={e.char}
                            label={`Эмодзи ${e.label}`}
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

                  {/* Листалка эмодзи */}
                  {renderPager(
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

  submitBtn: {
    backgroundColor: APP_THEME.accentGreen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  // «Далее» — позитивный шаг вперёд, синий (не «отказ»)
  nextBtn: {
    backgroundColor: APP_THEME.accentBlue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  toolBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },

  // Переключатель вкладок панели инструментов (цвета/формочки/эмодзи)
  tabBtn: {
    flex: 1,
    borderWidth: 2,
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
