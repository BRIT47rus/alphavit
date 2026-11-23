import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';

type Props = {
  screenW: number;
  s: (n: number) => number;
  reduceMotion: boolean;
};

const BANDS = [
  APP_THEME.accentRed,
  APP_THEME.accentOrange,
  APP_THEME.accentYellow,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentPink,
];

/**
 * Дуга радуги (погода «Радуга») — SVG из существующих акцентных токенов.
 * Единственная анимация — медленное «дыхание» прозрачности всего слоя.
 */
export default function RainbowArc({ screenW, s, reduceMotion }: Props) {
  const breath = useSharedValue(reduceMotion ? 0.55 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    breath.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breath);
  }, [breath, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: reduceMotion ? 0.5 : 0.38 + 0.28 * breath.value,
  }));

  const width = Math.min(screenW * 0.72, s(420));
  const height = (width * 128) / 240;
  const cx = 120;
  const cy = 118;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.wrap, { width, height, left: (screenW - width) / 2, top: s(6) }, style]}
    >
      <Svg width={width} height={height} viewBox="0 0 240 128">
        {BANDS.map((color, i) => {
          const r = 116 - i * 9;
          return (
            <Path
              key={color}
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              stroke={color}
              strokeWidth={9.5}
              fill="none"
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute' },
});
