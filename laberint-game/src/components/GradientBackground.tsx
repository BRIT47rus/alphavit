import type { Weather } from '../utils/roundWeather';
import Scenery from './maze/Scenery';
import React, { useEffect, useMemo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Easing, Image, StyleSheet, View, ViewStyle, useWindowDimensions } from 'react-native';
import { LANDSCAPES, type Landscape } from '../data/gameArt';
import { APP_THEME, BG_GRADIENT, DECOR_BUBBLE_COLORS } from '../utils/theme';
import { useReduceMotion } from '../utils/motion';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  colors?: readonly string[];
  locations?: readonly number[];
  /** Включить плавающие пузырьки (по умолчанию - да) */
  animated?: boolean;
  landscape?: Landscape;
  night?: boolean;
  weather?: Weather;
  scenery?: boolean;
  still?: boolean;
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
  /** Стиль собран один раз: узлы Animated не пересоздаются на каждом рендере. */
  style: ViewStyle;
};

// Полупрозрачные цвета для пузырьков - сливаются с фоном (см. theme.ts)
const BUBBLE_COLORS = DECOR_BUBBLE_COLORS;

/**
 * Фирменный градиент Буквоша с плавающими пузырьками - копия компонента
 * корневой азбуки: тот же фон, то же «дыхание» декора.
 */
export default function GradientBackground({
  children,
  style,
  colors = BG_GRADIENT.colors,
  locations = BG_GRADIENT.locations,
  landscape,
  night,
  scenery, still, weather,
  animated = !landscape,
}: Props) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  // Системная настройка «Уменьшить движение» гасит декоративные пузырьки
  // на всех экранах, а не только анимации внутри лабиринта.
  const shouldAnimate = animated && !reduceMotion;

  // ─── Создаём плавающие пузырьки ────────────────────
  const bubbles = useMemo<Bubble[]>(() => {
    if (!shouldAnimate) return [];
    const count = 10;
    return Array.from({ length: count }, (_, i) => {
      const size = 80 + Math.random() * 120; // 80–200px
      const duration = 12000 + Math.random() * 8000; // 12–20 сек
      const delay = Math.random() * 2000;
      const startX = Math.random() * Math.max(1, width - size);
      const startY = Math.random() * Math.max(1, height - size);
      const opacity = 0.35 + Math.random() * 0.25; // 0.35–0.6
      const anim = new Animated.ValueXY({ x: 0, y: 0 });
      const fade = new Animated.Value(0);
      return {
        id: i,
        size,
        startX,
        startY,
        duration,
        delay,
        opacity,
        color: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
        anim,
        fade,
        style: {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
          left: startX,
          top: startY,
          opacity: Animated.multiply(fade, opacity),
          transform: anim.getTranslateTransform(),
        } as ViewStyle,
      };
    });
  }, [shouldAnimate, width, height]);

  // ─── Запуск анимации ──────────────────────────────
  useEffect(() => {
    if (!shouldAnimate || bubbles.length === 0) return;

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
  }, [shouldAnimate, bubbles]);

  return (
    <LinearGradient
      colors={colors as any}
      locations={locations as any}
      start={BG_GRADIENT.start}
      end={BG_GRADIENT.end}
      style={[styles.gradient, style]}
    >
      {landscape && <Image source={LANDSCAPES[landscape]} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} accessible={false} />}
      {night && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dusk]} />}
      {landscape && scenery && <Scenery weather={weather} scene={landscape} still={reduceMotion || !!still} night={!!night} />}
      {shouldAnimate &&
        bubbles.map((b) => (
          <Animated.View
            key={b.id}
            pointerEvents="none"
            style={[styles.bubble, b.style]}
          />
        ))}

      {/* Дочерние элементы */}
      <View style={styles.content}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  dusk: { backgroundColor: APP_THEME.nightOverlay, opacity: 0.66 },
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
