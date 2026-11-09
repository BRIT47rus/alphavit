import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';

/**
 * Этап 3 (2026-11-03): «луч направления» — SVG-шеврон перед головой змейки.
 * Раньше здесь стоял эмодзи ➡️: он не подчиняется палитре (эмодзи всегда
 * цветной) и «прыгает» по базовой линии шрифта. Вектор из трёх уголков
 * читается как курсор движения, красится токеном и поворачивается ровно.
 *
 * Позицию/угол/размер считает родитель (rayPos / rayAngleDeg / raySize) —
 * компонент только рисует. Пульс 1↔1.06 — три цикла на старте раунда
 * (roundKey = слово раунда), при «Уменьшить движение» — статично.
 */
export function DirectionRay({
  x,
  y,
  size,
  angleDeg,
  roundKey,
  reduceMotion,
}: {
  /** Центр стрелки в пикселях холста */
  x: number;
  y: number;
  /** Размер бокса (= raySize, cellSize * 0.4); рисунок внутри — 0.7 от него */
  size: number;
  /** Поворот в градусах (0 = вправо) */
  angleDeg: number;
  /** Смена раунда — перезапуск пульса */
  roundKey: string;
  reduceMotion: boolean;
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      ),
      3,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [roundKey, reduceMotion, pulse]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  // cellSize * 0.28 при raySize = cellSize * 0.4 — размер из ТЗ
  const art = size * 0.7;
  const stroke = Math.max(2, art * 0.16);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.55,
        },
        style,
      ]}
    >
      <View style={{ transform: [{ rotate: `${angleDeg}deg` }] }}>
        <Svg width={art} height={art} viewBox="0 0 24 24">
          {/* Три уголка «курсора»: от хвоста к носу яркость растёт */}
          <Path
            d="M3 5.5 L10 12 L3 18.5"
            stroke={APP_THEME.textDark}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0.4}
          />
          <Path
            d="M9 5.5 L16 12 L9 18.5"
            stroke={APP_THEME.textDark}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0.7}
          />
          <Path
            d="M15 5.5 L22 12 L15 18.5"
            stroke={APP_THEME.textDark}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </View>
    </Animated.View>
  );
}
