import React, { memo } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';

type Motion = { progress: Animated.Value; size: number };
const layer = StyleSheet.absoluteFill;
const box = '0 0 100 100';

/** Координаты центра лапки в тех же единицах, что мордочка. До глаза
 * (33, 41) лапа не достаёт даже в верхней точке движения вдоль щеки. */
const wash = {
  time: [0, 0.12, 0.21, 0.32, 0.43, 0.54, 0.67, 0.78, 0.88, 1],
  x: [37, 43, 42, 15, 25, 16, 27, 16, 25, 37],
  y: [87, 73, 70, 50, 67, 53, 66, 50, 68, 87],
};
const scratch = {
  time: [0, 0.15, 0.26, 0.39, 0.51, 0.64, 0.76, 0.9, 1],
  x: [28, 12, 15, 11, 14, 11, 14, 18, 28],
  y: [86, 45, 59, 42, 58, 44, 58, 73, 86],
};

export const RaisedPaw = memo(function RaisedPaw({ progress, size, fur, cat }: Motion & {
  fur: string; cat: boolean;
}) {
  const { time, x, y } = cat ? wash : scratch;
  const coordinate = (points: number[]) => progress.interpolate({
    inputRange: time, outputRange: points.map(value => size * (value - 50) / 100),
  });
  const position = [{ translateX: coordinate(x) }, { translateY: coordinate(y) }];
  const reach = progress.interpolate({ inputRange: time, outputRange: y.map(v => Math.max(0.06, (86 - v) / 40)) });
  return <>
    <Animated.View style={[layer, { transform: [...position, { scaleX: reach }, { scaleY: reach }] }]}>
      <Svg width="100%" height="100%" viewBox={box}>
        <Path d="M42 54 Q36 81 62 91 C76 97 82 77 68 74 Q55 69 59 56Z" fill={fur} />
        <Path d="M44 59 Q42 69 50 76" stroke={t.surface} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.55} />
      </Svg>
    </Animated.View>
    <Animated.View style={[layer, { transform: position }]}>
      <Svg width="100%" height="100%" viewBox={box}>
        <Path d="M38 52 Q37 44 43 43 Q47 36 53 40 Q62 39 62 51 Q60 63 50 63 Q39 63 38 52" fill={c.cream[2]} />
        <Path d="M38 49 Q38 42 43 42 Q46 35 53 39 Q61 38 62 49 Q63 58 51 59 Q38 60 38 49" fill={c.cream[0]} />
        <Path d="M45 52 Q50 45 55 52 Q58 58 50 56 Q42 58 45 52" fill={c.rose} />
        {[44, 50, 56].map(cx => <Circle key={cx} cx={cx} cy={cx === 50 ? 43 : 46} r={2.25} fill={c.rose} />)}
      </Svg>
    </Animated.View>
  </>;
});

export const YawningMouth = memo(function YawningMouth({ progress, size }: Motion) {
  const opening = progress.interpolate({
    inputRange: [0, 0.2, 0.42, 0.72, 0.94, 1], outputRange: [0.16, 0.42, 1, 0.92, 0.22, 0.15],
  });
  return <Animated.View style={[layer, { transform: [{ translateY: size * 0.098 }, { scaleY: opening }] }]}>
    <Svg width="100%" height="100%" viewBox={box}>
      <Ellipse cx="50" cy="50" rx="9" ry="9.5" fill={c.mouth} />
      <Path d="M43 54Q50 47 57 54 Q50 64 43 54" fill={c.rose} />
      <Path d="M44 44H48V48Z M52 44H56L52 48Z" fill={t.surface} />
    </Svg>
  </Animated.View>;
});

export const HeldBone = memo(function HeldBone({ progress, size, still }: Motion & { still: boolean }) {
  const lift = progress.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.07] });
  return <Animated.View style={[layer, !still && { transform: [{ translateY: lift }] }]}>
    <Svg width="100%" height="100%" viewBox={box}>
      <Path d="M31 72C20 59 8 73 19 80C8 88 23 99 32 86H68C77 99 92 88 81 80C92 73 80 59 69 72Z"
        fill={c.cream[1]} stroke={c.outline} strokeWidth={2.8} strokeLinejoin="round" />
      <Path d="M22 84Q24 89 29 82H71Q77 90 79 84" stroke={c.cream[2]} fill="none" strokeWidth={4} strokeLinecap="round" />
      <Path d="M43 77H57" stroke={t.biscuit} strokeWidth={4} strokeLinecap="round" />
      {[33, 67].map(x => <Ellipse key={x} cx={x} cy={85} rx={10} ry={7} fill={c.cream[0]} stroke={c.cream[2]} strokeWidth={2} />)}
      <Path d="M30 82V85 M36 82V85 M64 82V85 M70 82V85" stroke={c.outline} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  </Animated.View>;
});
