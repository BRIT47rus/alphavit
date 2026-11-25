import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { pickVariant } from '../../utils/pickVariant';
import { WEATHER_ICONS, WEATHER_ICONS_AVAILABLE } from '../../utils/weatherIcons';

const EMOJIS = ['🎉', '🎊', '⭐', '🌟', '🎈', '✨'];
const PIECES_COUNT = 28;

/**
 * Пул конфетти: прозрачные звёзды weather-star (5 вариантов, стикеры).
 * Праздничные celebrate-*-bg сознательно не берём: они с непрозрачным
 * бежевым фоном - вращающиеся квадраты-«штампы» вместо конфетти.
 */
const STAR_POOL = WEATHER_ICONS_AVAILABLE.star ? WEATHER_ICONS.star : null;

type Piece = {
  id: string;
  x: number;
  emoji: string;
  /** Картинка частицы (выбрана один раз при создании, без мерцания) */
  source: number | null;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  value: Animated.Value;
};

type Props = {
  trigger: number;
  reduceMotion: boolean;
};

export default function Confetti({ trigger, reduceMotion }: Props) {
  const { width, height } = useWindowDimensions();
  const [pieces, setPieces] = useState<Piece[]>([]);
  const runRef = useRef(0);

  useEffect(() => {
    if (!trigger || reduceMotion) return;
    const run = ++runRef.current;
    const next: Piece[] = Array.from({ length: PIECES_COUNT }, (_, i) => ({
      id: `${trigger}-${i}`,
      x: Math.random() * width,
      emoji: EMOJIS[i % EMOJIS.length],
      // Своя картинка на каждую частицу и каждый запуск - фиксируется
      // при создании piece (не в рендере, иначе мерцание)
      source: STAR_POOL ? pickVariant(STAR_POOL) : null,
      delay: Math.random() * 500,
      duration: 1800 + Math.random() * 900,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() > 0.5 ? 1 : -1) * 720,
      value: new Animated.Value(0),
    }));
    setPieces(next);
    Animated.parallel(
      next.map((p) =>
        Animated.timing(p.value, {
          toValue: 1,
          duration: p.duration,
          delay: p.delay,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    ).start(() => {
      if (run === runRef.current) setPieces([]);
    });
  }, [trigger, reduceMotion, width]);

  if (pieces.length === 0) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) =>
        p.source !== null ? (
          <Animated.Image
            key={p.id}
            source={p.source}
            style={{
              position: 'absolute',
              left: p.x,
              top: -40,
              width: 26,
              height: 26,
              opacity: p.value.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
              transform: [
                {
                  translateY: p.value.interpolate({ inputRange: [0, 1], outputRange: [0, height + 80] }),
                },
                {
                  translateX: p.value.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, p.drift, p.drift * 0.4],
                  }),
                },
                {
                  rotate: p.value.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${p.spin}deg`],
                  }),
                },
              ],
            }}
          />
        ) : (
          <Animated.Text
            key={p.id}
            style={{
              position: 'absolute',
              left: p.x,
              top: -40,
              fontSize: 26,
              opacity: p.value.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
              transform: [
                {
                  translateY: p.value.interpolate({ inputRange: [0, 1], outputRange: [0, height + 80] }),
                },
                {
                  translateX: p.value.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, p.drift, p.drift * 0.4],
                  }),
                },
                {
                  rotate: p.value.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${p.spin}deg`],
                  }),
                },
              ],
            }}
          >
            {p.emoji}
          </Animated.Text>
        ),
      )}
    </View>
  );
}
