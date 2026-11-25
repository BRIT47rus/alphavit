/**
 * Водяной знак на пустом холсте рисовалки trace-letter - лёгкая пульсация
 * эмодзи-шаблона («что рисуем»). С «Уменьшить движение» - статичная
 * полупрозрачность. Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';

// ─── Водяной знак на пустом холсте - лёгкая пульсация ────
export default function WatermarkHint({ emoji, size, reduceMotion }: {
  emoji: string;
  size: number;
  reduceMotion: boolean;
}) {
  const pulse = useSharedValue(0.32);
  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 0.32; // без анимации - статичная полупрозрачность
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.32, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [reduceMotion, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, pulseStyle]}
    >
      <Text style={{ fontSize: size, lineHeight: size * 1.1 }}>{emoji}</Text>
    </Animated.View>
  );
}
