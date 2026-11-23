import React, { useEffect } from 'react';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  type StyleProps,
} from 'react-native-reanimated';

/**
 * Появление пустого стейта (часть F, правило F4): opacity 0 -> 1 и
 * scale 0.92 -> 1 за 280 мс, easing out cubic. Это подсказка, а не игрушка -
 * цикл не зацикливается (никакого бесконечного пульса).
 *
 * «Уменьшить движение»: мгновенно, значения сразу в конечном состоянии.
 */
export default function FadeIn({
  children,
  reduceMotion,
  style,
}: {
  children: React.ReactNode;
  reduceMotion: boolean;
  style?: StyleProps;
}) {
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.92);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      scale.value = 1;
      return;
    }
    opacity.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    scale.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
  }, [reduceMotion, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Reanimated.View style={[style, animatedStyle]}>{children}</Reanimated.View>
  );
}
