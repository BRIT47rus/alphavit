import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import { LABYRINTH_LEVELS, getLabyrinthStage } from '../data/labyrinthData';
import type { LabLevel } from '../data/labyrinthData';
import { useResponsive } from '../utils/responsive';
import { playSfx } from '../utils/sounds';
import { Speech } from '../utils/speech';
import { addStars, updateBestScore } from '../utils/storage';
import { scheduleCloudSync } from '../utils/cloudSave';
import { APP_THEME } from '../utils/theme';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { useReduceMotion } from '../utils/motion';

const PROGRESS_KEY = '@alphabet_labyrinth_level';
const STATS_KEY = '@alphabet_labyrinth_stats';
const SNIFF_KEY = '@alphabet_labyrinth_sniff';

const CAT_IMG = require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp');
const CAT_LEFT_IMG = require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp');
const CAT_HAPPY_IMG = require('../../assets/images/mascot-game/cat-peek-top-wink-c2.webp');

type Pos = { row: number; col: number };
type Dir = 'up' | 'down' | 'left' | 'right';
type Snapshot = {
  player: Pos;
  collected: string[];
  trail: string[];
  steps: number;
  keyCollected: boolean;
  bonusCollected: boolean;
  switchOn: boolean;
  lastDir: Dir;
};

type LevelStat = { bestSteps?: number; stars?: number };
type StatsMap = Record<string, LevelStat>;

type ConfettiPiece = {
  id: number;
  x: number;
  color: string;
  size: number;
  rot: Animated.Value;
  fall: Animated.Value;
  drift: number;
  delay: number;
};

type FloatLetter = {
  id: number;
  char: string;
  x: Animated.Value;
  y: Animated.Value;
  scale: Animated.Value;
  opacity: Animated.Value;
};

const CONFETTI_COLORS = [
  APP_THEME.accentYellow,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
  APP_THEME.accentPink,
  APP_THEME.accentOrange,
  APP_THEME.accentCyan,
];

const DIRS: { dr: number; dc: number; label: string; arrow: string; dir: Dir }[] = [
  { dr: -1, dc: 0, label: 'Вверх', arrow: '▲', dir: 'up' },
  { dr: 0, dc: 1, label: 'Вправо', arrow: '▶', dir: 'right' },
  { dr: 1, dc: 0, label: 'Вниз', arrow: '▼', dir: 'down' },
  { dr: 0, dc: -1, label: 'Влево', arrow: '◀', dir: 'left' },
];

const STAGE_LEVELS = [6, 6, 6, 9] as const;

const STAGE_BIOMES = [
  { colors: ['#D7F5D0', '#F3FFE8', '#FFF8D6'] as const, locations: [0, 0.55, 1] as const, label: 'Сад', accent: APP_THEME.accentGreen },
  { colors: ['#FFE9C9', '#FFF6E8', '#FFFBEF'] as const, locations: [0, 0.55, 1] as const, label: 'Дом', accent: APP_THEME.accentOrange },
  { colors: ['#DCEBFF', '#EEF5FF', '#FFF6DD'] as const, locations: [0, 0.55, 1] as const, label: 'Приключение', accent: APP_THEME.accentBlue },
  { colors: ['#E8DEFF', '#F6F0FF', '#FFF3D8'] as const, locations: [0, 0.55, 1] as const, label: 'Волшебство', accent: APP_THEME.accentPurple },
];

const STAGE_DECOR: readonly (readonly string[])[] = [
  ['🍃', '🌸', '🦋', '🍀'],
  ['⭐', '🧸', '🪟', '💡'],
  ['☁️', '🌈', '✨', '🧭'],
  ['🪄', '🌙', '💫', '🔮'],
];

const STAGE_STICKERS = ['🌿', '🏡', '🧭', '🔮'] as const;

function samePos(a: Pos, b: Pos): boolean {
  return a.row === b.row && a.col === b.col;
}

function isAdjacent(a: Pos, b: Pos): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

function keyOf(p: Pos): string {
  return `${p.row}:${p.col}`;
}

function clampLevelIndex(idx: number): number {
  return Math.max(0, Math.min(idx, LABYRINTH_LEVELS.length - 1));
}

function calcStars(steps: number, par?: number): number {
  const p = par ?? 12;
  if (steps <= p) return 3;
  if (steps <= p + 4) return 2;
  return 1;
}

function isWalkable(level: LabLevel, row: number, col: number, keyCollected: boolean, switchOn = false): boolean {
  const cell = level.grid[row]?.[col];
  if (cell !== 1) return false;
  if (level.door && !keyCollected && level.door.row === row && level.door.col === col) return false;
  if (!switchOn && level.bridge?.some((b) => b.row === row && b.col === col)) return false;
  return true;
}

function bfsNextStep(level: LabLevel, from: Pos, target: Pos, keyCollected: boolean, switchOn = false): Pos | null {
  if (samePos(from, target)) return null;
  const rows = level.grid.length;
  const cols = level.grid[0].length;
  const q: Pos[] = [from];
  const prev = new Map<string, string | null>();
  prev.set(keyOf(from), null);
  while (q.length > 0) {
    const cur = q.shift() as Pos;
    if (samePos(cur, target)) break;
    for (const d of DIRS) {
      const nr = cur.row + d.dr;
      const nc = cur.col + d.dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (!isWalkable(level, nr, nc, keyCollected, switchOn)) continue;
      const k = `${nr}:${nc}`;
      if (prev.has(k)) continue;
      prev.set(k, keyOf(cur));
      q.push({ row: nr, col: nc });
    }
  }
  const targetKey = keyOf(target);
  if (!prev.has(targetKey)) return null;
  let curKey: string | null = targetKey;
  let back: string | null = prev.get(curKey) ?? null;
  if (back === null) return null;
  while (back !== null && back !== keyOf(from)) {
    curKey = back;
    back = prev.get(curKey) ?? null;
  }
  if (!curKey) return null;
  const [r0, c0] = curKey.split(':').map(Number);
  return { row: r0, col: c0 };
}

function getPortalExit(level: LabLevel, pos: Pos): Pos | null {
  if (!level.portals) return null;
  const [a, b] = level.portals;
  if (samePos(pos, a)) return { ...b };
  if (samePos(pos, b)) return { ...a };
  return null;
}

function isIce(level: LabLevel, pos: Pos): boolean {
  return !!level.ice?.some((c) => samePos(c, pos));
}

function bfsPathSteps(level: LabLevel, from: Pos, target: Pos, keyCollected: boolean, switchOn: boolean, limit: number): Pos[] {
  if (samePos(from, target) || limit <= 0) return [];
  const rows = level.grid.length;
  const cols = level.grid[0].length;
  const q: Pos[] = [from];
  const prev = new Map<string, string | null>();
  prev.set(keyOf(from), null);
  while (q.length > 0) {
    const cur = q.shift() as Pos;
    if (samePos(cur, target)) break;
    for (const d of DIRS) {
      const nr = cur.row + d.dr;
      const nc = cur.col + d.dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (!isWalkable(level, nr, nc, keyCollected, switchOn)) continue;
      const k = `${nr}:${nc}`;
      if (prev.has(k)) continue;
      prev.set(k, keyOf(cur));
      q.push({ row: nr, col: nc });
    }
  }
  const targetKey = keyOf(target);
  if (!prev.has(targetKey)) return [];
  const rev: Pos[] = [];
  let curKey: string | null = targetKey;
  while (curKey && curKey !== keyOf(from)) {
    const [r0, c0] = curKey.split(':').map(Number);
    rev.push({ row: r0, col: c0 });
    curKey = prev.get(curKey) ?? null;
  }
  rev.reverse();
  return rev.slice(0, limit);
}

function slideOnIce(level: LabLevel, start: Pos, dr: number, dc: number, keyCollected: boolean, switchOn: boolean): Pos {
  let cur = start;
  // Slide while current cell is ice and next step is walkable.
  for (let i = 0; i < 20; i++) {
    if (!isIce(level, cur)) break;
    if (getPortalExit(level, cur)) break; // portal stops slide
    const next = { row: cur.row + dr, col: cur.col + dc };
    if (next.row < 0 || next.row >= level.grid.length || next.col < 0 || next.col >= level.grid[0].length) break;
    if (!isWalkable(level, next.row, next.col, keyCollected, switchOn)) break;
    cur = next;
    if (getPortalExit(level, cur)) break;
  }
  return cur;
}

function getInitialDir(level: LabLevel): Dir {
  for (const d of DIRS) {
    const nr = level.start.row + d.dr;
    const nc = level.start.col + d.dc;
    if (nr < 0 || nr >= level.grid.length || nc < 0 || nc >= level.grid[0].length) continue;
    if (level.grid[nr][nc] === 1) return d.dir;
  }
  return 'right';
}

function getStageRange(stage: number): { start: number; count: number } {
  let start = 0;
  for (let i = 0; i < stage; i++) start += STAGE_LEVELS[i] ?? 0;
  return { start, count: STAGE_LEVELS[stage] ?? 0 };
}

export default function LabyrinthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const r = useResponsive();
  const { width, height } = r;
  const reduceMotion = useReduceMotion();

  const [levelIndex, setLevelIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [player, setPlayer] = useState<Pos>({ row: 0, col: 0 });
  const [collected, setCollected] = useState<Set<string>>(new Set());
  const [trail, setTrail] = useState<Set<string>>(new Set());
  const [won, setWon] = useState(false);
  const [hintCell, setHintCell] = useState<Pos | null>(null);
  const [shakeCell, setShakeCell] = useState<string | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const [steps, setSteps] = useState(0);
  const [stats, setStats] = useState<StatsMap>({});
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [keyCollected, setKeyCollected] = useState(false);
  const [switchOn, setSwitchOn] = useState(false);
  const [lastDir, setLastDir] = useState<Dir>('right');
  const [heroMood, setHeroMood] = useState<'normal' | 'happy'>('normal');
  const [showLevels, setShowLevels] = useState(false);
  const [autoHintOn, setAutoHintOn] = useState(false);
  const [hintNudge, setHintNudge] = useState(false);
  const [floatLetter, setFloatLetter] = useState<FloatLetter | null>(null);
  const [lastEarnedStars, setLastEarnedStars] = useState(0);
  const [allLevelsDone, setAllLevelsDone] = useState(false);
  const [bumpMsg, setBumpMsg] = useState<string | null>(null);
  const [bonusCollected, setBonusCollected] = useState(false);
  const [sniffMode, setSniffMode] = useState(false);

  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleHintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winGuard = useRef(false);
  const heroScale = useRef(new Animated.Value(1)).current;
  const heroNudge = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const winPop = useRef(new Animated.Value(0)).current;
  const goalPulse = useRef(new Animated.Value(0)).current;
  const hintPulse = useRef(new Animated.Value(0)).current;
  const stepsRef = useRef(0);
  const statsRef = useRef<StatsMap>({});
  const levelRef = useRef<LabLevel>(LABYRINTH_LEVELS[0]);
  const levelIndexRef = useRef(0);
  const bonusCollectedRef = useRef(false);

  const level: LabLevel = LABYRINTH_LEVELS[clampLevelIndex(levelIndex)];
  const stage = getLabyrinthStage(levelIndex);
  const biome = STAGE_BIOMES[stage] ?? STAGE_BIOMES[0];
  const rows = level.grid.length;
  const cols = level.grid[0].length;

  const requiredPickups = useMemo(
    () => (level.pickups ?? []).filter((p) => p.order >= 0).sort((a, b) => a.order - b.order),
    [level]
  );
  const collectedCount = useMemo(
    () => requiredPickups.filter((p) => collected.has(keyOf(p))).length,
    [requiredPickups, collected]
  );
  const nextRequired = requiredPickups.find((p) => !collected.has(keyOf(p))) ?? null;
  const allCollected = collectedCount >= requiredPickups.length;
  const levelStat = stats[level.id];

  const boardMaxW = Math.min(width - r.padding * 2, r.isTablet ? 560 : 460);
  const boardMaxH = Math.min(
    height - (r.isTablet ? 360 : 340) - insets.bottom,
    r.isTablet ? 560 : 420
  );
  const cellSize = Math.floor(Math.min(boardMaxW / cols, boardMaxH / rows, r.isTablet ? 92 : 76));
  const cellSizeClamped = Math.max(44, cellSize);
  const boardW = cellSizeClamped * cols;
  const boardH = cellSizeClamped * rows;

  const persistStats = useCallback(async (next: StatsMap) => {
    setStats(next);
    try {
      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch {}
    scheduleCloudSync();
  }, []);

  const resetLevel = useCallback(
    (idx: number) => {
      const safeIdx = clampLevelIndex(idx);
      const lvl = LABYRINTH_LEVELS[safeIdx];
      winGuard.current = false;
      setPlayer({ ...lvl.start });
      setCollected(new Set());
      setTrail(new Set([keyOf(lvl.start)]));
      setWon(false);
      setHintCell(null);
      setShakeCell(null);
      setConfetti([]);
      setSteps(0);
      setHistory([]);
      setKeyCollected(false);
      setBonusCollected(false);
      setSwitchOn(false);
      setLastDir(getInitialDir(lvl));
      setHeroMood('normal');
      setFloatLetter(null);
      setLastEarnedStars(0);
      setAllLevelsDone(false);
      setHintNudge(false);
      setBumpMsg(null);
      setAutoHintOn(false);
      winPop.setValue(0);
      heroScale.setValue(1);
      heroNudge.setValue({ x: 0, y: 0 });
      goalPulse.setValue(0);
      hintPulse.setValue(0);
      levelRef.current = lvl;
      levelIndexRef.current = safeIdx;
      stepsRef.current = 0;
      bonusCollectedRef.current = false;
    },
    [winPop, heroScale, heroNudge, goalPulse, hintPulse]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [raw, rawStats, rawSniff] = await Promise.all([
          AsyncStorage.getItem(PROGRESS_KEY),
          AsyncStorage.getItem(STATS_KEY),
          AsyncStorage.getItem(SNIFF_KEY),
        ]);
        const idx = raw ? parseInt(raw, 10) : 0;
        const safe = Number.isFinite(idx) ? clampLevelIndex(idx) : 0;
        const parsedStats: StatsMap = rawStats ? JSON.parse(rawStats) : {};
        if (mounted) {
          setStats(parsedStats && typeof parsedStats === 'object' ? parsedStats : {});
          setSniffMode(rawSniff === '1');
          setLevelIndex(safe);
          resetLevel(safe);
          setLoaded(true);
        }
      } catch {
        if (mounted) {
          setLoaded(true);
          resetLevel(0);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [resetLevel]);

  useEffect(() => {
    return () => {
      if (hintTimer.current) clearTimeout(hintTimer.current);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      if (winTimer.current) clearTimeout(winTimer.current);
      if (moodTimer.current) clearTimeout(moodTimer.current);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (idleHintTimer.current) clearTimeout(idleHintTimer.current);
      if (bumpTimer.current) clearTimeout(bumpTimer.current);
      Speech.stop().catch(() => {});
    };
  }, []);

  useEffect(() => { stepsRef.current = steps; }, [steps]);
  useEffect(() => { statsRef.current = stats; }, [stats]);
  useEffect(() => { levelRef.current = level; levelIndexRef.current = levelIndex; }, [level, levelIndex]);
  useEffect(() => { bonusCollectedRef.current = bonusCollected; }, [bonusCollected]);

  // Goal pulse when ready
  useEffect(() => {
    goalPulse.stopAnimation();
    if (reduceMotion || won || !allCollected) {
      goalPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(goalPulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(goalPulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [allCollected, won, reduceMotion, goalPulse, levelIndex]);

  // Idle hint: soft nudge first, actual hint later.
  const armIdleHint = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (idleHintTimer.current) clearTimeout(idleHintTimer.current);
    setHintNudge(false);
    if (won) return;
    idleTimer.current = setTimeout(() => {
      setHintNudge(true);
    }, 7000);
    idleHintTimer.current = setTimeout(() => {
      setAutoHintOn(true);
    }, 13000);
  }, [won]);

  useEffect(() => {
    armIdleHint();
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (idleHintTimer.current) clearTimeout(idleHintTimer.current);
    };
  }, [player, levelIndex, won, armIdleHint]);

  useEffect(() => {
    if (!hintNudge || reduceMotion) {
      hintPulse.stopAnimation();
      hintPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(hintPulse, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [hintNudge, reduceMotion, hintPulse]);

  useEffect(() => {
    if (!autoHintOn || won) return;
    const target = (!allCollected && nextRequired) ? { row: nextRequired.row, col: nextRequired.col } : level.goal;
    const h = bfsNextStep(level, player, target, keyCollected, switchOn);
    if (h) {
      setHintCell(h);
      if (hintTimer.current) clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setHintCell(null), 1600);
    }
    setHintNudge(false);
    setAutoHintOn(false);
  }, [autoHintOn, won, player, level, allCollected, nextRequired, keyCollected, switchOn]);

  const animateHeroStep = useCallback(
    (dr: number, dc: number) => {
      if (reduceMotion) return;
      heroScale.setValue(0.86);
      Animated.spring(heroScale, { toValue: 1, friction: 5, tension: 180, useNativeDriver: true }).start();
      const n = 4;
      heroNudge.setValue({ x: dc * n, y: dr * n });
      Animated.spring(heroNudge, { toValue: { x: 0, y: 0 }, friction: 5, tension: 160, useNativeDriver: true }).start();
    },
    [heroScale, heroNudge, reduceMotion]
  );

  const bumpMood = useCallback((mood: 'happy') => {
    setHeroMood(mood);
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setHeroMood('normal'), 500);
  }, []);

  const spawnConfetti = useCallback((originCol: number) => {
    if (reduceMotion) {
      setConfetti([]);
      return;
    }
    const pieces: ConfettiPiece[] = Array.from({ length: 32 }, (_, i) => ({
      id: i,
      x: ((originCol + 0.5) / cols) * 100 + (Math.random() - 0.5) * 20,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + Math.random() * 8,
      rot: new Animated.Value(0),
      fall: new Animated.Value(0),
      drift: (Math.random() - 0.5) * 90,
      delay: Math.random() * 250,
    }));
    setConfetti(pieces);
    pieces.forEach((p) => {
      Animated.parallel([
        Animated.timing(p.fall, { toValue: 1, duration: 1800 + Math.random() * 600, delay: p.delay, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(p.rot, { toValue: 1, duration: 1400 + Math.random() * 600, delay: p.delay, useNativeDriver: true }),
      ]).start();
    });
  }, [reduceMotion, cols]);

  const spawnFloatLetter = useCallback((char: string, from: Pos) => {
    if (reduceMotion) return;
    const startX = (from.col + 0.5) * cellSizeClamped;
    const startY = (from.row + 0.5) * cellSizeClamped;
    const fl: FloatLetter = {
      id: Date.now(),
      char,
      x: new Animated.Value(startX),
      y: new Animated.Value(startY),
      scale: new Animated.Value(1),
      opacity: new Animated.Value(1),
    };
    setFloatLetter(fl);
    const targetX = boardW / 2;
    const targetY = -18;
    Animated.parallel([
      Animated.timing(fl.x, { toValue: targetX, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fl.y, { toValue: targetY, duration: 520, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(fl.scale, { toValue: 1.3, duration: 180, useNativeDriver: true }),
        Animated.timing(fl.scale, { toValue: 0.4, duration: 340, useNativeDriver: true }),
      ]),
      Animated.timing(fl.opacity, { toValue: 0, duration: 560, delay: 120, useNativeDriver: true }),
    ]).start(() => setFloatLetter((cur) => (cur?.id === fl.id ? null : cur)));
  }, [reduceMotion, cellSizeClamped, boardW]);

  const speakWord = useCallback((word: string) => {
    Speech.stop().catch(() => {});
    Speech.speak(word.toLowerCase(), { language: 'ru-RU', rate: 0.85, pitch: 1.05 });
  }, []);

  const speakPrompt = useCallback((text: string) => {
    Speech.stop().catch(() => {});
    Speech.speak(text, { language: 'ru-RU', rate: 0.95 });
  }, []);

  const showBump = useCallback((msg: string, cell?: Pos, sound: 'wrong' | 'bonk' = 'wrong') => {
    playSfx(sound);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    if (cell) {
      const k = keyOf(cell);
      setShakeCell(k);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShakeCell(null), 350);
    }
    setBumpMsg(msg);
    if (bumpTimer.current) clearTimeout(bumpTimer.current);
    bumpTimer.current = setTimeout(() => setBumpMsg(null), 1400);
  }, []);
﻿  const triggerWin = useCallback(() => {
    if (winGuard.current) return;
    winGuard.current = true;
    setWon(true);
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const lvl = levelRef.current;
    const idx = levelIndexRef.current;
    const curSteps = stepsRef.current;
    const curStats = statsRef.current;
    spawnConfetti(lvl.goal.col);
    if (!reduceMotion) {
      winPop.setValue(0);
      Animated.spring(winPop, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }).start();
    } else {
      winPop.setValue(1);
    }
    const baseEarned = calcStars(curSteps, lvl.par);
    const earned = bonusCollectedRef.current ? Math.min(3, Math.max(baseEarned, 2)) : baseEarned;
    setLastEarnedStars(earned);
    if (earned >= 2) void addStars(earned === 3 ? 2 : 1);
    const reached = idx + 1;
    void updateBestScore('labyrinthLevels', reached, 'max');
    const prev = curStats[lvl.id];
    const nextStat: LevelStat = {
      bestSteps: Math.min(prev?.bestSteps ?? curSteps, curSteps),
      stars: Math.max(prev?.stars ?? 0, earned),
    };
    const nextStats = { ...curStats, [lvl.id]: nextStat };
    void persistStats(nextStats);

    const isLast = idx + 1 >= LABYRINTH_LEVELS.length;
    if (isLast) {
      setAllLevelsDone(true);
      void AsyncStorage.setItem(PROGRESS_KEY, String(idx));
    } else {
      void AsyncStorage.setItem(PROGRESS_KEY, String(idx + 1));
    }
    if (lvl.word) {
      setTimeout(() => speakWord(lvl.word as string), 450);
    }
  }, [persistStats, reduceMotion, spawnConfetti, winPop, speakWord]);

  const doMove = useCallback((target: Pos, source: 'tap' | 'dpad' | 'swipe' | 'key' | 'auto') => {
    if (won) return;
    if (!isAdjacent(player, target)) return;
    const cell = level.grid[target.row]?.[target.col];
    if (cell !== 1) {
      showBump('Туда не пройти', target, 'bonk');
      return;
    }
    if (level.door && !keyCollected && samePos(target, level.door)) {
      showBump('Сначала возьми ключ 🔑', target, 'wrong');
      speakPrompt('Сначала возьми ключ');
      return;
    }
    if (!switchOn && level.bridge?.some((b) => samePos(b, target))) {
      showBump('Мост закрыт. Нажми кнопку 🟡', target, 'wrong');
      speakPrompt('Сначала нажми кнопку');
      return;
    }

    const dr = target.row - player.row;
    const dc = target.col - player.col;
    const dir: Dir = dr < 0 ? 'up' : dr > 0 ? 'down' : dc > 0 ? 'right' : 'left';
    const snap: Snapshot = {
      player: { ...player },
      collected: Array.from(collected),
      trail: Array.from(trail),
      steps,
      keyCollected,
      bonusCollected,
      switchOn,
      lastDir,
    };
    setHistory((h) => [...h.slice(-30), snap]);
    setLastDir(dir);
    animateHeroStep(dr, dc);
    playSfx('step');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    let finalPos = target;
    if (isIce(level, target)) {
      finalPos = slideOnIce(level, target, dr, dc, keyCollected, switchOn);
      if (!samePos(finalPos, target)) {
        playSfx('slide');
        setBumpMsg('Лёд! Котёнок скользит ❄️');
        if (bumpTimer.current) clearTimeout(bumpTimer.current);
        bumpTimer.current = setTimeout(() => setBumpMsg(null), 1200);
      }
    }
    const portalExit = getPortalExit(level, finalPos);
    let teleported = false;
    if (portalExit) {
      finalPos = portalExit;
      teleported = true;
    }

    setPlayer(finalPos);
    setSteps((s) => s + 1);
    setTrail((prev) => {
      const next = new Set(prev);
      next.add(keyOf(target));
      next.add(keyOf(finalPos));
      return next;
    });
    if (teleported) {
      playSfx('magic');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }

    // Key pickup
    if (level.key && !keyCollected && samePos(target, level.key)) {
      setKeyCollected(true);
      playSfx('star');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      bumpMood('happy');
      setBumpMsg('Ключ найден! Открой дверь 🔓');
      if (bumpTimer.current) clearTimeout(bumpTimer.current);
      bumpTimer.current = setTimeout(() => setBumpMsg(null), 1400);
    }

    // Bonus pickup
    if (level.bonus && !bonusCollected && samePos(target, level.bonus)) {
      setBonusCollected(true);
      playSfx('star');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      bumpMood('happy');
      setBumpMsg('Сюрприз найден! +бонус ⭐');
      if (bumpTimer.current) clearTimeout(bumpTimer.current);
      bumpTimer.current = setTimeout(() => setBumpMsg(null), 1400);
    }

    // Switch / bridge
    if (level.switch && !switchOn && samePos(target, level.switch)) {
      setSwitchOn(true);
      playSfx('magic');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      bumpMood('happy');
      setBumpMsg('Мост открылся! 🌉');
      if (bumpTimer.current) clearTimeout(bumpTimer.current);
      bumpTimer.current = setTimeout(() => setBumpMsg(null), 1400);
    }

    // Letter pickup
    const pickup = (level.pickups ?? []).find((p) => samePos(p, target));
    if (pickup && !collected.has(keyOf(target))) {
      const nextOrder = requiredPickups.filter((p) => collected.has(keyOf(p))).length;
      const isCorrect = pickup.order === nextOrder;
      const isDecoy = pickup.order < 0;
      if (isCorrect) {
        playSfx('pop');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        spawnFloatLetter(pickup.char, target);
        bumpMood('happy');
        setCollected((prev) => {
          const next = new Set(prev);
          next.add(keyOf(target));
          return next;
        });
        if (nextOrder + 1 >= requiredPickups.length) {
          setBumpMsg('Все буквы собраны! Домик открыт 🏠');
          if (bumpTimer.current) clearTimeout(bumpTimer.current);
          bumpTimer.current = setTimeout(() => setBumpMsg(null), 1600);
          speakPrompt('Все буквы! Иди к домику');
        }
      } else if (isDecoy || pickup.order > nextOrder) {
        playSfx(isDecoy ? 'hiss' : 'wrong');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        const k = keyOf(target);
        setShakeCell(k);
        if (shakeTimer.current) clearTimeout(shakeTimer.current);
        shakeTimer.current = setTimeout(() => setShakeCell(null), 350);
        if (nextRequired) {
          const msg = isDecoy ? `Не та буква. Нужна ${nextRequired.char}` : `Сначала буква ${nextRequired.char}`;
          setBumpMsg(msg);
          if (bumpTimer.current) clearTimeout(bumpTimer.current);
          bumpTimer.current = setTimeout(() => setBumpMsg(null), 1400);
          speakPrompt(`Сначала буква ${nextRequired.char}`);
        }
      }
    }
  }, [won, player, level, collected, trail, steps, keyCollected, bonusCollected, switchOn, lastDir, requiredPickups, nextRequired, animateHeroStep, bumpMood, spawnFloatLetter, speakPrompt, showBump]);

  // Win check
  useEffect(() => {
    if (won || !loaded) return;
    if (allCollected && samePos(player, level.goal)) {
      if (winTimer.current) clearTimeout(winTimer.current);
      winTimer.current = setTimeout(() => triggerWin(), 180);
    }
  }, [allCollected, player, level.goal, won, loaded, triggerWin]);

  useEffect(() => {
    if (won || !loaded) return;
    if (samePos(player, level.goal) && !allCollected && requiredPickups.length > 0) {
      showBump('Сначала собери все буквы', level.goal, 'wrong');
      speakPrompt('Сначала собери все буквы');
    }
  }, [player, level.goal, allCollected, won, loaded, requiredPickups.length, showBump, speakPrompt]);

  const tryMove = useCallback((target: Pos) => {
    if (won) return;
    if (samePos(player, target)) return;
    if (isAdjacent(player, target)) {
      doMove(target, 'tap');
      return;
    }
    const cell = level.grid[target.row]?.[target.col];
    if (cell !== 1) {
      showBump('Это стена', target, 'bonk');
      return;
    }
    const step = bfsNextStep(level, player, target, keyCollected, switchOn);
    if (step) {
      doMove(step, 'auto');
    } else {
      if (level.door && !keyCollected) {
        showBump('Путь закрыт. Найди ключ 🔑', level.door, 'wrong');
        speakPrompt('Сначала возьми ключ');
      } else if (level.bridge && !switchOn) {
        showBump('Мост закрыт. Нажми кнопку 🟡', level.switch ?? target, 'wrong');
        speakPrompt('Сначала нажми кнопку');
      } else {
        showBump('Туда не пройти', target, 'bonk');
      }
    }
  }, [won, player, level, keyCollected, switchOn, doMove, showBump, speakPrompt]);

  const moveByDir = useCallback((dr: number, dc: number) => {
    if (won) return;
    const target = { row: player.row + dr, col: player.col + dc };
    if (target.row < 0 || target.row >= rows || target.col < 0 || target.col >= cols) {
      showBump('Стена', undefined, 'bonk');
      return;
    }
    if (isAdjacent(player, target)) {
      doMove(target, 'dpad');
    }
  }, [won, player, rows, cols, doMove, showBump]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 18 || Math.abs(g.dy) > 18,
    onPanResponderRelease: (_, g) => {
      if (won) return;
      const { dx, dy } = g;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      if (Math.max(adx, ady) < 20) return;
      if (adx > ady) moveByDir(0, dx > 0 ? 1 : -1);
      else moveByDir(dy > 0 ? 1 : -1, 0);
    },
  }), [won, moveByDir]);

  const undo = useCallback(() => {
    if (won) return;
    setHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setPlayer(prev.player);
      setCollected(new Set(prev.collected));
      setTrail(new Set(prev.trail));
      setSteps(prev.steps);
      setKeyCollected(prev.keyCollected);
      setBonusCollected(prev.bonusCollected);
      setSwitchOn(prev.switchOn);
      setLastDir(prev.lastDir);
      playSfx('click');
      return h.slice(0, -1);
    });
  }, [won]);

  const toggleSniff = useCallback(() => {
    setSniffMode((v) => {
      const next = !v;
      void AsyncStorage.setItem(SNIFF_KEY, next ? '1' : '0');
      playSfx('click');
      return next;
    });
  }, []);

  const showHint = useCallback(() => {
    if (won) return;
    setHintNudge(false);
    const h = bfsNextStep(level, player, (!allCollected && nextRequired) ? { row: nextRequired.row, col: nextRequired.col } : level.goal, keyCollected, switchOn);
    playSfx('click');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!h) {
      if (level.door && !keyCollected) {
        showBump('Сначала найди ключ 🔑', level.key ?? level.door, 'wrong');
        speakPrompt('Сначала возьми ключ');
      } else if (level.bridge && !switchOn) {
        showBump('Сначала нажми кнопку 🟡', level.switch ?? player, 'wrong');
        speakPrompt('Сначала нажми кнопку');
      }
      return;
    }
    setHintCell(h);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHintCell(null), 1600);
  }, [won, level, player, allCollected, nextRequired, keyCollected, switchOn, showBump, speakPrompt]);

  const undoRef = useRef(undo);
  const showHintRef = useRef(showHint);
  undoRef.current = undo;
  showHintRef.current = showHint;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') { e.preventDefault(); moveByDir(-1, 0); }
      else if (k === 'arrowdown' || k === 's') { e.preventDefault(); moveByDir(1, 0); }
      else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); moveByDir(0, -1); }
      else if (k === 'arrowright' || k === 'd') { e.preventDefault(); moveByDir(0, 1); }
      else if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undoRef.current(); }
      else if (k === 'h') { showHintRef.current(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [moveByDir]);

  const goNext = useCallback(() => {
    const isLast = levelIndex + 1 >= LABYRINTH_LEVELS.length;
    const next = isLast ? 0 : levelIndex + 1;
    playSfx('click');
    Speech.stop().catch(() => {});
    setLevelIndex(next);
    resetLevel(next);
    void AsyncStorage.setItem(PROGRESS_KEY, String(next));
  }, [levelIndex, resetLevel]);

  const restart = useCallback(() => {
    playSfx('click');
    Speech.stop().catch(() => {});
    resetLevel(levelIndex);
  }, [levelIndex, resetLevel]);

  const selectLevel = useCallback((idx: number) => {
    playSfx('click');
    Speech.stop().catch(() => {});
    setShowLevels(false);
    setLevelIndex(idx);
    resetLevel(idx);
    void AsyncStorage.setItem(PROGRESS_KEY, String(idx));
  }, [resetLevel]);

  const onCellPress = useCallback((row: number, col: number) => {
    tryMove({ row, col });
  }, [tryMove]);

  const renderWordSlots = () => {
    if (!level.word) return null;
    const chars = level.word.split('');
    return (
      <View style={styles.wordRow} accessibilityLabel={`Слово: ${level.word}`}>
        {level.wordEmoji ? <Text style={styles.wordEmoji}>{level.wordEmoji}</Text> : null}
        <View style={styles.slotsWrap}>
          {chars.map((ch, i) => {
            const pickup = requiredPickups[i];
            const filled = pickup ? collected.has(keyOf(pickup)) : false;
            const isNext = pickup && nextRequired && samePos(pickup, nextRequired);
            return (
              <View key={`${level.id}-slot-${i}`} style={[styles.slot, filled && styles.slotFilled, !filled && isNext && styles.slotNext]}>
                <Text style={[styles.slotText, filled && styles.slotTextFilled]}>{filled ? ch : ''}</Text>
              </View>
            );
          })}
        </View>
        <Pressable
          onPress={() => { playSfx('click'); speakWord(level.word as string); }}
          accessibilityRole="button"
          accessibilityLabel={`Прослушать слово ${level.word}`}
          style={({ pressed }) => [styles.speakBtn, pressed && styles.speakBtnPressed]}
          hitSlop={8}
        >
          <Text style={styles.speakBtnText}>🔊</Text>
        </Pressable>
      </View>
    );
  };

  const renderCell = (row: number, col: number) => {
    const isWall = level.grid[row][col] === 0;
    const pos = { row, col };
    const isPlayer = samePos(player, pos);
    const isGoal = samePos(level.goal, pos);
    const isStart = samePos(level.start, pos);
    const pickup = (level.pickups ?? []).find((p) => samePos(p, pos));
    const picked = pickup ? collected.has(keyOf(pos)) : false;
    const hinted = hintCell && samePos(hintCell, pos);
    const sniffIndex = sniffPath.findIndex((p) => samePos(p, pos));
    const isSniff = sniffIndex >= 0;
    const inTrail = trail.has(keyOf(pos)) && !isPlayer && !isStart;
    const shaking = shakeCell === keyOf(pos);
    const showPickup = pickup && !picked;
    const isDoor = !!level.door && samePos(level.door, pos);
    const doorOpen = isDoor && keyCollected;
    const isKey = !!level.key && samePos(level.key, pos) && !keyCollected;
    const isBonus = !!level.bonus && samePos(level.bonus, pos) && !bonusCollected;
    const isPortal = !!level.portals && (samePos(level.portals[0], pos) || samePos(level.portals[1], pos));
    const isBridge = !!level.bridge?.some((b) => samePos(b, pos));
    const bridgeOpen = isBridge && switchOn;
    const isSwitch = !!level.switch && samePos(level.switch, pos);
    const isIceCell = isIce(level, pos);
    const goalScale = isGoal && allCollected && !won && !reduceMotion
      ? goalPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] })
      : 1;

    return (
      <Pressable
        key={`c-${row}-${col}`}
        style={[
          styles.cell,
          { width: cellSizeClamped, height: cellSizeClamped },
          isWall ? styles.cellWall : styles.cellFloor,
          (row + col) % 2 === 0 && !isWall ? styles.cellFloorAlt : null,
          inTrail && !isWall ? styles.cellTrail : null,
          isGoal && !isWall && allCollected ? styles.cellGoal : null,
          isGoal && !isWall && !allCollected ? styles.cellGoalLocked : null,
          isDoor && !doorOpen ? styles.cellDoorClosed : null,
          isDoor && doorOpen ? styles.cellDoorOpen : null,
          isBridge && !bridgeOpen ? styles.cellBridgeClosed : null,
          isBridge && bridgeOpen ? styles.cellBridgeOpen : null,
          isSwitch && !switchOn ? styles.cellSwitch : null,
          isSwitch && switchOn ? styles.cellSwitchOn : null,
          isPortal && !isPlayer ? styles.cellPortal : null,
          isIceCell && !isPlayer ? styles.cellIce : null,
          hinted ? styles.cellHint : null,
          shaking ? styles.cellShake : null,
        ]}
        onPress={() => onCellPress(row, col)}
        disabled={won}
        accessibilityRole="button"
        accessibilityLabel={
          isWall ? 'Стена'
            : isPlayer ? 'Котёнок здесь'
            : isGoal ? (allCollected ? 'Домик, можно идти' : 'Домик заперт, сначала собери буквы')
            : isDoor && !doorOpen ? 'Дверь заперта, нужен ключ'
            : isKey ? 'Ключ'
            : isBonus ? 'Сюрприз'
            : isSwitch ? (switchOn ? 'Кнопка, мост открыт' : 'Кнопка, нажми чтобы открыть мост')
            : isBridge && !bridgeOpen ? 'Мост закрыт'
            : isBridge && bridgeOpen ? 'Мост открыт'
            : isIceCell ? 'Лёд, котёнок скользит'
            : isPortal ? 'Портал'
            : showPickup ? `Буква ${pickup?.char}${nextRequired && samePos(pickup!, nextRequired) ? ', нужна следующая' : ''}`
            : 'Путь'
        }
        accessibilityState={{ disabled: won }}
        accessibilityHint={!isWall && !isPlayer && !won ? 'Нажми, чтобы идти сюда' : undefined}
      >
        {inTrail && !isWall && !showPickup && !isGoal && !isKey && !isPortal && !isDoor && !isBonus && !isSwitch && !isBridge && !isIceCell ? <View style={styles.trailDot} /> : null}
        {isSniff && !isPlayer && !showPickup && !isGoal && !isKey && !isBonus && !isSwitch && !isBridge && !isPortal && !isDoor ? (
          <Text style={[styles.sniffMark, sniffIndex === 0 ? styles.sniffMarkNear : styles.sniffMarkFar]}>🐾</Text>
        ) : null}
        {isPortal && !isPlayer ? <Text style={{ fontSize: cellSizeClamped * 0.42 }}>🌀</Text> : null}
        {isDoor && !doorOpen ? <Text style={{ fontSize: cellSizeClamped * 0.46 }}>🚪</Text> : null}
        {isDoor && doorOpen ? <Text style={{ fontSize: cellSizeClamped * 0.32, opacity: 0.6 }}>🔓</Text> : null}
        {isBridge && !bridgeOpen && !isPlayer ? <Text style={{ fontSize: cellSizeClamped * 0.4 }}>🌊</Text> : null}
        {isBridge && bridgeOpen && !isPlayer ? <Text style={{ fontSize: cellSizeClamped * 0.3, opacity: 0.75 }}>🪵</Text> : null}
        {isSwitch && !isPlayer ? <Text style={{ fontSize: cellSizeClamped * 0.42 }}>{switchOn ? '🟢' : '🟡'}</Text> : null}
        {isKey && !isPlayer ? <Text style={{ fontSize: cellSizeClamped * 0.44 }}>🔑</Text> : null}
        {isBonus && !isPlayer ? <Text style={{ fontSize: cellSizeClamped * 0.42 }}>{level.bonus?.emoji ?? '🧶'}</Text> : null}
        {isIceCell && !isPlayer && !showPickup && !isGoal && !isBonus && !isKey && !isSwitch && !isBridge && !isPortal && !isDoor ? <Text style={{ fontSize: cellSizeClamped * 0.3, opacity: 0.85 }}>❄️</Text> : null}
        {isGoal && !isPlayer ? (
          <Animated.Text style={{ fontSize: cellSizeClamped * 0.52, transform: [{ scale: goalScale as any }], opacity: allCollected ? 1 : 0.45 }}>
            {allCollected ? '🏠' : '🔒'}
          </Animated.Text>
        ) : null}
        {showPickup && !isPlayer ? (
          <View style={[styles.pickupBadge, nextRequired && samePos(pickup!, nextRequired) && styles.pickupBadgeNext]}>
            <Text style={[styles.pickupText, { fontSize: cellSizeClamped * 0.36 }]}>{pickup?.char}</Text>
          </View>
        ) : null}
        {isPlayer ? (
          <Animated.View style={{ transform: [{ scale: heroScale }, { translateX: heroNudge.x }, { translateY: heroNudge.y }, { scaleX: lastDir === 'left' ? -1 : 1 }] }}>
            <Image
              source={heroMood === 'happy' ? CAT_HAPPY_IMG : (lastDir === 'left' ? CAT_LEFT_IMG : CAT_IMG)}
              style={{ width: cellSizeClamped * 0.78, height: cellSizeClamped * 0.78 }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          </Animated.View>
        ) : null}
        {!isWall && !isPlayer && !isGoal && !showPickup && !isKey && !isPortal && !isDoor && !isBonus && !isSwitch && !isBridge && !isIceCell && !inTrail ? <View style={styles.floorDot} /> : null}
      </Pressable>
    );
  };

  const renderConfetti = () => {
    if (confetti.length === 0) return null;
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {confetti.map((p) => {
          const translateY = p.fall.interpolate({ inputRange: [0, 1], outputRange: [-20, height * 0.7] });
          const translateX = p.fall.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] });
          const rotate = p.rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
          const opacity = p.fall.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] });
          return (
            <Animated.View key={p.id} style={{ position: 'absolute', left: `${p.x}%`, top: 0, width: p.size, height: p.size * 1.4, borderRadius: 2, backgroundColor: p.color, opacity, transform: [{ translateY }, { translateX }, { rotate }] }} />
          );
        })}
      </View>
    );
  };

  const renderStars = (count: number, size: number) => (
    <View style={styles.starsRow}>
      {[1, 2, 3].map((i) => (
        <Text key={i} style={{ fontSize: size, opacity: i <= count ? 1 : 0.25, color: APP_THEME.star }}>{i <= count ? '★' : '☆'}</Text>
      ))}
    </View>
  );

  const stageRange = getStageRange(stage);
  const stageLevels = LABYRINTH_LEVELS.slice(stageRange.start, stageRange.start + stageRange.count);
  const sniffPath = (sniffMode && !won && loaded)
    ? bfsPathSteps(level, player, (!allCollected && nextRequired) ? { row: nextRequired.row, col: nextRequired.col } : level.goal, keyCollected, switchOn, 2)
    : [];
  const progressDots = (
    <View style={styles.progressWrap} accessibilityLabel={`Стадия ${stage + 1} из 4, уровень ${levelIndex - stageRange.start + 1} из ${stageLevels.length}`}>
      <View style={styles.stagePills}>
        {STAGE_BIOMES.map((b, i) => {
          const active = i === stage;
          const done = i < stage;
          return (
            <View key={b.label} style={[styles.stagePill, active && styles.stagePillActive, done && styles.stagePillDone]}>
              <Text style={[styles.stagePillText, (active || done) && styles.stagePillTextActive]}>{b.label}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.progressDots}>
        {stageLevels.map((lv, i) => {
          const globalIndex = stageRange.start + i;
          const done = (stats[lv.id]?.stars ?? 0) > 0;
          const active = globalIndex === levelIndex;
          return <View key={lv.id} style={[styles.progressDot, done && styles.progressDotDone, active && styles.progressDotActive]} />;
        })}
      </View>
    </View>
  );

  const winScale = winPop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  return (
    <GradientBackground colors={biome.colors} locations={biome.locations}>
      <SafeAreaView style={SCREEN_STYLES.safeArea} edges={['left', 'right']}>
        <View style={styles.decorLayer} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {(STAGE_DECOR[stage] ?? STAGE_DECOR[0]).map((emoji, i) => (
            <Text
              key={`${stage}-${i}`}
              style={[
                styles.decorEmoji,
                i === 0 && styles.decorA,
                i === 1 && styles.decorB,
                i === 2 && styles.decorC,
                i === 3 && styles.decorD,
              ]}
            >
              {emoji}
            </Text>
          ))}
        </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.container, { paddingTop: Math.max(insets.top, r.padding) }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.header}>
            <BackButton onPress={() => router.back()} />
            <View style={styles.headerCenter}>
              <Text style={[styles.title, { fontSize: r.s(26) }]}>Лабиринт</Text>
              <Text style={styles.levelBadge}>Уровень {levelIndex + 1} / {LABYRINTH_LEVELS.length} · {biome.label}</Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable style={styles.iconBtn} onPress={() => setShowLevels(true)} accessibilityRole="button" accessibilityLabel="Выбрать уровень">
                <Text style={styles.iconBtnText}>☰</Text>
              </Pressable>
              <Pressable style={[styles.iconBtn, sniffMode && styles.iconBtnActive]} onPress={toggleSniff} accessibilityRole="button" accessibilityLabel={sniffMode ? 'Режим нюх включён' : 'Режим нюх выключен'} accessibilityState={{ selected: sniffMode }}>
                <Text style={styles.iconBtnText}>🐽</Text>
              </Pressable>
              <Pressable
                style={styles.iconBtn}
                onPress={() => { setHintNudge(false); showHint(); }}
                accessibilityRole="button"
                accessibilityLabel="Подсказка"
                accessibilityHint="Показывает следующий шаг"
              >
                <Animated.View style={{ transform: [{ scale: hintNudge ? hintPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) : 1 }] }}>
                  <Text style={styles.iconBtnText}>💡</Text>
                </Animated.View>
              </Pressable>
              <Pressable style={styles.iconBtn} onPress={restart} accessibilityRole="button" accessibilityLabel="Начать уровень заново">
                <Text style={styles.iconBtnText}>↺</Text>
              </Pressable>
            </View>
          </View>

          {progressDots}
          <View style={styles.stickerShelf} accessibilityLabel="Награды за стадии">
            {STAGE_BIOMES.map((b, i) => {
              const range = getStageRange(i);
              const done = LABYRINTH_LEVELS.slice(range.start, range.start + range.count).every((lv) => (stats[lv.id]?.stars ?? 0) > 0);
              return (
                <View key={b.label} style={[styles.stickerChip, done && styles.stickerChipDone]}>
                  <Text style={[styles.stickerChipText, !done && styles.stickerChipTextLocked]}>{done ? (STAGE_STICKERS[i] ?? '⭐') : '◌'}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.questCard}>
            <View style={styles.questTopRow}>
              <Text style={[styles.hintText, { fontSize: r.isTablet ? 19 : 16, flex: 1 }]}>{level.hint}</Text>
              <View style={styles.stepsBadge} accessibilityLabel={`Шаги: ${steps}`}>
                <Text style={styles.stepsBadgeText}>👣 {steps}</Text>
              </View>
            </View>
            {level.mode !== 'reach' && !allCollected ? (
              <Text style={styles.hintSub}>
                {level.key && !keyCollected ? 'Собери буквы и возьми ключ 🔑' : 'Собери буквы по порядку — тогда домик откроется'}
              </Text>
            ) : level.mode !== 'reach' && allCollected ? (
              <Text style={styles.hintSubReady}>Домик открыт! Иди к домику! 🏠</Text>
            ) : (
              <Text style={styles.hintSub}>Проведи котёнка к домику</Text>
            )}
            {renderWordSlots()}
            {levelStat?.stars ? <View style={styles.bestRow}>{renderStars(levelStat.stars, 16)}<Text style={styles.bestText}>лучший: {levelStat.bestSteps ?? '—'} шаг.</Text></View> : null}
            {bumpMsg ? (
              <View style={styles.bumpMsg} accessibilityLiveRegion="polite">
                <Text style={styles.bumpMsgText}>{bumpMsg}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.boardWrap}>
            <View style={[styles.board, { width: boardW + 6, height: boardH + 6 }]} {...panResponder.panHandlers}>
              {Array.from({ length: rows }, (_, row) => (
                <View key={`row-${row}`} style={styles.row}>
                  {Array.from({ length: cols }, (_, col) => renderCell(row, col))}
                </View>
              ))}
              {floatLetter ? (
                <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: floatLetter.x }, { translateY: floatLetter.y }, { scale: floatLetter.scale }], opacity: floatLetter.opacity }}>
                  <View style={styles.floatLetterBubble}><Text style={styles.floatLetterText}>{floatLetter.char}</Text></View>
                </Animated.View>
              ) : null}
            </View>
          </View>

          <View style={styles.controlsRow}>
            <View style={styles.dpad} accessibilityLabel="Кнопки направления">
              <View style={styles.dpadRow}>
                <DirButton dir={DIRS[0]} onPress={moveByDir} size={r.isTablet ? 62 : 54} disabled={won} />
              </View>
              <View style={styles.dpadRowMiddle}>
                <DirButton dir={DIRS[3]} onPress={moveByDir} size={r.isTablet ? 62 : 54} disabled={won} />
                <View style={[styles.dpadCenter, { width: r.isTablet ? 62 : 54, height: r.isTablet ? 62 : 54 }]} importantForAccessibility="no" accessibilityElementsHidden>
                  <Text style={styles.dpadCenterText}>🐾</Text>
                </View>
                <DirButton dir={DIRS[1]} onPress={moveByDir} size={r.isTablet ? 62 : 54} disabled={won} />
              </View>
              <View style={styles.dpadRow}>
                <DirButton dir={DIRS[2]} onPress={moveByDir} size={r.isTablet ? 62 : 54} disabled={won} />
              </View>
            </View>

            <View style={styles.sideActions}>
              <Pressable style={[styles.undoBtn, history.length === 0 && styles.undoBtnDisabled]} onPress={undo} disabled={history.length === 0 || won} accessibilityRole="button" accessibilityLabel="Отменить шаг">
                <Text style={styles.undoBtnIcon}>↶</Text>
                <Text style={styles.undoBtnText}>Шаг назад</Text>
              </Pressable>
              <Text style={styles.footerTip}>Тапай по соседней клетке, свайпай или используй стрелки</Text>
            </View>
          </View>
        </ScrollView>

        {won ? (
          <View style={styles.winOverlay}>
            {renderConfetti()}
            <Animated.View style={[styles.winCard, { transform: [{ scale: winScale }], opacity: winPop }]}>
              <Image source={CAT_HAPPY_IMG} style={styles.winCat} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Text style={styles.winEmoji}>{allLevelsDone ? '🏆' : level.wordEmoji || '🎉'}</Text>
              <Text style={styles.winTitle}>{allLevelsDone ? 'Все уровни пройдены!' : 'Молодец!'}</Text>
              {renderStars(lastEarnedStars, 30)}
              <Text style={styles.winSub}>
                {level.word ? `Слово «${level.word}» собрано!` : 'Котёнок пришёл домой!'}
              </Text>
              {level.word ? (
                <Pressable
                  style={styles.winWordRow}
                  onPress={() => { playSfx('click'); speakWord(level.word as string); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Послушать слово ${level.word}`}
                >
                  <Text style={styles.winWordBig}>{level.word}</Text>
                  <Text style={styles.winWordListen}>🔊</Text>
                </Pressable>
              ) : null}
              <Text style={styles.winStats}>Шагов: {steps}{level.par ? ` · цель: ${level.par}` : ''}</Text>
              {bonusCollected ? <Text style={styles.winBonus}>Сюрприз найден! {level.bonus?.emoji ?? '🧶'}</Text> : null}
              {stageLevels.every((lv) => (stats[lv.id]?.stars ?? 0) > 0) ? (
                <View style={styles.stageReward}>
                  <Text style={styles.stageRewardSticker}>{STAGE_STICKERS[stage] ?? '⭐'}</Text>
                  <Text style={styles.stageDoneText}>Стадия «{biome.label}» пройдена! Награда получена.</Text>
                </View>
              ) : null}
              <View style={styles.winActions}>
                <Pressable style={[styles.winBtn, styles.winBtnSecondary]} onPress={restart} accessibilityRole="button" accessibilityLabel="Пройти уровень ещё раз">
                  <Text style={styles.winBtnSecondaryText}>Ещё раз</Text>
                </Pressable>
                <Pressable style={[styles.winBtn, styles.winBtnPrimary]} onPress={goNext} accessibilityRole="button" accessibilityLabel={allLevelsDone ? 'Начать сначала' : 'Следующий уровень'}>
                  <Text style={styles.winBtnPrimaryText}>{allLevelsDone ? 'Сначала' : 'Дальше →'}</Text>
                </Pressable>
              </View>
              {allLevelsDone ? <Text style={styles.winAllDone}>Ты помог котёнку пройти весь лабиринт! Можно выбрать любой уровень.</Text> : null}
            </Animated.View>
          </View>
        ) : null}

        <Modal visible={showLevels} transparent animationType="fade" onRequestClose={() => setShowLevels(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowLevels(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>Уровни</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                {STAGE_BIOMES.map((biomeItem, sIdx) => {
                  const range = getStageRange(sIdx);
                  const levels = LABYRINTH_LEVELS.slice(range.start, range.start + range.count);
                  const doneCount = levels.filter((lv) => (stats[lv.id]?.stars ?? 0) > 0).length;
                  return (
                    <View key={biomeItem.label} style={styles.stageSection}>
                      <View style={styles.stageSectionHeader}>
                        <Text style={styles.stageSectionTitle}>{doneCount === levels.length ? `${STAGE_STICKERS[sIdx] ?? '⭐'} ` : ''}{biomeItem.label}</Text>
                        <Text style={styles.stageSectionMeta}>{doneCount}/{levels.length}</Text>
                      </View>
                      <View style={styles.levelGrid}>
                        {levels.map((lv, i) => {
                          const globalIndex = range.start + i;
                          const st = stats[lv.id];
                          const active = globalIndex === levelIndex;
                          const unlocked = globalIndex === 0 || (stats[LABYRINTH_LEVELS[globalIndex - 1].id]?.stars ?? 0) > 0 || globalIndex <= levelIndex;
                          return (
                            <Pressable
                              key={lv.id}
                              style={[styles.levelItem, active && styles.levelItemActive, !unlocked && styles.levelItemLocked]}
                              onPress={() => unlocked && selectLevel(globalIndex)}
                              accessibilityRole="button"
                              accessibilityLabel={`Уровень ${globalIndex + 1}, ${biomeItem.label}${active ? ', текущий' : ''}${!unlocked ? ', закрыт' : ''}`}
                            >
                              <Text style={styles.levelItemNum}>{unlocked ? globalIndex + 1 : '🔒'}</Text>
                              <Text style={styles.levelItemStars}>{unlocked ? '★'.repeat(st?.stars ?? 0) + '☆'.repeat(3 - (st?.stars ?? 0)) : ''}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
              <Pressable style={styles.modalCloseBtn} onPress={() => setShowLevels(false)} accessibilityRole="button" accessibilityLabel="Закрыть">
                <Text style={styles.modalCloseText}>Закрыть</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
      <AdBanner />
    </GradientBackground>
  );
}


function DirButton({
  dir,
  onPress,
  size,
  disabled,
}: {
  dir: { dr: number; dc: number; label: string; arrow: string; dir: Dir };
  onPress: (dr: number, dc: number) => void;
  size: number;
  disabled: boolean;
}) {
  return (
    <Pressable
      onPress={() => onPress(dir.dr, dir.dc)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={dir.label}
      style={({ pressed }) => [
        styles.dirBtn,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && !disabled && styles.dirBtnPressed,
        disabled && styles.dirBtnDisabled,
      ]}
    >
      <Text style={[styles.dirBtnText, { fontSize: Math.round(size * 0.38) }]}>{dir.arrow}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 16 },
  header: { ...SCREEN_STYLES.topBar, marginBottom: 6, gap: 8 },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: { color: APP_THEME.textPrimary, fontWeight: '800', letterSpacing: 0.3 },
  levelBadge: { marginTop: 2, color: APP_THEME.textSecondary, fontSize: 12, fontWeight: '700' },
  headerActions: { flexDirection: 'row', gap: 6 },
  iconBtn: { width: 44, height: 44, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surface, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  iconBtnActive: { backgroundColor: APP_THEME.successBg, borderWidth: 2, borderColor: APP_THEME.accentGreen },
  iconBtnText: { fontSize: 20 },
  decorLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  decorEmoji: { position: 'absolute', fontSize: 28, opacity: 0.35 },
  decorA: { top: 90, left: 10 },
  decorB: { top: 150, right: 12 },
  decorC: { bottom: 170, left: 14 },
  decorD: { bottom: 120, right: 18 },
  progressWrap: { alignItems: 'center', marginBottom: 8, gap: 6 },
  stagePills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  stagePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surfaceMuted, borderWidth: 1, borderColor: APP_THEME.borderWarm },
  stagePillActive: { backgroundColor: APP_THEME.surface, borderColor: APP_THEME.accentBlue },
  stagePillDone: { backgroundColor: APP_THEME.successBg, borderColor: APP_THEME.accentGreen },
  stagePillText: { fontSize: 11, fontWeight: '700', color: APP_THEME.textMuted },
  stagePillTextActive: { color: APP_THEME.textPrimary },
  progressDots: { flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap', paddingHorizontal: 8 },
  progressDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: APP_THEME.borderWarm },
  progressDotDone: { backgroundColor: APP_THEME.accentGreen },
  progressDotActive: { backgroundColor: APP_THEME.accentBlue, transform: [{ scale: 1.35 }] },
  stickerShelf: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 6 },
  stickerChip: { width: 32, height: 32, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surfaceMuted, borderWidth: 1, borderColor: APP_THEME.borderWarm, alignItems: 'center', justifyContent: 'center' },
  stickerChipDone: { backgroundColor: APP_THEME.surfaceLight, borderColor: APP_THEME.accentGold },
  stickerChipText: { fontSize: 16 },
  stickerChipTextLocked: { fontSize: 14, color: APP_THEME.textMuted },
  questCard: { alignSelf: 'center', backgroundColor: APP_THEME.surface, paddingHorizontal: 14, paddingVertical: 12, borderRadius: SIZES.radiusLg, ...SIZES.shadowSm, marginBottom: 10, maxWidth: 620, width: '100%' },
  questTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  hintText: { color: APP_THEME.textPrimary, fontWeight: '800' },
  hintSub: { marginTop: 6, color: APP_THEME.textSecondary, fontSize: 13, fontWeight: '600' },
  hintSubReady: { marginTop: 6, color: APP_THEME.greenTextDark, fontSize: 13, fontWeight: '700' },
  stepsBadge: { backgroundColor: APP_THEME.surfaceMuted, paddingHorizontal: 10, paddingVertical: 6, borderRadius: SIZES.radiusRound, borderWidth: 1, borderColor: APP_THEME.borderWarm },
  stepsBadgeText: { color: APP_THEME.textPrimary, fontWeight: '800', fontSize: 13 },
  bestRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bestText: { color: APP_THEME.textMuted, fontSize: 12, fontWeight: '700' },
  bumpMsg: { marginTop: 10, alignSelf: 'flex-start', backgroundColor: APP_THEME.surfaceLight, borderRadius: SIZES.radiusMd, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: APP_THEME.accentGold },
  bumpMsgText: { color: APP_THEME.textPrimary, fontSize: 13, fontWeight: '800' },
  wordRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  wordEmoji: { fontSize: 28 },
  slotsWrap: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  slot: { width: 38, height: 44, borderRadius: SIZES.radiusSm, backgroundColor: APP_THEME.surfaceMuted, borderWidth: 2, borderColor: APP_THEME.borderWarm, alignItems: 'center', justifyContent: 'center' },
  slotFilled: { backgroundColor: APP_THEME.successBg, borderColor: APP_THEME.accentGreen },
  slotNext: { borderColor: APP_THEME.accentGold, backgroundColor: APP_THEME.surfaceLight },
  slotText: { fontSize: 22, fontWeight: '900', color: APP_THEME.textMuted },
  slotTextFilled: { color: APP_THEME.greenTextDark },
  speakBtn: { width: 40, height: 40, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surfaceLight, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: APP_THEME.borderWarm },
  speakBtnPressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  speakBtnText: { fontSize: 18 },
  boardWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  board: { backgroundColor: APP_THEME.borderWarm, borderRadius: SIZES.radiusMd, padding: 3, ...SIZES.shadowMd },
  row: { flexDirection: 'row' },
  cell: { margin: 1.5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cellFloor: { backgroundColor: APP_THEME.surface },
  cellFloorAlt: { backgroundColor: APP_THEME.surfaceLight },
  cellWall: { backgroundColor: APP_THEME.accentSeaGreen, opacity: 0.38, borderWidth: 1, borderColor: APP_THEME.borderWarm },
  cellTrail: { backgroundColor: APP_THEME.successBg },
  cellGoal: { backgroundColor: APP_THEME.successBg, borderWidth: 2, borderColor: APP_THEME.accentGreen },
  cellGoalLocked: { backgroundColor: APP_THEME.surfaceMuted, borderWidth: 2, borderColor: APP_THEME.borderWarm },
  cellHint: { backgroundColor: APP_THEME.glowYellow, borderWidth: 2, borderColor: APP_THEME.accentGold },
  cellShake: { backgroundColor: APP_THEME.surfaceMuted, borderWidth: 2, borderColor: APP_THEME.accentOrange },
  cellDoorClosed: { backgroundColor: APP_THEME.surfaceMuted, borderWidth: 2, borderColor: APP_THEME.accentGold },
  cellDoorOpen: { backgroundColor: APP_THEME.successBg, borderWidth: 1, borderColor: APP_THEME.accentGreen },
  cellBridgeClosed: { backgroundColor: APP_THEME.weatherRainBoard, borderWidth: 2, borderColor: APP_THEME.accentBlue },
  cellBridgeOpen: { backgroundColor: APP_THEME.surfaceLight, borderWidth: 1, borderColor: APP_THEME.accentAmber },
  cellSwitch: { backgroundColor: APP_THEME.surfaceLight, borderWidth: 2, borderColor: APP_THEME.accentGold },
  cellSwitchOn: { backgroundColor: APP_THEME.successBg, borderWidth: 2, borderColor: APP_THEME.accentGreen },
  cellPortal: { backgroundColor: APP_THEME.surfaceLight, borderWidth: 2, borderColor: APP_THEME.accentPurple },
  cellIce: { backgroundColor: APP_THEME.weatherSnowBoard, borderWidth: 1, borderColor: APP_THEME.weatherSnowGrid },
  floorDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: APP_THEME.borderWarm },
  trailDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: APP_THEME.accentGreen, opacity: 0.55 },
  sniffMark: { position: 'absolute', opacity: 0.55 },
  sniffMarkNear: { fontSize: 18, opacity: 0.75 },
  sniffMarkFar: { fontSize: 14, opacity: 0.4 },
  goalEmoji: { textAlign: 'center' },
  pickupBadge: { minWidth: 30, minHeight: 30, paddingHorizontal: 4, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surfaceLight, borderWidth: 2, borderColor: APP_THEME.accentGold, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  pickupBadgeNext: { backgroundColor: APP_THEME.accentYellow, borderColor: APP_THEME.accentOrange, transform: [{ scale: 1.06 }] },
  pickupText: { fontWeight: '900', color: APP_THEME.textPrimary },
  floatLetterBubble: { width: 40, height: 40, borderRadius: 20, backgroundColor: APP_THEME.accentYellow, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: APP_THEME.accentGold },
  floatLetterText: { fontSize: 22, fontWeight: '900', color: APP_THEME.textPrimary },
  controlsRow: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' },
  dpad: { alignItems: 'center' },
  dpadRow: { flexDirection: 'row', justifyContent: 'center' },
  dpadRowMiddle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dpadCenter: { alignItems: 'center', justifyContent: 'center' },
  dpadCenterText: { fontSize: 22 },
  dirBtn: { backgroundColor: APP_THEME.surface, alignItems: 'center', justifyContent: 'center', margin: 4, ...SIZES.shadowSm, borderWidth: 2, borderColor: APP_THEME.borderWarm },
  dirBtnPressed: { backgroundColor: APP_THEME.surfaceLight, transform: [{ scale: 0.96 }] },
  dirBtnDisabled: { opacity: 0.5 },
  dirBtnText: { color: APP_THEME.accentBlueDark, fontWeight: '900' },
  sideActions: { alignItems: 'center', gap: 8, maxWidth: 220 },
  undoBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: APP_THEME.surface, paddingHorizontal: 14, paddingVertical: 10, borderRadius: SIZES.radiusLg, borderWidth: 2, borderColor: APP_THEME.borderWarm, ...SIZES.shadowSm },
  undoBtnDisabled: { opacity: 0.45 },
  undoBtnIcon: { fontSize: 20, color: APP_THEME.textPrimary, fontWeight: '900' },
  undoBtnText: { fontSize: 14, fontWeight: '800', color: APP_THEME.textPrimary },
  footerTip: { textAlign: 'center', color: APP_THEME.textMuted, fontSize: 12, fontWeight: '600' },
  starsRow: { flexDirection: 'row', gap: 2, alignItems: 'center' },
  winOverlay: { ...StyleSheet.absoluteFill, backgroundColor: APP_THEME.overlaySoft, alignItems: 'center', justifyContent: 'center', padding: 24 },
  winCard: { width: '100%', maxWidth: 420, backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusXl, paddingVertical: 24, paddingHorizontal: 22, alignItems: 'center', ...SIZES.shadowLg },
  winCat: { width: 96, height: 96, marginBottom: 2 },
  winEmoji: { fontSize: 52, marginBottom: 4 },
  winTitle: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary, marginBottom: 4, textAlign: 'center' },
  winSub: { fontSize: 17, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center', marginTop: 6 },
  winWordEmoji: { fontSize: 40, marginTop: 6 },
  winWordRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: APP_THEME.surfaceLight, paddingHorizontal: 16, paddingVertical: 10, borderRadius: SIZES.radiusLg, borderWidth: 2, borderColor: APP_THEME.accentGold },
  winWordBig: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary, letterSpacing: 2 },
  winWordListen: { fontSize: 22 },
  winStats: { marginTop: 8, fontSize: 14, fontWeight: '700', color: APP_THEME.textMuted },
  winBonus: { marginTop: 8, fontSize: 14, fontWeight: '800', color: APP_THEME.goldTextDark, textAlign: 'center' },
  stageReward: { marginTop: 10, alignItems: 'center', backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusMd, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: APP_THEME.accentGreen },
  stageRewardSticker: { fontSize: 28, marginBottom: 4 },
  stageDoneText: { fontSize: 14, fontWeight: '800', color: APP_THEME.greenTextDark, textAlign: 'center' },
  winActions: { flexDirection: 'row', gap: 12, marginTop: 18, flexWrap: 'wrap', justifyContent: 'center' },
  winBtn: { minWidth: 120, paddingVertical: 14, paddingHorizontal: 18, borderRadius: SIZES.radiusLg, alignItems: 'center', justifyContent: 'center' },
  winBtnPrimary: { backgroundColor: APP_THEME.accentGreen, ...SIZES.shadowSm },
  winBtnPrimaryText: { color: APP_THEME.textOnAccent, fontSize: 17, fontWeight: '900' },
  winBtnSecondary: { backgroundColor: APP_THEME.surfaceMuted, borderWidth: 2, borderColor: APP_THEME.borderWarm },
  winBtnSecondaryText: { color: APP_THEME.textPrimary, fontSize: 16, fontWeight: '800' },
  winAllDone: { marginTop: 12, color: APP_THEME.textSecondary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: APP_THEME.overlayLight, alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 420, maxHeight: '80%', backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusXl, padding: 18, ...SIZES.shadowLg },
  modalTitle: { fontSize: 22, fontWeight: '900', color: APP_THEME.textPrimary, textAlign: 'center', marginBottom: 12 },
  stageSection: { marginBottom: 14 },
  stageSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingHorizontal: 4 },
  stageSectionTitle: { fontSize: 15, fontWeight: '800', color: APP_THEME.textPrimary },
  stageSectionMeta: { fontSize: 12, fontWeight: '700', color: APP_THEME.textMuted },
  levelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingBottom: 8 },
  levelItem: { width: 72, height: 72, borderRadius: SIZES.radiusMd, backgroundColor: APP_THEME.surfaceLight, borderWidth: 2, borderColor: APP_THEME.borderWarm, alignItems: 'center', justifyContent: 'center' },
  levelItemActive: { borderColor: APP_THEME.accentBlue, backgroundColor: APP_THEME.glassSolid },
  levelItemLocked: { opacity: 0.55 },
  levelItemNum: { fontSize: 18, fontWeight: '900', color: APP_THEME.textPrimary },
  levelItemStars: { fontSize: 10, color: APP_THEME.star, marginTop: 2, minHeight: 12 },
  modalCloseBtn: { marginTop: 12, alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 20, borderRadius: SIZES.radiusLg, backgroundColor: APP_THEME.surfaceMuted, borderWidth: 2, borderColor: APP_THEME.borderWarm },
  modalCloseText: { fontSize: 15, fontWeight: '800', color: APP_THEME.textPrimary },
});
