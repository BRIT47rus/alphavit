import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Path, RadialGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { useThemePalette } from '../../utils/themeMode';
import { mulberry32 } from './particles';

export type SkiaCharacterEffectKind = 'rocket' | 'clouds' | 'stars';

export type SkiaCharacterEffectsProps = {
  kind: SkiaCharacterEffectKind;
  /** Размеры сцены, px (по умолчанию - весь родитель, 0 = учесть вручную). */
  width?: number;
  height?: number;
  reduceMotion?: boolean;
  /** Дополнительный стиль контейнера. */
  style?: StyleProp<ViewStyle>;
};

const ROCKET_COLORS = {
  body: APP_THEME.accentRed,
  flame: APP_THEME.accentGold,
  flameDeep: APP_THEME.accentOrange,
};

type SV = ReturnType<typeof useSharedValue<number>>;

function Rocket({ t, reduceMotion, x, y }: { t: SV; reduceMotion: boolean; x: SV; y: SV }) {
  const palette = useThemePalette();
  // Ленивая дуга по экрану - траекторию задаёт родитель (общая со шлейфом)
  const tilt = useDerivedValue(() => (reduceMotion ? 0 : 0.35 + Math.sin(t.value * 0.5) * 0.12));
  const flicker = useDerivedValue(() => (reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(t.value * 11)));
  const transform = useDerivedValue(() => [{ translateX: x.value }, { translateY: y.value }, { rotate: tilt.value }]);
  const flameScale = useDerivedValue(() => [{ scaleY: flicker.value }]);

  return (
    <Group transform={transform}>
      {/* Корпус */}
      <Path path="M 0 -34 C 10 -22 12 -6 10 18 L -10 18 C -12 -6 -10 -22 0 -34 Z" color={ROCKET_COLORS.body} />
      {/* Иллюминатор */}
      <Circle cy={-6} r={7} color={APP_THEME.white}>
        <RadialGradient c={vec(0, -6)} r={8} colors={[palette.white, palette.accentSky]} />
      </Circle>
      {/* Стабилизаторы */}
      <Path path="M -10 6 L -20 20 L -10 18 Z" color={APP_THEME.accentOrange} />
      <Path path="M 10 6 L 20 20 L 10 18 Z" color={APP_THEME.accentOrange} />
      {/* Пламя из сопла */}
      <Group transform={flameScale}>
        <Circle cy={30} r={9} color={ROCKET_COLORS.flame} opacity={0.9}>
          <RadialGradient c={vec(0, 30)} r={10} colors={[ROCKET_COLORS.flame, ROCKET_COLORS.flameDeep]} />
          <BlurMask blur={7} style="normal" />
        </Circle>
      </Group>
    </Group>
  );
}

function SparkParticle({
  t,
  sx,
  sy,
  phase,
  spread,
  rise,
  size,
  reduceMotion,
}: {
  t: SV;
  sx: SV;
  sy: SV;
  phase: number;
  spread: number;
  rise: number;
  size: number;
  reduceMotion: boolean;
}) {
  // Жизнь частицы циклична: lt пробегает 0..1 бесконечно
  const cx = useDerivedValue(() => {
    const lt = reduceMotion ? phase * 0.5 : (t.value * 0.9 + phase) % 1;
    return sx.value + Math.sin(lt * Math.PI * 2 + phase * 10) * spread * lt;
  });
  const cy = useDerivedValue(() => {
    const lt = reduceMotion ? phase * 0.5 : (t.value * 0.9 + phase) % 1;
    return sy.value + 28 + lt * rise;
  });
  const opacity = useDerivedValue(() => {
    const lt = reduceMotion ? phase * 0.5 : (t.value * 0.9 + phase) % 1;
    return Math.max(0, 1 - lt) * 0.9;
  });
  return (
    <Circle cx={cx} cy={cy} r={size} color={APP_THEME.accentGold} opacity={opacity}>
      <BlurMask blur={3} style="normal" />
    </Circle>
  );
}

function SmokePuff({ t, sx, sy, phase, reduceMotion }: { t: SV; sx: SV; sy: SV; phase: number; reduceMotion: boolean }) {
  const palette = useThemePalette();
  const lt = useDerivedValue(() => (reduceMotion ? phase * 0.5 : (t.value * 0.45 + phase) % 1));
  const cx = useDerivedValue(() => sx.value + (phase - 0.5) * 30 * (0.5 + lt.value));
  const cy = useDerivedValue(() => sy.value + 34 + lt.value * 55);
  const r = useDerivedValue(() => 5 + lt.value * 13);
  const opacity = useDerivedValue(() => Math.sin(Math.min(1, lt.value * 1.15) * Math.PI) * 0.35);
  return (
    <Circle cx={cx} cy={cy} r={r} color={palette.textSecondary} opacity={opacity}>
      <BlurMask blur={8} style="normal" />
    </Circle>
  );
}

/** Искры шлейфа ракеты: фонтан из сопла, частицы перерабатываются по кругу. */
function RocketSparks({ t, reduceMotion, x, y }: { t: SV; reduceMotion: boolean; x: SV; y: SV }) {
  const sparks = useMemo(() => {
    const rnd = mulberry32(777);
    return Array.from({ length: 14 }, (_, i) => ({
      id: i,
      phase: rnd(),
      spread: (rnd() - 0.5) * 60,
      rise: 90 + rnd() * 70,
      size: 2.5 + rnd() * 3.5,
    }));
  }, []);

  return (
    <Group>
      {sparks.map((s) => (
        <SparkParticle
          key={s.id}
          t={t}
          sx={x}
          sy={y}
          phase={s.phase}
          spread={s.spread}
          rise={s.rise}
          size={s.size}
          reduceMotion={reduceMotion}
        />
      ))}
    </Group>
  );
}

function CloudBlob({ cy, dx, dy, r }: { cy: number; dx: number; dy: number; r: number }) {
  return (
    <Circle cx={dx} cy={cy + dy} r={r} color={APP_THEME.white} opacity={0.95}>
      <BlurMask blur={12} style="normal" />
    </Circle>
  );
}

function Cloud({ t, reduceMotion, seed, width, height, baseY, scale }: { t: SV; reduceMotion: boolean; seed: number; width: number; height: number; baseY: number; scale: number }) {
  const drift = useDerivedValue(() => {
    const span = width + 220;
    const speed = 18 + seed * 6;
    const x = reduceMotion ? (seed * span) / 5 : (seed * 173 + t.value * speed) % span;
    return x - 220;
  });
  const transform = useDerivedValue(() => [{ translateX: drift.value }]);
  const innerTransform = useDerivedValue(() => [{ scale }]);
  const cy = baseY * height;

  return (
    <Group transform={transform} opacity={0.85}>
      <Group transform={innerTransform}>
        <CloudBlob cy={cy} dx={0} dy={0} r={26} />
        <CloudBlob cy={cy} dx={22} dy={-10} r={20} />
        <CloudBlob cy={cy} dx={-24} dy={-6} r={17} />
      </Group>
    </Group>
  );
}

function TwinkleDot({ x, y, r, phase, t, reduceMotion }: { x: number; y: number; r: number; phase: number; t: SV; reduceMotion: boolean }) {
  const opacity = useDerivedValue(() =>
    reduceMotion ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t.value * 1.6 + phase)),
  );
  return <Circle cx={x} cy={y} r={r} color={APP_THEME.white} opacity={opacity} />;
}

function ShootingStar({ t, reduceMotion, width, height }: { t: SV; reduceMotion: boolean; width: number; height: number }) {
  // Пролетает раз в ~5 с: lt цикличен; видна только в первой трети цикла
  const lt = useDerivedValue(() => (reduceMotion ? 0.15 : (t.value / 5 + 0.2) % 1));
  const x = useDerivedValue(() => width * (0.15 + lt.value * 0.75));
  const y = useDerivedValue(() => height * (0.12 + lt.value * 0.22));
  const opacity = useDerivedValue(() => {
    const vis = lt.value < 0.3 ? 1 : 0;
    return vis * Math.sin((lt.value / 0.3) * Math.PI);
  });
  const transform = useDerivedValue(() => [{ translateX: x.value }, { translateY: y.value }, { rotate: 0.6 }]);
  return (
    <Group transform={transform} opacity={opacity}>
      {/* Хвост: вытянутый луч, гаснущий к концу */}
      <RoundedRect x={-46} y={-1.5} width={46} height={3} r={1.5} color={APP_THEME.white} opacity={0.85}>
        <BlurMask blur={3} style="normal" />
      </RoundedRect>
      {/* Голова */}
      <Circle cx={2} cy={0} r={2.5} color={APP_THEME.white} />
    </Group>
  );
}

function Twinkles({ t, reduceMotion, width, height }: { t: SV; reduceMotion: boolean; width: number; height: number }) {
  const stars = useMemo(() => {
    const rnd = mulberry32(2026);
    return Array.from({ length: 26 }, (_, i) => ({
      id: i,
      x: rnd(),
      y: rnd() * 0.85,
      r: 1.5 + rnd() * 2.5,
      phase: rnd() * Math.PI * 2,
    }));
  }, []);
  return (
    <Group>
      {stars.map((s) => (
        <TwinkleDot key={s.id} x={s.x * width} y={s.y * height} r={s.r} phase={s.phase} t={t} reduceMotion={reduceMotion} />
      ))}
    </Group>
  );
}

/**
 * Декор сцен на Skia: летящая ракета с огненно-искровым шлейфом, парящие
 * облака, мерцающие звёзды. Один канвас на весь слой (один WebGL-контекст).
 */
export default function SkiaCharacterEffects({ kind, width, height, reduceMotion = false, style }: SkiaCharacterEffectsProps) {
  const t = useSharedValue(0);
  const dims = useWindowDimensions();
  useFrameCallback(
    (frame) => {
      t.value = frame.timeSinceFirstFrame / 1000;
    },
    !reduceMotion,
  );

  // Явные размеры канваса обязательны: веб-рендерер снимает clientWidth в
  // момент onLayout, flex/absolute-канвас в первый кадр даёт дефолт 300x150.
  const w = width ?? dims.width;
  const h = height ?? dims.height;
  // Траектория ракеты - одна на ракету, дым и искры (дуга по экрану)
  const rocketX = useDerivedValue(() => w * (0.18 + 0.64 * (0.5 + 0.5 * Math.sin(t.value * 0.5))));
  const rocketY = useDerivedValue(() => h * (0.72 - 0.5 * (0.5 + 0.5 * Math.sin(t.value * 0.35 + 1))));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {/* Явные размеры канваса - см. комментарий в SkiaConfetti. */}
      <Canvas style={{ position: 'absolute', top: 0, left: 0, width: w, height: h }}>
        {kind === 'rocket' && (
          <Group>
            {/* Дым-паффы и искры из сопла, поверх - ракета */}
            {Array.from({ length: 3 }, (_, i) => (
              <SmokePuff key={`smk-${i}`} t={t} sx={rocketX} sy={rocketY} phase={0.2 + i * 0.33} reduceMotion={reduceMotion} />
            ))}
            <RocketSparks t={t} reduceMotion={reduceMotion} x={rocketX} y={rocketY} />
            <Rocket t={t} reduceMotion={reduceMotion} x={rocketX} y={rocketY} />
          </Group>
        )}
        {kind === 'clouds' && (
          <Group>
            <Cloud t={t} reduceMotion={reduceMotion} seed={1} width={w} height={h} baseY={0.22} scale={1.2} />
            <Cloud t={t} reduceMotion={reduceMotion} seed={2} width={w} height={h} baseY={0.4} scale={0.9} />
            <Cloud t={t} reduceMotion={reduceMotion} seed={3} width={w} height={h} baseY={0.12} scale={0.7} />
          </Group>
        )}
        {kind === 'stars' && (
          <Group>
            <Twinkles t={t} reduceMotion={reduceMotion} width={w} height={h} />
            <ShootingStar t={t} reduceMotion={reduceMotion} width={w} height={h} />
          </Group>
        )}
      </Canvas>
    </View>
  );
}
