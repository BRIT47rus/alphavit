import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { CONFETTI_COLORS } from '../../utils/theme';
import { useReduceMotion } from '../../utils/motion';

const PIECES = 42;
const FALL_MS_MIN = 1600;
const FALL_MS_MAX = 2800;

type Piece = {
  id: number;
  left: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  drift: number;
  rotate: number;
  round: boolean;
  anim: Animated.Value;
  spin: Animated.Value;
};

/**
 * Праздничное конфетти победы (стиль Буквоша): больше цвета, больше жизни.
 * Чистый RN Animated - работает на web и native без доп. зависимостей.
 */
export default function Confetti() {
  const reduceMotion = useReduceMotion();
  const pieces = useMemo<Piece[]>(() => {
    if (reduceMotion) return [];
    return Array.from({ length: PIECES }, (_, i) => {
      const size = 7 + Math.random() * 10;
      return {
        id: i,
        left: Math.random() * 100,
        size,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
        delay: Math.random() * 900,
        duration: FALL_MS_MIN + Math.random() * (FALL_MS_MAX - FALL_MS_MIN),
        drift: -40 + Math.random() * 80,
        rotate: (Math.random() * 2 - 1) * 540,
        round: i % 3 === 0,
        anim: new Animated.Value(-50),
        spin: new Animated.Value(0),
      };
    });
  }, [reduceMotion]);

  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || pieces.length === 0) return;
    startedRef.current = true;
    pieces.forEach((p) => {
      Animated.timing(p.anim, {
        toValue: 115,
        duration: p.duration,
        delay: p.delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
      Animated.timing(p.spin, {
        toValue: 1,
        duration: p.duration,
        delay: p.delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
    });
  }, [pieces]);

  if (pieces.length === 0) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <Animated.View
          key={p.id}
          style={[
            styles.piece,
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 1.5,
              borderRadius: p.round ? p.size / 2 : 2,
              backgroundColor: p.color,
              transform: [
                { translateY: p.anim },
                { translateX: p.spin.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { rotate: p.spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.rotate}deg`] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    top: 0,
  },
});
