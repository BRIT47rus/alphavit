/**
 * «Обведи букву» — рисовалка-трафарет для детей 2–7 лет.
 *
 * Механика (как в Paint): на белом холсте нарисована буква-трафарет
 * очень широкими серыми линиями (strokeWidth = boardSize × 0.22),
 * вписанными во внутренний квадрат с отступом boardPadding = 8%.
 * Ребёнок выбирает цвет и водит пальцем по холсту — остаются цветные
 * штрихи. Один непрерывный жест = один штрих; штрихи накапливаются.
 * Во время штриха точки ограничены «дорожкой» буквы: палец ушёл за
 * трафарет — точка не рисуется (штрих не рвётся, продолжится на букве).
 * Трафарет стирается только вместе со сменой буквы (сам не «пачкается»).
 *
 *  • ↩️ Отменить последний штрих   • 🗑️ Очистить всё
 *  • ⭐ Готово → +1 ⭐ и баннер    • ⏭️ Пропустить букву
 *
 * Никаких: tap-раскраски по сегментам, галереи, AsyncStorage,
 * trace-обвода по точкам (waypoints), конфетти по сегментам.
 */

import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME, DRAW_PALETTE } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  PanResponder,
} from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';

// ─── Данные букв ─────────────────────────────────────────
// Точка и сегмент — в нормализованных координатах 0..1.
// Сегмент — отрезок из двух точек (только прямые линии, без дуг).
type Point = [number, number];
type Segment = [Point, Point];
type LetterData = { letter: string; segments: Segment[] };

// 29 кириллических букв (В пропущена — без дуг её не сделать честно).
// Все буквы вписаны в квадрат ~0.15..0.9, чтобы не прилипать к краям.
// Н — русская (две вертикали + горизонталь). Р — с замкнутой верхней чашей.
// Порядок: А, Б, Г, Е, Ё, Ж, Й, К, Л, М, Н, О, П, Р, С, Т, У, Ф, Х, Ц, Ч, Ш, Щ, Ъ, Ы, Ь, Э, Ю, Я
const LETTERS: LetterData[] = [
  {
    letter: 'А',
    segments: [
      [
        [0.5, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.5, 0.1],
        [0.85, 0.9],
      ],
      [
        [0.3, 0.6],
        [0.7, 0.6],
      ],
    ],
  },
  {
    // Б: вертикаль + шляпка сверху + НИЖНЯЯ чаша (правая стенка чаши —
    // нижняя половина: 0.5 → 0.9, иначе чаша не замыкается)
    letter: 'Б',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.1],
        [0.75, 0.1],
      ],
      [
        [0.75, 0.5],
        [0.75, 0.9],
      ],
      [
        [0.2, 0.5],
        [0.75, 0.5],
      ],
      [
        [0.2, 0.9],
        [0.75, 0.9],
      ],
    ],
  },
  {
    // Г: вертикаль + горизонталь сверху
    letter: 'Г',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.1],
        [0.85, 0.1],
      ],
    ],
  },
  {
    letter: 'Е',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.1],
        [0.85, 0.1],
      ],
      [
        [0.2, 0.5],
        [0.7, 0.5],
      ],
      [
        [0.2, 0.9],
        [0.85, 0.9],
      ],
    ],
  },
  {
    // Ё: Е + две точки сверху (6 сегментов)
    letter: 'Ё',
    segments: [
      [
        [0.2, 0.2],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.2],
        [0.85, 0.2],
      ],
      [
        [0.2, 0.55],
        [0.7, 0.55],
      ],
      [
        [0.2, 0.9],
        [0.85, 0.9],
      ],
      [
        [0.35, 0.05],
        [0.45, 0.05],
      ],
      [
        [0.6, 0.05],
        [0.7, 0.05],
      ],
    ],
  },
  {
    // Ж упрощённая: центральная вертикаль + 4 прямых «крыла» к её середине.
    // (Вариант «3 вертикали + перекладины» рисуется как решётка — не Ж.)
    letter: 'Ж',
    segments: [
      [
        [0.5, 0.1],
        [0.5, 0.9],
      ],
      [
        [0.15, 0.1],
        [0.5, 0.5],
      ],
      [
        [0.15, 0.9],
        [0.5, 0.5],
      ],
      [
        [0.85, 0.1],
        [0.5, 0.5],
      ],
      [
        [0.85, 0.9],
        [0.5, 0.5],
      ],
    ],
  },
  {
    // Й: Н + кратка сверху (5 сегментов)
    letter: 'Й',
    segments: [
      [
        [0.2, 0.25],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.25],
        [0.8, 0.9],
      ],
      [
        [0.8, 0.25],
        [0.8, 0.9],
      ],
      [
        [0.35, 0.05],
        [0.5, 0.12],
      ],
      [
        [0.5, 0.12],
        [0.65, 0.05],
      ],
    ],
  },
  {
    // К: вертикаль + две диагонали, расходящиеся от середины вертикали
    letter: 'К',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.5],
        [0.8, 0.1],
      ],
      [
        [0.2, 0.5],
        [0.8, 0.9],
      ],
    ],
  },
  {
    letter: 'Л',
    segments: [
      [
        [0.15, 0.9],
        [0.5, 0.1],
      ],
      [
        [0.5, 0.1],
        [0.85, 0.9],
      ],
    ],
  },
  {
    letter: 'М',
    segments: [
      [
        [0.15, 0.9],
        [0.15, 0.1],
      ],
      [
        [0.15, 0.1],
        [0.5, 0.55],
      ],
      [
        [0.5, 0.55],
        [0.85, 0.1],
      ],
      [
        [0.85, 0.1],
        [0.85, 0.9],
      ],
    ],
  },
  {
    // Н — РУССКАЯ: две вертикали + горизонталь посередине (не латинская H)
    letter: 'Н',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [
        [0.8, 0.1],
        [0.8, 0.9],
      ],
    ],
  },
  {
    // О упрощённая — квадрат со срезанными «полями» углами (0.25..0.75 / 0.15..0.85)
    letter: 'О',
    segments: [
      [
        [0.25, 0.15],
        [0.75, 0.15],
      ],
      [
        [0.75, 0.15],
        [0.75, 0.85],
      ],
      [
        [0.75, 0.85],
        [0.25, 0.85],
      ],
      [
        [0.25, 0.85],
        [0.25, 0.15],
      ],
    ],
  },
  {
    letter: 'П',
    segments: [
      [
        [0.2, 0.9],
        [0.2, 0.1],
      ],
      [
        [0.2, 0.1],
        [0.8, 0.1],
      ],
      [
        [0.8, 0.1],
        [0.8, 0.9],
      ],
    ],
  },
  {
    // Р — русская: вертикаль + верхняя горизонталь + правый стояк
    // (верхняя половина) + средняя горизонталь — чаша замкнута
    letter: 'Р',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.1],
        [0.75, 0.1],
      ],
      [
        [0.75, 0.1],
        [0.75, 0.5],
      ],
      [
        [0.2, 0.5],
        [0.75, 0.5],
      ],
    ],
  },
  {
    // С упрощённая: верх, левая вертикаль, низ
    letter: 'С',
    segments: [
      [
        [0.8, 0.1],
        [0.2, 0.1],
      ],
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.9],
        [0.8, 0.9],
      ],
    ],
  },
  {
    letter: 'Т',
    segments: [
      [
        [0.1, 0.1],
        [0.9, 0.1],
      ],
      [
        [0.5, 0.1],
        [0.5, 0.9],
      ],
    ],
  },
  {
    // У: две диагонали сходятся ниже центра (0.55) + вертикальный хвост
    letter: 'У',
    segments: [
      [
        [0.2, 0.1],
        [0.5, 0.55],
      ],
      [
        [0.8, 0.1],
        [0.5, 0.55],
      ],
      [
        [0.5, 0.55],
        [0.5, 0.9],
      ],
    ],
  },
  {
    // Ф: вертикаль по центру + квадрат вокруг (5 сегментов)
    letter: 'Ф',
    segments: [
      [
        [0.5, 0.1],
        [0.5, 0.9],
      ],
      [
        [0.25, 0.3],
        [0.75, 0.3],
      ],
      [
        [0.75, 0.3],
        [0.75, 0.7],
      ],
      [
        [0.75, 0.7],
        [0.25, 0.7],
      ],
      [
        [0.25, 0.7],
        [0.25, 0.3],
      ],
    ],
  },
  {
    letter: 'Х',
    segments: [
      [
        [0.2, 0.1],
        [0.8, 0.9],
      ],
      [
        [0.8, 0.1],
        [0.2, 0.9],
      ],
    ],
  },
  {
    // Ц: П + хвост снизу-справа (4 сегмента)
    letter: 'Ц',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.1],
        [0.7, 0.1],
      ],
      [
        [0.7, 0.1],
        [0.7, 0.9],
      ],
      [
        [0.7, 0.9],
        [0.85, 0.95],
      ],
    ],
  },
  {
    // Ч: вертикаль + крючок (3 сегмента)
    letter: 'Ч',
    segments: [
      [
        [0.2, 0.1],
        [0.2, 0.5],
      ],
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [
        [0.8, 0.5],
        [0.8, 0.9],
      ],
    ],
  },
  {
    // Ш: три вертикали + низ (4 сегмента)
    letter: 'Ш',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.5, 0.1],
        [0.5, 0.9],
      ],
      [
        [0.85, 0.1],
        [0.85, 0.9],
      ],
      [
        [0.15, 0.9],
        [0.85, 0.9],
      ],
    ],
  },
  {
    // Щ: Ш + хвост снизу-справа (5 сегментов)
    letter: 'Щ',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.45, 0.1],
        [0.45, 0.9],
      ],
      [
        [0.75, 0.1],
        [0.75, 0.9],
      ],
      [
        [0.15, 0.9],
        [0.75, 0.9],
      ],
      [
        [0.75, 0.9],
        [0.9, 0.95],
      ],
    ],
  },
  {
    // Ъ: перекладина + Ь (6 сегментов)
    letter: 'Ъ',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.3],
      ],
      [
        [0.15, 0.1],
        [0.4, 0.1],
      ],
      [
        [0.4, 0.1],
        [0.4, 0.9],
      ],
      [
        [0.4, 0.5],
        [0.8, 0.5],
      ],
      [
        [0.8, 0.5],
        [0.8, 0.9],
      ],
      [
        [0.4, 0.9],
        [0.8, 0.9],
      ],
    ],
  },
  {
    // Ы: Ь + вертикаль справа (5 сегментов)
    letter: 'Ы',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.15, 0.5],
        [0.4, 0.5],
      ],
      [
        [0.4, 0.5],
        [0.4, 0.9],
      ],
      [
        [0.15, 0.9],
        [0.4, 0.9],
      ],
      [
        [0.75, 0.1],
        [0.75, 0.9],
      ],
    ],
  },
  {
    // Ь: вертикаль + чаша (4 сегмента)
    letter: 'Ь',
    segments: [
      [
        [0.3, 0.1],
        [0.3, 0.9],
      ],
      [
        [0.3, 0.5],
        [0.75, 0.5],
      ],
      [
        [0.75, 0.5],
        [0.75, 0.9],
      ],
      [
        [0.3, 0.9],
        [0.75, 0.9],
      ],
    ],
  },
  {
    // Э: С зеркальная + язычок (4 сегмента)
    letter: 'Э',
    segments: [
      [
        [0.8, 0.1],
        [0.2, 0.1],
      ],
      [
        [0.2, 0.1],
        [0.2, 0.9],
      ],
      [
        [0.2, 0.9],
        [0.8, 0.9],
      ],
      [
        [0.45, 0.5],
        [0.8, 0.5],
      ],
    ],
  },
  {
    // Ю: вертикаль + квадрат сбоку (6 сегментов)
    letter: 'Ю',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.15, 0.5],
        [0.4, 0.5],
      ],
      [
        [0.4, 0.25],
        [0.8, 0.25],
      ],
      [
        [0.8, 0.25],
        [0.8, 0.75],
      ],
      [
        [0.8, 0.75],
        [0.4, 0.75],
      ],
      [
        [0.4, 0.75],
        [0.4, 0.25],
      ],
    ],
  },
  {
    // Я: перевёрнутая R (5 сегментов)
    letter: 'Я',
    segments: [
      [
        [0.8, 0.1],
        [0.8, 0.9],
      ],
      [
        [0.2, 0.1],
        [0.8, 0.1],
      ],
      [
        [0.2, 0.1],
        [0.2, 0.5],
      ],
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [
        [0.2, 0.5],
        [0.8, 0.9],
      ],
    ],
  },
];

// ─── Штрихи ──────────────────────────────────────────────
// Один штрих = один непрерывный жест пальца.
// points — нормализованные координаты 0..1 (переживают смену размера окна)
// width — толщина в пикселях на момент рисования.
type Stroke = {
  points: number[][];
  color: string;
  width: number;
};

// 3 размера кисти (доля от boardSize): маленькая / средняя / большая
const BRUSH_FACTORS = [0.02, 0.04, 0.08];

// Массив точек → SVG path строка «M x0 y0 L x1 y1 …».
// Одиночная точка (короткий тап) растягивается на 0.5px, чтобы
// strokeLinecap="round" гарантированно нарисовал «каплю» во всех браузерах.
function strokePath(points: number[][], size: number): string {
  if (points.length === 0) return '';
  let d = '';
  points.forEach((pt, i) => {
    const x = pt[0] * size;
    const y = pt[1] * size;
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  });
  if (points.length === 1) {
    const x = points[0][0] * size;
    const y = points[0][1] * size;
    d += ` L ${x + 0.5} ${y}`;
  }
  return d;
}

// ─── Удержание штриха «на букве» ─────────────────────────
// Расстояние от точки до ОТРЕЗКА (не прямой) — в нормализованных координатах.
function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// Точка считается «на букве», если она не дальше threshold от осевой
// линии хотя бы одного сегмента-трафарета. Board — квадрат, поэтому
// нормализованные координаты изотропны и одного числового порога достаточно.
function isPointOnLetter(
  nx: number,
  ny: number,
  segments: Segment[],
  threshold: number,
): boolean {
  for (const [a, b] of segments) {
    if (distToSegment(nx, ny, a[0], a[1], b[0], b[1]) <= threshold) return true;
  }
  return false;
}

// ─── Экран ───────────────────────────────────────────────
export default function TraceLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();

  const [letterIndex, setLetterIndex] = useState(() =>
    Math.floor(Math.random() * LETTERS.length)
  );
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalTraced, setTotalTraced] = useState(0);

  // Рисовалка
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  const [selectedColor, setSelectedColor] = useState(DRAW_PALETTE[0].color);
  const [brushIdx, setBrushIdx] = useState<0 | 1 | 2>(1); // средняя по умолчанию
  const [done, setDone] = useState(false); // показан баннер успеха

  const currentLetter = LETTERS[letterIndex];

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);

  const panelW = r.isSmall ? r.s(70) : r.isTablet ? r.s(140) : r.s(110);

  const swatchSize = r.s(r.isSmall ? 34 : 40);
  const availW = r.width - panelW * 2 - paddingH * 2 - r.s(16);
  // Низ: ряд палитры (1.5 × свотч из-за paddingVertical) + ряд кистей + отступы
  const reserve = swatchSize * 2.5 + r.s(30);
  const availH = r.height - topBarH - reserve;

  const boardSize = Math.max(140, Math.floor(Math.min(availW, availH)));

  // Внутренний отступ холста: буквы и штрихи живут в квадрате innerSize,
  // сдвинутом на boardPadding — толстые штрихи трафарета не прилипают к краям
  const boardPadding = Math.round(boardSize * 0.08);
  const innerSize = boardSize - boardPadding * 2;

  // Трафарет: ОЧЕНЬ широкие серые линии — по ним легко «ехать» кистью
  const templateWidth = Math.max(20, Math.round(boardSize * 0.22));
  const brushWidth = Math.max(4, Math.round(boardSize * BRUSH_FACTORS[brushIdx]));

  // Допустимое расстояние точки штриха до осевой линии буквы (в норм.
  // координатах): половина трафарета + запас 0.02 − половина кисти, чтобы
  // КРАЙ цветной линии не выползал за серую дорожку. Минимум 0.02 — на случай
  // очень толстой кисти (иначе рисовать стало бы невозможно).
  const clampRadius = Math.max(
    0.02,
    templateWidth / 2 / innerSize + 0.02 - brushWidth / 2 / innerSize,
  );

  // Refs для PanResponder (responder создаётся один раз, читает актуальное)
  const boardPadRef = useRef(boardPadding);
  boardPadRef.current = boardPadding;
  const innerRef = useRef(innerSize);
  innerRef.current = innerSize;
  const letterRef = useRef<Segment[]>(currentLetter.segments);
  letterRef.current = currentLetter.segments;
  const clampRef = useRef(clampRadius);
  clampRef.current = clampRadius;
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const brushWidthRef = useRef(brushWidth);
  brushWidthRef.current = brushWidth;
  const doneRef = useRef(done);
  doneRef.current = done;
  const pendingStrokeRef = useRef<Stroke | null>(null);

  // Reanimated: пружинное появление баннера (scale 0 → ~1.1 → 1 за счёт
  // недодемпфированной пружины)
  const bannerSV = useSharedValue(0);
  const bannerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bannerSV.value }],
    opacity: Math.min(1, bannerSV.value * 1.2),
  }));

  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalTraced(b.traceLetters ?? 0));

      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        Speech.stop();
      };
    }, []),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  // Отмена анимации баннера при размонтировании
  useEffect(
    () => () => {
      cancelAnimation(bannerSV);
    },
    [bannerSV],
  );

  // Озвучка задания при старте / смене буквы
  useEffect(() => {
    schedule(() => {
      Speech.stop();
      Speech.speak(`Обведи букву ${currentLetter.letter.toLowerCase()}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, 300);
  }, [letterIndex, currentLetter.letter, schedule]);

  // Смена буквы: холст чистый, трафарет новый, баннер убран
  useEffect(() => {
    setStrokes([]);
    setLiveStroke(null);
    pendingStrokeRef.current = null;
    setDone(false);
    bannerSV.value = 0;
  }, [letterIndex, bannerSV]);

  // ─── Рисование (PanResponder как в Paint) ──────────────
  const commitStroke = useCallback(() => {
    const stroke = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (stroke && stroke.points.length > 0) {
      setStrokes((prev) => [...prev, stroke]);
    }
    setLiveStroke(null);
  }, []);

  const drawResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !doneRef.current,
        onMoveShouldSetPanResponder: () => !doneRef.current,
        onPanResponderGrant: (evt) => {
          if (doneRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const pad = boardPadRef.current;
          const inner = innerRef.current || 1;
          // Компенсация внутреннего отступа: нормализуем в систему 0..1 холста
          const nx = (locationX - pad) / inner;
          const ny = (locationY - pad) / inner;
          // Точка за пределами внутреннего квадрата — штрих не начинаем
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          // И начинаем штрих ТОЛЬКО на букве (задача 3, подход B):
          // тап по пустому месту не рисует
          if (!isPointOnLetter(nx, ny, letterRef.current, clampRef.current)) return;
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
          if (!stroke || doneRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const pad = boardPadRef.current;
          const inner = innerRef.current || 1;
          const nx = (locationX - pad) / inner;
          const ny = (locationY - pad) / inner;
          // За границей внутреннего холста — точку не добавляем, но штрих
          // не рвём: вернётся на букву — продолжится (стена, а не ластик)
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          // Ограничение «внутри буквы» активное всего штриха: точка дальше
          // clampRadius от осевой линии трафарета — игнорируем
          if (!isPointOnLetter(nx, ny, letterRef.current, clampRef.current)) return;
          // Не дублировать точку, если палец почти не сдвинулся
          // (< 0.005 ≈ 1.5px на inner 300px).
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

  // ─── Кнопки ────────────────────────────────────────────
  const handleUndo = useCallback(() => {
    if (done) return;
    playSfx('click');
    if (strokes.length === 0) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes((prev) => prev.slice(0, -1));
  }, [done, strokes.length, haptic]);

  const handleClear = useCallback(() => {
    if (done) return;
    playSfx('click');
    if (strokes.length === 0) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes([]);
    setLiveStroke(null);
    pendingStrokeRef.current = null;
  }, [done, strokes.length, haptic]);

  const handleSkip = useCallback(() => {
    playSfx('click');
    haptic(Haptics.ImpactFeedbackStyle.Light);
    Speech.stop();
    setLetterIndex((i) => (i + 1) % LETTERS.length);
  }, [haptic]);

  // «Готово» — награда за старание: +1 ⭐, баннер, затем следующая буква
  const handleDone = useCallback(() => {
    if (done) return; // баннер уже показан, авто-переход запланирован
    if (strokes.length === 0) {
      Speech.stop();
      Speech.speak('Сначала обведи букву!', { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
      return;
    }

    setDone(true);
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    if (reduceMotion) bannerSV.value = 1;
    else bannerSV.value = withSpring(1, { damping: 6, stiffness: 120, mass: 0.9 });

    schedule(() => {
      Speech.stop();
      Speech.speak('Молодец! Красивый рисунок!', { language: 'ru-RU', pitch: 1.3, rate: 1.0 });
    }, 200);

    (async () => {
      const total = await addStars(1);
      setStars(total);
      const next = await incrementBestScore('traceLetters', 1);
      setTotalTraced(next);
      setSessionCount((s) => s + 1);
    })();

    // 2.5 с баннер → следующая буква (её effect очистит холст)
    schedule(() => {
      setLetterIndex((i) => (i + 1) % LETTERS.length);
    }, 2500);
  }, [done, strokes.length, reduceMotion, bannerSV, schedule]);

  // ─── SVG: трафарет буквы (постоянный, под штрихами) ────
  const templatePaths = useMemo(() => {
    return currentLetter.segments.map((seg, segIdx) => {
      const d = `M ${seg[0][0] * innerSize} ${seg[0][1] * innerSize} L ${seg[1][0] * innerSize} ${seg[1][1] * innerSize}`;
      return (
        <Path
          key={`tpl-${segIdx}`}
          d={d}
          stroke={APP_THEME.surfaceMuted}
          strokeWidth={templateWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [currentLetter, innerSize, templateWidth]);

  // ─── SVG: штрихи ребёнка + живой штрих поверх трафарета ─
  // Толщина кисти в px задана от boardSize, координаты — от innerSize
  const strokesNodes = useMemo(() => {
    const all = liveStroke ? [...strokes, liveStroke] : strokes;
    return all.map((st, i) => (
      <Path
        key={i}
        d={strokePath(st.points, innerSize)}
        stroke={st.color}
        strokeWidth={st.width}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ));
  }, [strokes, liveStroke, innerSize]);

  const isEmpty = strokes.length === 0;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: без текстовых подписей — только эмодзи + число */}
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

        {/* Основная зона: буквы | холст + палитра | инструменты */}
        <View style={[styles.mainArea, { paddingHorizontal: paddingH }]}>
          {/* ЛЕВАЯ ПАНЕЛЬ — быстрый выбор букв */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: r.s(r.isSmall ? 9 : 12) }]}>Буквы</Text>
            <View style={[styles.lettersGrid, { width: panelW }]}>
              {LETTERS.map((item, i) => {
                const isCurrent = i === letterIndex;
                return (
                  <TouchableOpacity
                    key={item.letter}
                    onPress={() => {
                      playSfx('click');
                      setLetterIndex(i);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Буква ${item.letter}`}
                    style={[
                      styles.miniLetter,
                      {
                        width: r.s(r.isSmall ? 24 : r.isTablet ? 44 : 34),
                        height: r.s(r.isSmall ? 24 : r.isTablet ? 44 : 34),
                        borderRadius: r.s(8),
                        margin: r.s(r.isSmall ? 1.5 : 2),
                      },
                      isCurrent && styles.miniLetterCurrent,
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.miniLetterText,
                        {
                          fontSize: r.s(r.isSmall ? 12 : r.isTablet ? 22 : 17),
                          color: isCurrent ? APP_THEME.surface : APP_THEME.textPrimary,
                        },
                      ]}
                    >
                      {item.letter}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ЦЕНТР — холст, палитра, кисти */}
          <View style={styles.boardArea}>
            {/* Холст: под штрихами — серая буква-трафарет */}
            <View
              {...drawResponder.panHandlers}
              accessibilityRole="image"
              accessibilityLabel={`Холст с буквой ${currentLetter.letter}. Води пальцем по серым линиям буквы, чтобы обвести её`}
              style={[
                styles.board,
                { width: boardSize, height: boardSize, borderRadius: r.s(20) },
              ]}
            >
              <Svg width={boardSize} height={boardSize}>
                {/* Всё содержимое — во внутренней системе координат
                    innerSize, сдвинутой на boardPadding от краёв холста */}
                <G transform={`translate(${boardPadding}, ${boardPadding})`}>
                  {templatePaths}
                  {strokesNodes}
                </G>
              </Svg>
            </View>

            {/* Палитра — 12 цветов, горизонтальный скролл.
                Явная высота + paddingVertical: иначе увеличенный активный
                кружок (scale) обрезается сверху/снизу переполнением ScrollView */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ width: availW, height: swatchSize * 1.5, marginTop: r.s(8) }}
              contentContainerStyle={{
                alignItems: 'center',
                gap: r.s(8),
                paddingHorizontal: r.s(4),
                paddingVertical: swatchSize * 0.25,
              }}
            >
              {DRAW_PALETTE.map((c) => {
                const isActive = selectedColor === c.color;
                return (
                  <TouchableOpacity
                    key={c.label}
                    onPress={() => {
                      playSfx('click');
                      setSelectedColor(c.color);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Цвет: ${c.label}`}
                    accessibilityState={{ selected: isActive }}
                    hitSlop={6}
                    style={[
                      styles.swatch,
                      {
                        width: swatchSize,
                        height: swatchSize,
                        borderRadius: swatchSize / 2,
                        backgroundColor: c.color,
                      },
                      isActive && styles.swatchActive,
                    ]}
                  />
                );
              })}
            </ScrollView>

            {/* Кисти — 3 размера (круг меньше/средне/большой) */}
            <View style={{ flexDirection: 'row', gap: r.s(8), marginTop: r.s(6) }}>
              {[0.28, 0.5, 0.78].map((ratio, i) => {
                const isActive = brushIdx === i;
                const dot = Math.max(6, Math.round(swatchSize * ratio));
                return (
                  <TouchableOpacity
                    key={`brush-${i}`}
                    onPress={() => {
                      playSfx('click');
                      setBrushIdx(i as 0 | 1 | 2);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Кисть ${['тонкая', 'средняя', 'толстая'][i]}`}
                    accessibilityState={{ selected: isActive }}
                    hitSlop={6}
                    style={[
                      styles.brushBtn,
                      {
                        width: swatchSize,
                        height: swatchSize,
                        borderRadius: swatchSize / 2,
                      },
                      isActive && styles.swatchActive,
                    ]}
                  >
                    <View
                      style={{
                        width: dot,
                        height: dot,
                        borderRadius: dot / 2,
                        backgroundColor: selectedColor,
                      }}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ПРАВАЯ ПАНЕЛЬ — буква и инструменты */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: r.s(r.isSmall ? 9 : 12) }]}>Буква</Text>

            <View
              style={[
                styles.letterCircle,
                {
                  width: r.s(r.isSmall ? 50 : r.isTablet ? 110 : 82),
                  height: r.s(r.isSmall ? 50 : r.isTablet ? 110 : 82),
                  borderRadius: r.s(r.isSmall ? 25 : r.isTablet ? 55 : 41),
                  borderWidth: r.isSmall ? 3 : 4,
                  marginBottom: r.s(8),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 22 : r.isTablet ? 56 : 40),
                  fontWeight: 'bold',
                  color: APP_THEME.accentBlue,
                  lineHeight: r.s(r.isSmall ? 26 : r.isTablet ? 60 : 44),
                }}
              >
                {currentLetter.letter}
              </Text>
            </View>

            {/* Готово — забрать ⭐ */}
            <TouchableOpacity
              onPress={handleDone}
              accessibilityRole="button"
              accessibilityLabel="Готово, закончить рисунок"
              activeOpacity={0.8}
              style={[
                styles.doneButton,
                {
                  width: panelW - r.s(16),
                  height: r.s(r.isSmall ? 34 : r.isTablet ? 56 : 44),
                  borderRadius: r.s(12),
                  opacity: isEmpty ? 0.5 : 1,
                },
              ]}
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 12 : 16) }}>⭐</Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 9 : 11),
                  fontWeight: 'bold',
                  color: APP_THEME.surface,
                }}
              >
                Готово
              </Text>
            </TouchableOpacity>

            {/* Отменить / Очистить — ряд иконок */}
            <View style={{ flexDirection: 'row', gap: r.s(6), marginTop: r.s(6) }}>
              <TouchableOpacity
                onPress={handleUndo}
                accessibilityRole="button"
                accessibilityLabel="Отменить последний штрих"
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: swatchSize,
                    height: swatchSize,
                    borderRadius: r.s(12),
                    opacity: isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 22) }}>↩️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClear}
                accessibilityRole="button"
                accessibilityLabel="Очистить холст"
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: swatchSize,
                    height: swatchSize,
                    borderRadius: r.s(12),
                    opacity: isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 22) }}>🗑️</Text>
              </TouchableOpacity>
            </View>

            {/* Пропустить букву */}
            <TouchableOpacity
              onPress={handleSkip}
              accessibilityRole="button"
              accessibilityLabel="Пропустить букву"
              activeOpacity={0.8}
              style={[
                styles.skipButton,
                {
                  width: panelW - r.s(16),
                  height: r.s(r.isSmall ? 34 : r.isTablet ? 56 : 44),
                  borderRadius: r.s(12),
                  marginTop: r.s(6),
                },
              ]}
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 12 : 16) }}>⏭️</Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 9 : 11),
                  fontWeight: 'bold',
                  color: APP_THEME.surface,
                }}
              >
                Пропустить
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Баннер успеха (Reanimated с пружинным перелётом ~1.1 → 1) */}
        {done && (
          <View style={styles.bannerOverlay}>
            <Animated.View
              style={[
                styles.bannerCard,
                {
                  paddingHorizontal: r.s(r.isSmall ? 24 : r.isTablet ? 50 : 40),
                  paddingVertical: r.s(r.isSmall ? 14 : r.isTablet ? 30 : 24),
                  borderRadius: r.s(r.isSmall ? 18 : 26),
                  minWidth: r.s(r.isSmall ? 180 : r.isTablet ? 320 : 220),
                },
                bannerStyle,
              ]}
            >
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 60 : r.isTablet ? 140 : 96),
                  lineHeight: r.s(r.isSmall ? 66 : r.isTablet ? 146 : 102),
                }}
              >
                {currentLetter.letter}
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 16 : r.isTablet ? 30 : 22),
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  marginTop: r.s(4),
                }}
              >
                Молодец!
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 14 : r.isTablet ? 26 : 20),
                  fontWeight: 'bold',
                  color: APP_THEME.accentGold,
                  marginTop: r.s(2),
                }}
              >
                +1 ⭐
              </Text>
            </Animated.View>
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

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sidePanel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginBottom: 6,
  },

  lettersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniLetter: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  miniLetterCurrent: {
    backgroundColor: APP_THEME.accentBlue,
    transform: [{ scale: 1.15 }],
  },
  miniLetterText: {
    fontWeight: 'bold',
  },

  boardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  board: {
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowMd,
    position: 'relative',
    overflow: 'hidden',
  },

  swatch: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
  swatchActive: {
    borderColor: APP_THEME.textDark,
    // 1.10 вместо 1.15 — меньше вылезает за границы ряда палитры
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

  letterCircle: {
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },

  doneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  skipButton: {
    backgroundColor: APP_THEME.accentRed,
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

  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  bannerCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGreen,
    ...SIZES.shadowXl,
  },
});
