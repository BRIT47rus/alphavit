import { Speech } from '../utils/speech';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у приветственного видео
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import Reanimated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings, playActionSound, stopActionSound, playSyllableSound, stopSyllableSound, stopLetterSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { getSyllableDuration } from '../utils/syllableAudio';
import { LETTER_DURATIONS_MS } from '../utils/letterAudio';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addStars, getStars, getBestScores, updateBestScore } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { hexToRgba } from '../utils/studyColors';
import { LETTER_POOL, LETTER_TILES, TILE_COLORS, TILE_POOL } from '../data/match3';
import * as Haptics from 'expo-haptics';

// ─── Режим отображения кубиков ────────────────────────────────
type TileMode = 'emoji' | 'letter';

// ─── Игровые элементы ────────────────────────────────────
type TileType = {
  emoji: string;
  letter: string;
  // Слово-подсказка: расшифровка эмодзи (попап) и карточки «Собрано»
  word: string;
  syllables: string[];
  color: string;
};

// Сколько разных кубиков в одной игре. Для сетки 4×4 и матча 3+
// пяти мало (матчи собираются сами собой) — берём шесть.
const SET_SIZE = 6;

// Равномерное случайное перемешивание (Фишер–Йейтс): вариант
// sort(() => Math.random() - 0.5) перемешивает со смещением.
// keyOf — дедупликация: 🏠 и 🏡 оба «Дом», в одну игру им вместе не место.
function pickRandomSet<T>(pool: readonly T[], count: number, keyOf?: (item: T) => string): T[] {
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  if (!keyOf) return shuffled.slice(0, count);
  const seen = new Set<string>();
  const picked: T[] = [];
  for (const item of shuffled) {
    const key = keyOf(item);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(item);
    if (picked.length === count) break;
  }
  return picked;
}

// Случайный набор для режима картинок: шестёрка эмодзи, уникальная по словам.
// Цвета — по индексу в наборе, из палитры TILE_COLORS.
function buildEmojiTiles(): TileType[] {
  return pickRandomSet(TILE_POOL, SET_SIZE, (t) => t.word).map((t, i) => ({
    ...t,
    color: TILE_COLORS[i % TILE_COLORS.length],
  }));
}

// Случайный набор для режима букв: шестёрка букв + каноническое слово каждой
function buildLetterTiles(): TileType[] {
  return pickRandomSet(LETTER_POOL, SET_SIZE).map((letter, i) => {
    const t = LETTER_TILES[letter];
    return {
      emoji: t?.emoji ?? '🔤',
      word: t?.word ?? letter,
      syllables: t?.syllables ?? [],
      letter,
      color: TILE_COLORS[i % TILE_COLORS.length],
    };
  });
}

const GRID_SIZE = 4;
const MATCH_MIN = 3;
const STARS_PER_MATCH = 8;
// Порог (в px), после которого касание считается перетаскиванием, а не тапом
const DRAG_START_SLOP = 10;
// Количество частиц во взрыве
const EXPLOSION_PARTICLES = 8;
// Ключ для сохранения режима отображения в AsyncStorage
const TILE_MODE_KEY = '@alphabet_match3_tile_mode';

// Приветственное видео-иконка (паттерн из study.tsx; реальный файл — magik.mp4)
const WELCOME_VIDEO = require('../../assets/images/events/magik.mp4');
// Сколько живём на экране после появления: 300мс задержка + 6с показ
const WELCOME_LIFETIME_MS = 6300;

// ─── Кубик-бомба 💣 ────────────────────────────────────────
// Появление: после BOMB_AFTER_MATCHES успешных матчей с шансом BOMB_CHANCE.
// Активация: тап по кубику-бомбе (не нужен матч 3+). Эффект: взрыв всей
// строки ИЛИ колонки (направление случайно каждый раз).
const BOMB_AFTER_MATCHES = 5;
const BOMB_CHANCE = 0.3;
const BOMB_EMOJI = '💣';
const BOMB_FLASH_EMOJI = '💥';
// Сколько висит попап-расшифровка эмодзи «А — Арбуз» (задача 3)
const POPUP_LIFETIME_MS = 2000;

type Grid = (number | null)[][];
type CellPos = { r: number; c: number };

// Позиция взрыва в координатах слоя взрывов (пиксели от угла сетки)
// emoji — опциональная «наклейка» в центре (💥 для бомбы), обычные матчи без неё
type BurstDef = { id: number; x: number; y: number; color: string; emoji?: string };

function randomIndex(tileCount: number): number {
  return Math.floor(Math.random() * tileCount);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function swapCells(grid: Grid, a: CellPos, b: CellPos): Grid {
  const copy = grid.map((row) => [...row]);
  const tmp = copy[a.r][a.c];
  copy[a.r][a.c] = copy[b.r][b.c];
  copy[b.r][b.c] = tmp;
  return copy;
}

function findMatches(grid: Grid): Set<string> {
  const matched = new Set<string>();

  for (let r = 0; r < GRID_SIZE; r++) {
    let runStart = 0;
    for (let c = 1; c <= GRID_SIZE; c++) {
      const same = c < GRID_SIZE && grid[r][c] !== null && grid[r][c] === grid[r][runStart];
      if (!same) {
        if (c - runStart >= MATCH_MIN && grid[r][runStart] !== null) {
          for (let k = runStart; k < c; k++) matched.add(`${r}-${k}`);
        }
        runStart = c;
      }
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let runStart = 0;
    for (let r = 1; r <= GRID_SIZE; r++) {
      const same = r < GRID_SIZE && grid[r][c] !== null && grid[r][c] === grid[runStart][c];
      if (!same) {
        if (r - runStart >= MATCH_MIN && grid[runStart][c] !== null) {
          for (let k = runStart; k < r; k++) matched.add(`${k}-${c}`);
        }
        runStart = r;
      }
    }
  }

  return matched;
}

// Гравитация: старые кубики падают вниз, новые появляются сверху.
// Возвращает карту падений и список новых кубиков (с высотой падения).
type GravityResult = {
  grid: Grid;
  moves: Array<{ from: CellPos; to: CellPos }>;
  spawned: Array<{ r: number; c: number; fall: number }>;
};

function applyGravity(grid: Grid, tileCount: number): GravityResult {
  const newGrid: Grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  const moves: GravityResult['moves'] = [];
  const spawned: GravityResult['spawned'] = [];

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        if (writeRow !== r) moves.push({ from: { r, c }, to: { r: writeRow, c } });
        newGrid[writeRow][c] = grid[r][c];
        writeRow--;
      }
    }
    // Сколько кубиков исчезло в колонке — столько новых упадёт сверху
    const removed = writeRow + 1;
    for (let r = writeRow; r >= 0; r--) {
      newGrid[r][c] = randomIndex(tileCount);
      spawned.push({ r, c, fall: removed });
    }
  }

  return { grid: newGrid, moves, spawned };
}

function hasPossibleMoves(grid: Grid): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c < GRID_SIZE - 1) {
        const swapped = swapCells(grid, { r, c }, { r, c: c + 1 });
        if (findMatches(swapped).size > 0) return true;
      }
      if (r < GRID_SIZE - 1) {
        const swapped = swapCells(grid, { r, c }, { r: r + 1, c });
        if (findMatches(swapped).size > 0) return true;
      }
    }
  }
  return false;
}

function createInitialGrid(tileCount: number): Grid {
  for (let attempt = 0; attempt < 50; attempt++) {
    const grid: Grid = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      const row: (number | null)[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        let tile = randomIndex(tileCount);
        let tries = 0;
        while (tries < 30) {
          const hMatch = c >= 2 && row[c - 1] === tile && row[c - 2] === tile;
          const vMatch = r >= 2 && grid[r - 1]?.[c] === tile && grid[r - 2]?.[c] === tile;
          if (!hMatch && !vMatch) break;
          tile = randomIndex(tileCount);
          tries++;
        }
        row.push(tile);
      }
      grid.push(row);
    }

    if (hasPossibleMoves(grid)) return grid;
  }

  return [
    [0, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 3, 0, 1],
    [3, 0, 1, 2],
  ];
}

function firstTileInMatches(grid: Grid, matched: Set<string>): number | null {
  for (const key of matched) {
    const [r, c] = key.split('-').map(Number);
    const t = grid[r][c];
    if (t !== null && t !== undefined) return t;
  }
  return null;
}

// Куда «отпускается» перетаскиваемый кубик: сосед по доминирующей оси
function getDropTarget(rr: number, cc: number, dx: number, dy: number, size: number): CellPos | null {
  let tr = clamp(Math.round(dy / size), -1, 1);
  let tc = clamp(Math.round(dx / size), -1, 1);

  // Диагональ — выбираем ось с большим смещением
  if (tr !== 0 && tc !== 0) {
    if (Math.abs(dy) >= Math.abs(dx)) tc = 0;
    else tr = 0;
  }
  if (tr === 0 && tc === 0) return null;

  const nr = rr + tr;
  const nc = cc + tc;
  if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return null;
  return { r: nr, c: nc };
}

// ─── Измерение для полёта звезды (паттерн из study) ───────
type BoxLayout = { x: number; y: number; width: number; height: number };

function measure(node: View | null): Promise<BoxLayout | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

// ─── Кубик-бомба 💣 (пульсирует, чтобы ребёнок видел особый кубик) ───
// Reanimated: worklet-анимация идёт в rAF и на web, и на Android.
// При «Уменьшить движение» — статичная, без цикла.
function BombFace({ fontSize, reduced }: { fontSize: number; reduced: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduced) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 340 }),
        withTiming(1, { duration: 340 }),
      ),
      -1,
      true,
    );
    return () => {
      pulse.value = 1;
    };
  }, [pulse, reduced]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <Reanimated.Text style={[styles.cellEmoji, { fontSize }, pulseStyle]}>
      {BOMB_EMOJI}
    </Reanimated.Text>
  );
}

// ─── Взрыв кубика (частицы + ударная волна) ────────────────
// Рендерится в слое поверх сетки, сам удаляется после анимации.
// Один Animated.Value управляет всеми частицами через interpolate —
// работает с useNativeDriver на web и Android.
function Explosion({
  id,
  x,
  y,
  color,
  emoji,
  size,
  reduced,
  onDone,
}: {
  id: number;
  x: number;
  y: number;
  color: string;
  emoji?: string;
  size: number;
  reduced: boolean;
  onDone: (id: number) => void;
}) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const particles = useMemo(() => {
    const list: Array<{ dx: number; dy: number; size: number; color: string }> = [];
    for (let i = 0; i < EXPLOSION_PARTICLES; i++) {
      const angle = (Math.PI * 2 * i) / EXPLOSION_PARTICLES + (Math.random() - 0.5) * 0.7;
      const dist = size * (0.6 + Math.random() * 0.8);
      list.push({
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        size: Math.max(5, Math.round(size * (0.09 + Math.random() * 0.09))),
        color: i % 3 === 0 ? APP_THEME.surface : i % 3 === 1 ? APP_THEME.accentYellow : color,
      });
    }
    return list;
  }, [color, size]);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = reduced ? 260 : 460;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    const timer = setTimeout(() => onDoneRef.current(id), duration + 90);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, reduced]);

  const ringSize = Math.max(24, Math.round(size * 0.9));
  const flashSize = Math.max(18, Math.round(size * 0.7));

  return (
    <View style={[styles.burstAnchor, { left: x, top: y }]}>
      {/* Ударная волна */}
      <Animated.View
        style={[
          styles.burstRing,
          {
            left: -ringSize / 2,
            top: -ringSize / 2,
            width: ringSize,
            height: ringSize,
            borderRadius: SIZES.radiusRound,
            borderColor: reduced ? color : APP_THEME.glowYellow,
            opacity: progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.9, 0.6, 0] }),
            transform: reduced
              ? [{ scale: 1 }]
              : [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.1] }) }],
          },
        ]}
      />
      {/* Частицы (не показываем при «Уменьшить движение») */}
      {!reduced &&
        particles.map((p, i) => (
          <Animated.View
            key={i}
            style={[
              styles.burstParticle,
              {
                left: -p.size / 2,
                top: -p.size / 2,
                width: p.size,
                height: p.size,
                borderRadius: SIZES.radiusRound,
                backgroundColor: p.color,
                opacity: progress.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 0.85, 0] }),
                transform: [
                  { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
                  { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] }) },
                ],
              },
            ]}
          />
        ))}
      {/* «Наклейка» в центре (💥 для бомбы) — видна и при reduced motion */}
      {emoji ? (
        <Animated.Text
          style={[
            styles.burstEmoji,
            {
              fontSize: flashSize,
              width: flashSize,
              left: -flashSize / 2,
              top: -flashSize / 2,
              opacity: progress.interpolate({ inputRange: [0, 0.12, 0.7, 1], outputRange: [0, 1, 0.95, 0] }),
              transform: [{ scale: progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.15, 1] }) }],
            },
          ]}
        >
          {emoji}
        </Animated.Text>
      ) : null}
    </View>
  );
}

export default function Match3Screen() {
  const r = useResponsive();

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  // На телефонах подложка ниже — освобождаем высоту для шести карточек «Собрано»
  // и крупных кнопок переключения режима
  const hintBarH = r.s(r.isTablet ? 32 : 26);

  const panelW = r.isSmall ? r.s(72) : r.isTablet ? r.s(140) : r.s(110);

  const availW = r.width - panelW * 2 - paddingH * 2 - r.s(16);
  const availH = r.height - topBarH - hintBarH - r.s(16);

  const cellByW = availW / GRID_SIZE;
  const cellByH = availH / GRID_SIZE;
  // Минимум 42 + hitSlop на клетке — правило «крупные тапы 44px» из AGENTS.md
  const cellSize = Math.max(42, Math.floor(Math.min(cellByW, cellByH)));
  const cellGap = r.isSmall ? 2 : 4;

  const cellEmojiSize = Math.floor((cellSize - cellGap * 2) * 0.62);
  // Шесть карточек «Собрано» (было 5): на телефоне/планшете пониже, чтобы ряд не вылез за экран
  const collectCardH = r.isSmall ? r.s(30) : r.isTablet ? r.s(50) : r.s(36);
  const collectEmojiSize = r.s(r.isSmall ? 16 : r.isTablet ? 32 : 24);
  const collectLetterSize = r.s(r.isSmall ? 13 : r.isTablet ? 26 : 20);

  const panelTitleSize = r.s(r.isSmall ? 9 : 12);
  // Круг прогресса на телефоне чуть меньше — уступаем высоту кнопкам режима
  const progressCircleSize = r.s(r.isSmall ? 54 : r.isTablet ? 100 : 70);
  const progressValueSize = r.s(r.isSmall ? 18 : r.isTablet ? 36 : 26);
  const progressTotalSize = r.s(r.isSmall ? 8 : 10);
  const shuffleBtnH = r.s(r.isSmall ? 42 : r.isTablet ? 70 : 56);
  const shuffleIconSize = r.s(r.isSmall ? 18 : 26);
  const shuffleLabelSize = r.s(r.isSmall ? 9 : 11);

  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 15);
  const hintTextSize = r.s(r.isSmall ? 11 : 14);

  // Кнопки переключения режима (задача 1): иконка над подписью, крупная зона тапа
  const modeBtnH = r.s(r.isSmall ? 48 : r.isTablet ? 56 : 44);
  const modeIconSize = r.s(r.isSmall ? 20 : r.isTablet ? 26 : 22);
  const modeLabelSize = r.s(r.isSmall ? 12 : r.isTablet ? 14 : 12);

  // Попап-расшифровка эмодзи «А — Арбуз» (задача 3)
  const popupLetterSize = r.s(r.isSmall ? 24 : r.isTablet ? 34 : 32);
  const popupWordSize = r.s(r.isSmall ? 14 : r.isTablet ? 20 : 18);

  // МЕГА-БОМБА при deadlock: диаметр круга в центре поля
  const megaBombSize = r.s(r.isSmall ? 100 : 130);

  // Текущий набор кубиков: каждая новая игра — случайная выборка из пула (задача 2)
  const [tiles, setTiles] = useState<TileType[]>(() => buildEmojiTiles());
  const [grid, setGrid] = useState<Grid>(() => createInitialGrid(SET_SIZE));
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);
  const [starProgress, setStarProgress] = useState(0);
  const [collected, setCollected] = useState<Set<number>>(new Set());
  const [bestScore, setBestScore] = useState(0);
  // Режим отображения кубиков: эмодзи или буквы
  const [tileMode, setTileMode] = useState<TileMode>('emoji');
  // Режим для колбэков: попап-расшифровка показывается только в режиме картинок
  const tileModeRef = useRef<TileMode>(tileMode);
  tileModeRef.current = tileMode;
  // Кубик, который сейчас тащат (рисуется поверх соседей)
  const [dragging, setDragging] = useState<CellPos | null>(null);
  // Сосед, над которым находится палец (подсветка цели)
  const [hover, setHover] = useState<CellPos | null>(null);
  // Активные взрывы
  const [bursts, setBursts] = useState<BurstDef[]>([]);

  // ─── Кубик-бомба 💣 ──────────────────────────────────────
  // Позиции бомб — отдельное множество ключей «строка-столбец», сами ячейки
  // сетки не меняем: findMatches/applyGravity/гарантия хода работают как раньше.
  const [bombs, setBombs] = useState<Set<string>>(new Set());
  const bombsRef = useRef(bombs);
  bombsRef.current = bombs;
  // Счётчик успешных матчей до проверки появления бомбы
  const bombChargeRef = useRef(0);

  // Единая точка обновления бомб (ref + state), чтобы ref читался из колбэков
  const setBombsSynced = useCallback((next: Set<string>) => {
    bombsRef.current = next;
    setBombs(next);
  }, []);

  // Учёт системной настройки «Уменьшить движение» (общий хук из utils/motion)
  const reduceMotion = useReduceMotion();
  const reduceMotionRef = useRef(false);
  reduceMotionRef.current = reduceMotion;

  // ─── МЕГА-БОМБА (спасение при deadlock: возможных ходов нет) ─────
  // Появляется в центре поля, пульсирует; тап — взрыв ВСЕХ плиток.
  const [megaBombVisible, setMegaBombVisible] = useState(false);
  const megaBombRef = useRef(false);
  // Единая точка обновления (ref + state) — по образцу setBombsSynced:
  // колбэки-каскады читают актуальное значение без перезамыканий
  const setMegaBombSynced = useCallback((visible: boolean) => {
    megaBombRef.current = visible;
    setMegaBombVisible(visible);
  }, []);

  // Пульсация (Reanimated: worklet идёт в rAF и на web).
  // «Уменьшить движение» — без цикла, статичный размер.
  const bombPulse = useSharedValue(1);
  useEffect(() => {
    if (!megaBombVisible) {
      bombPulse.value = 1;
      return;
    }
    if (reduceMotion) return; // значение уже конечное (1)
    bombPulse.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 700 }),
        withTiming(1, { duration: 700 }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(bombPulse);
      bombPulse.value = 1;
    };
  }, [megaBombVisible, bombPulse, reduceMotion]);

  const bombStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bombPulse.value }],
  }));

  // Безопасная вибрация (web — тихий no-op внутри хука)
  const safeHaptic = useSafeHaptic();

  // ─── ПРИВЕТСТВЕННОЕ ВИДЕО (паттерн из study.tsx) ─────────
  const [welcomeVisible, setWelcomeVisible] = useState(true);
  // Дублируем видимость в ref: hideWelcome вызывается из колбэков жестов
  const welcomeVisibleRef = useRef(true);
  const welcomeOpacity = useSharedValue(0);
  const welcomeScale = useSharedValue(0.8);
  const welcomeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // null-источник после скрытия — плеер освобождает видеопамять (как в study).
  // reduceMotion: декоративное welcome-видео не монтируется (как в study/trace-letter).
  const showWelcomeVideo = welcomeVisible && !reduceMotion;
  const welcomePlayer = useVideoPlayer(showWelcomeVideo ? WELCOME_VIDEO : null, (p) => {
    p.loop = true;
    p.muted = true;
    // Без звука (задача 2); try/catch — на null-источнике вызов не обязан быть валидным
    try {
      p.play();
    } catch {}
  });
  // Ref на плеер — чтобы чистить/возобновлять видео в useFocusEffect,
  // не добавляя welcomePlayer в зависимости (иначе эффект перезапускался бы
  // при смене источника и заново проигрывал приветствие и волну появления)
  const welcomePlayerRef = useRef(welcomePlayer);
  welcomePlayerRef.current = welcomePlayer;

  // fast = скрыть сразу (взаимодействие с кубиками), иначе — плавно за 400мс
  const hideWelcome = useCallback(
    (fast = false) => {
      if (!welcomeVisibleRef.current) return;
      welcomeVisibleRef.current = false;
      if (welcomeTimerRef.current) {
        clearTimeout(welcomeTimerRef.current);
        welcomeTimerRef.current = null;
      }
      try {
        welcomePlayer?.pause();
      } catch {}
      if (reduceMotionRef.current) {
        setWelcomeVisible(false);
        return;
      }
      const dur = fast ? 200 : 400;
      welcomeOpacity.value = withTiming(0, { duration: dur });
      welcomeScale.value = withTiming(0.8, { duration: dur });
      welcomeTimerRef.current = setTimeout(() => {
        welcomeTimerRef.current = null;
        setWelcomeVisible(false);
      }, dur);
    },
    [welcomeOpacity, welcomeScale, welcomePlayer],
  );

  // Появление через 300мс, автоскрытие через 6.3с
  useEffect(() => {
    if (!welcomeVisible) return;
    welcomeVisibleRef.current = true;

    if (reduceMotion) {
      welcomeOpacity.value = 1;
      welcomeScale.value = 1;
    } else {
      welcomeOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
      welcomeScale.value = withDelay(300, withSpring(1, { damping: 12, stiffness: 140 }));
    }

    const timer = setTimeout(() => hideWelcome(), WELCOME_LIFETIME_MS);
    welcomeTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [welcomeVisible, hideWelcome, reduceMotion, welcomeOpacity, welcomeScale]);

  const welcomeAnimStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [{ scale: welcomeScale.value }],
  }));

  // ─── Попап-расшифровка «буква + слово» (только режим картинок) ───
  // Появляется после успешного матча в левом верхнем углу — там же, где
  // приветственное видео: к этому моменту оно уже погасло (любое касание
  // гасит его раньше, а матч без касания не собрать).
  const [popupInfo, setPopupInfo] = useState<{ letter: string; word: string } | null>(null);
  const popupOpacity = useSharedValue(0);
  const popupScale = useSharedValue(0.8);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showEmojiPopup = useCallback((tile: TileType) => {
    // Только в режиме картинок и только со словом-расшифровкой
    if (tileModeRef.current !== 'emoji' || !tile.word) return;
    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
    setPopupInfo({ letter: tile.letter, word: tile.word });
  }, []);

  // Появление пружиной, автоскрытие через 2 секунды.
  // «Уменьшить движение» — без пружин, значения сразу конечные.
  useEffect(() => {
    if (popupInfo) {
      if (reduceMotionRef.current) {
        popupOpacity.value = 1;
        popupScale.value = 1;
      } else {
        popupOpacity.value = withTiming(1, { duration: 200 });
        popupScale.value = withSpring(1, { damping: 12, stiffness: 140 });
      }
      popupTimerRef.current = setTimeout(() => {
        popupTimerRef.current = null;
        setPopupInfo(null);
      }, POPUP_LIFETIME_MS);
    } else {
      if (reduceMotionRef.current) {
        popupOpacity.value = 0;
        popupScale.value = 0.8;
      } else {
        popupOpacity.value = withTiming(0, { duration: 200 });
        popupScale.value = withTiming(0.8, { duration: 200 });
      }
    }
  }, [popupInfo, popupOpacity, popupScale]);

  const popupAnimStyle = useAnimatedStyle(() => ({
    opacity: popupOpacity.value,
    transform: [{ scale: popupScale.value }],
  }));

  // ─── Анимационные значения на каждую клетку ─────────────
  const scalesRef = useRef<Animated.Value[][] | null>(null);
  if (scalesRef.current === null) {
    scalesRef.current = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => new Animated.Value(1)),
    );
  }
  const scales = scalesRef.current!;

  const translationsRef = useRef<Animated.ValueXY[][] | null>(null);
  if (translationsRef.current === null) {
    translationsRef.current = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => new Animated.ValueXY()),
    );
  }
  const translations = translationsRef.current!;

  const gridRef = useRef(grid);
  gridRef.current = grid;
  // Текущий набор кубиков — для колбэков (каскады читают кубик по индексу сетки)
  const tilesRef = useRef(tiles);
  tilesRef.current = tiles;
  const draggingRef = useRef<CellPos | null>(null);
  draggingRef.current = dragging;
  const hoverRef = useRef<CellPos | null>(null);
  hoverRef.current = hover;
  const collectedRef = useRef(collected);
  collectedRef.current = collected;
  const busyRef = useRef(false);
  const matchedCountRef = useRef(0);
  const burstIdRef = useRef(1);
  const grabOffsetRef = useRef({ dx: 0, dy: 0 });

  // Общие таймеры с автоочисткой (хук из hooks/useTimers — как в study)
  const { schedule, clearAll } = useTimers();

  // ─── Повторная озвучка собранной плитки — только mp3 (волна B) ──
  // Цепочка «Буква X» → слоги: handle playVoiceSequence + свои отложенные
  // шаги под токен. Новый тап бампит токен — отложенные слоги прежнего
  // тапа дальше не играют (без наезда «Буква А» на слоги «Кота»).
  const replayVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const replayChainRef = useRef(0);

  /** Сообщить об отсутствующей mp3 (без TTS-подмены — решение владельца). */
  const reportMissingVoice = useCallback(
    (kind: 'letter' | 'word' | 'syllable' | 'action', key: string) => {
      if (__DEV__) console.warn(`[match3] нет mp3: ${kind}/${key}`);
    },
    [],
  );

  // ─── Полёт звезды к прогресс-кругу (паттерн из study) ──
  const rootRef = useRef<View>(null);
  const boardRef = useRef<View>(null);
  const progressRef = useRef<View>(null);
  const starSize = r.s(r.isSmall ? 24 : 32);
  const [starVisible, setStarVisible] = useState(false);
  const starX = useRef(new Animated.Value(0)).current;
  const starY = useRef(new Animated.Value(0)).current;
  const starOpacity = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0.5)).current;

  // Пульс счёта/прогресса и поп-ин карточек «Собрано»
  const scoreBump = useRef(new Animated.Value(1)).current;
  const progressPulse = useRef(new Animated.Value(1)).current;
  const collectScalesRef = useRef<Animated.Value[] | null>(null);
  if (collectScalesRef.current === null) {
    // Пружинка на каждый кубик текущего набора (SET_SIZE)
    collectScalesRef.current = Array.from({ length: SET_SIZE }, () => new Animated.Value(1));
  }
  const collectScales = collectScalesRef.current!;
  const prevCollectedRef = useRef<Set<number>>(new Set());

  const updateDragging = useCallback((pos: CellPos | null) => {
    draggingRef.current = pos;
    setDragging(pos);
  }, []);

  const clearHover = useCallback(() => {
    hoverRef.current = null;
    setHover(null);
  }, []);

  // Волна появления поля: кубики всплывают по диагонали
  const popInWave = useCallback(() => {
    const stagger = reduceMotionRef.current ? 0 : 22;
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        if (stagger > 0) {
          scales[rr][cc].setValue(0.2);
          const delay = (rr + cc) * stagger;
          schedule(() => {
            Animated.spring(scales[rr][cc], {
              toValue: 1,
              friction: 5,
              tension: 120,
              useNativeDriver: true,
            }).start();
          }, delay);
        } else {
          scales[rr][cc].setValue(1);
        }
      }
    }
    return stagger * 6;
  }, [schedule, scales]);

  // Счёт «подпрыгивает» при изменении
  useEffect(() => {
    if (score === 0 || reduceMotion) return;
    Animated.sequence([
      Animated.spring(scoreBump, { toValue: 1.3, friction: 4, tension: 160, useNativeDriver: true }),
      Animated.spring(scoreBump, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [score, scoreBump, reduceMotion]);

  // Прогресс-круг пульсирует при заполнении
  useEffect(() => {
    if (starProgress === 0 || reduceMotion) return;
    Animated.sequence([
      Animated.spring(progressPulse, { toValue: 1.1, friction: 4, tension: 160, useNativeDriver: true }),
      Animated.spring(progressPulse, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [starProgress, progressPulse, reduceMotion]);

  // Новые карточки «Собрано» всплывают пружиной
  useEffect(() => {
    const added: number[] = [];
    collected.forEach((i) => {
      if (!prevCollectedRef.current.has(i)) added.push(i);
    });
    prevCollectedRef.current = collected;
    if (added.length === 0 || reduceMotion) return;
    added.forEach((i) => {
      collectScales[i].setValue(0.2);
      Animated.spring(collectScales[i], {
        toValue: 1,
        friction: 4,
        tension: 130,
        useNativeDriver: true,
      }).start();
    });
  }, [collected, collectScales, reduceMotion]);

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('match3');
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setBestScore(b.match3Score ?? 0));

      // Вернулись — возобновляем приветственное видео, если оно ещё живёт
      if (welcomeVisibleRef.current) {
        try {
          welcomePlayerRef.current?.play();
        } catch {}
      }

      // Голосовое задание при входе — дети не читают подсказку
      schedule(() => {
        void playActionSound('peretashikartinkiisoberitrivryad').then((played) => {
          if (!played) {
            Speech.speak('Перетащи картинки и собери три в ряд!', {
              language: 'ru-RU',
              pitch: 1.1,
              rate: 0.9,
            });
          }
        });
      }, 250);

      // Волна появления поля при входе
      schedule(() => popInWave(), 300);

      return () => {
        clearAll();
        // Гасим приветствие: таймер фейда не должен «выстрелить» после ухода
        if (welcomeTimerRef.current) {
          clearTimeout(welcomeTimerRef.current);
          welcomeTimerRef.current = null;
        }
        // Ушли с экрана — глушим фоновое декоративное видео (как в study)
        try {
          welcomePlayerRef.current?.pause();
        } catch {}
        setBursts([]);
        updateDragging(null);
        clearHover();
        // Если ушли с экрана посреди каскада — поле может «залипнуть» без этого сброса
        busyRef.current = false;
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            translations[rr][cc].setValue({ x: 0, y: 0 });
            scales[rr][cc].setValue(1);
          }
        }
        // Ушли с экрана — гасим попап-расшифровку, таймер не должен «выстрелить»
        if (popupTimerRef.current) {
          clearTimeout(popupTimerRef.current);
          popupTimerRef.current = null;
        }
        setPopupInfo(null);
        // Цепочка тапа по собранной плитке не дочитывается после ухода
        replayVoiceRef.current?.cancel();
        replayVoiceRef.current = null;
        replayChainRef.current += 1;
        stopSyllableSound();
        stopLetterSound();
        Speech.stop();
        stopActionSound();
      };
    }, [
      clearAll,
      clearHover,
      popInWave,
      schedule,
      scales,
      translations,
      updateDragging,
    ]),
  );

  const resetScales = useCallback(() => {
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        scales[rr][cc].setValue(1);
      }
    }
  }, [scales]);

  // ─── Полёт звезды от сгоревшего кубика к прогресс-кругу (как в study) ───
  const animateStarFly = useCallback(
    (startX: number, startY: number, endX: number, endY: number) => {
      setStarVisible(true);
      starX.setValue(startX);
      starY.setValue(startY);
      starOpacity.setValue(0);
      starScale.setValue(0.5);

      Animated.parallel([
        Animated.timing(starOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(starScale, { toValue: 1.4, friction: 4, tension: 100, useNativeDriver: true }),
      ]).start(() => {
        Animated.parallel([
          Animated.timing(starX, {
            toValue: endX,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starY, {
            toValue: endY,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starOpacity, {
            toValue: 0,
            duration: 300,
            delay: 550,
            useNativeDriver: true,
          }),
          Animated.timing(starScale, { toValue: 0.6, duration: 800, useNativeDriver: true }),
        ]).start(() => setStarVisible(false));
      });
    },
    [starOpacity, starScale, starX, starY],
  );

  // boardX/boardY — центр кубика в координатах сетки (как у взрывов)
  const flyStar = useCallback(
    async (boardX: number, boardY: number) => {
      if (reduceMotionRef.current) return;
      const [root, board, to] = await Promise.all([
        measure(rootRef.current),
        measure(boardRef.current),
        measure(progressRef.current),
      ]);
      if (!root || !board || !to) return;
      const sx = board.x - root.x + cellGap + boardX - starSize / 2;
      const sy = board.y - root.y + cellGap + boardY - starSize / 2;
      const ex = to.x - root.x + to.width / 2 - starSize / 2;
      const ey = to.y - root.y + to.height / 2 - starSize / 2;
      animateStarFly(sx, sy, ex, ey);
    },
    [animateStarFly, cellGap, starSize],
  );

  // ─── Перезапуск поля (кнопка «Перемешать» и нет ходов) ───
  const restartBoard = useCallback(() => {
    updateDragging(null);
    clearHover();
    setBursts([]);
    // Новое поле — бомб нет (старые сгорели вместе со старым полем)
    setBombsSynced(new Set());
    // Мега-бомба от старого поля больше не нужна
    setMegaBombSynced(false);

    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        translations[rr][cc].setValue({ x: 0, y: 0 });
      }
    }

    // Автоперезапуск «нет ходов»: расклад свежий, набор тот же —
    // смена набора только у новой игры (кнопка 🔀 / смена режима)
    const waveMs = popInWave();
    setGrid(createInitialGrid(tilesRef.current.length));
    schedule(() => {
      busyRef.current = false;
    }, 240 + waveMs);
  }, [clearHover, popInWave, schedule, setBombsSynced, setMegaBombSynced, translations, updateDragging]);

  // ─── Новая игра: новый случайный набор + свежее поле ─────
  // Вызывается при смене режима, по кнопке «Перемешать» и при входе
  // с сохранённым режимом букв. Раньше набор кубиков (5 эмодзи) был
  // фиксированным — теперь каждая игра играет своей шестёркой (задача 2).
  const startNewGame = useCallback(
    (mode: TileMode) => {
      // Набор под режим: картинки — случайные эмодзи, буквы — случайные буквы
      const nextTiles = mode === 'emoji' ? buildEmojiTiles() : buildLetterTiles();
      tilesRef.current = nextTiles;
      setTiles(nextTiles);

      // Индексы «Собрано» относились к старому набору — обнуляем
      const emptyCollected = new Set<number>();
      collectedRef.current = emptyCollected;
      setCollected(emptyCollected);

      updateDragging(null);
      clearHover();
      setBursts([]);
      // Новое поле — бомб нет (старые сгорели вместе со старым набором)
      setBombsSynced(new Set());
      // Мега-бомба от старого набора больше не нужна
      setMegaBombSynced(false);
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          translations[rr][cc].setValue({ x: 0, y: 0 });
        }
      }
      // Волна пересборки — на это время блокируем взаимодействия
      busyRef.current = true;
      const waveMs = popInWave();
      setGrid(createInitialGrid(nextTiles.length));
      schedule(() => {
        busyRef.current = false;
      }, 240 + waveMs);
    },
    [clearHover, popInWave, schedule, setBombsSynced, setMegaBombSynced, translations, updateDragging],
  );

  // ─── Очки и прогресс звёзд после очистки клеток ─────────
  // Используется и обычным матчем, и детонацией бомбы.
  // points — начисляемые очки, clearedCount — сколько кубиков снято (для звёзд),
  // src — взрыв, от которого лететь звезде.
  const awardMatch = useCallback(
    (points: number, clearedCount: number, src?: BurstDef) => {
      setScore((prevScore) => {
        const newScore = prevScore + points;
        updateBestScore('match3Score', newScore, 'max').then((result) => {
          if (result.updated) setBestScore(result.current);
        });
        return newScore;
      });

      const beforeStars = Math.floor(matchedCountRef.current / STARS_PER_MATCH);
      matchedCountRef.current += clearedCount;
      const afterStars = Math.floor(matchedCountRef.current / STARS_PER_MATCH);
      setStarProgress(matchedCountRef.current % STARS_PER_MATCH);
      if (afterStars > beforeStars) {
        const gained = afterStars - beforeStars;
        playSfx('star');
        // Звезда летит от сгоревшего кубика к прогресс-кругу (как в study)
        if (src) flyStar(src.x, src.y);
        (async () => {
          const total = await addStars(gained);
          setStars(total);
        })();
      }
    },
    [flyStar],
  );

  // ─── Схлопывание поля: сжечь клетки → гравитация → анимации ───
  // Общий шаг для каскада матчей и взрыва бомбы. Бомбы при этом
  // «едут» вместе с кубиками: сгоревшая убирается, упавшая — меняет ключ.
  const collapseGrid = useCallback(
    (startGrid: Grid, cleared: Set<string>, reduced: boolean): Grid => {
      const cleaned: Grid = startGrid.map((row, rr) =>
        row.map((tile, cc) => (cleared.has(`${rr}-${cc}`) ? null : tile)),
      );
      const g = applyGravity(cleaned, tilesRef.current.length);

      const nextBombs = new Set<string>();
      bombsRef.current.forEach((k) => {
        if (!cleared.has(k)) nextBombs.add(k);
      });
      // moves идут снизу вверх по каждой колонке — перенос корректен
      g.moves.forEach(({ from, to }) => {
        const fk = `${from.r}-${from.c}`;
        if (nextBombs.has(fk)) {
          nextBombs.delete(fk);
          nextBombs.add(`${to.r}-${to.c}`);
        }
      });
      setBombsSynced(nextBombs);

      resetScales();
      setGrid(g.grid);

      if (!reduced) {
        // Старые кубики падают на освободившиеся места
        g.moves.forEach(({ from, to }) => {
          const t = translations[to.r][to.c];
          t.setValue({ x: 0, y: -(to.r - from.r) * cellSize });
          Animated.timing(t.y, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        });
        // Новые кубики влетают сверху и «пружинятся»
        g.spawned.forEach(({ r: sr, c: sc, fall }) => {
          const t = translations[sr][sc];
          t.setValue({ x: 0, y: -(fall * cellSize) });
          Animated.timing(t.y, {
            toValue: 0,
            duration: 330,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
          scales[sr][sc].setValue(0.4);
          Animated.spring(scales[sr][sc], {
            toValue: 1,
            friction: 6,
            tension: 130,
            useNativeDriver: true,
          }).start();
        });
      }

      return g.grid;
    },
    [cellSize, resetScales, scales, setBombsSynced, translations],
  );

  // ─── Появление бомбы (на стабильном поле, после каскада) ───
  const maybeSpawnBomb = useCallback(
    (g: Grid) => {
      if (bombsRef.current.size > 0) return; // на поле одновременно одна бомба
      if (bombChargeRef.current < BOMB_AFTER_MATCHES) return;
      if (Math.random() >= BOMB_CHANCE) return;

      const candidates: string[] = [];
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const k = `${rr}-${cc}`;
          if (g[rr][cc] !== null && !bombsRef.current.has(k)) candidates.push(k);
        }
      }
      if (candidates.length === 0) return;

      const key = candidates[Math.floor(Math.random() * candidates.length)];
      const next = new Set(bombsRef.current);
      next.add(key);
      setBombsSynced(next);
      bombChargeRef.current = 0;

      // Звуковой сигнал появления — ребёнок не читает, заметит по звуку и пульсации
      playSfx('star');
    },
    [setBombsSynced],
  );

  // ─── Каскады: матчи → взрыв → падение → новые кубики ─────
  const processCascades = useCallback(
    (startGrid: Grid, chainLevel: number) => {
      const matched = findMatches(startGrid);

      if (matched.size === 0) {
        if (!hasPossibleMoves(startGrid)) {
          // Deadlock: ходов нет. Раньше поле тихо пересобиралось само
          // (schedule(restartBoard, 420)) — ребёнок видел «игра сама
          // перезапустилась». Теперь показываем мега-бомбу: спасение —
          // тап по ней (или 🔀 / смена режима). Поле остаётся заблокировано.
          schedule(() => {
            setMegaBombSynced(true);
            playSfx('star');
            Speech.stop();
            void playActionSound('najminabolshuyubombu').then((played) => {
              if (!played) {
                Speech.speak('Нажми на большую бомбу!', {
                  language: 'ru-RU',
                  pitch: 1.1,
                  rate: 0.9,
                });
              }
            });
          }, 420);
        } else {
          // Поле стабильно — проверка появления бомбы (одна за раз)
          maybeSpawnBomb(startGrid);
          busyRef.current = false;
        }
        return;
      }

      playSfx('pop');
      if (chainLevel > 0) {
        schedule(() => playSfx('star'), 120);
      }

      if (chainLevel === 0) {
        // Успешный ход игрока — копим «заряд» для бомбы
        bombChargeRef.current += 1;

        const tileIdx = firstTileInMatches(startGrid, matched);
        const tile: TileType | undefined =
          tileIdx !== null ? tilesRef.current[tileIdx] : undefined;
        if (tileIdx !== null && tile) {
          // Голосовое сопровождение матча — только короткая похвала.
          // Буквы и слова больше не озвучиваются при лопании кубиков:
          // расшифровка «А — Арбуз» осталась визуальной (попап).
          Speech.stop();
          void playActionSound('molodec').then((played) => {
            if (!played) {
              Speech.speak('Молодец!', {
                language: 'ru-RU',
                pitch: 1.2,
                rate: 1.0,
              });
            }
          });

          // Режим картинок: попап-расшифровка «А — Арбуз» (только визуально)
          if (tileModeRef.current === 'emoji') {
            showEmojiPopup(tile);
          }

          if (!collectedRef.current.has(tileIdx)) {
            const next = new Set(collectedRef.current);
            next.add(tileIdx);
            collectedRef.current = next;
            setCollected(next);

            // Весь набор собран — мини-праздник (как win-экран в memory)
            if (next.size === tilesRef.current.length) {
              schedule(() => {
                playSfx('win');
                Speech.stop();
                void playActionSound('umnizavsebukvisobranu').then((played) => {
                  if (!played) {
                    Speech.speak('Умница! Все буквы собраны!', {
                      language: 'ru-RU',
                      pitch: 1.3,
                      rate: 0.95,
                    });
                  }
                });
              }, 2300);
            }
          }
        }
      }

      // Взрывы + «сжатие» кубиков (при «Уменьшить движение» — просто исчезают)
      const reduced = reduceMotionRef.current;
      const newBursts: BurstDef[] = [];
      matched.forEach((key) => {
        const [rr, cc] = key.split('-').map(Number);
        const t = startGrid[rr][cc];
        const burstTile = t !== null ? tilesRef.current[t] : undefined;
        newBursts.push({
          id: burstIdRef.current++,
          x: cc * cellSize + cellSize / 2,
          y: rr * cellSize + cellSize / 2,
          color: burstTile ? burstTile.color : APP_THEME.accentYellow,
        });
        if (reduced) {
          Animated.timing(scales[rr][cc], {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.sequence([
            Animated.timing(scales[rr][cc], {
              toValue: 1.25,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scales[rr][cc], {
              toValue: 0,
              duration: 200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start();
        }
      });
      if (!reduced) setBursts((prev) => [...prev, ...newBursts]);

      const points = matched.size * (chainLevel + 1);
      awardMatch(points, matched.size, newBursts[0]);

      schedule(() => {
        const g = collapseGrid(startGrid, matched, reduced);
        schedule(() => processCascades(g, chainLevel + 1), 330);
      }, 350);
    },
    [
      awardMatch,
      cellSize,
      collapseGrid,
      maybeSpawnBomb,
      schedule,
      scales,
      setMegaBombSynced,
      showEmojiPopup,
    ],
  );

  // ─── Детонация бомбы: вся строка ИЛИ колонка (направление случайно) ───
  const detonateBomb = useCallback(
    (pos: CellPos) => {
      const key = `${pos.r}-${pos.c}`;
      if (!bombsRef.current.has(key)) return;
      if (busyRef.current) return; // занято каскадом/свопом — дождаться
      busyRef.current = true;

      hideWelcome(true);

      const horizontal = Math.random() < 0.5;
      const cleared = new Set<string>();
      if (horizontal) {
        for (let cc = 0; cc < GRID_SIZE; cc++) cleared.add(`${pos.r}-${cc}`);
      } else {
        for (let rr = 0; rr < GRID_SIZE; rr++) cleared.add(`${rr}-${pos.c}`);
      }
      // Сама бомба уже «уходит» — её ключ убираем из множества сразу
      const nextBombs = new Set(bombsRef.current);
      nextBombs.delete(key);
      setBombsSynced(nextBombs);

      // Эффект: звук/вибрация + «Молодец!» + вспышка 💥 в каждой клетке линии
      playSfx('explosion');
      Speech.stop();
      void playActionSound('molodec').then((played) => {
        if (!played) {
          Speech.speak('Молодец!', {
            language: 'ru-RU',
            pitch: 1.25,
            rate: 1,
          });
        }
      });

      const reduced = reduceMotionRef.current;
      const newBursts: BurstDef[] = [];
      cleared.forEach((k) => {
        const [rr, cc] = k.split('-').map(Number);
        newBursts.push({
          id: burstIdRef.current++,
          x: cc * cellSize + cellSize / 2,
          y: rr * cellSize + cellSize / 2,
          color: APP_THEME.accentOrange,
          emoji: '💥',
        });
        if (reduced) {
          Animated.timing(scales[rr][cc], {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.sequence([
            Animated.timing(scales[rr][cc], {
              toValue: 1.3,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scales[rr][cc], {
              toValue: 0,
              duration: 200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start();
        }
      });
      if (!reduced) setBursts((prev) => [...prev, ...newBursts]);

      // +1 очко за каждую клетку линии (как обычный матч без цепной надбавки)
      awardMatch(cleared.size, cleared.size, newBursts[0]);

      // 300мс — даём вспышке разыграться, затем пересборка поля и каскад
      schedule(() => {
        const cur = gridRef.current;
        // Сжигаем только непустые клетки линии (иначе гравитация считает лишние)
        const realCleared = new Set<string>();
        cleared.forEach((k) => {
          const [rr, cc] = k.split('-').map(Number);
          if (cur[rr][cc] !== null) realCleared.add(k);
        });
        const g = collapseGrid(cur, realCleared, reduced);
        // chainLevel = 1: продолжение «цепочки» бомбы — без нового баннера буквы,
        // чтобы не перебивать «Молодец!» от взрыва
        schedule(() => processCascades(g, 1), 330);
      }, 300);
    },
    [
      awardMatch,
      cellSize,
      collapseGrid,
      hideWelcome,
      processCascades,
      schedule,
      scales,
      setBombsSynced,
    ],
  );

  // ─── Мега-бомба: взрыв ВСЕХ плиток (спасение от deadlock) ───
  const explodeAllTiles = useCallback(() => {
    const reduced = reduceMotionRef.current;
    const newBursts: BurstDef[] = [];
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        newBursts.push({
          id: burstIdRef.current++,
          x: cc * cellSize + cellSize / 2,
          y: rr * cellSize + cellSize / 2,
          color: APP_THEME.accentOrange,
          emoji: '💥',
        });
        // Каждая плитка схлопывается (при «Уменьшить движение» — просто гаснет)
        if (reduced) {
          Animated.timing(scales[rr][cc], {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.sequence([
            Animated.timing(scales[rr][cc], {
              toValue: 1.3,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scales[rr][cc], {
              toValue: 0,
              duration: 200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start();
        }
      }
    }
    if (!reduced) setBursts((prev) => [...prev, ...newBursts]);

    // Очки за каждую плитку поля (без прогресса круга — звезда отдельной наградой)
    awardMatch(GRID_SIZE * GRID_SIZE, 0);

    // 400мс — даём взрыву разыграться, затем свежее поле: restartBoard
    // сам создаёт расклад с гарантированным ходом и снимает busyRef
    schedule(() => restartBoard(), 400);
  }, [awardMatch, cellSize, restartBoard, scales, schedule]);

  const handleMegaBombPress = useCallback(() => {
    if (!megaBombRef.current) return; // бомбы нет / уже взорвана
    setMegaBombSynced(false);
    busyRef.current = true;

    playSfx('big_bomb');
    safeHaptic(Haptics.ImpactFeedbackStyle.Heavy);

    Speech.stop();
    void playActionSound('bumvseplitkivzorvalis').then((played) => {
      if (!played) {
        Speech.speak('Бум! Все плитки взорвались!', {
          language: 'ru-RU',
          pitch: 1.2,
          rate: 0.9,
        });
      }
    });

    // Награда за спасение: +1 ⭐ напрямую в копилку (мимо прогресс-круга)
    (async () => {
      const total = await addStars(1);
      setStars(total);
    })();

    explodeAllTiles();
  }, [explodeAllTiles, safeHaptic, setMegaBombSynced]);

  const removeBurst = useCallback((id: number) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // ─── Перетаскивание ─────────────────────────────────────
  // Кубик возвращается на место без обмена
  const snapBack = useCallback(
    (rr: number, cc: number) => {
      const t = translations[rr][cc];
      Animated.parallel([
        Animated.spring(t.x, { toValue: 0, friction: 6, tension: 200, useNativeDriver: true }),
        Animated.spring(t.y, { toValue: 0, friction: 6, tension: 200, useNativeDriver: true }),
        Animated.spring(scales[rr][cc], {
          toValue: 1,
          friction: 5,
          tension: 150,
          useNativeDriver: true,
        }),
      ]).start();
      updateDragging(null);
      clearHover();
    },
    [clearHover, scales, translations, updateDragging],
  );

  // Обмен двух соседей с анимацией; без матча — плавный возврат
  const trySwap = useCallback(
    (a: CellPos, b: CellPos) => {
      if (busyRef.current) {
        snapBack(a.r, a.c);
        return;
      }
      busyRef.current = true;

      const ox = (b.c - a.c) * cellSize;
      const oy = (b.r - a.r) * cellSize;
      const ta = translations[a.r][a.c];
      const tb = translations[b.r][b.c];

      // Обмен местами (кубик A едет к B, B — к A)
      Animated.parallel([
        Animated.timing(ta.x, { toValue: ox, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(ta.y, { toValue: oy, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(tb.x, { toValue: -ox, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(tb.y, { toValue: -oy, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (!finished) {
          busyRef.current = false;
          return;
        }

        const currentGrid = gridRef.current;
        const swapped = swapCells(currentGrid, a, b);
        ta.setValue({ x: 0, y: 0 });
        tb.setValue({ x: 0, y: 0 });
        setGrid(swapped);
        updateDragging(null);
        clearHover();
        Animated.timing(scales[a.r][a.c], { toValue: 1, duration: 120, useNativeDriver: true }).start();

        if (findMatches(swapped).size > 0) {
          // Бомба «переезжает» вместе с кубиком на новую позицию
          const ka = `${a.r}-${a.c}`;
          const kb = `${b.r}-${b.c}`;
          const bombA = bombsRef.current.has(ka);
          const bombB = bombsRef.current.has(kb);
          if (bombA !== bombB) {
            const next = new Set(bombsRef.current);
            if (bombA) {
              next.delete(ka);
              next.add(kb);
            } else {
              next.delete(kb);
              next.add(ka);
            }
            setBombsSynced(next);
          }
          schedule(() => processCascades(swapped, 0), 80);
        } else {
          // Не собралось — кубики плавно едут обратно
          playSfx('wrong');
          ta.setValue({ x: ox, y: oy });
          tb.setValue({ x: -ox, y: -oy });
          Animated.parallel([
            Animated.timing(ta.x, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(ta.y, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(tb.x, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(tb.y, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ]).start(({ finished: revertDone }) => {
            if (revertDone) setGrid(currentGrid);
            busyRef.current = false;
          });
        }
      });
    },
    [
      cellSize,
      clearHover,
      processCascades,
      schedule,
      scales,
      setBombsSynced,
      snapBack,
      translations,
      updateDragging,
    ],
  );

  // Отпускание кубика: обмен, если палец на соседе
  const finishDrag = useCallback(
    (rr: number, cc: number, dx: number, dy: number) => {
      const target = getDropTarget(rr, cc, dx, dy, cellSize);
      clearHover();
      if (target) {
        trySwap({ r: rr, c: cc }, target);
      } else {
        snapBack(rr, cc);
      }
    },
    [cellSize, clearHover, snapBack, trySwap],
  );

  // PanResponder на каждую клетку. Обмен — перетаскиванием:
  // тап по кубику (без движения) остаётся Pressable — без озвучки буквы,
  // по тапу детонирует бомба, любое взаимодействие гасит приветственное видео.
  const pans = useMemo(() => {
    const make = (rr: number, cc: number) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gs) =>
          !busyRef.current &&
          draggingRef.current === null &&
          gridRef.current[rr][cc] !== null &&
          Math.abs(gs.dx) + Math.abs(gs.dy) > DRAG_START_SLOP,
        onPanResponderGrant: (_evt, gs) => {
          grabOffsetRef.current = { dx: gs.dx, dy: gs.dy };
          // Начали таскать — скрываем приветствие СРАЗУ (задача 2)
          hideWelcome(true);
          updateDragging({ r: rr, c: cc });
          playSfx('click');
          // Кубик «взялся» — приподнялся
          Animated.spring(scales[rr][cc], {
            toValue: 1.15,
            friction: 5,
            tension: 150,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderMove: (_evt, gs) => {
          const rawDx = gs.dx - grabOffsetRef.current.dx;
          const rawDy = gs.dy - grabOffsetRef.current.dy;
          const limit = cellSize * 1.15;
          translations[rr][cc].x.setValue(clamp(rawDx, -limit, limit));
          translations[rr][cc].y.setValue(clamp(rawDy, -limit, limit));

          // Подсветка соседа-цели
          const target = getDropTarget(rr, cc, rawDx, rawDy, cellSize);
          if (target?.r !== hoverRef.current?.r || target?.c !== hoverRef.current?.c) {
            hoverRef.current = target;
            setHover(target);
          }
        },
        onPanResponderRelease: (_evt, gs) => {
          finishDrag(
            rr,
            cc,
            gs.dx - grabOffsetRef.current.dx,
            gs.dy - grabOffsetRef.current.dy,
          );
        },
        onPanResponderTerminate: () => {
          snapBack(rr, cc);
        },
        onPanResponderTerminationRequest: () => true,
      });

    return Array.from({ length: GRID_SIZE }, (_, rr) =>
      Array.from({ length: GRID_SIZE }, (_, cc) => make(rr, cc)),
    );
  }, [cellSize, finishDrag, hideWelcome, snapBack, scales, translations, updateDragging]);

  const handleShuffle = useCallback(() => {
    // При deadlock поле заблокировано (busyRef), но 🔀 остаётся выходом
    // наравне с мега-бомбой
    if (draggingRef.current) return;
    if (busyRef.current && !megaBombRef.current) return;
    hideWelcome(true);
    playSfx('click');
    // «Перемешать» = новая игра со свежим случайным набором (задача 2)
    startNewGame(tileMode);
  }, [hideWelcome, startNewGame, tileMode]);

  // ─── Переключение режима: эмодзи ↔ буквы ─────────────────
  // Смена режима — как новая игра: случайный набор под выбранный режим
  // и свежее поле. Выбор сохраняем в AsyncStorage.
  const handleModeChange = useCallback(
    (newMode: TileMode) => {
      if (newMode === tileMode) return;
      if (draggingRef.current) return;
      // При deadlock режимы тоже остаются выходом (как 🔀)
      if (busyRef.current && !megaBombRef.current) return;
      playSfx('click');
      setTileMode(newMode);
      AsyncStorage.setItem(TILE_MODE_KEY, newMode);
      startNewGame(newMode);
    },
    [startNewGame, tileMode],
  );

  // Загрузка сохранённого режима при монтировании. Если сохранён режим
  // букв — сразу пересобираем набор (стартовый собирали из эмодзи).
  // Флаг boardInitRef: эффект должен отработать РОВНО один раз. Без него
  // повторный запуск (StrictMode на web, повторный промис) пересобирал
  // поле без действий пользователя — причина «самоперезапуска» №2.
  const boardInitRef = useRef(false);
  useEffect(() => {
    if (boardInitRef.current) return;
    boardInitRef.current = true;
    AsyncStorage.getItem(TILE_MODE_KEY).then((saved) => {
      if (saved === 'letter' || saved === 'emoji') {
        setTileMode(saved);
        if (saved !== tileModeRef.current) startNewGame(saved);
      }
    });
  }, [startNewGame]);

  const progressPercent = Math.round((starProgress / STARS_PER_MATCH) * 100);
  const isOnRecord = score > 0 && score >= bestScore;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        <View ref={rootRef} style={styles.root}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />
          <View style={{ flex: 1 }} />

          <View style={[styles.scoreGroup, { gap: r.s(6) }]}>
            <View style={[styles.scoreBox, { minWidth: scoreBoxMinW }]}>
              <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Очки</Text>
              <Animated.Text
                style={[
                  styles.scoreValue,
                  {
                    fontSize: scoreValueSize,
                    // Рекорд побит — очки подсвечиваются золотом с 🔥,
                    // чтобы не дублировать плашку «Рекорд» рядом
                    color: isOnRecord ? APP_THEME.accentGold : APP_THEME.accentBlue,
                    transform: [{ scale: scoreBump }],
                  },
                ]}
              >
                {isOnRecord ? `🔥 ${score}` : score}
              </Animated.Text>
            </View>

            <View style={[styles.scoreBox, { minWidth: scoreBoxMinW }]}>
              <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Рекорд</Text>
              <Text
                style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
              >
                🏅 {bestScore}
              </Text>
            </View>

            <View style={[styles.scoreBox, { minWidth: scoreBoxMinW }]}>
              <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Звёзды</Text>
              <Text
                style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
              >
                ⭐ {stars}
              </Text>
            </View>
          </View>

          <MusicButton />
        </View>

        <View style={[styles.hintBar, { height: hintBarH }]}>
          <Text style={[styles.hintText, { fontSize: hintTextSize }]}>
            {tileMode === 'letter' ? 'Перетащи букву на соседнюю' : 'Перетащи картинку на соседнюю'}
          </Text>
        </View>

        {/* Приветственное видео-иконка (появляется при входе, гаснет сама или при тапе) */}
        {showWelcomeVideo && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.welcomeVideoWrap,
              {
                width: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                height: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                borderRadius: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72) / 2,
                top: topBarH + r.s(8),
                left: paddingH,
              },
              welcomeAnimStyle,
            ]}
          >
            <VideoWithPoster
              player={welcomePlayer}
              poster={EVENT_POSTERS.magik}
              style={{
                width: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                height: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
              }}
              contentFit="cover"
            />
          </Reanimated.View>
        )}

        {/* Попап-расшифровка эмодзи: «А — Арбуз» (задача 3, только режим картинок).
            Левый верхний угол — где приветственное видео: к матчу оно уже погасло. */}
        {popupInfo && tileMode === 'emoji' && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.emojiPopup,
              {
                top: topBarH + r.s(8),
                left: paddingH,
                paddingHorizontal: r.s(12),
                paddingVertical: r.s(8),
                gap: r.s(8),
                borderRadius: SIZES.radiusLg,
              },
              popupAnimStyle,
            ]}
          >
            <Text style={[styles.emojiPopupLetter, { fontSize: popupLetterSize }]}>
              {popupInfo.letter}
            </Text>
            <Text style={[styles.emojiPopupWord, { fontSize: popupWordSize }]}>
              {popupInfo.word}
            </Text>
          </Reanimated.View>
        )}

        {/* Основная зона */}
        <View style={[styles.mainArea, { paddingHorizontal: paddingH }]}>
          {/* ЛЕВАЯ ПАНЕЛЬ */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Собрано</Text>
            {tiles.map((t, i) => {
              const isCollected = collected.has(i);
              return (
                <Animated.View
                  key={i}
                  style={{ transform: [{ scale: collectScales[i] }] }}
                >
                  <TouchableOpacity
                    disabled={!isCollected}
                    activeOpacity={0.7}
                    onPress={() => {
                      // Повторная озвучка буквы и слогов (закрепление) —
                      // только mp3: actions/bukva.mp3 + bukvi/ + slogi/.
                      // TTS убран волной B 2026-11-09 (отчёт
                      // docs/tts-audit-2026-11-09.md §P1-1); записи нет —
                      // тишина + reportMissingVoice (решение владельца).
                      playSfx('click');
                      // Новый тап гасит цепочку предыдущего: cancel()
                      // глушит action/letter + TTS, слог — руками, а
                      // отложенные шаги бампит токен.
                      replayVoiceRef.current?.cancel();
                      replayVoiceRef.current = null;
                      replayChainRef.current += 1;
                      const token = replayChainRef.current;
                      stopSyllableSound();
                      // «Буква X» склейкой: слово «Буква» —
                      // actions/bukva.mp3 (запись уже есть, не писать
                      // заново), имя буквы — bukvi/ (33/33).
                      const seq = playVoiceSequence([
                        { kind: 'action', key: 'bukva', fallback: `Буква ${t.letter}` },
                        { kind: 'letter', letter: t.letter },
                      ]);
                      replayVoiceRef.current = seq;
                      // Слоги по одному; пауза = длительность записи
                      // (SYLLABLE_DURATIONS_MS, для одинарных гласных —
                      // LETTER_DURATIONS_MS) + 200 мс зазора — не фиксированные 700.
                      let delay = seq.totalMs + 200;
                      t.syllables.forEach((syl) => {
                        const sylMs =
                          syl.length === 1
                            ? (LETTER_DURATIONS_MS[syl.toUpperCase()] ?? 700)
                            : getSyllableDuration(syl);
                        schedule(() => {
                          if (replayChainRef.current !== token) return;
                          void playSyllableSound(syl).then((played) => {
                            if (!played && replayChainRef.current === token) {
                              reportMissingVoice('syllable', syl.toLowerCase());
                            }
                          });
                        }, delay);
                        delay += sylMs + 200;
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isCollected
                        ? `Буква ${t.letter}, нажми чтобы повторить`
                        : `${t.letter}, ещё не собрано`
                    }
                    style={[
                      styles.collectCard,
                      {
                        width: panelW - r.s(12),
                        height: collectCardH,
                        borderRadius: SIZES.radiusSm,
                        marginVertical: r.s(r.isSmall ? 2 : 3),
                        backgroundColor: isCollected ? t.color : APP_THEME.surfaceMuted,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: collectEmojiSize,
                        marginRight: r.s(5),
                        opacity: isCollected ? 1 : 0.25,
                      }}
                    >
                      {t.emoji}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.collectLetter,
                        {
                          // Режим картинок: слово (Персик) вместо буквы — у разных
                          // картинок бывают одинаковые буквы (Лев/Лиса/Луна → «Л Л Л»)
                          fontSize:
                            tileMode === 'emoji'
                              ? Math.round(collectLetterSize * (r.isTablet ? 0.6 : 0.72))
                              : collectLetterSize,
                          color: isCollected ? APP_THEME.surface : APP_THEME.textMuted,
                          flexShrink: 1,
                        },
                      ]}
                    >
                      {tileMode === 'emoji' ? t.word : t.letter}
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>

          {/* ЦЕНТР — игровое поле */}
          <View style={styles.gridArea}>
            <View
              ref={boardRef}
              style={[
                styles.gridWrapper,
                {
                  padding: cellGap,
                  borderRadius: SIZES.radiusLg,
                },
              ]}
            >
              {grid.map((row, rowIdx) => (
                <View
                  key={rowIdx}
                  style={dragging?.r === rowIdx ? [styles.gridRow, styles.gridRowRaised] : styles.gridRow}
                >
                  {row.map((tileIdx, colIdx) => {
                    const isDragSource = dragging?.r === rowIdx && dragging?.c === colIdx;
                    const isTarget = hover?.r === rowIdx && hover?.c === colIdx;
                    const tile = tileIdx !== null ? tiles[tileIdx] : null;
                    // Кубик-бомба: обычный тайл + флаг бомбы на этой позиции
                    const isBomb = tile !== null && bombs.has(`${rowIdx}-${colIdx}`);
                    return (
                      <Animated.View
                        key={colIdx}
                        {...pans[rowIdx][colIdx].panHandlers}
                        style={[
                          styles.cellWrap,
                          isDragSource && styles.cellWrapRaised,
                          {
                            width: cellSize,
                            height: cellSize,
                            transform: [
                              ...translations[rowIdx][colIdx].getTranslateTransform(),
                              { scale: scales[rowIdx][colIdx] },
                            ],
                          },
                        ]}
                      >
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            // Тап без перетаскивания — БЕЗ озвучки буквы (задача 1):
                            // ребёнок часто трогает кубики, голос мешал игре.
                            if (busyRef.current || draggingRef.current || !tile) return;
                            // Любое взаимодействие гасит приветствие сразу (задача 2)
                            hideWelcome(true);
                            // Бомба детонирует по тапу, без матча 3+ (задача 3)
                            if (isBomb) {
                              detonateBomb({ r: rowIdx, c: colIdx });
                              return;
                            }
                            playSfx('click');
                          }}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          accessibilityRole="button"
                          accessibilityLabel={
                            !tile
                              ? 'Пустая клетка'
                              : isBomb
                                ? 'Бомба, нажми чтобы взорвать'
                                : `${tile.emoji}, буква ${tile.letter}`
                          }
                          style={[
                            styles.cell,
                            {
                              width: cellSize - cellGap * 2,
                              height: cellSize - cellGap * 2,
                              borderRadius: (cellSize - cellGap * 2) * 0.25,
                              backgroundColor: !tile
                                ? APP_THEME.surfaceMuted
                                : isBomb
                                  ? APP_THEME.danger
                                  : tile.color,
                            },
                            isDragSource && styles.cellSelected,
                            isTarget && styles.cellHover,
                            isBomb && styles.cellBomb,
                          ]}
                        >
                          {tile &&
                            (isBomb ? (
                              <BombFace fontSize={cellEmojiSize} reduced={reduceMotion} />
                            ) : tileMode === 'letter' ? (
                              <Text
                                style={[
                                  styles.cellLetter,
                                  {
                                    fontSize: cellEmojiSize * 0.8,
                                    // на пастельных плитках белая буква давала 1.7–3.7:1
                                    color: APP_THEME.textOnAccent,
                                  },
                                ]}
                              >
                                {tile.letter}
                              </Text>
                            ) : (
                              <Text style={[styles.cellEmoji, { fontSize: cellEmojiSize }]}>
                                {tile.emoji}
                              </Text>
                            ))}
                        </TouchableOpacity>
                      </Animated.View>
                    );
                  })}
                </View>
              ))}

              {/* Слой взрывов — поверх сетки, не мешает касаниям */}
              <View
                pointerEvents="none"
                style={[
                  styles.burstLayer,
                  {
                    left: cellGap,
                    top: cellGap,
                    width: cellSize * GRID_SIZE,
                    height: cellSize * GRID_SIZE,
                  },
                ]}
              >
                {bursts.map((b) => (
                  <Explosion
                    key={b.id}
                    id={b.id}
                    x={b.x}
                    y={b.y}
                    color={b.color}
                    emoji={b.emoji}
                    size={cellSize}
                    reduced={reduceMotion}
                    onDone={removeBurst}
                  />
                ))}
              </View>

              {/* МЕГА-БОМБА: только при deadlock (ходов нет). Пульсирует,
                  чтобы ребёнок заметил; тап — взрыв всех плиток. */}
              {megaBombVisible && (
                <Reanimated.View
                  style={[
                    styles.megaBombWrap,
                    {
                      width: megaBombSize,
                      height: megaBombSize,
                      borderRadius: megaBombSize / 2,
                      marginLeft: -megaBombSize / 2,
                      marginTop: -megaBombSize / 2,
                    },
                    bombStyle,
                  ]}
                >
                  <TouchableOpacity
                    onPress={handleMegaBombPress}
                    activeOpacity={0.8}
                    style={styles.megaBombButton}
                    accessibilityRole="button"
                    accessibilityLabel="Большая бомба, нажми чтобы взорвать все плитки"
                  >
                    <Text style={{ fontSize: megaBombSize * 0.7 }}>💣</Text>
                  </TouchableOpacity>
                </Reanimated.View>
              )}
            </View>
          </View>

          {/* ПРАВАЯ ПАНЕЛЬ */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>До звезды</Text>

            <Animated.View style={{ transform: [{ scale: progressPulse }] }}>
              <View
                ref={progressRef}
                accessibilityRole="progressbar"
                accessibilityLabel={`До звезды ${starProgress} из ${STARS_PER_MATCH}`}
                style={[
                  styles.progressCircle,
                  {
                    width: progressCircleSize,
                    height: progressCircleSize,
                    borderRadius: progressCircleSize / 2,
                    borderWidth: r.isSmall ? 3 : 4,
                    marginBottom: r.s(6),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.progressValue,
                    { fontSize: progressValueSize, lineHeight: progressValueSize + 2 },
                  ]}
                >
                  {starProgress}
                </Text>
                <Text style={[styles.progressTotal, { fontSize: progressTotalSize }]}>
                  из {STARS_PER_MATCH}
                </Text>
              </View>
            </Animated.View>

            <View
              style={[
                styles.progressBarBg,
                {
                  width: panelW - r.s(24),
                  height: r.s(6),
                  borderRadius: r.s(3),
                  marginBottom: r.s(10),
                },
              ]}
            >
              <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            </View>

            <TouchableOpacity
              style={[
                styles.shuffleButton,
                {
                  width: panelW - r.s(12),
                  height: shuffleBtnH,
                  borderRadius: SIZES.radiusMd,
                },
              ]}
              onPress={handleShuffle}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Перемешать поле"
            >
              <Text style={{ fontSize: shuffleIconSize }}>🔀</Text>
              <Text
                style={[styles.shuffleLabel, { fontSize: shuffleLabelSize, marginTop: r.s(1) }]}
              >
                Перемешать
              </Text>
            </TouchableOpacity>

            {/* Переключатель режима: эмодзи ↔ буквы — крупные кнопки (задача 1) */}
            <View style={{ marginTop: r.s(8), gap: r.s(10), width: panelW - r.s(12) }}>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  {
                    minHeight: modeBtnH,
                    backgroundColor:
                      tileMode === 'emoji' ? APP_THEME.accentGreen : APP_THEME.surfaceMuted,
                    borderRadius: SIZES.radiusMd,
                  },
                ]}
                onPress={() => handleModeChange('emoji')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Показывать эмодзи на кубиках"
                disabled={tileMode === 'emoji'}
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
              >
                <Text style={{ fontSize: modeIconSize }}>🍉</Text>
                <Text
                  style={[
                    styles.modeLabel,
                    {
                      fontSize: modeLabelSize,
                      color: tileMode === 'emoji' ? APP_THEME.surface : APP_THEME.textSecondary,
                    },
                  ]}
                >
                  Картинки
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  {
                    minHeight: modeBtnH,
                    backgroundColor:
                      tileMode === 'letter' ? APP_THEME.accentPurple : APP_THEME.surfaceMuted,
                    borderRadius: SIZES.radiusMd,
                  },
                ]}
                onPress={() => handleModeChange('letter')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Показывать буквы на кубиках"
                disabled={tileMode === 'letter'}
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
              >
                {/* Эмодзи 🔤 не у всех шрифтов есть — текстовый «АБВ» надёжнее */}
                <Text
                  style={{
                    fontSize: modeLabelSize + 2,
                    fontWeight: 'bold',
                    color: tileMode === 'letter' ? APP_THEME.surface : APP_THEME.textSecondary,
                  }}
                >
                  АБВ
                </Text>
                <Text
                  style={[
                    styles.modeLabel,
                    {
                      fontSize: modeLabelSize,
                      color: tileMode === 'letter' ? APP_THEME.surface : APP_THEME.textSecondary,
                    },
                  ]}
                >
                  Буквы
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

          {/* Летящая к прогрессу звезда (как в study) */}
          {starVisible && (
            <Animated.Text
              pointerEvents="none"
              style={[
                styles.flyingStar,
                {
                  fontSize: starSize,
                  opacity: starOpacity,
                  transform: [{ translateX: starX }, { translateY: starY }, { scale: starScale }],
                },
              ]}
            >
              ⭐
            </Animated.Text>
          )}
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

  scoreGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: SIZES.radiusMd,
  },
  scoreLabel: { color: APP_THEME.textSecondary },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.textPrimary },

  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: APP_THEME.glassLight,
    borderRadius: SIZES.radiusRound,
    ...SIZES.shadowSm,
  },
  hintText: { color: APP_THEME.textPrimary, fontWeight: '600' },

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
    color: APP_THEME.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },

  collectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  collectLetter: { fontWeight: 'bold' },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridWrapper: {
    backgroundColor: APP_THEME.surfaceLight,
    ...SIZES.shadowSm,
    // Кубики при падении/перетаскивании выезжают за рамку — не обрезаем
    overflow: 'visible',
  },
  gridRow: { flexDirection: 'row', overflow: 'visible' },
  // Строка с кубиком «в руке» — поверх остальных строк
  gridRowRaised: { zIndex: 10 },
  cellWrap: { justifyContent: 'center', alignItems: 'center', overflow: 'visible' },
  // Кубик «в руке» — поверх соседей (обводка видна целиком)
  cellWrapRaised: { zIndex: 30 },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    // Глянцевый рант, как у «конфеток»
    borderWidth: 2,
    borderColor: APP_THEME.letterGlow,
  },
  cellSelected: {
    borderWidth: 3,
    borderColor: APP_THEME.accentYellow,
    ...SIZES.shadowMd,
  },
  cellHover: {
    borderWidth: 3,
    borderColor: APP_THEME.accentGreen,
    transform: [{ scale: 1.08 }],
  },
  // Кубик-бомба: оранжевый рант + тень поверх красного фона danger
  cellBomb: {
    borderColor: APP_THEME.accentOrange,
    ...SIZES.shadowMd,
  },
  cellEmoji: { textAlign: 'center' },
  // Буква на кубике (крупная, жирная, хорошо видна на цветном фоне)
  cellLetter: {
    textAlign: 'center',
    fontWeight: '900',
  },

  // Полёт звезды и корень для измерений (паттерн из study)
  root: { flex: 1 },
  // Приветственное видео-иконка (как в study)
  welcomeVideoWrap: {
    position: 'absolute',
    zIndex: 50,
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.surface,
    ...SIZES.shadowMd,
    overflow: 'hidden',
  },
  flyingStar: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 50,
    ...textShadowStyle(0, 0, 10, APP_THEME.sparkGlow),
  },

  // Взрывы: слой поверх сетки
  burstLayer: { position: 'absolute', zIndex: 40, overflow: 'visible' },
  burstAnchor: { position: 'absolute', width: 0, height: 0, overflow: 'visible' },
  burstRing: { position: 'absolute', borderWidth: 3 },
  burstParticle: { position: 'absolute' },
  burstEmoji: { position: 'absolute', textAlign: 'center' },

  // МЕГА-БОМБА (deadlock): полупрозрачный красный круг в центре поля,
  // поверх кубиков. Цвет и прозрачность — токен + hexToRgba, без хардкода.
  megaBombWrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: hexToRgba(APP_THEME.accentRed, 0.3),
    borderWidth: 4,
    borderColor: APP_THEME.accentRed,
    ...SIZES.shadowXl,
  },
  megaBombButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  progressCircle: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: APP_THEME.accentYellow,
    ...SIZES.shadowMd,
  },
  progressValue: {
    fontWeight: 'bold',
    color: APP_THEME.accentGold,
  },
  progressTotal: { color: APP_THEME.textSecondary },

  progressBarBg: {
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentYellow,
  },

  shuffleButton: {
    backgroundColor: APP_THEME.accentBlue,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  shuffleLabel: {
    color: APP_THEME.surface,
    fontWeight: '600',
  },
  // Кнопки переключения режима: иконка над подписью (как у «Перемешать») —
  // крупная зона тапа; minHeight и размеры текста задаются в JSX (modeBtnH и др.)
  modeButton: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    gap: 3,
    ...SIZES.shadowSm,
  },
  modeLabel: {
    fontWeight: '600',
  },
  // Попап-расшифровка эмодзи «А — Арбуз» (левый верхний угол, задача 3)
  emojiPopup: {
    position: 'absolute',
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentBlue,
    ...SIZES.shadowMd,
  },
  emojiPopupLetter: { fontWeight: 'bold', color: APP_THEME.accentBlue },
  emojiPopupWord: { fontWeight: 'bold', color: APP_THEME.textPrimary },
});
