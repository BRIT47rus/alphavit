import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { playSfx, refreshSoundSettings } from '../utils/sounds';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';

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

// ─── Размеры ────────────────────────────────────────────
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const TOP_BAR_HEIGHT = 56;
const HINT_HEIGHT = 36;
const PANEL_W = 130;
const PADDING_H = 16;
const PADDING_V = 8;
const SAFE_TOP = 20;
const SAFE_BOTTOM = 20;

const AVAIL_W = SCREEN_W - PADDING_H - PANEL_W * 2 - 20;
const AVAIL_H = SCREEN_H - TOP_BAR_HEIGHT - HINT_HEIGHT - PADDING_V * 2 - SAFE_TOP - SAFE_BOTTOM;

const BOARD_SIZE = Math.min(AVAIL_W, AVAIL_H);

const HIT_RADIUS = 32;

// ─── Основной экран ─────────────────────────────────────
export default function TraceLetterScreen() {
  const router = useRouter();

  const [letterIndex, setLetterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [stars, setStars] = useState(0);
  // Счётчик за текущую сессию
  const [sessionCount, setSessionCount] = useState(0);
  // Всего обведено за всё время
  const [totalTraced, setTotalTraced] = useState(0);

  const currentLetter = LETTERS[letterIndex];

  const waypoints = useMemo(() => buildWaypoints(currentLetter.segments), [currentLetter]);
  const totalPoints = waypoints.length;

  const progressRef = useRef(0);
  progressRef.current = progress;
  const waypointsRef = useRef(waypoints);
  waypointsRef.current = waypoints;
  const doneRef = useRef(false);
  doneRef.current = done;

  const currentPointPulse = useRef(new Animated.Value(1)).current;
  const bannerScale = useRef(new Animated.Value(0)).current;

  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);

      // Загружаем рекорд — всего обведено букв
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

  // Пульс текущей точки
  useEffect(() => {
    if (done) return;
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
  }, [progress, done, currentPointPulse]);

  // Озвучка буквы при старте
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

  // Сброс прогресса при смене буквы
  useEffect(() => {
    setProgress(0);
    setDone(false);
    bannerScale.setValue(0);
  }, [letterIndex, bannerScale]);

  // ─── Проверка: попал ли палец в текущую точку ──────────
  const checkTouch = useCallback(
    (x: number, y: number) => {
      if (doneRef.current) return;
      const wp = waypointsRef.current;
      const idx = progressRef.current;
      if (idx >= wp.length) return;

      const target = wp[idx];
      const tx = target[0] * BOARD_SIZE;
      const ty = target[1] * BOARD_SIZE;
      const dx = x - tx;
      const dy = y - ty;
      const dist = Math.hypot(dx, dy);

      if (dist < HIT_RADIUS) {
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
    [currentLetter.letter],
  );

  const panResponder = useMemo(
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

  // ─── Завершение ─────────────────────────────────────────
  useEffect(() => {
    if (done) return;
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

      // ─── УВЕЛИЧИВАЕМ СЧЁТЧИК ОБВЕДЁННЫХ БУКВ ────────
      const next = await incrementBestScore('traceLetters', 1);
      setTotalTraced(next);
      setSessionCount((s) => s + 1);
      // ──────────────────────────────────────────────
    })();

    schedule(() => {
      setLetterIndex((i) => (i + 1) % LETTERS.length);
    }, 2600);
  }, [progress, totalPoints, done, currentLetter.letter, schedule, bannerScale]);

  const handleSkip = useCallback(() => {
    playSfx('click');
    Speech.stop();
    setLetterIndex((i) => (i + 1) % LETTERS.length);
  }, []);

  // ─── SVG-контуры буквы ─────────────────────────────────
  const letterPaths = useMemo(() => {
    return currentLetter.segments.map((seg, segIdx) => {
      let d = '';
      seg.forEach((pt, i) => {
        const x = pt[0] * BOARD_SIZE;
        const y = pt[1] * BOARD_SIZE;
        d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
      });
      return (
        <Path
          key={segIdx}
          d={d}
          stroke="#D9CDB4"
          strokeWidth={18}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [currentLetter.segments]);

  const progressPath = useMemo(() => {
    if (progress === 0) return null;
    const passed = waypoints.slice(0, progress);
    if (passed.length < 2) return null;
    let d = '';
    passed.forEach((pt, i) => {
      const x = pt[0] * BOARD_SIZE;
      const y = pt[1] * BOARD_SIZE;
      d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    });
    return (
      <Path
        d={d}
        stroke="#6BCB77"
        strokeWidth={16}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }, [progress, waypoints]);

  const currentTarget = progress < totalPoints ? waypoints[progress] : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            playSfx('click');
            router.back();
          }}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Сейчас</Text>
          <Text style={styles.scoreValue}>{sessionCount}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Всего</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>🏅 {totalTraced}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Звёзды</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>⭐ {stars}</Text>
        </View>

        <View style={{ width: 50 }} />
      </View>

      <View style={styles.hintBar}>
        <Text style={styles.hintText}>Веди пальцем по точкам, чтобы нарисовать букву</Text>
      </View>

      <View style={styles.mainArea}>
        {/* ЛЕВАЯ ПАНЕЛЬ: буквы-миниатюры */}
        <View style={styles.sidePanel}>
          <Text style={styles.panelTitle}>Буквы</Text>
          <View style={styles.lettersGrid}>
            {LETTERS.map((item, i) => {
              const isCurrent = i === letterIndex;
              const isDone = i < letterIndex;
              return (
                <TouchableOpacity
                  key={item.letter}
                  onPress={() => {
                    playSfx('click');
                    setLetterIndex(i);
                  }}
                  style={[
                    styles.miniLetter,
                    isCurrent && styles.miniLetterCurrent,
                    isDone && styles.miniLetterDone,
                  ]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.miniLetterText, isCurrent && styles.miniLetterTextCurrent]}>
                    {item.letter}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ЦЕНТР: доска */}
        <View style={styles.boardArea}>
          <View
            {...panResponder.panHandlers}
            style={[styles.board, { width: BOARD_SIZE, height: BOARD_SIZE }]}
          >
            <Svg width={BOARD_SIZE} height={BOARD_SIZE}>
              {letterPaths}
              {progressPath}
              {currentLetter.segments.map((seg, segIdx) => (
                <React.Fragment key={`dots-${segIdx}`}>
                  <Circle
                    cx={seg[0][0] * BOARD_SIZE}
                    cy={seg[0][1] * BOARD_SIZE}
                    r={7}
                    fill="#4D96FF"
                  />
                  <Circle
                    cx={seg[seg.length - 1][0] * BOARD_SIZE}
                    cy={seg[seg.length - 1][1] * BOARD_SIZE}
                    r={7}
                    fill="#FF6B6B"
                  />
                </React.Fragment>
              ))}
            </Svg>

            {currentTarget && !done && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseTarget,
                  {
                    left: currentTarget[0] * BOARD_SIZE - 22,
                    top: currentTarget[1] * BOARD_SIZE - 22,
                    transform: [{ scale: currentPointPulse }],
                  },
                ]}
              />
            )}
          </View>

          {/* Прогресс-бар */}
          <View style={styles.progressBarWrap}>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${(progress / totalPoints) * 100}%`,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {progress}/{totalPoints}
            </Text>
          </View>
        </View>

        {/* ПРАВАЯ ПАНЕЛЬ: счёт + skip */}
        <View style={styles.sidePanel}>
          <Text style={styles.panelTitle}>Буква</Text>

          <View style={styles.scoreCircle}>
            <Text style={styles.letterValue}>{currentLetter.letter}</Text>
          </View>

          <TouchableOpacity style={styles.skipButton} onPress={handleSkip} activeOpacity={0.8}>
            <Text style={styles.skipIcon}>⏭️</Text>
            <Text style={styles.skipLabel}>Пропустить</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Баннер успеха */}
      {done && (
        <View style={styles.bannerOverlay} pointerEvents="none">
          <Animated.View style={[styles.bannerCard, { transform: [{ scale: bannerScale }] }]}>
            <Text style={styles.bannerLetter}>{currentLetter.letter}</Text>
            <Text style={styles.bannerText}>Молодец!</Text>
            <Text style={styles.bannerStars}>+1 ⭐</Text>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7' },

  topBar: {
    height: TOP_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  backButton: { padding: 8, width: 50, alignItems: 'center' },
  backButtonText: { fontSize: 34, color: '#4D96FF', fontWeight: 'bold', lineHeight: 36 },

  scoreBox: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minWidth: 65,
    marginHorizontal: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { fontSize: 9, color: '#8A8A8A' },
  scoreValue: { fontSize: 14, fontWeight: 'bold', color: '#4D96FF' },

  hintBar: {
    height: HINT_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: { fontSize: 14, color: '#8A8A8A' },

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PADDING_H / 2,
    paddingBottom: SAFE_BOTTOM,
  },

  sidePanel: {
    width: PANEL_W,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8A8A8A',
    marginBottom: 8,
  },

  lettersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    width: PANEL_W,
  },
  miniLetter: {
    width: 34,
    height: 34,
    borderRadius: 8,
    margin: 3,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  miniLetterCurrent: {
    backgroundColor: '#4D96FF',
    transform: [{ scale: 1.15 }],
  },
  miniLetterDone: {
    backgroundColor: '#6BCB77',
  },
  miniLetterText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#4A4A4A',
  },
  miniLetterTextCurrent: {
    color: '#FFFFFF',
  },

  boardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  board: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  pulseTarget: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 4,
    borderColor: '#FFB800',
    backgroundColor: 'rgba(255, 184, 0, 0.25)',
  },

  progressBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    width: BOARD_SIZE,
  },
  progressBarBg: {
    flex: 1,
    height: 10,
    backgroundColor: '#EFE7D6',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#6BCB77',
    borderRadius: 5,
  },
  progressText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8A8A8A',
    marginLeft: 8,
    minWidth: 50,
    textAlign: 'right',
  },

  scoreCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#4D96FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  letterValue: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#4D96FF',
    lineHeight: 44,
  },

  skipButton: {
    marginTop: 10,
    width: PANEL_W - 24,
    paddingVertical: 10,
    backgroundColor: '#FF6B6B',
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  skipIcon: { fontSize: 22 },
  skipLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 1,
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
    paddingHorizontal: 40,
    paddingVertical: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    alignItems: 'center',
    minWidth: 220,
    borderWidth: 4,
    borderColor: '#6BCB77',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 14,
  },
  bannerLetter: {
    fontSize: 96,
    fontWeight: 'bold',
    color: '#6BCB77',
    lineHeight: 100,
  },
  bannerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginTop: 4,
  },
  bannerStars: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFB800',
    marginTop: 4,
  },
});
