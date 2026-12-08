/**
 * Зимний снег в главном меню (волна 5, 2026-12-08) - сезонный «скин»:
 * падают мягкие белые хлопья. Только декабрь-январь (isSnowSeason), только
 * меню, без касаний (pointerEvents=none), без движения при «Уменьшить
 * движение» (reduceMotion - снега нет вовсе). Частиц немного (SNOW_COUNT) и
 * все на одном Animated-цикле каждая - копеечный бюджет, как у маскота.
 * Чистый RN Animated, без Skia: работает на телефонах и вебе одинаково.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { mulberry32 } from '../skia/particles';

/** Частиц снега на экран: мягко, не мешает читать карточки. */
export const SNOW_COUNT = 16;

/** Зимний сезон: декабрь (11) и январь (0). Месяц передаётся явно - для теста. */
export function isSnowSeason(month: number): boolean {
  return month === 11 || month === 0;
}

type Flake = {
  x: number;
  drift: number;
  size: number;
  fallMs: number;
  delayMs: number;
};

/** Детерминированный набор хлопьев (seed) - одинаковый на каждом открытии меню. */
export function spawnFlakes(n: number, width: number, seed: number): Flake[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => ({
    x: Math.round(rnd() * width),
    drift: Math.round((rnd() - 0.5) * 50),
    size: 6 + Math.floor(rnd() * 6),
    fallMs: 7000 + Math.floor(rnd() * 6000),
    delayMs: Math.floor(rnd() * 7000),
  }));
}

function Flakeling({ f, height }: { f: Flake; height: number }) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(f.delayMs),
        Animated.timing(v, { toValue: 1, duration: f.fallMs, easing: Easing.linear, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [f, v]);

  const y = v.interpolate({ inputRange: [0, 1], outputRange: [-16, height + 16] });
  const x = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [f.x, f.x + f.drift, f.x] });
  const opacity = v.interpolate({ inputRange: [0, 0.08, 0.92, 1], outputRange: [0, 0.9, 0.9, 0] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: f.size,
        height: f.size,
        borderRadius: f.size / 2,
        backgroundColor: APP_THEME.surface,
        opacity,
        transform: [{ translateX: x }, { translateY: y }],
      }}
    />
  );
}

export default function MenuSnow({ reduceMotion }: { reduceMotion: boolean }) {
  const { width, height } = useWindowDimensions();
  const flakes = useMemo(() => spawnFlakes(SNOW_COUNT, width, 20261208), [width]);

  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {flakes.map((f, i) => (
        <Flakeling key={i} f={f} height={height} />
      ))}
    </View>
  );
}
