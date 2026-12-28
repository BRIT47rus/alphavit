import { useEffect } from 'react';
import { Image } from 'expo-image';
import { Text } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { SNAKE_STYLES as styles } from './snakeStyles';
import type { PixelPoint, Point } from '../../utils/snakeEngine';
import { HEART_MS } from '../../data/snakeMechanics';

/** 5.1: сердечко, вылетающее вверх из головы при гладьбе (правка B: pos в пикселях) */
export function HeartFly({ pos, cell, offset }: { pos: PixelPoint; cell: number; offset: number }) {
  const y = useSharedValue(cell * 0.2);
  const opacity = useSharedValue(1);

  useEffect(() => {
    y.value = withTiming(-cell * 1.1, { duration: HEART_MS, easing: Easing.out(Easing.quad) });
    opacity.value = withTiming(0, { duration: HEART_MS, easing: Easing.in(Easing.quad) });
  }, [y, opacity, cell]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: pos.x + cell / 2 + offset,
          top: pos.y - cell * 0.2,
          fontSize: cell * 0.55,
        },
        style,
      ]}
    >
      ❤️
    </Animated.Text>
  );
}

/**
 * 5.1: подсказка-силуэт (2.6) рендерится отдельно в блоке холста.
 */

/**
 * Целевая буква на холсте — яблоко с мягким ореолом.
 */
export function TargetLetter({
  pos,
  letter,
  cell,
  cols,
  rows,
  final,
  reduceMotion,
}: {
  pos: Point;
  letter: string;
  cell: number;
  cols: number;
  rows: number;
  final: boolean;
  reduceMotion: boolean;
}) {
  const d = cell * 1.28; // чуть больше клетки - легче «поймать» змейкой
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 650, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  // Ореол синхронен с яблоком, но не закрывает соседние объекты.
  const glowSpotStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 0.38, transform: [{ scale: 1 }] };
    }
    return {
      opacity: interpolate(pulse.value, [1, 1.18], [0.4, 0.18]),
      transform: [{ scale: interpolate(pulse.value, [1, 1.18], [0.85, 1.15]) }],
    };
  });

  // Центр светлой вставки яблока находится на 61,4 % высоты рендера.
  const art = d * 1.14;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.letterCircle,
        {
          // У края оставляем яблоко внутри поля. Сдвиг меньше радиуса захвата.
          left: pos.x * cell + (cell - d) / 2 + cell * (pos.x === 0 ? 0.21 : pos.x === cols - 1 ? -0.21 : 0),
          top: pos.y * cell + (cell - d) / 2 + cell * (pos.y === 0 ? 0.38 : pos.y === rows - 1 ? -0.15 : 0),
          width: d,
          height: d,
          borderRadius: SIZES.radiusRound,
        },
        circleStyle,
      ]}
    >
      {/* Жёлтый glow-ореол за кругом (2.3/2.4) - дыхание, крупнее и ярче */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -d * 0.35,
            top: -d * 0.35,
            width: d * 1.7,
            height: d * 1.7,
            borderRadius: SIZES.radiusRound,
            backgroundColor: APP_THEME.glowYellow,
          },
          glowSpotStyle,
        ]}
      />
      <Image
        source={final
          ? require('../../../assets/images/playsets/apple-gold.webp')
          : require('../../../assets/images/playsets/apple-red.webp')}
        transition={0}
        style={{ position: 'absolute', width: art, height: art, top: d / 2 - art * 0.614 }}
      />
      <Text style={{ fontSize: Math.round(cell * 0.63), fontWeight: '900', color: APP_THEME.textOnAccent }}>
        {letter}
      </Text>
    </Animated.View>
  );
}
