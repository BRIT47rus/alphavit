import * as Speech from 'expo-speech';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Animated,
  PanResponder,
} from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Данные букв ────────────────────────────────────────
type LetterSegment = number[][];
type LetterData = LetterSegment[];

const LETTERS: { letter: string; segments: LetterData }[] = [
  {
    letter: 'А',
    segments: [
      [
        [0.15, 0.9],
        [0.5, 0.1],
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
    letter: 'П',
    segments: [
      [
        [0.15, 0.9],
        [0.15, 0.1],
      ],
      [
        [0.15, 0.1],
        [0.85, 0.1],
      ],
      [
        [0.85, 0.1],
        [0.85, 0.9],
      ],
    ],
  },
  {
    letter: 'Т',
    segments: [
      [
        [0.15, 0.1],
        [0.85, 0.1],
      ],
      [
        [0.5, 0.1],
        [0.5, 0.9],
      ],
    ],
  },
  {
    letter: 'И',
    segments: [
      [
        [0.15, 0.9],
        [0.15, 0.1],
      ],
      [
        [0.15, 0.1],
        [0.85, 0.9],
      ],
      [
        [0.85, 0.9],
        [0.85, 0.1],
      ],
    ],
  },
  {
    letter: 'Н',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.15, 0.5],
        [0.85, 0.5],
      ],
      [
        [0.85, 0.1],
        [0.85, 0.9],
      ],
    ],
  },
  {
    letter: 'Х',
    segments: [
      [
        [0.15, 0.1],
        [0.85, 0.9],
      ],
      [
        [0.85, 0.1],
        [0.15, 0.9],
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
    letter: 'Г',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.15, 0.1],
        [0.85, 0.1],
      ],
    ],
  },
  {
    letter: 'Е',
    segments: [
      [
        [0.15, 0.1],
        [0.15, 0.9],
      ],
      [
        [0.15, 0.1],
        [0.85, 0.1],
      ],
      [
        [0.15, 0.5],
        [0.7, 0.5],
      ],
      [
        [0.15, 0.9],
        [0.85, 0.9],
      ],
    ],
  },
];

function subdivideSegment(from: number[], to: number[], steps: number): number[][] {
  const points: number[][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
  }
  return points;
}

function buildWaypoints(letter: LetterData): number[][] {
  const points: number[][] = [];
  letter.forEach((seg) => {
    for (let i = 0; i < seg.length - 1; i++) {
      const sub = subdivideSegment(seg[i], seg[i + 1], 8);
      if (points.length > 0) sub.shift();
      points.push(...sub);
    }
  });
  return points;
}

// ─── Рисовалка: типы и палитра ─────────────────────────
type Mode = 'trace' | 'draw';
type Stroke = { points: number[][]; color: string; width: number };

const DRAW_COLORS: { color: string; label: string }[] = [
  { color: APP_THEME.accentBlue, label: 'Синий' },
  { color: APP_THEME.accentGreen, label: 'Зелёный' },
  { color: APP_THEME.accentRed, label: 'Красный' },
  { color: APP_THEME.accentOrange, label: 'Оранжевый' },
  { color: APP_THEME.accentYellow, label: 'Жёлтый' },
  { color: APP_THEME.accentPurple, label: 'Фиолетовый' },
  { color: APP_THEME.accentRose, label: 'Розовый' },
  { color: APP_THEME.textDark, label: 'Чёрный' },
];

const BRUSH_SIZES = [0.55, 1, 1.7]; // множители базовой толщины кисти

function strokePath(points: number[][], size: number): string {
  if (points.length === 0) return '';
  let d = '';
  points.forEach((pt, i) => {
    const x = pt[0] * size;
    const y = pt[1] * size;
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  });
  return d;
}

// ─── Галерея рисунков ────────────────────────────────────
type SavedDrawing = {
  id: number;
  letterIndex: number;
  strokes: { points: number[][]; color: string; widthRel: number }[];
};

const DRAWINGS_KEY = '@alphabet_drawings';
const DRAWINGS_MAX = 12;

async function saveJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

async function loadDrawings(): Promise<SavedDrawing[]> {
  try {
    const raw = await AsyncStorage.getItem(DRAWINGS_KEY);
    return raw ? (JSON.parse(raw) as SavedDrawing[]) : [];
  } catch {
    return [];
  }
}

export default function TraceLetterScreen() {
  const r = useResponsive();

  const [mode, setMode] = useState<Mode>('trace');
  const [letterIndex, setLetterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalTraced, setTotalTraced] = useState(0);

  // Рисовалка
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  const [colorIdx, setColorIdx] = useState(0);
  const [brushIdx, setBrushIdx] = useState(1);
  const [eraserOn, setEraserOn] = useState(false);
  const [erasePos, setErasePos] = useState<{ x: number; y: number } | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [savedDrawings, setSavedDrawings] = useState<SavedDrawing[]>([]);

  const currentLetter = LETTERS[letterIndex];

  const waypoints = useMemo(() => buildWaypoints(currentLetter.segments), [currentLetter]);
  const totalPoints = waypoints.length;

  const progressRef = useRef(0);
  progressRef.current = progress;
  const waypointsRef = useRef(waypoints);
  waypointsRef.current = waypoints;
  const doneRef = useRef(false);
  doneRef.current = done;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const currentPointPulse = useRef(new Animated.Value(1)).current;
  const bannerScale = useRef(new Animated.Value(0)).current;

  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 34 : 40);

  const panelW = r.isSmall ? r.s(70) : r.isTablet ? r.s(140) : r.s(110);

  const availW = r.width - panelW * 2 - paddingH * 2 - r.s(16);
  const toolbarH = r.isSmall ? r.s(104) : r.isTablet ? r.s(56) : r.s(108);
  const reserve = r.s(30) + (mode === 'draw' ? toolbarH : 0);
  const availH = r.height - topBarH - hintH - reserve;

  const boardSize = Math.max(140, Math.floor(Math.min(availW, availH)));

  const hitRadius = Math.max(18, Math.floor(boardSize * 0.1));

  const strokeWidth = r.isSmall ? 10 : r.isTablet ? 26 : 18;
  const progressStrokeWidth = strokeWidth - 2;
  const dotRadius = r.isSmall ? 4 : r.isTablet ? 10 : 7;
  const pulseSize = r.isSmall ? 30 : r.isTablet ? 60 : 44;

  const miniLetterSize = r.s(r.isSmall ? 24 : r.isTablet ? 44 : 34);
  const miniLetterFont = r.s(r.isSmall ? 12 : r.isTablet ? 22 : 17);
  const miniLetterGap = r.s(r.isSmall ? 3 : 4);

  const panelTitleSize = r.s(r.isSmall ? 9 : 12);
  const scoreCircleSize = r.s(r.isSmall ? 50 : r.isTablet ? 110 : 82);
  const letterValueSize = r.s(r.isSmall ? 22 : r.isTablet ? 56 : 40);
  const skipBtnH = r.s(r.isSmall ? 34 : r.isTablet ? 56 : 44);
  const skipBtnFont = r.s(r.isSmall ? 9 : 11);
  const skipIconSize = r.s(r.isSmall ? 16 : 22);

  const progressBarH = r.s(r.isSmall ? 6 : 10);
  const progressTextSize = r.s(r.isSmall ? 10 : 12);

  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 15);

  const bannerLetterSize = r.s(r.isSmall ? 60 : r.isTablet ? 140 : 96);
  const bannerTextSize = r.s(r.isSmall ? 16 : r.isTablet ? 30 : 22);
  const bannerStarsSize = r.s(r.isSmall ? 14 : r.isTablet ? 26 : 20);
  const bannerPadding = r.s(r.isSmall ? 24 : r.isTablet ? 50 : 40);
  const bannerRadius = r.s(r.isSmall ? 18 : 26);
  const bannerMinW = r.s(r.isSmall ? 180 : r.isTablet ? 320 : 220);

  // Кисти и свотчи
  const baseBrush = r.isSmall ? 7 : r.isTablet ? 16 : 11;
  const brushWidth = baseBrush * BRUSH_SIZES[brushIdx];
  const swatchSize = r.s(r.isSmall ? 26 : r.isTablet ? 44 : 34);
  const toolBtnSize = r.s(r.isSmall ? 34 : r.isTablet ? 48 : 40);

  const colorRef = useRef(DRAW_COLORS[colorIdx].color);
  colorRef.current = DRAW_COLORS[colorIdx].color;
  const brushWidthRef = useRef(brushWidth);
  brushWidthRef.current = brushWidth;
  const boardSizeRef = useRef(boardSize);
  boardSizeRef.current = boardSize;
  const drawingRef = useRef(false);
  const eraserRef = useRef(eraserOn);
  eraserRef.current = eraserOn;
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  const eraseRadiusPx = baseBrush * 1.8;

  // Стереть штрихи под курсором (нормализованные координаты 0..1)
  const eraseAt = useCallback(
    (nx: number, ny: number) => {
      const bs = boardSizeRef.current || 1;
      const rNorm = eraseRadiusPx / bs;
      const cur = strokesRef.current;
      const kept = cur.filter(
        (st) =>
          !st.points.some(
            ([px, py]) => Math.hypot(px - nx, py - ny) < rNorm + st.width / bs / 2,
          ),
      );
      if (kept.length !== cur.length) {
        strokesRef.current = kept;
        setStrokes(kept);
      }
    },
    [eraseRadiusPx],
  );

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalTraced(b.traceLetters ?? 0));
      loadDrawings().then(setSavedDrawings);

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

  // Пульс текущей точки (только обводилка)
  useEffect(() => {
    if (done || mode !== 'trace') return;
    currentPointPulse.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(currentPointPulse, {
          toValue: 1.6,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(currentPointPulse, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress, done, mode, currentPointPulse]);

  // Озвучка задания при старте / смене буквы / смене режима
  useEffect(() => {
    schedule(() => {
      Speech.stop();
      Speech.speak(
        mode === 'trace'
          ? `Обведи букву ${currentLetter.letter.toLowerCase()}`
          : `Рисуем букву ${currentLetter.letter.toLowerCase()}! Рисуй пальцем как хочешь`,
        { language: 'ru-RU', pitch: 1.1, rate: 0.9 },
      );
    }, 300);
  }, [letterIndex, currentLetter.letter, mode, schedule]);

  // Сброс прогресса обводки при смене буквы (рисунки сохраняем)
  useEffect(() => {
    setProgress(0);
    setDone(false);
    bannerScale.setValue(0);
  }, [letterIndex, bannerScale]);

  // ─── Обводилка: проверка попадания ─────────────────────
  const checkTouch = useCallback(
    (x: number, y: number) => {
      if (doneRef.current) return;
      const wp = waypointsRef.current;
      const idx = progressRef.current;
      if (idx >= wp.length) return;

      const target = wp[idx];
      const tx = target[0] * boardSize;
      const ty = target[1] * boardSize;
      const dx = x - tx;
      const dy = y - ty;
      const dist = Math.hypot(dx, dy);

      if (dist < hitRadius) {
        const next = idx + 1;
        setProgress(next);
        progressRef.current = next;

        if (idx === 0) {
          Speech.stop();
          Speech.speak(currentLetter.letter.toLowerCase(), {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.9,
          });
        }
      }
    },
    [currentLetter.letter, boardSize, hitRadius],
  );

  const traceResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !doneRef.current,
        onMoveShouldSetPanResponder: () => !doneRef.current,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          checkTouch(locationX, locationY);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          checkTouch(locationX, locationY);
        },
      }),
    [checkTouch],
  );

  const pendingStrokeRef = useRef<Stroke | null>(null);

  const commitStroke = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const stroke = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (stroke && stroke.points.length > 0) {
      setStrokes((prev) => [...prev, stroke]);
    }
    setLiveStroke(null);
  }, []);

  const endGesture = useCallback(() => {
    commitStroke();
    setErasePos(null);
  }, [commitStroke]);

  const drawResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !doneRef.current,
        onMoveShouldSetPanResponder: () => !doneRef.current,
        onPanResponderGrant: (evt) => {
          if (doneRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const bs = boardSizeRef.current || 1;
          const nx = locationX / bs;
          const ny = locationY / bs;
          drawingRef.current = true;
          if (eraserRef.current) {
            eraseAt(nx, ny);
            setErasePos({ x: nx, y: ny });
            return;
          }
          const stroke: Stroke = {
            points: [[nx, ny]],
            color: colorRef.current,
            width: brushWidthRef.current,
          };
          pendingStrokeRef.current = stroke;
          setLiveStroke(stroke);
        },
        onPanResponderMove: (evt) => {
          if (!drawingRef.current || doneRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const bs = boardSizeRef.current || 1;
          const nx = locationX / bs;
          const ny = locationY / bs;
          if (eraserRef.current) {
            eraseAt(nx, ny);
            setErasePos({ x: nx, y: ny });
            return;
          }
          const stroke = pendingStrokeRef.current;
          if (!stroke) return;
          stroke.points.push([nx, ny]);
          setLiveStroke({ ...stroke, points: [...stroke.points] });
        },
        onPanResponderRelease: () => endGesture(),
        onPanResponderTerminate: () => endGesture(),
      }),
    [commitStroke, eraseAt, endGesture],
  );

  const boardHandlers = mode === 'trace' ? traceResponder.panHandlers : drawResponder.panHandlers;

  // ─── Обводилка: завершение ─────────────────────────────
  useEffect(() => {
    if (mode !== 'trace' || done) return;
    if (progress < totalPoints) return;
    if (totalPoints === 0) return;

    setDone(true);

    playSfx('win');

    bannerScale.setValue(0);
    Animated.spring(bannerScale, {
      toValue: 1,
      friction: 4,
      tension: 100,
      useNativeDriver: true,
    }).start();

    schedule(() => {
      Speech.stop();
      Speech.speak(`Молодец! Это буква ${currentLetter.letter.toLowerCase()}`, {
        language: 'ru-RU',
        pitch: 1.3,
        rate: 1.0,
      });
    }, 200);

    (async () => {
      const total = await addStars(1);
      setStars(total);
      const next = await incrementBestScore('traceLetters', 1);
      setTotalTraced(next);
      setSessionCount((s) => s + 1);
    })();

    schedule(() => {
      setLetterIndex((i) => (i + 1) % LETTERS.length);
    }, 2600);
  }, [mode, progress, totalPoints, done, currentLetter.letter, schedule, bannerScale]);

  const handleSkip = useCallback(() => {
    playSfx('click');
    Speech.stop();
    setLetterIndex((i) => (i + 1) % LETTERS.length);
  }, []);

  // ─── Рисовалка: действия ───────────────────────────────
  const handleModeSwitch = useCallback(
    (m: Mode) => {
      if (m === mode) return;
      playSfx('click');
      setMode(m);
      setDone(false);
      bannerScale.setValue(0);
    },
    [mode, bannerScale],
  );

  const handleUndo = useCallback(() => {
    if (strokes.length === 0) return;
    playSfx('click');
    setStrokes((prev) => prev.slice(0, -1));
  }, [strokes.length]);

  const handleClear = useCallback(() => {
    if (strokes.length === 0) return;
    playSfx('click');
    setStrokes([]);
  }, [strokes.length]);

  const handleToggleEraser = useCallback(() => {
    playSfx('click');
    setEraserOn((v) => !v);
  }, []);

  const handleSave = useCallback(() => {
    if (done) return;
    if (strokes.length === 0) {
      Speech.stop();
      Speech.speak('Нечего сохранять!', { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
      return;
    }
    playSfx('star');
    const bs = boardSizeRef.current || 1;
    const item: SavedDrawing = {
      id: Date.now(),
      letterIndex,
      strokes: strokes.map((st) => ({
        points: st.points,
        color: st.color,
        widthRel: st.width / bs,
      })),
    };
    const next = [item, ...savedDrawings].slice(0, DRAWINGS_MAX);
    setSavedDrawings(next);
    saveJson(DRAWINGS_KEY, next);
    Speech.stop();
    Speech.speak('Рисунок сохранён!', { language: 'ru-RU', pitch: 1.2, rate: 0.95 });
  }, [done, strokes, letterIndex, savedDrawings]);

  const handleGalleryOpen = useCallback(() => {
    playSfx('click');
    if (savedDrawings.length === 0) {
      Speech.stop();
      Speech.speak('Галерея пока пустая. Нажми синюю кнопку с дискеткой, чтобы сохранить рисунок!', {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.95,
      });
    }
    setGalleryOpen(true);
  }, [savedDrawings.length]);

  const handleLoadDrawing = useCallback((d: SavedDrawing) => {
    playSfx('click');
    const bs = boardSizeRef.current || 1;
    setStrokes(d.strokes.map((st) => ({ points: st.points, color: st.color, width: st.widthRel * bs })));
    setLetterIndex(d.letterIndex);
    setGalleryOpen(false);
    Speech.stop();
    Speech.speak('Загрузили твой рисунок!', { language: 'ru-RU', pitch: 1.1, rate: 0.95 });
  }, []);

  const handleDeleteDrawing = useCallback(
    (id: number) => {
      playSfx('click');
      const next = savedDrawings.filter((x) => x.id !== id);
      setSavedDrawings(next);
      saveJson(DRAWINGS_KEY, next);
    },
    [savedDrawings],
  );

  const handleDrawDone = useCallback(() => {
    if (done) return;
    if (strokes.length === 0) {
      Speech.stop();
      Speech.speak('Сначала порисуй!', { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
      return;
    }

    setDone(true);
    playSfx('win');

    bannerScale.setValue(0);
    Animated.spring(bannerScale, {
      toValue: 1,
      friction: 4,
      tension: 100,
      useNativeDriver: true,
    }).start();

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

    schedule(() => {
      setDone(false);
      bannerScale.setValue(0);
    }, 2600);
  }, [done, strokes.length, schedule, bannerScale]);

  // ─── SVG-контуры буквы ─────────────────────────────────
  const letterPaths = useMemo(() => {
    return currentLetter.segments.map((seg, segIdx) => {
      let d = '';
      seg.forEach((pt, i) => {
        const x = pt[0] * boardSize;
        const y = pt[1] * boardSize;
        d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
      });
      return (
        <Path
          key={segIdx}
          d={d}
          stroke={APP_THEME.borderWarm}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [currentLetter.segments, boardSize, strokeWidth]);

  const progressPath = useMemo(() => {
    if (progress === 0) return null;
    const passed = waypoints.slice(0, progress);
    if (passed.length < 2) return null;
    let d = '';
    passed.forEach((pt, i) => {
      const x = pt[0] * boardSize;
      const y = pt[1] * boardSize;
      d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    });
    return (
      <Path
        d={d}
        stroke={APP_THEME.accentGreen}
        strokeWidth={progressStrokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }, [progress, waypoints, boardSize, progressStrokeWidth]);

  const currentTarget = mode === 'trace' && progress < totalPoints ? waypoints[progress] : null;

  const strokesNodes = useMemo(() => {
    const all = liveStroke ? [...strokes, liveStroke] : strokes;
    return all.map((st, i) => (
      <Path
        key={i}
        d={strokePath(st.points, boardSize)}
        stroke={st.color}
        strokeWidth={st.width}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ));
  }, [strokes, liveStroke, boardSize]);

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
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Сейчас</Text>
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize }]}>{sessionCount}</Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Всего</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              🏅 {totalTraced}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Звёзды</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              ⭐ {stars}
            </Text>
          </View>
        </View>

        {/* Переключатель режима */}
        <View style={[styles.hintBar, { height: hintH }]}>
          <View style={[styles.modeSwitch, { borderRadius: SIZES.radiusRound, padding: r.s(3) }]}>
            <TouchableOpacity
              onPress={() => handleModeSwitch('trace')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Режим обводилки"
              accessibilityState={{ selected: mode === 'trace' }}
              style={[
                styles.modePill,
                {
                  borderRadius: SIZES.radiusRound,
                  paddingHorizontal: r.s(10),
                  paddingVertical: r.s(4),
                },
                mode === 'trace' && styles.modePillActive,
              ]}
            >
              <Text style={{ fontSize: skipIconSize }}>✏️</Text>
              <Text
                style={[
                  styles.modePillText,
                  { fontSize: r.s(r.isSmall ? 10 : 13) },
                  mode === 'trace' && styles.modePillTextActive,
                ]}
              >
                Обводилка
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleModeSwitch('draw')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Режим рисовалки"
              accessibilityState={{ selected: mode === 'draw' }}
              style={[
                styles.modePill,
                {
                  borderRadius: SIZES.radiusRound,
                  paddingHorizontal: r.s(10),
                  paddingVertical: r.s(4),
                },
                mode === 'draw' && styles.modePillActive,
              ]}
            >
              <Text style={{ fontSize: skipIconSize }}>🎨</Text>
              <Text
                style={[
                  styles.modePillText,
                  { fontSize: r.s(r.isSmall ? 10 : 13) },
                  mode === 'draw' && styles.modePillTextActive,
                ]}
              >
                Рисовалка
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Основная зона */}
        <View style={[styles.mainArea, { paddingHorizontal: paddingH }]}>
          {/* ЛЕВАЯ ПАНЕЛЬ — буквы-миниатюры */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Буквы</Text>
            <View style={[styles.lettersGrid, { width: panelW }]}>
              {LETTERS.map((item, i) => {
                const isCurrent = i === letterIndex;
                const isDone = mode === 'trace' && i < letterIndex;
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
                        width: miniLetterSize,
                        height: miniLetterSize,
                        borderRadius: r.s(8),
                        margin: miniLetterGap / 2,
                      },
                      isCurrent && styles.miniLetterCurrent,
                      isDone && styles.miniLetterDone,
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.miniLetterText,
                        {
                          fontSize: miniLetterFont,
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

          {/* ЦЕНТР — доска */}
          <View style={styles.boardArea}>
            <View
              {...boardHandlers}
              style={[
                styles.board,
                {
                  width: boardSize,
                  height: boardSize,
                  borderRadius: r.s(20),
                },
              ]}
            >
              <Svg width={boardSize} height={boardSize}>
                {letterPaths}
                {mode === 'trace' && progressPath}
                {mode === 'trace' &&
                  currentLetter.segments.map((seg, segIdx) => (
                    <React.Fragment key={`dots-${segIdx}`}>
                      <Circle
                        cx={seg[0][0] * boardSize}
                        cy={seg[0][1] * boardSize}
                        r={dotRadius}
                        fill={APP_THEME.accentBlue}
                      />
                      <Circle
                        cx={seg[seg.length - 1][0] * boardSize}
                        cy={seg[seg.length - 1][1] * boardSize}
                        r={dotRadius}
                        fill={APP_THEME.accentRed}
                      />
                    </React.Fragment>
                  ))}
                {mode === 'draw' && strokesNodes}
              </Svg>

              {currentTarget && !done && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.pulseTarget,
                    {
                      width: pulseSize,
                      height: pulseSize,
                      borderRadius: pulseSize / 2,
                      borderWidth: r.isSmall ? 3 : 4,
                      left: currentTarget[0] * boardSize - pulseSize / 2,
                      top: currentTarget[1] * boardSize - pulseSize / 2,
                      transform: [{ scale: currentPointPulse }],
                    },
                  ]}
                />
              )}

              {mode === 'draw' && eraserOn && erasePos && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    width: eraseRadiusPx * 2,
                    height: eraseRadiusPx * 2,
                    borderRadius: SIZES.radiusRound,
                    borderWidth: 2,
                    borderColor: APP_THEME.textMuted,
                    backgroundColor: APP_THEME.eraserTint,
                    left: erasePos.x * boardSize - eraseRadiusPx,
                    top: erasePos.y * boardSize - eraseRadiusPx,
                  }}
                />
              )}
            </View>

            {mode === 'trace' ? (
              /* Прогресс-бар */
              <View style={[styles.progressBarWrap, { marginTop: r.s(8), width: boardSize }]}>
                <View
                  style={[
                    styles.progressBarBg,
                    { height: progressBarH, borderRadius: progressBarH / 2 },
                  ]}
                >
                  <View
                    style={[styles.progressBarFill, { width: `${(progress / totalPoints) * 100}%` }]}
                  />
                </View>
                <Text
                  style={[
                    styles.progressText,
                    {
                      fontSize: progressTextSize,
                      marginLeft: r.s(6),
                    },
                  ]}
                >
                  {progress}/{totalPoints}
                </Text>
              </View>
            ) : (
              /* Панель инструментов рисовалки */
              <View
                style={[
                  styles.toolbar,
                  { width: availW, marginTop: r.s(6), gap: r.s(6) },
                ]}
              >
                {DRAW_COLORS.map((c, i) => (
                  <TouchableOpacity
                    key={c.label}
                    onPress={() => {
                      playSfx('click');
                      setColorIdx(i);
                      setEraserOn(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Цвет: ${c.label}`}
                    hitSlop={6}
                    style={[
                      styles.swatch,
                      {
                        width: swatchSize,
                        height: swatchSize,
                        borderRadius: SIZES.radiusRound,
                        backgroundColor: c.color,
                      },
                      i === colorIdx && styles.swatchActive,
                    ]}
                  />
                ))}

                <View style={[styles.toolbarDivider, { height: swatchSize }]} />

                {BRUSH_SIZES.map((mult, i) => (
                  <TouchableOpacity
                    key={`brush-${i}`}
                    onPress={() => {
                      playSfx('click');
                      setBrushIdx(i);
                      setEraserOn(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Кисть ${i + 1}`}
                    hitSlop={6}
                    style={[
                      styles.brushBtn,
                      {
                        width: swatchSize,
                        height: swatchSize,
                        borderRadius: SIZES.radiusRound,
                      },
                      i === brushIdx && styles.swatchActive,
                    ]}
                  >
                    <View
                      style={{
                        width: Math.max(6, baseBrush * mult * 0.8),
                        height: Math.max(6, baseBrush * mult * 0.8),
                        borderRadius: SIZES.radiusRound,
                        backgroundColor: DRAW_COLORS[colorIdx].color,
                      }}
                    />
                  </TouchableOpacity>
                ))}

                <View style={[styles.toolbarDivider, { height: swatchSize }]} />

                <TouchableOpacity
                  onPress={handleToggleEraser}
                  accessibilityRole="button"
                  accessibilityLabel="Ластик"
                  accessibilityState={{ selected: eraserOn }}
                  hitSlop={6}
                  style={[
                    styles.toolBtn,
                    {
                      width: swatchSize,
                      height: swatchSize,
                      borderRadius: SIZES.radiusRound,
                    },
                    eraserOn && styles.swatchActive,
                  ]}
                >
                  <Text style={{ fontSize: skipIconSize }}>🧽</Text>
                </TouchableOpacity>

                <View style={[styles.toolbarDivider, { height: swatchSize }]} />

                <TouchableOpacity
                  onPress={handleUndo}
                  accessibilityRole="button"
                  accessibilityLabel="Отменить"
                  hitSlop={4}
                  style={[
                    styles.toolBtn,
                    {
                      width: toolBtnSize,
                      height: toolBtnSize,
                      borderRadius: SIZES.radiusMd,
                      opacity: strokes.length === 0 ? 0.4 : 1,
                    },
                  ]}
                >
                  <Text style={{ fontSize: skipIconSize }}>↩️</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleClear}
                  accessibilityRole="button"
                  accessibilityLabel="Очистить"
                  hitSlop={4}
                  style={[
                    styles.toolBtn,
                    {
                      width: toolBtnSize,
                      height: toolBtnSize,
                      borderRadius: SIZES.radiusMd,
                      opacity: strokes.length === 0 ? 0.4 : 1,
                    },
                  ]}
                >
                  <Text style={{ fontSize: skipIconSize }}>🗑️</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDrawDone}
                  accessibilityRole="button"
                  accessibilityLabel="Готово, закончить рисунок"
                  style={[
                    styles.doneBtn,
                    {
                      height: toolBtnSize,
                      borderRadius: SIZES.radiusMd,
                      paddingHorizontal: r.s(10),
                      opacity: strokes.length === 0 ? 0.5 : 1,
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: skipIconSize }}>⭐</Text>
                  <Text style={{ fontSize: skipBtnFont, fontWeight: 'bold', color: APP_THEME.surface }}>
                    Готово
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* ПРАВАЯ ПАНЕЛЬ */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Буква</Text>

            <View
              style={[
                styles.scoreCircle,
                {
                  width: scoreCircleSize,
                  height: scoreCircleSize,
                  borderRadius: scoreCircleSize / 2,
                  borderWidth: r.isSmall ? 3 : 4,
                  marginBottom: r.s(8),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: letterValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentBlue,
                  lineHeight: letterValueSize + 4,
                }}
              >
                {currentLetter.letter}
              </Text>
            </View>

            {mode === 'trace' && (
              <TouchableOpacity
                style={[
                  styles.skipButton,
                  {
                    width: panelW - r.s(16),
                    height: skipBtnH,
                    borderRadius: r.s(12),
                  },
                ]}
                onPress={handleSkip}
                accessibilityRole="button"
                accessibilityLabel="Пропустить букву"
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: skipIconSize }}>⏭️</Text>
                <Text
                  style={{
                    fontSize: skipBtnFont,
                    fontWeight: 'bold',
                    color: APP_THEME.surface,
                    marginTop: r.s(1),
                  }}
                >
                  Пропустить
                </Text>
              </TouchableOpacity>
            )}

            {mode === 'draw' && (
              <View style={{ flexDirection: 'row', gap: r.s(6) }}>
                <TouchableOpacity
                  onPress={handleSave}
                  accessibilityRole="button"
                  accessibilityLabel="Сохранить рисунок"
                  hitSlop={4}
                  style={[
                    styles.toolBtn,
                    {
                      width: toolBtnSize,
                      height: toolBtnSize,
                      borderRadius: SIZES.radiusMd,
                      opacity: strokes.length === 0 ? 0.4 : 1,
                    },
                  ]}
                >
                  <Text style={{ fontSize: skipIconSize }}>💾</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleGalleryOpen}
                  accessibilityRole="button"
                  accessibilityLabel="Галерея рисунков"
                  hitSlop={4}
                  style={[
                    styles.toolBtn,
                    {
                      width: toolBtnSize,
                      height: toolBtnSize,
                      borderRadius: SIZES.radiusMd,
                    },
                  ]}
                >
                  <Text style={{ fontSize: skipIconSize }}>🖼️</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Галерея рисунков */}
        {galleryOpen && (
          <View style={styles.galleryOverlay}>
            <View
              style={[
                styles.galleryCard,
                {
                  padding: r.s(r.isSmall ? 14 : 20),
                  borderRadius: bannerRadius,
                  maxWidth: r.width - r.s(40),
                  maxHeight: r.height - r.s(60),
                },
              ]}
            >
              <View style={styles.galleryHeader}>
                <Text
                  style={{
                    fontSize: bannerTextSize * 0.8,
                    fontWeight: 'bold',
                    color: APP_THEME.textPrimary,
                  }}
                >
                  🖼️ Мои рисунки
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    playSfx('click');
                    setGalleryOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Закрыть галерею"
                  hitSlop={8}
                  style={[styles.galleryCloseBtn, { borderRadius: SIZES.radiusMd }]}
                >
                  <Text style={{ fontSize: skipIconSize }}>✕️</Text>
                </TouchableOpacity>
              </View>

              {savedDrawings.length === 0 ? (
                <Text
                  style={{
                    fontSize: r.s(r.isSmall ? 12 : 15),
                    color: APP_THEME.textSecondary,
                    textAlign: 'center',
                    paddingVertical: r.s(16),
                  }}
                >
                  Пока пусто. Нарисуй что-нибудь и нажми 💾
                </Text>
              ) : (
                <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: r.s(8) }}>
                  <View style={styles.galleryGrid}>
                    {savedDrawings.map((d) => {
                      const prevSize = r.s(r.isSmall ? 74 : 92);
                      return (
                        <View key={d.id} style={{ position: 'relative' }}>
                          <TouchableOpacity
                            onPress={() => handleLoadDrawing(d)}
                            accessibilityRole="button"
                            accessibilityLabel={`Открыть рисунок с буквой ${LETTERS[d.letterIndex]?.letter ?? ''}`}
                            style={[
                              styles.galleryItem,
                              {
                                width: prevSize,
                                height: prevSize,
                                borderRadius: SIZES.radiusMd,
                              },
                            ]}
                          >
                            <Svg width={prevSize} height={prevSize}>
                              {LETTERS[d.letterIndex] &&
                                LETTERS[d.letterIndex].segments.map((seg, si) => {
                                  let dd = '';
                                  seg.forEach((pt, pi) => {
                                    dd +=
                                      pi === 0
                                        ? `M ${pt[0] * prevSize} ${pt[1] * prevSize}`
                                        : ` L ${pt[0] * prevSize} ${pt[1] * prevSize}`;
                                  });
                                  return (
                                    <Path
                                      key={`tpl-${si}`}
                                      d={dd}
                                      stroke={APP_THEME.borderWarm}
                                      strokeWidth={3}
                                      fill="none"
                                      strokeLinecap="round"
                                    />
                                  );
                                })}
                              {d.strokes.map((st, i) => (
                                <Path
                                  key={i}
                                  d={strokePath(st.points, prevSize)}
                                  stroke={st.color}
                                  strokeWidth={Math.max(1.5, st.widthRel * prevSize)}
                                  fill="none"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              ))}
                            </Svg>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteDrawing(d.id)}
                            accessibilityRole="button"
                            accessibilityLabel="Удалить рисунок"
                            hitSlop={6}
                            style={[styles.galleryDelete, { borderRadius: SIZES.radiusRound }]}
                          >
                            <Text
                              style={{
                                fontSize: r.s(r.isSmall ? 9 : 11),
                                fontWeight: 'bold',
                                color: APP_THEME.surface,
                              }}
                            >
                              ✕
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        )}

        {/* Баннер успеха */}
        {done && (
          <View style={styles.bannerOverlay} pointerEvents="none">
            <Animated.View
              style={[
                styles.bannerCard,
                {
                  paddingHorizontal: bannerPadding,
                  paddingVertical: bannerPadding * 0.6,
                  borderRadius: bannerRadius,
                  minWidth: bannerMinW,
                  transform: [{ scale: bannerScale }],
                },
              ]}
            >
              <Text
                style={{
                  fontSize: bannerLetterSize,
                  lineHeight: bannerLetterSize + 6,
                }}
              >
                {mode === 'trace' ? currentLetter.letter : '🎨'}
              </Text>
              <Text
                style={{
                  fontSize: bannerTextSize,
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  marginTop: r.s(4),
                }}
              >
                Молодец!
              </Text>
              <Text
                style={{
                  fontSize: bannerStarsSize,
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
  scoreLabel: { color: APP_THEME.textSecondary },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  hintBar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: APP_THEME.surfaceMuted,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modePillActive: {
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  modePillText: { fontWeight: '600', color: APP_THEME.textSecondary },
  modePillTextActive: { color: APP_THEME.textPrimary, fontWeight: 'bold' },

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
  miniLetterDone: {
    backgroundColor: APP_THEME.accentGreen,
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
  pulseTarget: {
    position: 'absolute',
    borderColor: APP_THEME.accentGold,
    backgroundColor: 'rgba(255, 184, 0, 0.25)',
  },

  progressBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBarBg: {
    flex: 1,
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 5,
  },
  progressText: {
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
    minWidth: 50,
    textAlign: 'right',
  },

  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  swatch: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
  swatchActive: {
    borderColor: APP_THEME.textDark,
    transform: [{ scale: 1.12 }],
  },
  brushBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    ...SIZES.shadowSm,
  },
  toolbarDivider: {
    width: 3,
    backgroundColor: APP_THEME.surfaceMuted,
    borderRadius: 2,
  },
  toolBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },

  scoreCircle: {
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },

  skipButton: {
    backgroundColor: APP_THEME.accentRed,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGreen,
    ...SIZES.shadowXl,
  },

  galleryOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.overlayDeep,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 600,
  },
  galleryCard: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 4,
    borderColor: APP_THEME.accentBlue,
    ...SIZES.shadowXl,
  },
  galleryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  galleryCloseBtn: {
    width: 36,
    height: 36,
    backgroundColor: APP_THEME.accentRed,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  galleryItem: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowSm,
  },
  galleryDelete: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    backgroundColor: APP_THEME.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
