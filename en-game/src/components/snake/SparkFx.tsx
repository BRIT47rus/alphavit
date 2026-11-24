import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { SPARK_MS, SPLASH_MS } from '../../data/snakeMechanics';

/** Одна искра взрыва ✨ (летит от центра клетки наружу) */
function SparkParticle({
  progress,
  angle,
  travel,
  char,
  size,
  center,
}: {
  progress: SharedValue<number>;
  angle: number;
  travel: number;
  char: string;
  size: number;
  center: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6, 1], [1, 0.9, 0]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, Math.cos(angle) * travel]) },
      { translateY: interpolate(progress.value, [0, 1], [0, Math.sin(angle) * travel]) },
      { scale: interpolate(progress.value, [0, 0.4, 1], [0.4, 1.15, 0.6]) },
    ],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        { position: 'absolute', left: center - size / 2, top: center - size / 2, fontSize: size },
        style,
      ]}
    >
      {char}
    </Animated.Text>
  );
}

/** Короткая вспышка ✨ в точке съедания буквы (не при reduceMotion) */
export function EatSpark({ cell, chars }: { cell: number; chars: string[] }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: SPARK_MS, easing: Easing.out(Easing.quad) });
  }, [progress]);

  const travel = cell * 0.9;
  const size = Math.max(12, cell * 0.5);

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: cell, height: cell }}
    >
      {chars.map((ch, i) => (
        <SparkParticle
          key={i}
          progress={progress}
          angle={(Math.PI * 2 * i) / chars.length}
          travel={travel}
          char={ch}
          size={size}
          center={cell / 2}
        />
      ))}
    </View>
  );
}

/**
 * 1.3 Брызги наезда на лужицу: 3 символа (водяные/каменные/грязевые)
 * разлетаются из центра клетки — по образцу EatSpark.
 */
export function SplashEffect({
  cell,
  chars,
}: {
  cell: number;
  chars: string[];
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: SPLASH_MS, easing: Easing.out(Easing.quad) });
  }, [progress]);

  const travel = cell * 0.7;
  const size = Math.max(12, cell * 0.45);

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: cell, height: cell }}
    >
      {chars.map((ch, i) => (
        <SparkParticle
          key={i}
          progress={progress}
          angle={(Math.PI * 2 * i) / chars.length - Math.PI / 2} // вверх
          travel={travel}
          char={ch}
          size={size}
          center={cell / 2}
        />
      ))}
    </View>
  );
}
