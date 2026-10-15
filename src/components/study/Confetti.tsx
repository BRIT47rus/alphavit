import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

const EMOJIS = ['🎉', '🎊', '⭐', '🌟', '🎈', '✨'];
const PIECES_COUNT = 28;

type Piece = {
  id: string;
  x: number;
  emoji: string;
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
      {pieces.map((p) => (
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
      ))}
    </View>
  );
}
