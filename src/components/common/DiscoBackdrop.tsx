/**
 * Праздничный «диско»-фон: N мягких градиентных кругов медленно вращаются
 * за контентом экрана при победе (общий компонент — первым применил экран
 * «Найди букву», game-волна 2026-11-16; ТЗ Q8: 5 кругов, 360° за 1200 мс,
 * opacity 0.25, fade-in 200 / fade-out 400).
 *
 * Правила:
 * - рендерить ПЕРВЫМ ребёнком экрана (за контентом): слой рисуется до
 *   SafeAreaView/topBar/кнопок, pointerEvents="none" — тапы проходят насквозь;
 * - все цвета — токены APP_THEME (правило дизайн-системы, hex запрещён);
 * - reduceMotion — статичная ветка: те же круги без вращения, fade 200+200
 *   мс (400 мс суммарно), затем onDone;
 * - accessible=false + no-hide-descendants — скринридеры слой не видят.
 */
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { APP_THEME } from '../../utils/theme';

/** Полный оборот группы кругов (мс) — синхронно с FlyingEmojiBurst. */
export const DISCO_SPIN_MS = 1200;
/** Появление слоя (мс). */
export const DISCO_FADE_IN_MS = 200;
/** Исчезновение слоя (мс). */
export const DISCO_FADE_OUT_MS = 400;
/** Постоянная прозрачность кругов (не перекрывать кнопки — ТЗ B3). */
export const DISCO_CIRCLE_OPACITY = 0.25;

/** Схема раскладки кругов: доли ширины/высоты экрана и доля меньшей стороны. */
type Spot = { fx: number; fy: number; sizeFactor: number };

/** Детерминированные позиции (без рандома — стабильный рендер и тесты). */
const SPOTS: Spot[] = [
  { fx: 0.5, fy: 0.42, sizeFactor: 0.52 },
  { fx: 0.22, fy: 0.3, sizeFactor: 0.4 },
  { fx: 0.78, fy: 0.34, sizeFactor: 0.44 },
  { fx: 0.3, fy: 0.68, sizeFactor: 0.42 },
  { fx: 0.72, fy: 0.66, sizeFactor: 0.46 },
];

function DiscoCircle({
  color,
  size,
  left,
  top,
  index,
}: {
  color: string;
  size: number;
  left: number;
  top: number;
  index: number;
}) {
  return (
    <LinearGradient
      testID={`disco-circle-${index}`}
      colors={[color, APP_THEME.glassFaint] as const}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          left,
          top,
          borderRadius: size / 2,
        },
      ]}
    />
  );
}

export default function DiscoBackdrop({
  colors,
  bounds,
  count = 5,
  durationMs = DISCO_SPIN_MS,
  reduceMotion,
  onDone,
}: {
  /** Токены APP_THEME: accentBlue/accentPurple/accentGold/accentGreen (+повтор) */
  colors: readonly string[];
  /** Границы экрана (useWindowDimensions/useResponsive) для раскладки кругов */
  bounds: { width: number; height: number };
  /** Количество кругов (по умолчанию 5 — ТЗ Q8) */
  count?: number;
  /** Полный оборот группы (мс); fade-out накладывается на конец оборота */
  durationMs?: number;
  /** «Уменьшить движение» — без вращения, статичный слой 400 мс */
  reduceMotion: boolean;
  /** Конец праздника — родитель снимает слой */
  onDone?: () => void;
}) {
  const spin = useSharedValue(0);
  const opacity = useSharedValue(0);

  // Круги считаются один раз на монтирование (bounds приходит объектом).
  const circles = useMemo(() => {
    const base = Math.min(bounds.width, bounds.height);
    return Array.from({ length: count }, (_, i) => {
      const spot = SPOTS[i % SPOTS.length];
      const size = base * spot.sizeFactor;
      return {
        color: colors[i % colors.length],
        size,
        left: bounds.width * spot.fx - size / 2,
        top: bounds.height * spot.fy - size / 2,
      };
    });
    // примитивные deps: bounds — объект на каждый рендер родителя
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds.width, bounds.height, count]);

  // Полный таймлайн слоя: fade-in 200 → hold → fade-out 400, суммарно
  // durationMs (1200) — синхронно с FlyingEmojiBurst (ТЗ B3). Оборот идёт
  // параллельно с fade-in и fade-out. reduceMotion — статичный слой 400 мс
  // (fade 200 + 200), без вращения.
  const totalMs = reduceMotion
    ? DISCO_FADE_IN_MS + DISCO_FADE_IN_MS
    : durationMs;

  useEffect(() => {
    if (reduceMotion) {
      // статичный градиентный слой без вращения: fade 200 → fade 200
      spin.value = 0;
      opacity.value = withSequence(
        withTiming(1, { duration: DISCO_FADE_IN_MS, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: DISCO_FADE_IN_MS, easing: Easing.in(Easing.quad) }),
      );
    } else {
      // fade-in 200 → hold → fade-out 400 (оборот — отдельным spin ниже)
      const holdMs = Math.max(
        0,
        durationMs - DISCO_FADE_IN_MS - DISCO_FADE_OUT_MS,
      );
      opacity.value = withSequence(
        withTiming(1, { duration: DISCO_FADE_IN_MS, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: holdMs }),
        withTiming(0, { duration: DISCO_FADE_OUT_MS, easing: Easing.in(Easing.quad) }),
      );
      // оборот группы 360° за durationMs (линейный, непрерывный)
      spin.value = withTiming(360, { duration: durationMs, easing: Easing.linear });
    }
    return () => {
      cancelAnimation(spin);
      cancelAnimation(opacity);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, durationMs]);

  // Полный таймлайн: reduceMotion — 400 мс, иначе durationMs (см. выше)
  useEffect(() => {
    if (!onDone) return undefined;
    const t = setTimeout(onDone, totalMs + 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onDone, totalMs]);

  const layerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  if (circles.length === 0) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, layerStyle]}
    >
      {circles.map((c, i) => (
        <DiscoCircle
          key={`${c.color}-${i}`}
          color={c.color}
          size={c.size}
          left={c.left}
          top={c.top}
          index={i}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: {
    position: 'absolute',
    opacity: DISCO_CIRCLE_OPACITY,
  },
});
