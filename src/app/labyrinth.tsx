import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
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
import { LABYRINTH_LEVELS } from '../data/labyrinthData';
import { useResponsive } from '../utils/responsive';
import { playSfx } from '../utils/sounds';
import { updateBestScore } from '../utils/storage';
import { APP_THEME } from '../utils/theme';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { useReduceMotion } from '../utils/motion';

const PROGRESS_KEY = '@alphabet_labyrinth_level';
const CAT_IMG = require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp');

type Pos = { row: number; col: number };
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

const CONFETTI_COLORS = [
  APP_THEME.accentYellow,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
  APP_THEME.accentPink,
  APP_THEME.accentOrange,
  APP_THEME.accentCyan,
];

const DIRS: { dr: number; dc: number; label: string; arrow: string }[] = [
  { dr: -1, dc: 0, label: 'Вверх', arrow: '▲' },
  { dr: 0, dc: 1, label: 'Вправо', arrow: '▶' },
  { dr: 1, dc: 0, label: 'Вниз', arrow: '▼' },
  { dr: 0, dc: -1, label: 'Влево', arrow: '◀' },
];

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

  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winGuard = useRef(false);
  const heroScale = useRef(new Animated.Value(1)).current;
  const heroNudge = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const winPop = useRef(new Animated.Value(0)).current;

  const level = LABYRINTH_LEVELS[Math.min(levelIndex, LABYRINTH_LEVELS.length - 1)];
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

  // Responsive board sizing
  const boardMaxW = Math.min(width - r.padding * 2, r.isTablet ? 560 : 460);
  const boardMaxH = Math.min(
    height - (r.isTablet ? 340 : 320) - insets.bottom,
    r.isTablet ? 560 : 420
  );
  const cellSize = Math.floor(Math.min(boardMaxW / cols, boardMaxH / rows, r.isTablet ? 92 : 76));
  const cellSizeClamped = Math.max(44, cellSize);
  const boardW = cellSizeClamped * cols;
  const boardH = cellSizeClamped * rows;

  const resetLevel = useCallback(
    (idx: number) => {
      const lvl = LABYRINTH_LEVELS[Math.min(idx, LABYRINTH_LEVELS.length - 1)];
      winGuard.current = false;
      setPlayer({ ...lvl.start });
      setCollected(new Set());
      setTrail(new Set([keyOf(lvl.start)]));
      setWon(false);
      setHintCell(null);
      setShakeCell(null);
      setConfetti([]);
      winPop.setValue(0);
      heroScale.setValue(1);
      heroNudge.setValue({ x: 0, y: 0 });
    },
    [winPop, heroScale, heroNudge]
  );

  // Load progress
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(PROGRESS_KEY);
        const idx = raw ? parseInt(raw, 10) : 0;
        const safe = Number.isFinite(idx) ? Math.max(0, Math.min(idx, LABYRINTH_LEVELS.length - 1)) : 0;
        if (mounted) {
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

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (hintTimer.current) clearTimeout(hintTimer.current);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      if (winTimer.current) clearTimeout(winTimer.current);
    };
  }, []);

  const animateHeroStep = useCallback(
    (dr: number, dc: number) => {
      if (reduceMotion) return;
      heroScale.setValue(0.86);
      Animated.spring(heroScale, {
        toValue: 1,
        friction: 5,
        tension: 180,
        useNativeDriver: true,
      }).start();
      const n = 4;
      heroNudge.setValue({ x: dc * n, y: dr * n });
      Animated.spring(heroNudge, {
        toValue: { x: 0, y: 0 },
        friction: 5,
        tension: 160,
        useNativeDriver: true,
      }).start();
    },
    [heroScale, heroNudge, reduceMotion]
  );

  const spawnConfetti = useCallback(() => {
    if (reduceMotion) {
      setConfetti([]);
      return;
    }
    const pieces: ConfettiPiece[] = Array.from({ length: 28 }, (_, i) => ({
      id: i,
      x: 10 + Math.random() * 80,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + Math.random() * 8,
      rot: new Animated.Value(0),
      fall: new Animated.Value(0),
      drift: (Math.random() - 0.5) * 60,
      delay: Math.random() * 250,
    }));
    setConfetti(pieces);
    pieces.forEach((p) => {
      Animated.parallel([
        Animated.timing(p.fall, {
          toValue: 1,
          duration: 1800 + Math.random() * 600,
          delay: p.delay,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(p.rot, {
          toValue: 1,
          duration: 1400 + Math.random() * 600,
          delay: p.delay,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [reduceMotion]);

  const triggerWin = useCallback(() => {
    if (winGuard.current) return;
    winGuard.current = true;
    setWon(true);
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    spawnConfetti();
    if (!reduceMotion) {
      winPop.setValue(0);
      Animated.spring(winPop, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }).start();
    } else {
      winPop.setValue(1);
    }
    // progress
    const reached = levelIndex + 1;
    const next = Math.min(levelIndex + 1, LABYRINTH_LEVELS.length - 1);
    void updateBestScore('labyrinthLevels', reached, 'max');
    void AsyncStorage.setItem(PROGRESS_KEY, String(next));
  }, [levelIndex, reduceMotion, spawnConfetti, winPop]);

  const tryMove = useCallback(
    (target: Pos) => {
      if (won) return;
      if (!isAdjacent(player, target)) return;
      const cell = level.grid[target.row]?.[target.col];
      if (cell !== 1) return;

      const dr = target.row - player.row;
      const dc = target.col - player.col;
      animateHeroStep(dr, dc);
      playSfx('step');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

      setPlayer(target);
      setTrail((prev) => {
        const next = new Set(prev);
        next.add(keyOf(target));
        return next;
      });

      // pickup logic
      const pickup = (level.pickups ?? []).find((p) => samePos(p, target));
      if (pickup && !collected.has(keyOf(target))) {
        const nextOrder = requiredPickups.filter((p) => collected.has(keyOf(p))).length;
        const isCorrect = pickup.order === nextOrder;
        const isDecoy = pickup.order < 0;
        if (isCorrect) {
          playSfx('pop');
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          setCollected((prev) => {
            const next = new Set(prev);
            next.add(keyOf(target));
            return next;
          });
          // win check after this collect (deferred to next state) handled below via effect
        } else if (isDecoy || pickup.order > nextOrder) {
          // wrong/early letter: gentle feedback, do NOT collect
          playSfx('wrong');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
          const k = keyOf(target);
          setShakeCell(k);
          if (shakeTimer.current) clearTimeout(shakeTimer.current);
          shakeTimer.current = setTimeout(() => setShakeCell(null), 350);
        }
      }

    },
    [won, player, level, collected, requiredPickups, animateHeroStep]
  );

  // Detect win when on goal and all required letters collected
  useEffect(() => {
    if (won) return;
    if (!loaded) return;
    if (allCollected && samePos(player, level.goal)) {
      if (winTimer.current) clearTimeout(winTimer.current);
      winTimer.current = setTimeout(() => triggerWin(), 180);
    }
  }, [allCollected, player, level.goal, won, loaded, triggerWin]);

  const moveByDir = useCallback(
    (dr: number, dc: number) => {
      tryMove({ row: player.row + dr, col: player.col + dc });
    },
    [player, tryMove]
  );

  // BFS for hint: next step toward nextRequired or goal
  const computeHint = useCallback((): Pos | null => {
    const target = !allCollected && nextRequired ? { row: nextRequired.row, col: nextRequired.col } : level.goal;
    if (samePos(player, target)) return null;
    const q: Pos[] = [player];
    const prev = new Map<string, string | null>();
    prev.set(keyOf(player), null);
    while (q.length > 0) {
      const cur = q.shift() as Pos;
      if (samePos(cur, target)) break;
      for (const d of DIRS) {
        const nr = cur.row + d.dr;
        const nc = cur.col + d.dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (level.grid[nr][nc] !== 1) continue;
        const k = `${nr}:${nc}`;
        if (prev.has(k)) continue;
        prev.set(k, keyOf(cur));
        q.push({ row: nr, col: nc });
      }
    }
    const targetKey = keyOf(target);
    if (!prev.has(targetKey)) return null;
    // walk back from target to find first step
    let curKey: string | null = targetKey;
    let back: string | null = prev.get(curKey) ?? null;
    if (back === null) return null;
    while (back !== null && back !== keyOf(player)) {
      curKey = back;
      back = prev.get(curKey) ?? null;
    }
    if (!curKey) return null;
    const [r0, c0] = curKey.split(':').map(Number);
    return { row: r0, col: c0 };
  }, [allCollected, nextRequired, level.goal, level.grid, player, rows, cols]);

  const showHint = useCallback(() => {
    if (won) return;
    const h = computeHint();
    playSfx('click');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!h) return;
    setHintCell(h);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHintCell(null), 1500);
  }, [won, computeHint]);

  const goNext = useCallback(() => {
    const isLast = levelIndex + 1 >= LABYRINTH_LEVELS.length;
    const next = isLast ? 0 : levelIndex + 1;
    playSfx('click');
    setLevelIndex(next);
    resetLevel(next);
    void AsyncStorage.setItem(PROGRESS_KEY, String(next));
  }, [levelIndex, resetLevel]);

  const restart = useCallback(() => {
    playSfx('click');
    resetLevel(levelIndex);
  }, [levelIndex, resetLevel]);

  const onCellPress = useCallback(
    (row: number, col: number) => {
      tryMove({ row, col });
    },
    [tryMove]
  );

  // --- render helpers ---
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
              <View
                key={`${level.id}-slot-${i}`}
                style={[
                  styles.slot,
                  filled && styles.slotFilled,
                  !filled && isNext && styles.slotNext,
                ]}
              >
                <Text style={[styles.slotText, filled && styles.slotTextFilled]}>
                  {filled ? ch : ''}
                </Text>
              </View>
            );
          })}
        </View>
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
    const inTrail = trail.has(keyOf(pos)) && !isPlayer && !isStart;
    const shaking = shakeCell === keyOf(pos);
    const showPickup = pickup && !picked;

    const cellStyle = [
      styles.cell,
      { width: cellSizeClamped, height: cellSizeClamped },
      isWall ? styles.cellWall : styles.cellFloor,
      inTrail && !isWall ? styles.cellTrail : null,
      isGoal && !isWall ? styles.cellGoal : null,
      hinted ? styles.cellHint : null,
      shaking ? styles.cellShake : null,
    ];

    return (
      <Pressable
        key={`c-${row}-${col}`}
        style={cellStyle}
        onPress={() => onCellPress(row, col)}
        disabled={isWall || won}
        accessibilityRole="button"
        accessibilityLabel={
          isWall
            ? 'Стена'
            : isPlayer
              ? 'Котёнок здесь'
              : isGoal
                ? 'Домик'
                : showPickup
                  ? `Буква ${pickup?.char}`
                  : 'Клетка'
        }
        accessibilityState={{ disabled: isWall || won }}
      >
        {isGoal && !isPlayer ? <Text style={[styles.goalEmoji, { fontSize: cellSizeClamped * 0.55 }]}>🏠</Text> : null}
        {showPickup && !isPlayer ? (
          <View style={styles.pickupBadge}>
            <Text style={[styles.pickupText, { fontSize: cellSizeClamped * 0.38 }]}>{pickup?.char}</Text>
          </View>
        ) : null}
        {isPlayer ? (
          <Animated.View
            style={{
              transform: [
                { scale: heroScale },
                { translateX: heroNudge.x },
                { translateY: heroNudge.y },
              ],
            }}
          >
            <Image
              source={CAT_IMG}
              style={{ width: cellSizeClamped * 0.78, height: cellSizeClamped * 0.78 }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          </Animated.View>
        ) : null}
        {!isWall && !isPlayer && !isGoal && !showPickup ? (
          <View style={styles.floorDot} />
        ) : null}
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
            <Animated.View
              key={p.id}
              style={{
                position: 'absolute',
                left: `${p.x}%`,
                top: 0,
                width: p.size,
                height: p.size * 1.4,
                borderRadius: 2,
                backgroundColor: p.color,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
              }}
            />
          );
        })}
      </View>
    );
  };

  const winScale = winPop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  return (
    <GradientBackground>
      <SafeAreaView style={SCREEN_STYLES.safeArea} edges={['left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.container, { paddingTop: Math.max(insets.top, r.padding) }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Header */}
          <View style={[styles.header, { gap: r.s(8) }]}>
            <BackButton onPress={() => router.back()} />
            <View style={styles.headerCenter}>
              <Text style={[styles.title, { fontSize: r.s(28) }]}>Лабиринт</Text>
              <Text style={styles.levelBadge}>
                Уровень {levelIndex + 1} / {LABYRINTH_LEVELS.length}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                style={styles.iconBtn}
                onPress={showHint}
                accessibilityRole="button"
                accessibilityLabel="Подсказка"
              >
                <Text style={styles.iconBtnText}>💡</Text>
              </Pressable>
              <Pressable
                style={styles.iconBtn}
                onPress={restart}
                accessibilityRole="button"
                accessibilityLabel="Начать уровень заново"
              >
                <Text style={styles.iconBtnText}>🔄</Text>
              </Pressable>
            </View>
          </View>

          {/* Hint / task */}
          <View style={styles.hintCard}>
            <Text style={[styles.hintText, { fontSize: r.isTablet ? 20 : 17 }]}>{level.hint}</Text>
            {level.mode !== 'reach' && !allCollected ? (
              <Text style={styles.hintSub}>
                Собери буквы по порядку, потом иди к домику
              </Text>
            ) : level.mode !== 'reach' && allCollected ? (
              <Text style={styles.hintSubReady}>Все буквы собраны — иди к домику! 🏠</Text>
            ) : null}
          </View>

          {renderWordSlots()}

          {/* Board */}
          <View style={styles.boardWrap}>
            <View
              style={[
                styles.board,
                { width: boardW, height: boardH },
              ]}
            >
              {Array.from({ length: rows }, (_, row) => (
                <View key={`row-${row}`} style={styles.row}>
                  {Array.from({ length: cols }, (_, col) => renderCell(row, col))}
                </View>
              ))}
            </View>
          </View>

          {/* D-pad controls */}
          <View style={styles.dpad} accessibilityLabel="Кнопки управления">
            <View style={styles.dpadRow}>
              <DirButton dir={DIRS[0]} onPress={moveByDir} size={r.isTablet ? 64 : 56} disabled={won} />
            </View>
            <View style={styles.dpadRowMiddle}>
              <DirButton dir={DIRS[3]} onPress={moveByDir} size={r.isTablet ? 64 : 56} disabled={won} />
              <View style={[styles.dpadCenter, { width: r.isTablet ? 64 : 56, height: r.isTablet ? 64 : 56 }]}>
                <Text style={styles.dpadCenterText}>🐾</Text>
              </View>
              <DirButton dir={DIRS[1]} onPress={moveByDir} size={r.isTablet ? 64 : 56} disabled={won} />
            </View>
            <View style={styles.dpadRow}>
              <DirButton dir={DIRS[2]} onPress={moveByDir} size={r.isTablet ? 64 : 56} disabled={won} />
            </View>
          </View>

          <Text style={styles.footerTip}>Нажимай на соседнюю клетку или стрелки</Text>
        </ScrollView>

        {/* Win overlay */}
        {won ? (
          <View style={styles.winOverlay}>
            {renderConfetti()}
            <Animated.View style={[styles.winCard, { transform: [{ scale: winScale }], opacity: winPop }]}>
              <Text style={styles.winEmoji}>🎉</Text>
              <Text style={styles.winTitle}>Молодец!</Text>
              <Text style={styles.winSub}>
                {level.word ? `Слово «${level.word}» собрано!` : 'Котёнок пришёл домой!'}
              </Text>
              {level.wordEmoji ? <Text style={styles.winWordEmoji}>{level.wordEmoji}</Text> : null}
              <View style={styles.winActions}>
                <Pressable
                  style={[styles.winBtn, styles.winBtnSecondary]}
                  onPress={restart}
                  accessibilityRole="button"
                  accessibilityLabel="Пройти уровень ещё раз"
                >
                  <Text style={styles.winBtnSecondaryText}>Ещё раз</Text>
                </Pressable>
                <Pressable
                  style={[styles.winBtn, styles.winBtnPrimary]}
                  onPress={goNext}
                  accessibilityRole="button"
                  accessibilityLabel={levelIndex + 1 >= LABYRINTH_LEVELS.length ? 'Начать сначала' : 'Следующий уровень'}
                >
                  <Text style={styles.winBtnPrimaryText}>
                    {levelIndex + 1 >= LABYRINTH_LEVELS.length ? 'Сначала' : 'Дальше →'}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          </View>
        ) : null}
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
  dir: { dr: number; dc: number; label: string; arrow: string };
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
  screen: {
    flex: 1,
    backgroundColor: APP_THEME.backgroundGradient.colors[0],
  },
  scroll: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  header: {
    ...SCREEN_STYLES.topBar,
    marginBottom: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  levelBadge: {
    marginTop: 2,
    color: APP_THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  iconBtnText: {
    fontSize: 20,
  },
  hintCard: {
    alignSelf: 'center',
    backgroundColor: APP_THEME.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SIZES.radiusLg,
    ...SIZES.shadowSm,
    marginBottom: 10,
    maxWidth: 560,
    width: '100%',
    alignItems: 'center',
  },
  hintText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    textAlign: 'center',
  },
  hintSub: {
    marginTop: 4,
    color: APP_THEME.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  hintSubReady: {
    marginTop: 4,
    color: APP_THEME.greenTextDark,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 10,
  },
  wordEmoji: {
    fontSize: 28,
  },
  slotsWrap: {
    flexDirection: 'row',
    gap: 8,
  },
  slot: {
    width: 40,
    height: 46,
    borderRadius: SIZES.radiusSm,
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFilled: {
    backgroundColor: APP_THEME.successBg,
    borderColor: APP_THEME.accentGreen,
  },
  slotNext: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
  },
  slotText: {
    fontSize: 22,
    fontWeight: '900',
    color: APP_THEME.textMuted,
  },
  slotTextFilled: {
    color: APP_THEME.greenTextDark,
  },
  boardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  board: {
    backgroundColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusMd,
    padding: 3,
    ...SIZES.shadowMd,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    margin: 1.5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cellFloor: {
    backgroundColor: APP_THEME.surface,
  },
  cellWall: {
    backgroundColor: APP_THEME.accentSeaGreen,
    opacity: 0.35,
  },
  cellTrail: {
    backgroundColor: APP_THEME.surfaceLight,
  },
  cellGoal: {
    backgroundColor: APP_THEME.successBg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGreen,
  },
  cellHint: {
    backgroundColor: APP_THEME.glowYellow,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },
  cellShake: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 2,
    borderColor: APP_THEME.accentOrange,
  },
  floorDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: APP_THEME.borderWarm,
  },
  goalEmoji: {
    textAlign: 'center',
  },
  pickupBadge: {
    minWidth: 28,
    minHeight: 28,
    paddingHorizontal: 4,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupText: {
    fontWeight: '900',
    color: APP_THEME.textPrimary,
  },
  dpad: {
    alignSelf: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  dpadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dpadRowMiddle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dpadCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadCenterText: {
    fontSize: 22,
  },
  dirBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
    ...SIZES.shadowSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  dirBtnPressed: {
    backgroundColor: APP_THEME.surfaceLight,
    transform: [{ scale: 0.96 }],
  },
  dirBtnDisabled: {
    opacity: 0.5,
  },
  dirBtnText: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '900',
  },
  footerTip: {
    textAlign: 'center',
    color: APP_THEME.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  winCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  winEmoji: {
    fontSize: 52,
    marginBottom: 6,
  },
  winTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
    marginBottom: 6,
  },
  winSub: {
    fontSize: 17,
    fontWeight: '700',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  winWordEmoji: {
    fontSize: 40,
    marginTop: 8,
  },
  winActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  winBtn: {
    minWidth: 120,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winBtnPrimary: {
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowSm,
  },
  winBtnPrimaryText: {
    color: APP_THEME.textOnAccent,
    fontSize: 17,
    fontWeight: '900',
  },
  winBtnSecondary: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  winBtnSecondaryText: {
    color: APP_THEME.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
});
