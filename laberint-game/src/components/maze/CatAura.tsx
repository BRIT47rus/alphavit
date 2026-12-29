import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';

/** Короткие искры при серии букв. В обычном состоянии у кота нет подложки. */
export default function CatAura({
  anim,
  cell,
  reduceMotion = false,
  boost = 0,
}: {
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion?: boolean;
  boost?: number;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  const active = boost > 0 && !reduceMotion;
  useEffect(() => {
    if (!active) return;
    pulse.setValue(0);
    const flash = Animated.timing(pulse, {
      toValue: 1,
      duration: 540,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    flash.start();
    return () => flash.stop();
  }, [active, boost, pulse]);

  if (!active) return null;
  const size = cell * 1.4;
  const offset = (cell - size) / 2;
  return (
    <Animated.View style={{
      pointerEvents: 'none',
      position: 'absolute',
      width: size,
      height: size,
      left: offset,
      top: offset,
      opacity: pulse.interpolate({ inputRange: [0, 0.25, 0.65, 1], outputRange: [0, 1, 1, 0] }),
      transform: [
        ...anim.getTranslateTransform(),
        { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.05 + boost * 0.15] }) },
      ],
    }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d="M12 14 Q13 25 21 25 Q13 26 12 36 Q11 26 3 25 Q11 25 12 14 M87 59 Q88 70 97 70 Q88 71 87 81 Q86 71 78 70 Q86 70 87 59" fill={APP_THEME.accentGold} />
        <Path d="M86 10 L89 17 L96 20 L89 23 L86 30 L83 23 L76 20 L83 17Z" fill={APP_THEME.accentCyan} />
      </Svg>
    </Animated.View>
  );
}
