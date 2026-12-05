import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { CONFETTI_COLORS } from '../../utils/theme';
import { useReduceMotion } from '../../utils/motion';

const PIECES = 26;
const FALL_MS_MIN = 1400;
const FALL_MS_MAX = 2400;

type Piece = {
  id: number;
  left: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  drift: number;
  rotate: number;
  anim: Animated.Value;
  spin: Animated.Value;
};

/**
 * Конфетти победы: цветные квадратики падают сверху с покачиванием.
 * Компонент лёгкий (RN Animated, работает и на web, и на Android) - без
 * Skia/Rive. «Уменьшить движение» - не рисуем ничего.
 */
export default function Confetti() {
  const reduceMotion = useReduceMotion();
  const pieces = useMemo<Piece[]>(() => {
    if (reduceMotion) return [];
    return Array.from({ length: PIECES }, (_, i) => {
      const size = 8 + Math.random() * 8;
      return {
        id: i,
        left: Math.random() * 100, // проценты ширины
        size,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
        delay: Math.random() * 700,
        duration: FALL_MS_MIN + Math.random() * (FALL_MS_MAX - FALL_MS_MIN),
        drift: -30 + Math.random() * 60, // горизонтальный снос
        rotate: (Math.random() * 2 - 1) * 360,
        anim: new Animated.Value(-40), // старт над экраном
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
        toValue: 110, // проценты высоты контейнера
        duration: p.duration,
        delay: p.delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
      // spin всегда 0→1, а угол - в outputRange: поворот бывает
      // отрицательным, а inputRange у interpolate обязан возрастать
      // (иначе «inputRange must be monotonically non-decreasing» и краш
      // окна победы).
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
              height: p.size,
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
    borderRadius: 2,
  },
});
