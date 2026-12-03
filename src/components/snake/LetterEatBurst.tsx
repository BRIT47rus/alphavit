import { useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';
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
  BURST_MIN_GLYPH_PX,
  BURST_MS,
  BURST_PARTICLE_COUNT,
  BURST_SPREAD_FACTOR,
  getBurstGlyph,
  type BurstParticle,
} from '../../utils/snakeBurstEmoji';
import type { PixelPoint } from '../../utils/snakeEngine';
import type { Lang } from '../../i18n/language';

/**
 * Волна v3 (блок B): эмодзи-взрыв при поедании буквы (и при взрыве бомбы 💣 -
 * тем же компонентом, глиф приходит фолбэком). ТОЛЬКО эмодзи-Text - webp из
 * LETTER_VARIANTS больше не рисуется (Q3). Частицы разлетаются веером из
 * точки поедания, гаснут к концу полёта; слой pointerEvents="none" - тап/свайп
 * сквозь частицы не блокируется.
 *
 * Рендерится на УРОВНЕ ЭКРАНА (root, поверх холста) - взрыв больше не
 * обрезается overflow:hidden поля (фикс из отчёта v2 §4); координаты origin
 * переводятся в координаты корня родителем (triggerBurst в snake.tsx).
 *
 * Размер глифа ≥ 32 px и растёт с клеткой - праздничный эффект, не мелкая
 * рябь. При reduceMotion - статичный эмодзи без полёта (снимает родитель).
 */

/** Одна частица: tween от центра наружу с затуханием */
function BurstParticleView({
  particle,
  glyph,
  size,
}: {
  particle: BurstParticle;
  glyph: string;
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
      <Text style={{ fontSize: size, lineHeight: size }}>{glyph}</Text>
    </Animated.View>
  );
}

export default function LetterEatBurst({
  origin,
  letter,
  boardSize,
  cell,
  reduceMotion,
  lang = 'ru',
}: {
  /** Центр поедания в координатах КОРНЯ экрана (пиксели) */
  origin: PixelPoint;
  /** Съеденная буква (или «💣» для взрыва бомбы) */
  letter: string;
  /** Сторона поля - от неё считается радиус разлёта */
  boardSize: number;
  /** Размер клетки - от него размер глифа частицы */
  cell: number;
  reduceMotion: boolean;
  lang?: Lang;
}) {
  const glyph = useMemo(() => getBurstGlyph(letter, lang), [letter, lang]);
  const particles = useMemo(
    () => buildBurstParticles(BURST_PARTICLE_COUNT, boardSize * BURST_SPREAD_FACTOR),
    [boardSize],
  );
  // Крупный праздничный глиф: ≥ 32 px, растёт с клеткой поля
  const glyphSize = Math.max(BURST_MIN_GLYPH_PX, Math.round(cell * 1.05));

  const box: { position: 'absolute'; left: number; top: number; width: number; height: number } = {
    position: 'absolute',
    left: origin.x - glyphSize / 2,
    top: origin.y - glyphSize / 2,
    width: glyphSize,
    height: glyphSize,
  };

  // «Уменьшить движение»: статичный эмодзи на месте поедания, без полёта.
  // Снимает родитель (burstLifetimeMs: 400 мс буква / 300 мс бомба).
  if (reduceMotion) {
    return (
      <View
        pointerEvents="none"
        accessibilityLabel={`Взрыв ${letter}`}
        style={[box, { alignItems: 'center', justifyContent: 'center' }]}
      >
        <Text style={{ fontSize: glyphSize, lineHeight: glyphSize }}>{glyph}</Text>
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      accessibilityLabel={`Взрыв ${letter}`}
      style={[box, { alignItems: 'center', justifyContent: 'center' }]}
    >
      {particles.map((p, i) => (
        <BurstParticleView key={i} particle={p} glyph={glyph} size={glyphSize} />
      ))}
    </View>
  );
}
