import React, { memo } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import type { Point } from '../../utils/mazeEngine';
import ToyIcon from './ToyIcon';

// Одна шкала игрового времени для тени и косточки. До первого касания
// земли высота меняется по параболе, затем следует короткий отскок.
const times = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1];
export default memo(function ThrownBone({ from, to, cell, progress }: {
  from: Point; to: Point; cell: number; progress: Animated.Value;
}) {
  const across = (a: number, b: number) => progress.interpolate({
    inputRange: [0, 1], outputRange: [(a - .5) * cell, (b - .5) * cell],
  });
  const lift = Math.min(1.34, Math.min(from.y, to.y) - .31);
  const height = progress.interpolate({
    inputRange: times,
    outputRange: times.map(k => -cell * lift * (k <= .8 ? 6.25 * k * (.8 - k) : 14 * (k - .8) * (1 - k))),
  });
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', width: cell, height: cell,
      transform: [{ translateX: across(from.x, to.x) }, { translateY: across(from.y, to.y) }],
    }}>
      <Svg width={cell} height={cell} viewBox="0 0 100 100">
        <Ellipse cx="50" cy="79" rx="27" ry="7" fill={APP_THEME.mazeVowelText} opacity={.18} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, {
        alignItems: 'center', justifyContent: 'center',
        transform: [
          { translateY: height },
          { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: [from.x < to.x ? '-360deg' : '360deg', '0deg'] }) },
        ],
      }]}>
        <ToyIcon kind="bone" size={cell * .68} />
      </Animated.View>
    </Animated.View>
  );
});
