/**
 * Ореол за холстом «Нарисуй букву»: цвет текущего штриха мягко мерцает
 * за краем холста, пока ребёнок рисует, и гаснет после отпускания пальца.
 * Декор: pointerEvents none, accessible=false. reduceMotion — без мерцания
 * (статичный слабый ореол, пока рисует).
 */
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** Пиковая прозрачность мерцания — заметно, но не спорит с буквой. */
const GLOW_PEAK = 0.3;
/** Статичная прозрачность при «Уменьшить движение». */
const GLOW_REST = 0.15;

type Props = {
  color: string;
  active: boolean;
  reduceMotion: boolean;
  /** Сторона холста (без ореола). */
  size: number;
  /** Вынос ореола за край холста. */
  margin: number;
  /** Скругление холста — ореол повторяет форму. */
  radius: number;
};

export default function InkGlow({ color, active, reduceMotion, size, margin, radius }: Props) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(opacity);
    if (!active) {
      opacity.value = withTiming(0, { duration: 200 });
      return;
    }
    if (reduceMotion) {
      opacity.value = GLOW_REST;
      return;
    }
    opacity.value = withRepeat(
      withTiming(GLOW_PEAK, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [active, reduceMotion, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      style={[
        styles.glow,
        {
          top: -margin,
          left: -margin,
          width: size + margin * 2,
          height: size + margin * 2,
          borderRadius: radius + margin,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
  },
});
