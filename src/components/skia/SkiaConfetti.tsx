import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, Group, Path, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { useThemePalette } from '../../utils/themeMode';
import { useTimers } from '../../hooks/useTimers';
import { backFaceShade, particleAt, particleLife, spawnRain, starPathD, type ParticleSpec } from './particles';

export type SkiaConfettiProps = {
  /** Счётчик запусков: инкремент = новый салют (контракт study/Confetti). */
  trigger: number;
  reduceMotion: boolean;
  /** Частиц в запуске (включая звёзды, полоски и круги). */
  count?: number;
  /** Через сколько мс после запуска снимать канвас (экономия rAF). */
  visibleMs?: number;
};

/**
 * Палитра конфетти - только токены темы (правило 1 дизайн-системы).
 */
const PALETTE = [
  APP_THEME.accentGold,
  APP_THEME.accentRed,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentCyan,
];

/** Крупные частицы - звёздочки; путь один на все экземпляры. */
const STAR_D = starPathD(9);

function RainPiece({ p, t }: { p: ParticleSpec; t: ReturnType<typeof useSharedValue<number>> }) {
  const palette = useThemePalette();
  const color = PALETTE[p.colorIndex % PALETTE.length];
  const transform = useDerivedValue(() => {
    const at = particleAt(p, t.value);
    return [
      { translateX: at.x },
      { translateY: at.y },
      { rotate: at.rotation },
      // Кувырок: кусочек переворачивается в воздухе (плоскость сжимается)
      { scaleX: at.flipX },
    ];
  });
  const opacity = useDerivedValue(() => {
    const life = particleLife(p, t.value);
    return life < 0.85 ? 1 : Math.max(0, 1 - (life - 0.85) / 0.15);
  });
  // Обратная сторона кувыркающегося кусочка темнеет (тень поверх цвета)
  const backShade = useDerivedValue(() => backFaceShade(particleAt(p, t.value).flipX));

  const shape =
    p.size > 12 ? (
      <Path path={STAR_D} color={color} />
    ) : p.size > 9.5 ? (
      <RoundedRect x={-3} y={-6} width={6} height={12} r={2} color={color} />
    ) : (
      <Circle r={p.size / 2} color={color} />
    );

  return (
    <Group transform={transform} opacity={opacity}>
      {shape}
      <Group opacity={backShade}>
        {p.size > 12 ? (
          <Path path={STAR_D} color={palette.textPrimary} />
        ) : p.size > 9.5 ? (
          <RoundedRect x={-3} y={-6} width={6} height={12} r={2} color={palette.textPrimary} />
        ) : (
          <Circle r={p.size / 2} color={palette.textPrimary} />
        )}
      </Group>
    </Group>
  );
}

/**
 * Конфетти-салют на Skia: дождь из звёзд, полосок и кругов сверху.
 * Drop-in замена study/Confetti (тот же контракт trigger/reduceMotion),
 * частицы считают позиции аналитически в useDerivedValue - setState
 * только на монтирование/размонтирование канваса.
 */
export default function SkiaConfetti({ trigger, reduceMotion, count = 70, visibleMs = 4400 }: SkiaConfettiProps) {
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

  const pieces = useMemo(
    () => (visible && !reduceMotion ? spawnRain({ count, width, height, seed: trigger * 2654435761, colorCount: PALETTE.length }) : []),
    [visible, reduceMotion, count, width, height, trigger],
  );

  if (pieces.length === 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Явные пиксельные размеры: веб-рендерер снимает clientWidth в момент
          onLayout - flex/absolute-канвас в первый кадр даёт дефолт 300x150. */}
      <Canvas style={{ position: 'absolute', top: 0, left: 0, width, height }}>
        {pieces.map((p, i) => (
          <RainPiece key={`${trigger}-${i}`} p={p} t={t} />
        ))}
      </Canvas>
    </View>
  );
}
