import { useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import {
  buildBurstParticles,
  BURST_MS,
  BURST_PARTICLE_COUNT,
  BURST_SPREAD_FACTOR,
  getBurstGlyph,
  type BurstGlyph,
  type BurstParticle,
} from '../../utils/snakeBurstEmoji';
import type { PixelPoint } from '../../utils/snakeEngine';

/**
 * Волна v2 (F): эмодзи-взрыв при поедании буквы (и при взрыве бомбы 💣 —
 * тем же компонентом, глиф приходит фолбэком). Частицы разлетаются веером
 * из точки поедания, гаснут к концу полёта; слой pointerEvents="none" —
 * тап/свайп сквозь частицы не блокируется. Рендерится ВНУТРИ холста —
 * overflow hidden обрезает вылет за край (принято решением волны).
 * При reduceMotion — статичный глиф без полёта (снимает родитель).
 */

/** Глиф частицы: картинка из LETTER_VARIANTS или эмодзи/буква через Text */
function BurstGlyphView({ glyph, size }: { glyph: BurstGlyph; size: number }) {
  if (glyph.kind === 'image') {
    return (
      <Image
        source={glyph.source}
        contentFit="contain"
        transition={0}
        style={{ width: size, height: size }}
      />
    );
  }
  return <Text style={{ fontSize: size * 0.85, lineHeight: size }}>{glyph.glyph}</Text>;
}

/** Одна частица: tween от центра наружу с затуханием */
function BurstParticleView({
  particle,
  glyph,
  size,
}: {
  particle: BurstParticle;
  glyph: BurstGlyph;
  size: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      particle.delay,
      withTiming(1, { duration: BURST_MS, easing: Easing.out(Easing.quad) }),
    );
  }, [progress, particle.delay]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.7, 1], [1, 0.85, 0]),
      transform: [
        { translateX: interpolate(p, [0, 1], [0, Math.cos(particle.angle) * particle.travel]) },
        { translateY: interpolate(p, [0, 1], [0, Math.sin(particle.angle) * particle.travel]) },
        { scale: interpolate(p, [0, 1], [0.4, particle.scale]) },
        { rotate: `${particle.rotate * p}deg` },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={style}>
      <BurstGlyphView glyph={glyph} size={size} />
    </Animated.View>
  );
}

export default function LetterEatBurst({
  origin,
  letter,
  boardSize,
  cell,
  reduceMotion,
}: {
  /** Центр поедания в координатах холста (пиксели) */
  origin: PixelPoint;
  /** Съеденная буква (или «💣» для взрыва бомбы) */
  letter: string;
  /** Сторона холста — от неё считается радиус разлёта */
  boardSize: number;
  /** Размер клетки — от него размер глифа частицы */
  cell: number;
  reduceMotion: boolean;
}) {
  const glyph = useMemo(() => getBurstGlyph(letter), [letter]);
  const particles = useMemo(
    () => buildBurstParticles(BURST_PARTICLE_COUNT, boardSize * BURST_SPREAD_FACTOR),
    [boardSize],
  );
  const glyphSize = cell * 0.9;

  // «Уменьшить движение»: статичный глиф на месте поедания, без полёта.
  // Снимает родитель (burstLifetimeMs: 400 мс буква / 300 мс бомба).
  if (reduceMotion) {
    return (
      <View
        pointerEvents="none"
        accessibilityLabel={`Взрыв ${letter}`}
        style={{
          position: 'absolute',
          left: origin.x - glyphSize / 2,
          top: origin.y - glyphSize / 2,
          width: glyphSize,
          height: glyphSize,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <BurstGlyphView glyph={glyph} size={glyphSize} />
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      accessibilityLabel={`Взрыв ${letter}`}
      style={{
        position: 'absolute',
        left: origin.x - glyphSize / 2,
        top: origin.y - glyphSize / 2,
        width: glyphSize,
        height: glyphSize,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {particles.map((p, i) => (
        <BurstParticleView key={i} particle={p} glyph={glyph} size={glyphSize} />
      ))}
    </View>
  );
}
