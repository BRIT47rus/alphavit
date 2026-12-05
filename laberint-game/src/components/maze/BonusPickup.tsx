import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text } from 'react-native';

/**
 * Бонус-подбирашка (🐟 рыбка = ускорение, 🫧 пузырь = щит): мягко
 * покачивается над клеткой, пока не собрана.
 */
export default function BonusPickup({
  x,
  y,
  cell,
  kind,
  reduceMotion,
}: {
  x: number;
  y: number;
  cell: number;
  kind: 'fish' | 'shield';
  reduceMotion: boolean;
}) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      bob.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, reduceMotion]);
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.08] });
  const scale = bob.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x * cell,
        top: y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ translateY }, { scale }],
      }}
    >
      <Text style={{ fontSize: cell * 0.46 }}>{kind === 'fish' ? '🐟' : '🫧'}</Text>
    </Animated.View>
  );
}
