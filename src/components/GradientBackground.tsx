import React, { useEffect, useMemo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Easing, StyleSheet, View, ViewStyle, useWindowDimensions } from 'react-native';
import { BG_GRADIENT } from '../utils/theme';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  colors?: readonly string[];
  locations?: readonly number[];
  /** Включить плавающие пузырьки (по умолчанию — да) */
  animated?: boolean;
};

type Bubble = {
  id: number;
  size: number;
  startX: number;
  startY: number;
  duration: number;
  delay: number;
  opacity: number;
  color: string;
  anim: Animated.ValueXY;
  fade: Animated.Value;
};

// Полупрозрачные цвета для пузырьков — сливаются с фоном
const BUBBLE_COLORS = ['#FFFFFF', '#FFF3C4', '#E8F4FF', '#FFE4F0', '#D4F1D4'];

export default function GradientBackground({
  children,
  style,
  colors = BG_GRADIENT.colors,
  locations = BG_GRADIENT.locations,
  animated = true,
}: Props) {
  const { width, height } = useWindowDimensions();

  // ─── Создаём 5 плавающих пузырьков ────────────────────
  const bubbles = useMemo<Bubble[]>(() => {
    if (!animated) return [];
    const count = 10;
    return Array.from({ length: count }, (_, i) => {
      const size = 80 + Math.random() * 120; // 80–200px
      const duration = 12000 + Math.random() * 8000; // 12–20 сек
      const delay = Math.random() * 2000;
      return {
        id: i,
        size,
        startX: Math.random() * Math.max(1, width - size),
        startY: Math.random() * Math.max(1, height - size),
        duration,
        delay,
        opacity: 0.35 + Math.random() * 0.25, // 0.35–0.6
        color: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
        anim: new Animated.ValueXY({ x: 0, y: 0 }),
        fade: new Animated.Value(0),
      };
    });
  }, [animated, width, height]);

  // ─── Запуск анимации ──────────────────────────────────
  useEffect(() => {
    if (!animated || bubbles.length === 0) return;

    const timeouts: ReturnType<typeof setTimeout>[] = [];
    const loops: (() => void)[] = [];

    bubbles.forEach((b) => {
      // Плавное появление
      Animated.timing(b.fade, {
        toValue: 1,
        duration: 1500,
        delay: b.delay,
        useNativeDriver: true,
      }).start();

      // Постоянный медленный дрейф по «восьмёрке»
      const animateLoop = () => {
        Animated.sequence([
          Animated.timing(b.anim, {
            toValue: {
              x: 30 + Math.random() * 40,
              y: -20 - Math.random() * 30,
            },
            duration: b.duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(b.anim, {
            toValue: {
              x: -20 - Math.random() * 30,
              y: 25 + Math.random() * 30,
            },
            duration: b.duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(b.anim, {
            toValue: { x: 0, y: 0 },
            duration: b.duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (finished) animateLoop();
        });
      };

      const t = setTimeout(() => animateLoop(), b.delay);
      timeouts.push(t);
      loops.push(() => b.anim.stopAnimation());
    });

    return () => {
      timeouts.forEach(clearTimeout);
      loops.forEach((fn) => fn());
    };
  }, [animated, bubbles]);

  return (
    <LinearGradient
      colors={colors as any}
      locations={locations as any}
      start={BG_GRADIENT.start}
      end={BG_GRADIENT.end}
      style={[styles.gradient, style]}
    >
      {/* Плавающие полупрозрачные пузырьки */}
      {animated &&
        bubbles.map((b) => (
          <Animated.View
            key={b.id}
            pointerEvents="none"
            style={[
              styles.bubble,
              {
                width: b.size,
                height: b.size,
                borderRadius: b.size / 2,
                backgroundColor: b.color,
                left: b.startX,
                top: b.startY,
                opacity: Animated.multiply(b.fade, b.opacity),
                transform: b.anim.getTranslateTransform(),
              },
            ]}
          />
        ))}

      {/* Дочерние элементы */}
      <View style={styles.content}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
    overflow: 'hidden',
  },
  bubble: {
    position: 'absolute',
  },
  content: {
    flex: 1,
  },
});
