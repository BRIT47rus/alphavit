import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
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

export default function TraceLetterScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [letterIndex, setLetterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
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

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 42 : 48);
  const hintH = r.s(r.isSmall ? 24 : 30);

  const panelW = r.isSmall ? r.s(70) : r.isTablet ? r.s(140) : r.s(110);

  const availW = r.width - panelW * 2 - paddingH * 2 - r.s(16);
  const availH = r.height - topBarH - hintH - r.s(30);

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

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 15);

  const bannerLetterSize = r.s(r.isSmall ? 60 : r.isTablet ? 140 : 96);
  const bannerTextSize = r.s(r.isSmall ? 16 : r.isTablet ? 30 : 22);
  const bannerStarsSize = r.s(r.isSmall ? 14 : r.isTablet ? 26 : 20);
  const bannerPadding = r.s(r.isSmall ? 24 : r.isTablet ? 50 : 40);
  const bannerRadius = r.s(r.isSmall ? 18 : 26);
  const bannerMinW = r.s(r.isSmall ? 180 : r.isTablet ? 320 : 220);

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

  // ─── Проверка попадания ────────────────────────────────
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
      const next = await incrementBestScore('traceLetters', 1);
      setTotalTraced(next);
      setSessionCount((s) => s + 1);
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
        const x = pt[0] * boardSize;
        const y = pt[1] * boardSize;
        d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
      });
      return (
        <Path
          key={segIdx}
          d={d}
          stroke="#D9CDB4"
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

  const currentTarget = progress < totalPoints ? waypoints[progress] : null;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            style={{
              width: r.s(44),
              height: topBarH,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => {
              playSfx('click');
              router.back();
            }}
          >
            <Text
              style={{
                fontSize: backBtnSize,
                color: APP_THEME.accentBlue,
                fontWeight: 'bold',
                lineHeight: backBtnSize + 2,
              }}
            >
              ←
            </Text>
          </TouchableOpacity>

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

        {/* Подсказка */}
        <View style={[styles.hintBar, { height: hintH }]}>
          <Text style={[styles.hintText, { fontSize: r.s(r.isSmall ? 11 : 14) }]} numberOfLines={1}>
            Веди пальцем по точкам, чтобы нарисовать букву
          </Text>
        </View>

        {/* Основная зона */}
        <View style={[styles.mainArea, { paddingHorizontal: paddingH }]}>
          {/* ЛЕВАЯ ПАНЕЛЬ — буквы-миниатюры */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Буквы</Text>
            <View style={[styles.lettersGrid, { width: panelW }]}>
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
              {...panResponder.panHandlers}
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
                {progressPath}
                {currentLetter.segments.map((seg, segIdx) => (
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
            </View>

            {/* Прогресс-бар */}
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
          </View>
        </View>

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
                  fontWeight: 'bold',
                  color: APP_THEME.accentGreen,
                  lineHeight: bannerLetterSize + 6,
                }}
              >
                {currentLetter.letter}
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
  safeArea: { flex: 1 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { color: APP_THEME.textSecondary },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  hintBar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: { color: APP_THEME.textSecondary, textAlign: 'center' },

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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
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

  scoreCircle: {
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },

  skipButton: {
    backgroundColor: APP_THEME.accentRed,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 14,
  },
});
