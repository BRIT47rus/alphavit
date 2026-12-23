import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  Fill,
  Group,
  LinearGradient,
  RadialGradient,
  SweepGradient,
  vec,
} from '@shopify/react-native-skia';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { useThemePalette } from '../../utils/themeMode';
import { textShadowStyle } from '../../utils/sharedStyles';

export type SkiaLetterEffect = 'fire' | 'water' | 'frost' | 'neon';

export type SkiaAnimatedLetterProps = {
  /** Одна буква (кириллица/латиница). */
  letter: string;
  /** Сторона квадрата с буквой, px. */
  size: number;
  effect?: SkiaLetterEffect;
  reduceMotion?: boolean;
  /** Дополнительный стиль контейнера (позиция в родителе). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Цвета свечения по эффектам - только токены темы (правило 1).
 * Текст буквы всегда тёмный textPrimary на светлой сердцевине: контраст
 * проходит по WCAG, силуэт читается без «грязи» (дети 2-7).
 */
function effectsFor(palette: ReturnType<typeof useThemePalette>): Record<SkiaLetterEffect, { glow: string; deep: string; sparkle: string }> {
  return {
    fire: { glow: APP_THEME.accentOrange, deep: APP_THEME.accentRed, sparkle: APP_THEME.accentYellow },
    water: { glow: APP_THEME.accentCyan, deep: APP_THEME.accentBlue, sparkle: palette.white },
    frost: { glow: palette.accentSky, deep: palette.accentBlueDark, sparkle: palette.white },
    neon: { glow: APP_THEME.accentPurple, deep: APP_THEME.accentBlue, sparkle: APP_THEME.accentGold },
  };
}

/** Поднимающаяся искра (уголёк огня / пузырёк воды): жизнь циклична. */
function Riser({
  t,
  reduceMotion,
  phase,
  cx,
  bottomY,
  rise,
  size,
  color,
  wobble,
}: {
  t: ReturnType<typeof useSharedValue<number>>;
  reduceMotion: boolean;
  phase: number;
  cx: number;
  bottomY: number;
  rise: number;
  size: number;
  color: string;
  wobble: number;
}) {
  const cy = useDerivedValue(() => {
    const lt = reduceMotion ? phase : (t.value * 0.6 + phase) % 1;
    return bottomY - lt * rise;
  });
  const x = useDerivedValue(() => {
    const lt = reduceMotion ? phase : (t.value * 0.6 + phase) % 1;
    return cx + Math.sin(lt * Math.PI * 3 + phase * 7) * wobble;
  });
  const opacity = useDerivedValue(() => {
    const lt = reduceMotion ? phase : (t.value * 0.6 + phase) % 1;
    // Появление и растворение к верху
    return Math.sin(Math.min(1, lt * 1.2) * Math.PI) * 0.9;
  });
  return (
    <Circle cx={x} cy={cy} r={size} color={color} opacity={opacity}>
      <BlurMask blur={3} style="normal" />
    </Circle>
  );
}

function Sparkle({
  x,
  y,
  t,
  reduceMotion,
  color,
}: {
  x: number;
  y: number;
  t: ReturnType<typeof useSharedValue<number>>;
  reduceMotion: boolean;
  color: string;
}) {
  const opacity = useDerivedValue(() =>
    reduceMotion ? 0.8 : 0.4 + 0.6 * Math.abs(Math.sin(t.value * 2 + x * 0.01 + y * 0.01)),
  );
  return (
    <Circle cx={x} cy={y} r={2.5} color={color} opacity={opacity}>
      <BlurMask blur={3} style="normal" />
    </Circle>
  );
}

/**
 * Живая буква на Skia: эффектная сердцевина (огонь/вода/иней/неон), сверху -
 * чёткий RN-текст буквы. Шрифтовой ассет в проекте отсутствует (Skia-текст
 * требует font-файла), поэтому заливка ВНУТРЬ силуэта - подложка-клякса под
 * читаемым текстом; при добавлении ttf-шрифта компонент переводится на
 * Skia Text с clip по глифу без смены контракта.
 *
 * Один канвас = один WebGL-контекст: не больше пары букв на экран.
 */
export default function SkiaAnimatedLetter({
  letter,
  size,
  effect = 'fire',
  reduceMotion = false,
  style,
}: SkiaAnimatedLetterProps) {
  const palette = useThemePalette();
  const pal = effectsFor(palette)[effect];
  const t = useSharedValue(0);

  useFrameCallback(
    (frame) => {
      t.value = frame.timeSinceFirstFrame / 1000;
    },
    !reduceMotion,
  );

  // Пульс свечения и дрожание огня - аналитически от t.
  const glowR = useDerivedValue(() => size * (0.46 + (reduceMotion ? 0 : 0.02 * Math.sin(t.value * 3))));
  const fireX = useDerivedValue(() => size / 2 + (reduceMotion ? 0 : Math.sin(t.value * 2.2) * size * 0.015));
  const sweep = useDerivedValue(() => (reduceMotion ? 0 : t.value * 90));
  const neonOpacity = useDerivedValue(() =>
    reduceMotion ? 0.5 : 0.35 + 0.25 * Math.sin(t.value * 4),
  );
  const neonSubOpacity = useDerivedValue(() =>
    reduceMotion ? 0.7 : 0.5 + 0.3 * Math.sin(t.value * 4 + 1),
  );
  const waterTransform = useDerivedValue(() => [{ rotate: sweep.value }]);
  // Иней: кольцо искр медленно вращается
  const frostTransform = useDerivedValue(() => [{ rotate: (reduceMotion ? 0.4 : t.value * 0.5) }]);

  const cx = size / 2;
  const cy = size / 2;

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Canvas style={StyleSheet.absoluteFill}>
        {/* Фон-клякса: светящаяся сердцевина */}
        <Fill>
          <RadialGradient
            c={vec(cx, cy)}
            r={size * 0.7}
            colors={[palette.surfaceLight, palette.surface]}
          />
        </Fill>
        <Circle cx={cx} cy={cy} r={glowR} color={pal.glow} opacity={0.85}>
          <BlurMask blur={size * 0.12} style="normal" />
        </Circle>
        <Circle cx={cx} cy={cy} r={size * 0.34}>
          <RadialGradient
            c={vec(cx, cy)}
            r={size * 0.4}
            colors={[palette.surface, pal.glow, pal.deep]}
            positions={[0, 0.55, 1]}
          />
        </Circle>
        {/* Характер эффекта */}
        {effect === 'fire' && (
          <Group>
            <Circle cx={fireX} cy={cy + size * 0.08} r={size * 0.14} color={pal.sparkle} opacity={0.9}>
              <BlurMask blur={size * 0.06} style="normal" />
            </Circle>
            {/* Угольки, поднимающиеся в сердцевине */}
            {Array.from({ length: 3 }, (_, i) => (
              <Riser
                key={`emb-${i}`}
                t={t}
                reduceMotion={reduceMotion}
                phase={0.15 + i * 0.3}
                cx={cx + (i - 1) * size * 0.12}
                bottomY={cy + size * 0.22}
                rise={size * 0.42}
                size={2 + i}
                color={pal.sparkle}
                wobble={size * 0.05}
              />
            ))}
          </Group>
        )}
        {effect === 'water' && (
          <Group>
            <Group origin={vec(cx, cy)} transform={waterTransform}>
              <Circle cx={cx} cy={cy} r={size * 0.34} opacity={0.5}>
                <SweepGradient
                  c={vec(cx, cy)}
                  colors={[pal.glow, pal.deep, pal.glow, palette.surface, pal.glow]}
                />
              </Circle>
            </Group>
            {/* Пузырьки воздуха, поднимающиеся в воде */}
            {Array.from({ length: 3 }, (_, i) => (
              <Riser
                key={`bub-${i}`}
                t={t}
                reduceMotion={reduceMotion}
                phase={i * 0.33}
                cx={cx + (i - 1) * size * 0.14}
                bottomY={cy + size * 0.26}
                rise={size * 0.5}
                size={2.5 + i * 0.5}
                color={APP_THEME.white}
                wobble={size * 0.04}
              />
            ))}
          </Group>
        )}
        {effect === 'frost' && (
          <Group>
            <Circle cx={cx} cy={cy} r={size * 0.36} opacity={0.35}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(size, size)}
                colors={[palette.surface, pal.glow, pal.deep]}
              />
            </Circle>
            {/* Кольцо снежных искр медленно вращается вокруг буквы */}
            <Group origin={vec(cx, cy)} transform={frostTransform}>
              {Array.from({ length: 6 }, (_, i) => {
                const a = (i / 6) * Math.PI * 2;
                return (
                  <Sparkle
                    key={i}
                    x={cx + Math.cos(a) * size * 0.36}
                    y={cy + Math.sin(a) * size * 0.36}
                    t={t}
                    reduceMotion={reduceMotion}
                    color={pal.sparkle}
                  />
                );
              })}
            </Group>
          </Group>
        )}
        {effect === 'neon' && (
          <Group>
            {/* Двойное свечение: широкое внешнее + узкое внутреннее */}
            <Circle cx={cx} cy={cy} r={glowR} color={pal.glow} opacity={neonOpacity}>
              <BlurMask blur={size * 0.16} style="normal" />
            </Circle>
            <Circle cx={cx} cy={cy} r={size * 0.3} color={pal.sparkle} opacity={neonSubOpacity}>
              <BlurMask blur={size * 0.07} style="normal" />
            </Circle>
          </Group>
        )}
      </Canvas>
      {/* Читаемый силуэт буквы поверх эффекта (мягкая тень для контраста) */}
      <Text
        style={[
          styles.letter,
          textShadowStyle(0, 1, 4, APP_THEME.sparkGlow),
          { fontSize: size * 0.62, lineHeight: size, width: size, height: size },
        ]}
        allowFontScaling={false}
      >
        {letter}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  letter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: '900',
    color: APP_THEME.textPrimary,
  },
});
