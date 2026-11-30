/**
 * Живой фон карточки-знакомства на Skia: мягкие светящиеся пузыри,
 * медленно плавающие по холсту (как фон меню, но дышащий).
 *
 * «Уменьшить движение»: пузыри статичные.
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group, interpolate, useClock } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { useReduceMotion } from '../../utils/motion';
import { APP_THEME } from '../../utils/theme';

type BubbleParams = {
  fx: number; // 0..1 - базовая доля по X
  fy: number; // 0..1 - базовая доля по Y
  r: number; // радиус (px, масштаб карточки)
  drift: number; // амплитуда дрейфа (доля размера)
  speed: number; // скорость дрейфа
  phase: number; // начальная фаза
  shimmer: number; // период мерцания прозрачности
  color: string;
};

const BUBBLES: BubbleParams[] = [
  { fx: 0.12, fy: 0.2, r: 26, drift: 0.05, speed: 0.4, phase: 0, shimmer: 3400, color: APP_THEME.accentSky },
  { fx: 0.85, fy: 0.15, r: 20, drift: 0.07, speed: 0.55, phase: 2.1, shimmer: 4100, color: APP_THEME.accentGold },
  { fx: 0.7, fy: 0.75, r: 30, drift: 0.04, speed: 0.33, phase: 4.2, shimmer: 3700, color: APP_THEME.accentGreen },
  { fx: 0.25, fy: 0.8, r: 18, drift: 0.06, speed: 0.62, phase: 1.3, shimmer: 4500, color: APP_THEME.accentPurple },
  { fx: 0.55, fy: 0.35, r: 14, drift: 0.08, speed: 0.5, phase: 5.4, shimmer: 2900, color: APP_THEME.accentSky },
  { fx: 0.93, fy: 0.55, r: 22, drift: 0.05, speed: 0.45, phase: 3.6, shimmer: 5000, color: APP_THEME.accentGold },
  { fx: 0.42, fy: 0.6, r: 12, drift: 0.09, speed: 0.7, phase: 0.7, shimmer: 3200, color: APP_THEME.accentOrange },
];

function StaticBubble({ p, w, h }: { p: BubbleParams; w: number; h: number }) {
  return (
    <Circle cx={p.fx * w} cy={p.fy * h} r={p.r} color={p.color} opacity={0.16} />
  );
}

function LiveBubble({
  p,
  w,
  h,
}: {
  p: BubbleParams;
  w: SharedValue<number>;
  h: SharedValue<number>;
}) {
  const clock = useClock();
  const cx = useDerivedValue(() => {
    const width = w.value;
    return width * (p.fx + p.drift * Math.sin((clock.value / 1000) * p.speed + p.phase));
  });
  const cy = useDerivedValue(() => {
    const height = h.value;
    return height * (p.fy + p.drift * Math.cos((clock.value / 1000) * p.speed * 0.83 + p.phase));
  });
  const softOpacity = useDerivedValue(() =>
    interpolate(
      Math.sin((clock.value / 1000) * ((Math.PI * 2) / (p.shimmer / 1000)) + p.phase),
      [-1, 1],
      [0.06, 0.16],
    ),
  );
  const coreOpacity = useDerivedValue(() =>
    interpolate(
      Math.sin((clock.value / 1000) * ((Math.PI * 2) / (p.shimmer / 1000)) + p.phase),
      [-1, 1],
      [0.12, 0.3],
    ),
  );
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={p.r} color={p.color} opacity={softOpacity} />
      <Circle cx={cx} cy={cy} r={p.r * 0.55} color={p.color} opacity={coreOpacity} />
    </Group>
  );
}

/**
 * Канвас на всю карточку; размеры берутся из onLayout родителя.
 * Пузыри - пара кругов: мягкий диск и мерцающее ядро, цвет - токены темы.
 */
export default function SkiaCardBubbles() {
  const reduceMotion = useReduceMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const width = useDerivedValue(() => size.w);
  const height = useDerivedValue(() => size.h);

  return (
    <View
      style={[styles.wrap]}
      pointerEvents="none"
      onLayout={(e) => {
        const { width: nw, height: nh } = e.nativeEvent.layout;
        if (Math.round(nw) !== Math.round(size.w) || Math.round(nh) !== Math.round(size.h)) {
          setSize({ w: nw, h: nh });
        }
      }}
    >
      {size.w > 0 && size.h > 0 && (
        <Canvas style={{ ...styles.canvas, width: size.w, height: size.h }}>
          {reduceMotion
            ? BUBBLES.map((p, i) => <StaticBubble key={i} p={p} w={size.w} h={size.h} />)
            : BUBBLES.map((p, i) => (
                <LiveBubble key={i} p={p} w={width} h={height} />
              ))}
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
