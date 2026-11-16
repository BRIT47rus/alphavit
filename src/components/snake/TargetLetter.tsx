import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { readableTextOn } from '../../utils/contrast';
import { SNAKE_STYLES as styles } from './snakeStyles';
import type { PixelPoint, Point } from '../../utils/snakeEngine';
import { HEART_MS } from '../../data/snakeMechanics';

/** 5.1: сердечко, вылетающее вверх из головы при гладьбе (правка B: pos в пикселях) */
export function HeartFly({ pos, cell, offset }: { pos: PixelPoint; cell: number; offset: number }) {
  const y = useSharedValue(cell * 0.2);
  const opacity = useSharedValue(1);

  useEffect(() => {
    y.value = withTiming(-cell * 1.1, { duration: HEART_MS, easing: Easing.out(Easing.quad) });
    opacity.value = withTiming(0, { duration: HEART_MS, easing: Easing.in(Easing.quad) });
  }, [y, opacity, cell]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: pos.x + cell / 2 + offset,
          top: pos.y - cell * 0.2,
          fontSize: cell * 0.55,
        },
        style,
      ]}
    >
      ❤️
    </Animated.Text>
  );
}

/**
 * 5.1: подсказка-силуэт (2.6) рендерится отдельно в блоке холста.
 */

/**
 * Целевая буква на холсте: крупный круг с буквой, пульсирующая жёлтая
 * обводка (при «Уменьшить движение» — статичная).
 */
export function TargetLetter({
  pos,
  letter,
  cell,
  color,
  reduceMotion,
}: {
  pos: Point;
  letter: string;
  cell: number;
  color: string;
  reduceMotion: boolean;
}) {
  const d = cell * 1.1; // чуть больше клетки — легче «поймать» змейкой
  const pulse = useSharedValue(1);
  const glow = useSharedValue(0.55);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      glow.value = 0.9;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 650, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    glow.value = withRepeat(
      withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [pulse, glow, reduceMotion]);

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  // 2.3 → 2.4: внешний жёлтый glow — синхронизирован с пульсом через ту же
  // sharedValue (без отдельного таймера). При reduceMotion — статичный.
  // 2.4: ореол КРУПНЕЕ (spread 1.7×) и ЯРЧЕ (пульс opacity 0.4 → 0.7) —
  // ребёнок 2–7 должен замечать цель мгновенно.
  const glowSpotStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 0.7, transform: [{ scale: 1.4 }] };
    }
    return {
      opacity: interpolate(pulse.value, [1, 1.18], [0.5, 0.8]),
      transform: [{ scale: interpolate(pulse.value, [1, 1.18], [1.35, 1.85]) }],
    };
  });

  // Контрастный цвет буквы на цветном фоне (WCAG, utils/contrast.ts)
  const textColor = readableTextOn(color, APP_THEME.surface, APP_THEME.textDark);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.letterCircle,
        {
          left: pos.x * cell + (cell - d) / 2,
          top: pos.y * cell + (cell - d) / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
        },
        circleStyle,
      ]}
    >
      {/* Жёлтый glow-ореол за кругом (2.3/2.4) — дыхание, крупнее и ярче */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -d * 0.35,
            top: -d * 0.35,
            width: d * 1.7,
            height: d * 1.7,
            borderRadius: d * 0.85,
            backgroundColor: APP_THEME.glowYellow,
          },
          glowSpotStyle,
        ]}
      />
      {/* Пульсирующая жёлтая обводка */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: d / 2,
            borderWidth: Math.max(2, cell * 0.07),
            borderColor: APP_THEME.glowYellow,
          },
          ringStyle,
        ]}
      />
      <Text style={{ fontSize: Math.round(cell * 0.65), fontWeight: 'bold', color: textColor }}>
        {letter}
      </Text>
    </Animated.View>
  );
}
