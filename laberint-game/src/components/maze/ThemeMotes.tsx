import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { MazeThemeId } from '../../utils/theme';

// ─────────────────────────────────────────────────────────
// Лёгкие частицы темы поверх поля: конфетные лепестки, листья леса,
// звёзды космоса и искры замка. Чистый декор (pointerEvents="none"):
// не мешает ведению котёнка. Зиму рисует отдельный Snowfall - у него
// своя палитра и плотность.
// ─────────────────────────────────────────────────────────

const MOTE_EMOJI: Record<Exclude<MazeThemeId, 'winter'>, string> = {
  candy: '🍬',
  forest: '🍃',
  space: '✨',
  castle: '💫',
};

const MOTES = [
  { x: 0.08, size: 0.8, delay: 0, duration: 7200 },
  { x: 0.24, size: 0.6, delay: 1400, duration: 8600 },
  { x: 0.4, size: 0.9, delay: 500, duration: 7800 },
  { x: 0.56, size: 0.55, delay: 2400, duration: 9200 },
  { x: 0.71, size: 0.85, delay: 900, duration: 8200 },
  { x: 0.86, size: 0.65, delay: 1900, duration: 8800 },
] as const;

function Mote({
  x,
  size,
  delay,
  duration,
  boardSide,
  reduceMotion,
  emoji,
}: {
  x: number;
  size: number;
  delay: number;
  duration: number;
  boardSide: number;
  reduceMotion: boolean;
  emoji: string;
}) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      t.setValue(0.55);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, duration, reduceMotion, t]);

  return (
    <Animated.Text
      style={[
        styles.mote,
        {
          left: x * boardSide,
          fontSize: boardSide * 0.032 * size,
          opacity: t.interpolate({ inputRange: [0, 0.12, 0.85, 1], outputRange: [0, 0.7, 0.7, 0] }),
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-boardSide * 0.04, boardSide * 0.96] }) },
            {
              translateX: t.interpolate({
                inputRange: [0, 0.25, 0.5, 0.75, 1],
                outputRange: [0, 8, 0, -8, 0],
              }),
            },
            { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) },
          ],
        },
      ]}
    >
      {emoji}
    </Animated.Text>
  );
}

/** Частицы темы поверх доски (абсолютный слой на весь boardBox). */
export default function ThemeMotes({
  theme,
  boardSide,
  reduceMotion,
}: {
  theme: MazeThemeId;
  boardSide: number;
  reduceMotion: boolean;
}) {
  const motes = useMemo(() => MOTES, []);
  if (theme === 'winter') return null;
  const emoji = MOTE_EMOJI[theme];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {motes.map((m, i) => (
        <Mote key={i} {...m} boardSide={boardSide} reduceMotion={reduceMotion} emoji={emoji} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  mote: {
    position: 'absolute',
    top: 0,
  },
});
