import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

const frames = [
  require('../../../assets/images/playsets/vault.webp'),
  require('../../../assets/images/playsets/vault-turn.webp'),
  require('../../../assets/images/playsets/vault-open.webp'),
];

// Render the same camera and light across the three physical door positions.
export function Vault({ open, reduced, size }: { open: boolean; reduced: boolean; size: number }) {
  const phase = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    phase.setValue(0);
    if (!open || reduced) return;
    const turn = Animated.timing(phase, { toValue: 1, duration: 540, useNativeDriver: true });
    turn.start();
    return () => turn.stop();
  }, [open, reduced, phase]);
  return (
    <View pointerEvents="none" aria-hidden style={{ width: size, height: size }}>
      {frames.map((frame, i) => (
        <Animated.View key={i} style={[StyleSheet.absoluteFill, {
          opacity: reduced || !open ? Number(i === (open ? 2 : 0)) : phase.interpolate({
            inputRange: [0, .28, .52, .78, 1],
            outputRange: [[1, 0, 0, 0, 0], [0, 1, 1, 0, 0], [0, 0, 0, 1, 1]][i],
          }),
        }]}>
          <Image source={frame} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
      ))}
    </View>
  );
}
