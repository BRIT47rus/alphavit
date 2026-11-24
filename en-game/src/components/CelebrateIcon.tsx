import React, { useEffect } from 'react';
import { Text } from 'react-native';
// expo-image: праздничная картинка без «дыры» (fade отключён — opacity ведёт Reanimated)
import { Image } from 'expo-image';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import { CELEBRATION, CELEBRATION_AVAILABLE } from '../utils/celebration';
import { pickVariant } from '../utils/pickVariant';

/**
 * Праздничная картинка в модалках победы (часть G) с эмодзи-fallback.
 * Вариант из пула фиксируется на монтирование компонента (pickVariant) -
 * каждый показ модалки может показать другую картинку.
 *
 * animate: 'pop' (один пружинный вылет), 'bounce' (двойной кивок),
 * 'pulse' (бесконечное дыхание 6 %) или 'none'.
 * «Уменьшить движение»: статичная ветка - без анимаций, картинка/эмодзи
 * показываются сразу в полном размере.
 */
type Kind = 'star' | 'medal' | 'popper' | 'fireworks';
type Animate = 'pop' | 'bounce' | 'pulse' | 'none';

const FALLBACK_EMOJI: Record<Kind, string> = {
  star: '⭐',
  medal: '🏆',
  popper: '🎉',
  fireworks: '💥',
};

export default function CelebrateIcon({
  kind,
  size,
  reduceMotion,
  animate = 'pop',
}: {
  kind: Kind;
  size: number;
  reduceMotion: boolean;
  animate?: Animate;
}) {
  // Случайный вариант зафиксирован на монтирование компонента
  const src = React.useState(() =>
    CELEBRATION_AVAILABLE[kind] ? pickVariant(CELEBRATION[kind]) : null,
  )[0];

  const scale = useSharedValue(animate === 'pop' ? 0.4 : 1);
  const opacity = useSharedValue(animate === 'pop' ? 0 : 1);

  useEffect(() => {
    if (reduceMotion || animate === 'none') {
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    if (animate === 'pop') {
      opacity.value = withTiming(1, { duration: 200 });
      scale.value = withSpring(1, { damping: 10, stiffness: 200 });
    } else if (animate === 'bounce') {
      scale.value = withSequence(
        withTiming(1.15, { duration: 160, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 160, easing: Easing.in(Easing.quad) }),
        withTiming(1.15, { duration: 160, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 160, easing: Easing.in(Easing.quad) }),
      );
    } else if (animate === 'pulse') {
      scale.value = withRepeat(
        withTiming(1.06, { duration: 800, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      );
    }
  }, [reduceMotion, animate, scale, opacity]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (src === null) {
    return (
      <Reanimated.View style={style}>
        <Text style={{ fontSize: size * 0.9 }}>{FALLBACK_EMOJI[kind]}</Text>
      </Reanimated.View>
    );
  }

  return (
    <Reanimated.View style={style}>
      <Image source={src} style={{ width: size, height: size }} contentFit="contain" transition={0} />
    </Reanimated.View>
  );
}
