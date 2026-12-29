import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import PlayIcon, { type PlayGlyph } from './PlayIcon';
import { useReduceMotion } from '../../utils/motion';

const PRIZES: PlayGlyph[] = ['star', 'spark', 'heart', 'star', 'medal', 'star', 'spark', 'heart'];

type Particle = {
  id: number;
  glyph: PlayGlyph;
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
    return PRIZES.map((glyph, i) => ({
      id: i,
      glyph,
      x: 10 + (i * 10) + (i % 2 === 0 ? 4 : -2),
      drift: (i % 2 === 0 ? 1 : -1) * (8 + i * 2),
      delay: i * 80,
      size: 22 + (i % 3) * 6,
      anim: new Animated.Value(0),
    }));
  }, [reduceMotion]);

  useEffect(() => {
    const flight = Animated.parallel(particles.map((p) => Animated.timing(p.anim, {
        toValue: 1,
        duration: 1600,
        delay: p.delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
    })));
    flight.start();
    return () => flight.stop();
  }, [particles]);

  if (particles.length === 0) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {particles.map((p) => (
        <Animated.View
          key={p.id}
          style={[
            styles.p,
            {
              left: `${p.x}%`,
              bottom: '20%',
              opacity: p.anim.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: p.anim.interpolate({ inputRange: [0, 1], outputRange: [30, -220] }) },
                { translateX: p.anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { scale: p.anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.1, 0.9] }) },
              ],
            },
          ]}
        >
          <PlayIcon kind={p.glyph} size={p.size} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  p: {
    position: 'absolute',
  },
});
