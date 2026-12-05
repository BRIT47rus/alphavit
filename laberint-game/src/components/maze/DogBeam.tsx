import React from 'react';
import { Animated } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { DOG_BEAM_HALF_ANGLE, DOG_BEAM_RANGE } from '../../utils/mazeEngine';

/**
 * Луч-«взгляд» пёсика в патруле: конус с мягким затуханием,
 * поворачивается вокруг него. Стены поверх - конус не «светит» сквозь них.
 */
export default function DogBeam({
  anim,
  rotate,
  opacity,
  cell,
}: {
  anim: Animated.ValueXY;
  rotate: Animated.Value;
  opacity: Animated.Value;
  cell: number;
}) {
  const side = DOG_BEAM_RANGE * 2 * cell;
  const center = side / 2;
  const radius = DOG_BEAM_RANGE * cell;
  const half = DOG_BEAM_HALF_ANGLE;
  const endX = center + radius * Math.cos(half);
  const endY = radius * Math.sin(half);
  const cone = `M ${center} ${center} L ${endX} ${center - endY} A ${radius} ${radius} 0 0 1 ${endX} ${center + endY} Z`;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: side,
        height: side,
        opacity,
        transform: [
          ...anim.getTranslateTransform(),
          {
            rotate: rotate.interpolate({
              inputRange: [-100000, 100000],
              outputRange: ['-100000deg', '100000deg'],
            }),
          },
        ],
      }}
    >
      <Svg width={side} height={side}>
        <Defs>
          <RadialGradient
            id="mazeDogBeam"
            gradientUnits="userSpaceOnUse"
            cx={center}
            cy={center}
            r={radius}
          >
            <Stop offset="0" stopColor={APP_THEME.mazeCurrentBg} stopOpacity={0.62} />
            <Stop offset="0.72" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0.2} />
            <Stop offset="1" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path
          d={cone}
          fill="url(#mazeDogBeam)"
          stroke={APP_THEME.mazeVowelBorder}
          strokeWidth={Math.max(1, cell * 0.02)}
          strokeOpacity={0.28}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
