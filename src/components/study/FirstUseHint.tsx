import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';

type Props = {
  visible: boolean;
  left: number;
  top: number;
  reduceMotion: boolean;
};

export default function FirstUseHint({ visible, left, top, reduceMotion }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [visible, opacity]);

  useEffect(() => {
    if (!visible || reduceMotion) {
      bounce.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, {
          toValue: 1,
          duration: 450,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bounce, {
          toValue: 0,
          duration: 450,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, reduceMotion, bounce]);

  const bounceY = useMemo(
    () => bounce.interpolate({ inputRange: [0, 1], outputRange: [0, 10] }),
    [bounce],
  );

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.hint,
        {
          left,
          top,
          opacity,
          transform: [{ translateY: bounceY }],
        },
      ]}
    >
      <Text style={styles.emoji}>👇</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hint: {
    position: 'absolute',
    zIndex: 1000,
  },
  emoji: {
    fontSize: 44,
  },
});
