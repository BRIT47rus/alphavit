/**
 * Бейдж «опасной» буквы на Skia: градиентный круг + два пульсирующих
 * кольца-«сонара». Буква - обычный RN Text поверх канваса (Skia Text
 * требует загрузки шрифтов, для одной буквы это лишнее).
 *
 * «Уменьшить движение»: кольца статичные, без анимации.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Canvas,
  Circle,
  Group,
  RadialGradient,
  interpolate,
  useClock,
  vec,
} from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { useReduceMotion } from '../../utils/motion';
import { APP_THEME } from '../../utils/theme';
import { useThemePalette } from '../../utils/themeMode';

const RING_PERIOD_MS = 1800;

function AnimatedBadge({ size }: { size: number }) {
  const palette = useThemePalette();
  const clock = useClock();
  const center = size / 2;

  // Кольцо 1: расширяется и гаснет.
  const phase1 = useDerivedValue(() => (clock.value % RING_PERIOD_MS) / RING_PERIOD_MS);
  const radius1 = useDerivedValue(() =>
    interpolate(phase1.value, [0, 1], [size * 0.3, size * 0.66]),
  );
  const opacity1 = useDerivedValue(() => interpolate(phase1.value, [0, 1], [0.5, 0]));

  // Кольцо 2: то же, в противофазе.
  const phase2 = useDerivedValue(
    () => ((clock.value + RING_PERIOD_MS / 2) % RING_PERIOD_MS) / RING_PERIOD_MS,
  );
  const radius2 = useDerivedValue(() =>
    interpolate(phase2.value, [0, 1], [size * 0.3, size * 0.66]),
  );
  const opacity2 = useDerivedValue(() => interpolate(phase2.value, [0, 1], [0.35, 0]));

  // Лёгкое «дыхание» ядра (радиусом, Group.transform в v2 принимает только числа).
  const coreRadius = useDerivedValue(() =>
    size * 0.38 * interpolate((clock.value % 2400) / 2400, [0, 0.5, 1], [1, 1.08, 1]),
  );

  return (
    <Group>
      <Circle cx={center} cy={center} r={radius1} color={APP_THEME.accentGold} opacity={opacity1} />
      <Circle cx={center} cy={center} r={radius2} color={APP_THEME.accentOrange} opacity={opacity2} />
      <Circle cx={center} cy={center} r={coreRadius}>
        <RadialGradient
          c={vec(center, center * 0.8)}
          r={size * 0.42}
          colors={[palette.surface, APP_THEME.accentGold]}
        />
      </Circle>
    </Group>
  );
}

function StaticBadge({ size }: { size: number }) {
  const palette = useThemePalette();
  const center = size / 2;
  return (
    <Group>
      <Circle
        cx={center}
        cy={center}
        r={size * 0.56}
        color={APP_THEME.accentGold}
        opacity={0.25}
      />
      <Circle cx={center} cy={center} r={size * 0.38}>
        <RadialGradient
          c={vec(center, center * 0.8)}
          r={size * 0.42}
          colors={[palette.surface, APP_THEME.accentGold]}
        />
      </Circle>
    </Group>
  );
}

export default function SkiaTrickyBadge({
  size,
  letter,
}: {
  size: number;
  letter: string;
}) {
  const reduceMotion = useReduceMotion();
  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ ...styles.canvas, width: size, height: size }}>
        {reduceMotion ? <StaticBadge size={size} /> : <AnimatedBadge size={size} />}
      </Canvas>
      <View style={[styles.letterWrap]} pointerEvents="none">
        <Text style={[styles.letter, { fontSize: size * 0.5 }]}>{letter}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  letterWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: 'bold',
    color: APP_THEME.goldTextDark,
  },
});
