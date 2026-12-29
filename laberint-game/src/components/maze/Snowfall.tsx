import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';

// ─────────────────────────────────────────────────────────
// Снегопад зимнего события поверх поля: медленные ❄ падают и
// покачиваются. Чисто декоративный слой (pointerEvents="none"):
// не мешает ведению котёнка.
// ─────────────────────────────────────────────────────────

const FLAKES = [
  { x: 0.06, size: 0.9, delay: 0, duration: 6200 },
  { x: 0.2, size: 0.6, delay: 1200, duration: 7800 },
  { x: 0.33, size: 1.1, delay: 400, duration: 6800 },
  { x: 0.47, size: 0.7, delay: 2200, duration: 8400 },
  { x: 0.58, size: 0.95, delay: 900, duration: 7200 },
  { x: 0.7, size: 0.55, delay: 1800, duration: 9000 },
  { x: 0.82, size: 1.0, delay: 300, duration: 6600 },
  { x: 0.93, size: 0.65, delay: 1500, duration: 8000 },
] as const;

function Flake({
  x,
  size,
  delay,
  duration,
  boardSide,
  boardWidth,
  reduceMotion,
}: {
  x: number;
  size: number;
  delay: number;
  duration: number;
  boardSide: number;
  boardWidth: number;
  reduceMotion: boolean;
}) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      // «Уменьшить движение»: снежинки стоят на месте.
      t.setValue(0.12 + ((delay + 430) % 2060) / 2800);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, {
          toValue: 1,
          duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, duration, reduceMotion, t]);

  return (
    <Animated.Text
      style={[
        styles.flake,
        {
          left: x * boardWidth,
          fontSize: boardSide * 0.035 * size,
          opacity: t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 0.9, 0.9, 0] }),
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-boardSide * 0.05, boardSide * 0.95] }) },
            {
              translateX: t.interpolate({
                inputRange: [0, 0.25, 0.5, 0.75, 1],
                outputRange: [0, 6, 0, -6, 0],
              }),
            },
          ],
        },
      ]}
    >
      ❄
    </Animated.Text>
  );
}

/** Снегопад поверх доски (абсолютный слой на весь boardBox). */
export default function Snowfall({
  boardSide,
  boardWidth,
  reduceMotion,
}: {
  boardSide: number;
  boardWidth: number;
  reduceMotion: boolean;
}) {
  const flakes = useMemo(() => FLAKES, []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flakes.map((f, i) => (
        <Flake key={i} {...f} boardSide={boardSide} boardWidth={boardWidth} reduceMotion={reduceMotion} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flake: {
    position: 'absolute',
    top: 0,
    color: APP_THEME.snowflake,
    fontWeight: '700',
  },
});
