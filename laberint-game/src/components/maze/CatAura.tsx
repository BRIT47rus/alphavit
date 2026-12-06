import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { APP_THEME } from '../../utils/theme';

const COLORS = [
  APP_THEME.accentCyan,
  APP_THEME.accentPink,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentViolet,
  APP_THEME.accentOrange,
];

/**
 * Мягкое цветное свечение вокруг котёнка.
 * Когда кот рядом со стенами, цвет "переливается" по ближайшей области.
 */
export default function CatAura({
  anim,
  cell,
  reduceMotion = false,
  boost = 0,
}: {
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion?: boolean;
  /** Комбо 0..1: аура растёт и светится ярче, когда буквы собирают подряд. */
  boost?: number;
}) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      t.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: 2600,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [t, reduceMotion]);

  const strength = Math.max(0, Math.min(1, boost));
  const size = cell * (2.8 + strength * 0.5);
  const offset = (size - cell) / 2;
  const ring = size * 0.78;

  const makeOpacity = (a: number, b: number) =>
    Animated.multiply(
      t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [a, b, a] }),
      1 + strength * 0.5,
    );

  const makeScale = (a: number, b: number) =>
    t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [a, b, a] });

  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rotateRev = t.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });

  const blobs = [
    { color: COLORS[0], opacity: makeOpacity(0.10, 0.26), scale: makeScale(0.96, 1.08), rot: rotate, dx: -ring * 0.06, dy: -ring * 0.08 },
    { color: COLORS[1], opacity: makeOpacity(0.22, 0.08), scale: makeScale(1.04, 0.94), rot: rotateRev, dx: ring * 0.08, dy: -ring * 0.02 },
    { color: COLORS[2], opacity: makeOpacity(0.08, 0.22), scale: makeScale(0.94, 1.06), rot: rotate, dx: -ring * 0.02, dy: ring * 0.08 },
    { color: COLORS[4], opacity: makeOpacity(0.18, 0.06), scale: makeScale(1.02, 0.92), rot: rotateRev, dx: ring * 0.04, dy: ring * 0.06 },
  ];

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        left: -offset,
        top: -offset,
        transform: [...anim.getTranslateTransform()],
      }}
    >
      {blobs.map((b, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: (size - ring) / 2 + b.dx,
            top: (size - ring) / 2 + b.dy,
            width: ring,
            height: ring,
            borderRadius: ring / 2,
            backgroundColor: b.color,
            opacity: b.opacity,
            transform: [{ scale: b.scale }, { rotate: b.rot }],
          }}
        />
      ))}
      <Animated.View
        style={{
          position: 'absolute',
          left: (size - ring * 0.55) / 2,
          top: (size - ring * 0.55) / 2,
          width: ring * 0.55,
          height: ring * 0.55,
          borderRadius: ring,
          backgroundColor: COLORS[3],
          opacity: makeOpacity(0.06, 0.18),
          transform: [{ scale: makeScale(0.9, 1.1) }],
        }}
      />
    </Animated.View>
  );
}
