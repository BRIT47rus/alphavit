import { Image } from 'expo-image';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { SIZES, SKY_KEY, SKY_LETTER } from '../../utils/sharedStyles';
import TileShine from '../TileShine';
import { APP_THEME } from '../../utils/theme';

type KeyProps = { letter: string; size: number; color: string };

export function LetterKey({ letter, size, color }: KeyProps) {
  if (SKY_KEY) {
    return (
      <View pointerEvents="none" style={[SKY_KEY, {
        width: size, height: size, backgroundColor: color,
        borderRadius: size < 80 ? SIZES.radiusSm : SIZES.radiusLg,
        justifyContent: 'center', alignItems: 'center',
      }]}>
        <TileShine />
        <Text style={[SKY_LETTER, { fontSize: size * 0.68 }]}>{letter}</Text>
      </View>
    );
  }
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <Image source={require('../../../assets/images/playsets/letter-key.webp')} style={StyleSheet.absoluteFill} />
      <View style={[styles.face, { backgroundColor: color, borderRadius: size < 80 ? SIZES.radiusSm : SIZES.radiusMd }]}>
        <Text style={[styles.letter, { fontSize: size * 0.59 }]}>{letter}</Text>
      </View>
    </View>
  );
}

type SlotProps = KeyProps & { source: RefObject<View | null>; reduceMotion: boolean };

// Начало полёта измеряем один раз при победе. Сам кубик уже лежит в слове,
// поэтому даже при повороте экрана финиш не зависит от старых координат.
export function FoundKey({ source, reduceMotion, ...tile }: SlotProps) {
  const target = useRef<View>(null);
  const [from, setFrom] = useState<{ x: number; y: number; scale: number } | null>(null);
  useLayoutEffect(() => {
    if (reduceMotion || !source.current) return;
    let active = true;
    source.current.measureInWindow((x, y, w, h) => {
      target.current?.measureInWindow((left, top, width, height) => {
        if (!active || !width || !w) return;
        setFrom({ x: x - left + (w - width) / 2, y: y - top + (h - height) / 2, scale: w / width });
      });
    });
    return () => { active = false; };
  }, [source, reduceMotion]);

  return (
    <View ref={target} collapsable={false} pointerEvents="none">
      <Animated.View style={from && !reduceMotion ? {
        animationName: {
          from: { transform: [{ translateX: from.x }, { translateY: from.y }, { scale: from.scale }] },
          to: { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
        },
        animationDuration: 400,
        animationTimingFunction: cubicBezier(0.77, 0, 0.175, 1),
      } : undefined}>
        <LetterKey {...tile} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    position: 'absolute', top: '12%', bottom: '15%', left: '11%', right: '11%',
    justifyContent: 'center', alignItems: 'center',
  },
  letter: { color: APP_THEME.machineInk, fontWeight: '900', includeFontPadding: false },
});
