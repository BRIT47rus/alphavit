/**
 * Конфетти на экране итогов раунда: цветные кружки медленно падают внутри
 * карточки (Skia, useClock). «Уменьшить движение»: статично разбросанные
 * точки.
 *
 * Канвас растягивается на родителя (absolute fill) - размеры из onLayout.
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, interpolate, useClock } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { useReduceMotion } from '../../utils/motion';
import { APP_THEME } from '../../utils/theme';

type ParticleParams = {
  fx: number; // стартовая доля по X
  fy: number; // статичная доля по Y (для reduceMotion)
  r: number;
  speed: number; // доля высоты в секунду
  sway: number; // скорость покачивания
  swayPx: number;
  phase: number;
  color: string;
};

const COLORS = [
  APP_THEME.accentGold,
  APP_THEME.accentSky,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentOrange,
  APP_THEME.danger,
];

const PARTICLES: ParticleParams[] = Array.from({ length: 22 }, (_, i) => ({
  fx: (i * 0.047 + 0.05) % 0.95 + 0.025,
  fy: (i * 0.173 + 0.08) % 0.9 + 0.05,
  r: 3.5 + ((i * 7) % 5),
  speed: 0.16 + ((i * 13) % 10) / 55,
  sway: 0.8 + ((i * 11) % 9) / 10,
  swayPx: 6 + ((i * 5) % 10),
  phase: (i * 0.83) % 6.28,
  color: COLORS[i % COLORS.length],
}));

function LiveParticle({ p, w, h }: { p: ParticleParams; w: number; h: number }) {
  const clock = useClock();
  // Прогресс падения: 0..1.15 - кружок входит сверху и выходит снизу.
  const fall = useDerivedValue(
    () => ((clock.value / 1000) * p.speed + p.phase) % 1.15,
  );
  const cy = useDerivedValue(() => (fall.value - 0.07) * h);
  const cx = useDerivedValue(
    () => w * p.fx + Math.sin((clock.value / 1000) * p.sway + p.phase) * p.swayPx,
  );
  const opacity = useDerivedValue(() =>
    interpolate(fall.value, [0, 0.12, 0.95, 1.15], [0, 0.85, 0.8, 0]),
  );
  return <Circle cx={cx} cy={cy} r={p.r} color={p.color} opacity={opacity} />;
}

function StaticParticle({ p, w, h }: { p: ParticleParams; w: number; h: number }) {
  return <Circle cx={p.fx * w} cy={p.fy * h} r={p.r * 0.7} color={p.color} opacity={0.35} />;
}

export default function SkiaResultBurst() {
  const reduceMotion = useReduceMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.wrap]}
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.round(width) !== Math.round(size.w) || Math.round(height) !== Math.round(size.h)) {
          setSize({ w: width, h: height });
        }
      }}
    >
      {size.w > 0 && size.h > 0 && (
        <Canvas style={{ ...styles.canvas, width: size.w, height: size.h }}>
          {reduceMotion
            ? PARTICLES.map((p, i) => <StaticParticle key={i} p={p} w={size.w} h={size.h} />)
            : PARTICLES.map((p, i) => <LiveParticle key={i} p={p} w={size.w} h={size.h} />)}
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
