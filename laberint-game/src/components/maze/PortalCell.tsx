import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { Cell } from '../../utils/mazeEngine';

/** Одинаковая неподвижная эмблема у обоих концов портала. */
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
        duration: 5000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, spin]);

  return (
    <View pointerEvents="none" style={{
      position: 'absolute', left: pos.x * px, top: pos.y * px, width: px, height: px,
      alignItems: 'center', justifyContent: 'center',
    }}>
      <Animated.View style={{
        position: 'absolute', width: px, height: px, borderRadius: SIZES.radiusRound,
        transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}>
        <Svg width={px} height={px} viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={45} fill={t.accentCyan} opacity={0.28} />
          <Circle cx={50} cy={50} r={36} fill={t.accentIndigo} stroke={t.surface} strokeWidth={3} />
          <Circle cx={50} cy={50} r={28} fill={t.surface} />
          <Path d="M22 44 A29 29 0 0 1 74 34 M78 56 A29 29 0 0 1 26 66"
            fill="none" stroke={t.accentCyan} strokeWidth={6} strokeLinecap="round" />
          <Path d="M15 27L18 17 28 14 18 11 15 1 12 11 2 14 12 17Z M85 73L88 83 98 86 88 89 85 99 82 89 72 86 82 83Z"
            fill={t.accentYellow} stroke={t.goldTextDark} strokeWidth={1.5} />
        </Svg>
      </Animated.View>
      <Text style={{ fontSize: px * 0.39, lineHeight: px, textAlign: 'center' }}>{emoji}</Text>
    </View>
  );
}
