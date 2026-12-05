import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

type Props = {
  x: number;
  y: number;
  cell: number;
  color: string;
};

const BITS = ['✦', '✧', '•', '✦', '✧', '•'];

export default function CollectBurst({ x, y, cell, color }: Props) {
  const anims = useMemo(() => BITS.map(() => new Animated.Value(0)), []);
  useEffect(() => {
    anims.forEach((a, i) => {
      Animated.timing(a, {
        toValue: 1,
        duration: 700,
        delay: i * 30,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
  }, [anims]);

  const cx = x * cell + cell / 2;
  const cy = y * cell + cell / 2;
  const dist = cell * 0.75;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {anims.map((a, i) => {
        const angle = (i / BITS.length) * Math.PI * 2;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        return (
          <Animated.Text
            key={i}
            style={{
              position: 'absolute',
              left: cx - 8,
              top: cy - 10,
              fontSize: 14,
              color,
              opacity: a.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
              transform: [
                { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) },
                { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, dy] }) },
                { scale: a.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.1, 0.4] }) },
              ],
            }}
          >
            {BITS[i]}
          </Animated.Text>
        );
      })}
    </View>
  );
}
