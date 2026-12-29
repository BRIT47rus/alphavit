import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { useReduceMotion } from '../../utils/motion';

type Props = {
  x: number;
  y: number;
  cell: number;
  color: string;
};

// Четыре луча с белой сердцевиной. Один контур на все искры.
const rays = 'M0 -11 Q1 -2 9 0 Q1 2 0 11 Q-1 2 -9 0 Q-1 -2 0 -11Z';
const points = [[22, 23], [77, 20], [84, 69], [24, 80]] as const;

/** Общее сияние для клетки и слота. Два статичных рисунка на одном
 * таймере: расширяющееся колечко и венок искр, ещё на миг остающийся
 * в воздухе. В каждом кадре меняются только transform и opacity. */
export const SparkleRing = memo(function SparkleRing({
  progress, cx, cy, diameter, color,
}: {
  progress: Animated.Value;
  cx: number;
  cy: number;
  diameter: number;
  color: string;
}) {
  const dust = color === APP_THEME.runShadow;
  return (
    <View pointerEvents="none" style={{
      position: 'absolute', top: cy - diameter / 2, left: cx - diameter / 2, width: diameter, height: diameter,
    }}>
      {!dust && (
        <Animated.View style={[StyleSheet.absoluteFill, {
          opacity: progress.interpolate({ inputRange: [0, 0.1, 0.65, 1], outputRange: [0, 0.85, 0, 0] }),
          transform: [{ scale: progress.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0.35, 1, 1] }) }],
        }]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <Circle cx={50} cy={50} r={40} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={4} />
            <Circle cx={50} cy={50} r={37} fill="none" stroke={APP_THEME.surface} strokeWidth={2} />
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, {
        opacity: progress.interpolate({ inputRange: [0, 0.18, 0.55, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { scale: progress.interpolate({ inputRange: [0, 0.52, 1], outputRange: [0.26, 0.91, 1.12] }) },
          { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '14deg'] }) },
        ],
      }]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          {points.map(([x, y], i) => dust ? (
            <Circle key={i} cx={x} cy={y} r={5} fill={color} />
          ) : (
            <Path key={i} d={rays} transform={`translate(${x} ${y})`} fill={APP_THEME.surfaceLight}
              stroke={color} strokeWidth={3} strokeLinejoin="round" />
          ))}
          <Circle cx={50} cy={10} r={4} fill={color} />
          <Circle cx={12} cy={52} r={3} fill={color} />
          <Circle cx={55} cy={90} r={4} fill={color} />
          <Circle cx={92} cy={38} r={3} fill={color} />
        </Svg>
      </Animated.View>
    </View>
  );
});

export default memo(function CollectBurst({ x, y, cell, color }: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (reduceMotion) return;
    const burst = Animated.timing(progress, {
      toValue: 1, duration: 610, easing: Easing.out(Easing.quad),
      useNativeDriver: true, isInteraction: false,
    });
    burst.start();
    return () => burst.stop();
  }, [progress, reduceMotion]);

  if (reduceMotion) return null;
  return (
    <SparkleRing progress={progress} cx={(x + 0.5) * cell} cy={(y + 0.5) * cell}
      diameter={cell * 2.15} color={color} />
  );
});
