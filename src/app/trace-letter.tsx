/**
 * «Нарисуй и угадай букву» — свободная рисовалка для детей 2–7 лет.
 *
 * Механика:
 * 1. Пустой холст с эмодзи-подсказкой (водяной знак) + задание «Нарисуй: [слово]»
 * 2. Ребёнок рисует свободно (без ограничений)
 * 3. При 10%+ заполнении — плавно появляется кнопка «Сдать» + видео wink
 * 4. Тап «Сдать» → холст переворачивается → показывается картинка-отгадка со словом
 * 5. Кнопка меняется на «Далее»
 * 6. Тап «Далее» → холст переворачивается обратно → новое задание
 *
 * Озвучка (TTS ru-RU, ребёнок не умеет читать): при каждом новом задании голос
 * «Нарисуй …», при сдаче — «Молодец! Это …!».
 */

import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME, DRAW_PALETTE } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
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

// 3 размера кисти (доля от boardSize)
const BRUSH_FACTORS = [0.02, 0.04, 0.08];

// Точки → SVG path «M x0 y0 L x1 y1 …».
// Одиночная точка растягивается на 0.5px — strokeLinecap round гарантированно
// нарисует «каплю» во всех браузерах.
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

// ─── Подсчёт заполнения холста ────────────────────────────
// Сетка 10×10 = 100 клеток. Для каждого штриха отмечаем клетки,
// через которые он проходит (с учётом толщины кисти).
const GRID_SIZE = 10;

function countFilledCells(strokes: Stroke[]): number {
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
  return cells.size;
}

// ─── Экран ───────────────────────────────────────────────
export default function TraceLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();

  // Текущее задание
  const [currentTask, setCurrentTask] = useState<Task>(() => pickRandomTask());
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalTraced, setTotalTraced] = useState(0);

  // Рисовалка
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  const [selectedColor, setSelectedColor] = useState(DRAW_PALETTE[0].color);
  const [brushIdx, setBrushIdx] = useState<0 | 1 | 2>(1);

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

  // Кружок цвета и кнопка кисти (колонка палитры справа)
  const swatchSize = r.s(r.isSmall ? 26 : 34);
  const brushSize = r.s(r.isSmall ? 22 : 30);
  const gridGap = r.s(r.isSmall ? 5 : 8);
  const brushGap = r.s(r.isSmall ? 5 : 8);

  // Колонки по бокам холста: слева задание и кнопки, справа палитра.
  // Ширину правой колонки задают кисти (3 в ряд) — карточка палитры по центру.
  const leftColW = r.s(r.isSmall ? 92 : 124);
  const rightColW = brushSize * 3 + brushGap * 2;
  const colGap = r.s(r.isSmall ? 8 : 12);

  // Холст — максимум доступного места между колонками:
  // по ширине — остаток между колонками, по высоте — всё под шапкой.
  const availW = r.width - paddingH * 2 - leftColW - rightColW - colGap * 2;
  const availH = r.height - topBarH - r.s(24);
  const boardSize = Math.max(200, Math.min(560, Math.floor(Math.min(availW, availH))));

  const brushWidth = Math.max(4, Math.round(boardSize * BRUSH_FACTORS[brushIdx]));

  // Refs для PanResponder
  const boardSizeRef = useRef(boardSize);
  boardSizeRef.current = boardSize;
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const brushWidthRef = useRef(brushWidth);
  brushWidthRef.current = brushWidth;
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;
  const pendingStrokeRef = useRef<Stroke | null>(null);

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

  // Подсчёт заполнения при изменении штрихов
  useEffect(() => {
    const filled = countFilledCells(strokes);
    const percent = (filled / (GRID_SIZE * GRID_SIZE)) * 100;
    setFillPercent(percent);
  }, [strokes]);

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
        // Capture-фазы: первый тап обязан начать штрих — ничего не отдаём наверх
        onStartShouldSetPanResponderCapture: () => !flippedRef.current,
        onMoveShouldSetPanResponderCapture: () => !flippedRef.current,
        onStartShouldSetPanResponder: () => !flippedRef.current,
        onMoveShouldSetPanResponder: () => !flippedRef.current,
        // Жест не отбирается: штрих не рвётся и не «проглатывается» первым тапом
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          if (flippedRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const size = boardSizeRef.current || 1;
          const nx = locationX / size;
          const ny = locationY / size;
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
          const size = boardSizeRef.current || 1;
          const nx = locationX / size;
          const ny = locationY / size;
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

  // ─── Кнопки ────────────────────────────────────────────
  const handleUndo = useCallback(() => {
    if (flipped) return;
    playSfx('click');
    if (strokes.length === 0) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes((prev) => prev.slice(0, -1));
  }, [flipped, strokes.length, haptic]);

  const handleClear = useCallback(() => {
    if (flipped) return;
    playSfx('click');
    if (strokes.length === 0) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes([]);
    setLiveStroke(null);
    pendingStrokeRef.current = null;
  }, [flipped, strokes.length, haptic]);

  // «Сдать» — перевернуть на картинку-отгадку
  const handleSubmit = useCallback(() => {
    if (flipped) return;
    flipCard(true);
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    // Ребёнок может не уметь читать — голос называет отгадку
    schedule(() => {
      Speech.stop();
      Speech.speak(`Молодец! Это ${currentTask.word}!`, {
        language: 'ru-RU',
        pitch: 1.2,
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
  }, [currentTask.word, flipped, flipCard, schedule]);

  // «Далее» — перевернуть обратно и новое задание
  const handleSkip = useCallback(() => {
    flipCard(false);
    setStrokes([]);
    setLiveStroke(null);
    setFillPercent(0);
    setCurrentTask(pickRandomTask(currentTask.word));
  }, [currentTask.word, flipCard]);

  // ─── SVG: штрихи + живой штрих ─────────────────────────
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

  const isEmpty = strokes.length === 0;

  // ─── Содержимое сторон карточки ────────────────────────
  // Лицевая сторона: холст с водяным знаком и штрихами
  const frontContent = (
    <View
      {...drawResponder.panHandlers}
      accessibilityRole="image"
      accessibilityLabel={`Холст для рисования. Нарисуй ${currentTask.word}`}
      style={[styles.board, { width: boardSize, height: boardSize, borderRadius: r.s(20) }]}
    >
      <Svg width={boardSize} height={boardSize}>
        {/* Водяной знак — бледный эмодзи на пустом холсте */}
        {isEmpty && (
          <G opacity={0.18}>
            <SvgText
              x={boardSize / 2}
              y={boardSize / 2}
              fontSize={boardSize * 0.45}
              textAnchor="middle"
              alignmentBaseline="central"
            >
              {currentTask.emoji}
            </SvgText>
          </G>
        )}
        <G>{strokesNodes}</G>
      </Svg>
    </View>
  );

  // Оборот: картинка-отгадка + слово и звёздочки-декор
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
          width: boardSize * 0.62,
          height: boardSize * 0.62,
          borderRadius: r.s(14),
        }}
        resizeMode="contain"
      />

      {/* Слово-отгадка */}
      <View
        style={{
          marginTop: r.s(10),
          backgroundColor: APP_THEME.accentGold,
          paddingHorizontal: r.s(16),
          paddingVertical: r.s(6),
          borderRadius: r.s(14),
          ...SIZES.shadowSm,
        }}
      >
        <Text
          style={{
            fontSize: r.s(r.isSmall ? 16 : 20),
            fontWeight: 'bold',
            color: APP_THEME.textDark,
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

        {/* Основная строка: задание и кнопки слева | холст | палитра справа */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            paddingHorizontal: paddingH,
            gap: colGap,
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

            {/* Видео wink — играет, пока доступна сдача */}
            {canSubmit && !reduceMotion && (
              <View
                style={{
                  width: r.s(r.isSmall ? 40 : 48),
                  height: r.s(r.isSmall ? 40 : 48),
                  borderRadius: r.s(r.isSmall ? 20 : 24),
                  overflow: 'hidden',
                  borderWidth: 2,
                  borderColor: APP_THEME.surface,
                  ...SIZES.shadowSm,
                }}
              >
                <VideoView
                  player={winkPlayer}
                  style={{ width: r.s(r.isSmall ? 40 : 48), height: r.s(r.isSmall ? 40 : 48) }}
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
                    width: swatchSize,
                    height: swatchSize,
                    borderRadius: r.s(12),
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
                    width: swatchSize,
                    height: swatchSize,
                    borderRadius: r.s(12),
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
          <View style={{ position: 'relative', width: boardSize, height: boardSize }}>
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

          {/* Правая колонка: палитра 2×6 + кисти; при сдаче недоступна, но видна */}
          <View style={[styles.sideColumn, { width: rightColW }]}>
            <View
              style={[
                styles.toolsCard,
                {
                  paddingHorizontal: r.s(r.isSmall ? 6 : 10),
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  borderRadius: r.s(r.isSmall ? 14 : 18),
                  opacity: flipped ? 0.4 : 1,
                },
              ]}
            >
              {/* 12 цветов — вертикальная сетка 2 колонки × 6 рядов */}
              <View style={{ flexDirection: 'row', gap: gridGap }}>
                {[0, 1].map((col) => (
                  <View key={col} style={{ gap: gridGap }}>
                    {DRAW_PALETTE.slice(col * 6, col * 6 + 6).map((c) => {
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
              <View style={[styles.toolsDivider, { marginVertical: r.s(r.isSmall ? 6 : 8) }]} />

              {/* Кисти — три кнопки в ряд */}
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: brushGap }}>
                {[0.28, 0.5, 0.78].map((ratio, i) => {
                  const isActive = brushIdx === i;
                  const dot = Math.max(6, Math.round(brushSize * ratio));
                  return (
                    <TouchableOpacity
                      key={`brush-${i}`}
                      onPress={() => {
                        playSfx('click');
                        setBrushIdx(i as 0 | 1 | 2);
                      }}
                      disabled={flipped}
                      accessibilityRole="button"
                      accessibilityLabel={`Кисть ${['тонкая', 'средняя', 'толстая'][i]}`}
                      accessibilityState={{ selected: isActive, disabled: flipped }}
                      hitSlop={4}
                      style={[
                        styles.brushBtn,
                        {
                          width: brushSize,
                          height: brushSize,
                          borderRadius: brushSize / 2,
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
          </View>
        </View>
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
});
