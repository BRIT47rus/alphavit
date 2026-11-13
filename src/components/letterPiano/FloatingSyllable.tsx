import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

// ─────────────────────────────────────────────────────────
// Большой полупрозрачный слог/нота при удержании клавиши.
//
// При нажатии: появляется над клавишей, масштаб 1 → 1.5,
// «танцует» (rotate ±5°), opacity 0.45.
// При отпускании: уменьшается до 0.3, уходит к низу клавиши, fade-out.
// reduceMotion — статично (масштаб 1), без танца/увеличения.
// ─────────────────────────────────────────────────────────

export type FloatingSyllableProps = {
  label: string;
  color: string;
  /** Центр низа клавиши — точка, к которой уходит глиф при отпускании. */
  anchor: { x: number; y: number };
  size: number;
  reduceMotion: boolean;
  visible: boolean;
  onDone?: () => void;
};

const WIGGLE_MS = 500;
const HOLD_MS = 1200;
const RELEASE_MS = 500;

export default function FloatingSyllable({
  label,
  color,
  anchor,
  size,
  reduceMotion,
  visible,
  onDone,
}: FloatingSyllableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.45)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-100)).current;
  const initialized = useRef(false);
  const released = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      // Стартовая позиция — над клавишей
      scale.setValue(1);
      opacity.setValue(0.45);
      translateY.setValue(-100);
      rotate.setValue(0);

      if (!reduceMotion) {
        Animated.timing(scale, {
          toValue: 1.5,
          duration: HOLD_MS,
          useNativeDriver: true,
        }).start();

        Animated.loop(
          Animated.sequence([
            Animated.timing(rotate, { toValue: -5, duration: WIGGLE_MS / 2, useNativeDriver: true }),
            Animated.timing(rotate, { toValue: 5, duration: WIGGLE_MS, useNativeDriver: true }),
            Animated.timing(rotate, { toValue: 0, duration: WIGGLE_MS / 2, useNativeDriver: true }),
          ]),
        ).start();
      }
      return;
    }

    if (!visible && !released.current) {
      released.current = true;
      // Останавливаем «удержание»
      scale.stopAnimation();
      rotate.stopAnimation();

      if (reduceMotion) {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(onDone);
        return;
      }

      Animated.parallel([
        Animated.timing(scale, { toValue: 0.3, duration: RELEASE_MS, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: RELEASE_MS, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: size / 2, duration: RELEASE_MS, useNativeDriver: true }),
      ]).start(onDone);
    }
  }, [visible, reduceMotion, size, scale, opacity, rotate, translateY, onDone]);

  const rotation = rotate.interpolate({
    inputRange: [-5, 5],
    outputRange: ['-5deg', '5deg'],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.glyph,
        {
          left: anchor.x - size / 2,
          top: anchor.y - size / 2,
          transform: [{ translateY }, { scale }, { rotate: rotation }],
          opacity,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: size, color, lineHeight: size + 4 }]}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glyph: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: 'bold',
    opacity: 0.45,
  },
});
