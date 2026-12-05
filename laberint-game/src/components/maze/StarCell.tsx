import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text } from 'react-native';
import { SIZES } from '../../utils/sharedStyles';
import type { Cell } from '../../utils/mazeEngine';

/** Звезда-финиш: мягко пульсирует (кроме «Уменьшить движение»). */
export default function StarCell({
  pos,
  px,
  reduceMotion,
}: {
  pos: Cell;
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
          toValue: 1.24,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.x * px,
        top: pos.y * px,
        width: px,
        height: px,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pulse }],
        ...SIZES.glowStar,
      }}
    >
      <Text style={{ fontSize: px * 0.6 }}>⭐</Text>
    </Animated.View>
  );
}
