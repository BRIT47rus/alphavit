import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { useTimers } from '../../hooks/useTimers';
import { particleAt, particleLife, spawnBurst, starPathD, type ParticleSpec } from './particles';

export type SkiaStarBurstProps = {
  /** Счётчик запусков: инкремент = новый взрыв из точки. */
  trigger: number;
  /** Координаты точки взрыва, px (относительно экрана). */
  x: number;
  y: number;
  reduceMotion?: boolean;
  /** Частиц во взрыве. */
  count?: number;
  /** Через сколько мс после запуска снимать канвас. */
  visibleMs?: number;
};

const SPARK_COLORS = [APP_THEME.accentGold, APP_THEME.accentYellow, APP_THEME.accentOrange, APP_THEME.surface];
const STAR_COLORS = [APP_THEME.accentGold, APP_THEME.accentYellow, APP_THEME.surface];

function BurstParticle({ p, t }: { p: ParticleSpec; t: ReturnType<typeof useSharedValue<number>> }) {
  const isStar = p.size > 7.5;
  const color = isStar
    ? STAR_COLORS[p.colorIndex % STAR_COLORS.length]
    : SPARK_COLORS[p.colorIndex % SPARK_COLORS.length];
  const transform = useDerivedValue(() => {
    const at = particleAt(p, t.value);
    return [{ translateX: at.x }, { translateY: at.y }, { rotate: at.rotation }];
  });
  const opacity = useDerivedValue(() => Math.max(0, 1 - particleLife(p, t.value)) ** 1.4);
  const scale = useDerivedValue(() => {
    const life = particleLife(p, t.value);
    // Звёздочка слегка вырастает и гаснет
    return isStar ? 0.7 + 0.5 * Math.min(1, life * 2) : 1;
  });
  const innerTransform = useDerivedValue(() => [{ scale: scale.value }]);

  return (
    <Group transform={transform} opacity={opacity}>
      <Group transform={innerTransform}>
        {isStar ? (
          <Path path={starPathD(p.size * 1.6)} color={color} />
        ) : (
          <Circle r={p.size / 2} color={color}>
            <BlurMask blur={5} style="normal" />
          </Circle>
        )}
      </Group>
    </Group>
  );
}

/**
 * Взрыв звёздочек и искр из точки (правильный ответ, собранная буква).
 * 22-26 частиц, разлёт веером с гравитацией, гаснут за ~1.1 с; канвас
 * снимается с экрана после visibleMs (не тикает rAF вхолостую).
 */
export default function SkiaStarBurst({
  trigger,
  x,
  y,
  reduceMotion = false,
  count = 24,
  visibleMs = 1500,
}: SkiaStarBurstProps) {
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = useState(false);
  const t = useSharedValue(0);
  const { schedule } = useTimers();

  useEffect(() => {
    if (!trigger || reduceMotion) return;
    t.value = 0;
    setVisible(true);
    const id = schedule(() => setVisible(false), visibleMs);
    return () => {
      clearTimeout(id);
    };
  }, [trigger, reduceMotion, t, schedule, visibleMs]);

  useFrameCallback(
    (frame) => {
      t.value = frame.timeSinceFirstFrame / 1000;
    },
    visible && !reduceMotion,
  );

  const particles = useMemo(
    () =>
      visible && !reduceMotion
        ? spawnBurst({
            count,
            x,
            y,
            seed: trigger * 97 + 13,
            speedMin: 130,
            speedMax: 330,
            upBias: 60,
            gravity: 480,
            sizeMin: 3,
            sizeMax: 10,
            life: 1.05,
            colorCount: SPARK_COLORS.length,
          })
        : [],
    [visible, reduceMotion, count, x, y, trigger],
  );

  if (particles.length === 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Канвас на весь экран: координаты x/y - экранные, искры летят до
          ~360 px от точки. Явные размеры - см. комментарий в SkiaConfetti. */}
      <Canvas style={{ position: 'absolute', top: 0, left: 0, width, height }}>
        {particles.map((p, i) => (
          <BurstParticle key={`${trigger}-${i}`} p={p} t={t} />
        ))}
      </Canvas>
    </View>
  );
}
