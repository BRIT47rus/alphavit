import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { memo, useId } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { APP_THEME } from '../utils/theme';

const cloud = require('../../assets/images/background/bg-cloud-1.webp');
// Центры в долях экрана. Середина остаётся свободной для задания.
const clouds = [
  [0.02, 0.10, 1], [0.98, 0.26, 0.78], [-0.04, 0.52, 1],
  [1, 0.65, 0.84], [0.12, 0.94, 1.08], [0.89, 0.99, 0.92],
];
const stars = [
  [0.13, 0.27, 0.75], [0.83, 0.15, 1], [0.78, 0.39, 0.8],
  [0.12, 0.46, 1.1], [0.92, 0.51, 1.1], [0.1, 0.74, 1],
  [0.83, 0.80, 0.8], [0.24, 0.86, 0.5], [0.66, 0.84, 0.65],
  [0.93, 0.37, 0.75], [0.24, 0.17, 0.8], [0.31, 0.60, 0.7],
];
const distantStars = [
  [5, 6], [14, 14], [21, 4], [28, 12], [35, 7], [38, 17], [49, 5], [53, 12],
  [61, 8], [72, 4], [79, 12], [89, 6], [98, 15], [2, 22], [8, 32], [18, 38],
  [73, 29], [96, 33], [3, 43], [88, 47], [7, 57], [96, 62], [13, 69], [86, 72],
  [3, 79], [94, 84], [18, 90], [35, 83], [51, 91], [77, 88],
];

function Moon({ x, y, size }: { x: number; y: number; size: number }) {
  // Несколько экранов могут оставаться в DOM под открытой игрой.
  const id = useId();
  const { moonLight, moonGold } = APP_THEME.sky;
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160"
      style={{ position: 'absolute', left: x - size / 2, top: y - size / 2 }}>
      <Defs>
        <RadialGradient id={`halo-${id}`}>
          <Stop offset="0" stopColor={moonLight} stopOpacity={0.34} />
          <Stop offset="1" stopColor={moonLight} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`moon-${id}`} x1="0%" y1="0%" x2="35%" y2="100%">
          <Stop offset="0" stopColor={moonLight} />
          <Stop offset="1" stopColor={moonGold} />
        </LinearGradient>
      </Defs>
      <Circle cx={80} cy={80} r={80} fill={`url(#halo-${id})`} />
      <Path d="M75 41 C45 45 30 81 50 106 C70 131 111 120 119 91 Q120 86 115 89 C80 105 53 73 78 46 Q82 40 75 41Z"
        fill={`url(#moon-${id})`} stroke={moonLight} strokeWidth={2} />
      <Path d="M50 82 Q50 65 64 54" fill="none" stroke={APP_THEME.white} strokeWidth={4} strokeLinecap="round" />
      <Path d="M96 48 Q97 63 108 64 Q97 65 96 80 Q95 65 84 64 Q95 63 96 48Z" fill={moonLight} />
    </Svg>
  );
}

const ease = cubicBezier(0.77, 0, 0.175, 1);
const drift = {
  from: { transform: [{ translateX: '-9%' }] },
  to: { transform: [{ translateX: '9%' }] },
} as const;
const twinkle = {
  from: { opacity: 0.45, transform: [{ scale: 0.72 }] },
  to: { opacity: 1, transform: [{ scale: 1.08 }] },
};

export default memo(function SkyDecor({ night, menu, active }: { night: boolean; menu: boolean; active: boolean }) {
  // Expo Router заранее монтирует экраны игр. Оживляем только открытое небо.
  const focused = useIsFocused();
  const moving = focused && active;
  const { width, height } = useWindowDimensions();
  const cloudWidth = Math.min(width * 0.46, height * 0.46);
  const spark = Math.min(34, Math.max(14, Math.min(width, height) * 0.046));
  const wideMenu = menu && width >= 1024;
  const moonSize = Math.min(164, Math.min(width, height) * 0.21);
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      {night && (
        <>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            {distantStars.map(([x, y], i) => (
              <Circle key={i} cx={width * x / 100} cy={height * y / 100} r={i % 3 ? 1 : 1.7}
                fill={APP_THEME.sky.starlight} opacity={i % 2 ? 0.65 : 0.9} />
            ))}
          </Svg>
          <Moon size={moonSize} x={width * (wideMenu ? 0.43 : 0.92)}
            y={wideMenu ? moonSize * 0.44 : height * (menu ? 0.2 : 0.13)} />
        </>
      )}
      {clouds.map(([x, y, scale], i) => {
        const w = cloudWidth * scale;
        return (
          <Animated.View key={i} style={[{
            position: 'absolute', width: w, height: w, left: width * x - w / 2,
            top: height * y - w / 2, opacity: night ? 0.12 : 1,
          }, moving && {
            animationName: drift,
            animationDuration: 12000 + i * 900,
            animationDelay: -3200 - i * 1300,
            animationDirection: i % 2 ? 'alternate-reverse' : 'alternate',
            animationIterationCount: 'infinite',
            animationTimingFunction: ease,
          }]}>
            <Image source={cloud} contentFit="contain" transition={0} style={StyleSheet.absoluteFill} />
          </Animated.View>
        );
      })}
      {stars.map(([x, y, size], i) => {
        const side = spark * size * (night ? 0.78 : 1);
        return (
          <Animated.View key={i} style={[{
            position: 'absolute', width: side, height: side,
            left: width * x - side / 2, top: height * y - side / 2,
          }, moving && {
            animationName: twinkle,
            animationDuration: 2100 + (i % 4) * 410,
            animationDelay: -i * 830,
            animationDirection: 'alternate',
            animationIterationCount: 'infinite',
            animationTimingFunction: ease,
          }]}>
            <Svg width="100%" height="100%" viewBox="-10 -10 20 20">
              <Path d="M0 -10 L2 -2 L8 0 L2 2 L0 10 L-2 2 L-8 0 L-2 -2 Z"
                fill={i % 3 ? APP_THEME.white : APP_THEME.sky.spark} />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
});
