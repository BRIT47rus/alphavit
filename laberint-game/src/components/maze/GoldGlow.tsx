import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { Cell } from '../../utils/mazeEngine';

/**
 * Золотая пульс-подсветка текущей буквы (клетка за фишкой).
 * Пульс выключен при системной настройке «Уменьшить движение».
 */
export default function GoldGlow({
  cell: c,
  px,
  reduceMotion,
}: {
  cell: Cell;
  px: number;
  reduceMotion: boolean;
}) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.12,
          duration: 480,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 480,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  const pad = px * 0.08;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: c.x * px - pad,
        top: c.y * px - pad,
        width: px + pad * 2,
        height: px + pad * 2,
        borderRadius: (px + pad * 2) * 0.32,
        borderWidth: 3,
        borderColor: APP_THEME.mazeCurrentBorder,
        transform: [{ scale: pulse }],
        ...SIZES.glowStar,
      }}
    />
  );
}
