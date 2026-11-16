import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { Point } from '../../utils/snakeEngine';

/** 2.5: бонусная звезда ⭐ на поле — пульсирует, как целевая буква */
export function StarBonus({ pos, cell, reduceMotion }: { pos: Point; cell: number; reduceMotion: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 550, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 550, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.x * cell,
        top: pos.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text style={[{ fontSize: cell * 0.65 }, style]}>⭐</Animated.Text>
    </Animated.View>
  );
}

/**
 * Волна v2 (E): бомба 💣 на поле — пульсирует чуть тревожнее звезды.
 * При reduceMotion — статичный глиф.
 */
export function BombSprite({
  pos,
  cell,
  reduceMotion,
}: {
  pos: Point;
  cell: number;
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
        withTiming(1.14, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel="Бомба"
      style={{
        position: 'absolute',
        left: pos.x * cell,
        top: pos.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text style={[{ fontSize: cell * 0.62 }, style]}>💣</Animated.Text>
    </Animated.View>
  );
}

/** 3.3: магический кружок 🌈 — съел → сезонная тема на раунд; пульсирует */
export function MagicOrb({ pos, cell, reduceMotion }: { pos: Point; cell: number; reduceMotion: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 450, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 450, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.x * cell,
        top: pos.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text style={[{ fontSize: cell * 0.65 }, style]}>🌈</Animated.Text>
    </Animated.View>
  );
}
