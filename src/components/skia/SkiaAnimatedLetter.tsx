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
const EFFECTS: Record<SkiaLetterEffect, { glow: string; deep: string; sparkle: string }> = {
  fire: { glow: APP_THEME.accentOrange, deep: APP_THEME.accentRed, sparkle: APP_THEME.accentYellow },
  water: { glow: APP_THEME.accentCyan, deep: APP_THEME.accentBlue, sparkle: APP_THEME.surface },
  frost: { glow: APP_THEME.accentSky, deep: APP_THEME.accentBlueDark, sparkle: APP_THEME.surface },
  neon: { glow: APP_THEME.accentPurple, deep: APP_THEME.accentBlue, sparkle: APP_THEME.accentGold },
};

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
  const pal = EFFECTS[effect];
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
  const waterTransform = useDerivedValue(() => [{ rotate: sweep.value }]);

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
            colors={[APP_THEME.surfaceLight, APP_THEME.surface]}
          />
        </Fill>
        <Circle cx={cx} cy={cy} r={glowR} color={pal.glow} opacity={0.85}>
          <BlurMask blur={size * 0.12} style="normal" />
        </Circle>
        <Circle cx={cx} cy={cy} r={size * 0.34}>
          <RadialGradient
            c={vec(cx, cy)}
            r={size * 0.4}
            colors={[APP_THEME.surface, pal.glow, pal.deep]}
            positions={[0, 0.55, 1]}
          />
        </Circle>
        {/* Характер эффекта */}
        {effect === 'fire' && (
          <Circle cx={fireX} cy={cy + size * 0.08} r={size * 0.14} color={pal.sparkle} opacity={0.9}>
            <BlurMask blur={size * 0.06} style="normal" />
          </Circle>
        )}
        {effect === 'water' && (
          <Group origin={vec(cx, cy)} transform={waterTransform}>
            <Circle cx={cx} cy={cy} r={size * 0.34} opacity={0.5}>
              <SweepGradient
                c={vec(cx, cy)}
                colors={[pal.glow, pal.deep, pal.glow, APP_THEME.surface, pal.glow]}
              />
            </Circle>
          </Group>
        )}
        {effect === 'frost' && (
          <Group>
            <Circle cx={cx} cy={cy} r={size * 0.36} opacity={0.35}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(size, size)}
                colors={[APP_THEME.surface, pal.glow, pal.deep]}
              />
            </Circle>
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
        )}
        {effect === 'neon' && (
          <Circle cx={cx} cy={cy} r={glowR} color={pal.sparkle} opacity={neonOpacity}>
            <BlurMask blur={size * 0.1} style="normal" />
          </Circle>
        )}
      </Canvas>
      {/* Читаемый силуэт буквы поверх эффекта */}
      <Text
        style={[
          styles.letter,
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
