import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import type { Point } from '../../utils/snakeEngine';

/**
 * 2.1 (2026-11-03): портал — векторный «тоннель» вместо эмодзи 🌪️.
 * Кольца одной палитры (accentPurple снаружи, accentCyan внутри), но
 * вращаются в РАЗНЫЕ стороны: вход — по часовой, выход — против. Это
 * визуальная подсказка «заходишь тут — выходишь там» (ребёнок не читает).
 * Внешнее кольцо — пунктир (strokeDasharray) и вращается как целый слой;
 * внутренняя спираль — эффект глубины. Пульс 1↔1.06 за 2 с.
 * При «Уменьшить движение» — статичный кадр.
 */
export function PortalSprite({
  pos,
  cell,
  reduceMotion,
  reverse,
}: {
  pos: Point;
  cell: number;
  reduceMotion: boolean;
  /** true — выход: вращение против часовой */
  reverse: boolean;
}) {
  const spin = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      spin.value = 0;
      pulse.value = 1;
      return;
    }
    spin.value = withRepeat(
      withTiming(360, { duration: 4000, easing: Easing.linear }),
      -1,
      false,
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1000, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [spin, pulse, reduceMotion]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${reverse ? -spin.value : spin.value}deg` }],
  }));
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const size = cell;
  const half = size / 2;
  const strokeW = Math.max(2, size * 0.08); // из ТЗ: толщина = cellSize * 0.08
  const outerR = size * 0.42;
  const middleR = size * 0.29;
  const innerR = size * 0.18;

  return (
    <Animated.View
      accessible
      accessibilityLabel="Портал"
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: pos.x * cell,
          top: pos.y * cell,
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        },
        pulseStyle,
      ]}
    >
      {/* Внешнее пунктирное кольцо — вращается целиком */}
      <Animated.View style={[{ position: 'absolute', width: size, height: size }, spinStyle]}>
        <Svg width={size} height={size}>
          <Circle
            cx={half}
            cy={half}
            r={outerR}
            stroke={APP_THEME.accentPurple}
            strokeWidth={strokeW}
            strokeDasharray={`${size * 0.16} ${size * 0.12}`}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Среднее кольцо + тёмный «зев» тоннеля */}
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={half}
          cy={half}
          r={middleR}
          stroke={APP_THEME.accentCyan}
          strokeWidth={strokeW}
          fill="none"
          opacity={0.9}
        />
        <Circle cx={half} cy={half} r={innerR} fill={APP_THEME.overlayDeep} />
      </Svg>

      {/* Спираль-«глубина» */}
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute' }}>
        <Path
          d="M12 12 a2 2 0 1 1 4 0 a4 4 0 1 1 -8 0 a6 6 0 1 1 12 0"
          stroke={APP_THEME.accentCyan}
          strokeWidth={1.2}
          strokeLinecap="round"
          fill="none"
          opacity={0.85}
        />
      </Svg>
    </Animated.View>
  );
}
