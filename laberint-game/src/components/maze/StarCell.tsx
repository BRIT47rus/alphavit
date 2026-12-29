import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { Cell } from '../../utils/mazeEngine';

/** Звезда-финиш: мягко пульсирует (кроме «Уменьшить движение»). */
export default function StarCell({
  pos,
  ready,
  px,
  reduceMotion,
}: {
  pos: Cell;
  ready: boolean;
  px: number;
  reduceMotion: boolean;
}) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!ready || reduceMotion) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.1,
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
  }, [pulse, ready, reduceMotion]);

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
        borderRadius: SIZES.radiusRound,
        ...(ready ? SIZES.glowStar : {}),
      }}
    >
      <Svg width={px * 0.84} height={px * 0.84} viewBox="0 0 100 100">
        <Path d="M50 7 Q54 7 65 32 L90 36 Q96 38 90 45 L72 62 L76 86 Q77 94 69 90 L50 80 L30 90 Q23 93 24 85 L28 62 L9 44 Q4 37 12 36 L35 32 Q46 7 50 7Z"
          fill={ready ? t.accentYellow : t.surfaceLight} stroke={ready ? t.toffee : t.starDark} strokeWidth={5} />
        {ready ? <>
          <Path d="M22 43 L40 40 L49 21" stroke={t.surface} strokeWidth={6} strokeLinecap="round" fill="none" />
          <Circle cx={39} cy={54} r={4} fill={t.cocoa} />
          <Circle cx={61} cy={54} r={4} fill={t.cocoa} />
          <Path d="M44 62 Q50 69 56 62" fill="none" stroke={t.cocoa} strokeWidth={4} strokeLinecap="round" />
        </> : <Path d="M37 54 Q50 65 63 54" fill="none" stroke={t.goldTextDark} strokeWidth={5} strokeLinecap="round" />}
      </Svg>
    </Animated.View>
  );
}
