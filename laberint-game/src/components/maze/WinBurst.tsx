import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../utils/motion';

const EMOJIS = ['⭐', '✨', '🌟', '💫', '🎈', '⭐', '✨', '🌟'];

type Particle = {
  id: number;
  emoji: string;
  x: number;
  drift: number;
  delay: number;
  size: number;
  anim: Animated.Value;
};

export default function WinBurst() {
  const reduceMotion = useReduceMotion();
  const particles = useMemo<Particle[]>(() => {
    if (reduceMotion) return [];
    return EMOJIS.map((emoji, i) => ({
      id: i,
      emoji,
      x: 10 + (i * 10) + (i % 2 === 0 ? 4 : -2),
      drift: (i % 2 === 0 ? 1 : -1) * (8 + i * 2),
      delay: i * 80,
      size: 22 + (i % 3) * 6,
      anim: new Animated.Value(0),
    }));
  }, [reduceMotion]);

  useEffect(() => {
    particles.forEach((p) => {
      Animated.timing(p.anim, {
        toValue: 1,
        duration: 1600,
        delay: p.delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
  }, [particles]);

  if (particles.length === 0) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {particles.map((p) => (
        <Animated.Text
          key={p.id}
          style={[
            styles.p,
            {
              left: `${p.x}%`,
              bottom: '20%',
              fontSize: p.size,
              opacity: p.anim.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: p.anim.interpolate({ inputRange: [0, 1], outputRange: [30, -220] }) },
                { translateX: p.anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { scale: p.anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.1, 0.9] }) },
              ],
            },
          ]}
        >
          {p.emoji}
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  p: {
    position: 'absolute',
  },
});
