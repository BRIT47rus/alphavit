import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';

type Props = {
  total: number;
  filled: number;
  size: number;
  gap: number;
  reduceMotion: boolean;
  accessibilityLabel: string;
};

function Dot({ on, size, reduceMotion }: { on: boolean; size: number; reduceMotion: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!on || reduceMotion) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
  }, [on, reduceMotion, scale]);

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: on ? APP_THEME.accentGreen : APP_THEME.progressDotOff,
          transform: [{ scale }],
        },
      ]}
    />
  );
}

/** Прогресс раунда: точки заполняются зелёным и «пружинят» при заполнении */
export default function ProgressDots({ total, filled, size, gap, reduceMotion, accessibilityLabel }: Props) {
  // RNW 0.21 мапит на aria-valuenow/max только флат-пропсы
  // (accessibilityValueMax/Now); объектная accessibilityValue — нативный API.
  const valueProps =
    Platform.OS === 'web'
      ? { accessibilityValueMin: 0, accessibilityValueMax: total, accessibilityValueNow: filled }
      : { accessibilityValue: { min: 0, max: total, now: filled } };
  return (
    <View
      style={[styles.row, { gap }]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      {...valueProps}
    >
      {Array.from({ length: total }, (_, i) => (
        <Dot key={i} on={i < filled} size={size} reduceMotion={reduceMotion} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {},
});
