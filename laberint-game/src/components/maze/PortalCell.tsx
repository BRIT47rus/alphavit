import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text } from 'react-native';
import { SIZES } from '../../utils/sharedStyles';
import type { Cell } from '../../utils/mazeEngine';

/**
 * Клетка-портал: кот, stepping на неё, телепортируется к паре.
 * Эмодзи медленно крутится и «дышит» (кроме «Уменьшить движение») -
 * вход и выход выглядят одинаково, ребёнок узнаёт пару.
 */
export default function PortalCell({
  pos,
  px,
  emoji,
  reduceMotion,
}: {
  pos: Cell;
  px: number;
  emoji: string;
  reduceMotion: boolean;
}) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 3200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, spin]);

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
        transform: [
          { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
          { scale: spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.12, 1] }) },
        ],
        ...SIZES.glowStar,
      }}
    >
      <Text style={{ fontSize: px * 0.5, lineHeight: px, textAlign: 'center' }}>{emoji}</Text>
    </Animated.View>
  );
}
