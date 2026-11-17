import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { Point } from '../../utils/snakeEngine';
import { useCenteredStyle } from './chaserStyle';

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

/** Волна v3 (D): собака в погоне за котом — лёгкий боб; reduceMotion — статично */
export function DogSprite({
  x,
  y,
  cell,
  reduceMotion,
}: {
  /** Центр собаки в пикселях холста (плавно, см. chaserStyle) */
  x: SharedValue<number>;
  y: SharedValue<number>;
  cell: number;
  reduceMotion: boolean;
}) {
  const bob = useSharedValue(0);
  const placed = useCenteredStyle(x, y, cell);

  useEffect(() => {
    if (reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.06, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        withTiming(-cell * 0.04, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, cell, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel="Собака гонится за котом"
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: cell,
          height: cell,
          alignItems: 'center',
          justifyContent: 'center',
        },
        placed,
      ]}
    >
      <Animated.Text style={[{ fontSize: cell * 0.62 }, style]}>🐕</Animated.Text>
    </Animated.View>
  );
}

/**
 * Волна v3 (D/E): fade-out 300 мс при поимке кота/доставке буквы/таймауте
 * подруги. reduceMotion — статичный глиф (родитель снимает через 300 мс).
 */
export function SpriteOutro({
  pos,
  cell,
  emojis,
  reduceMotion,
}: {
  pos: Point;
  cell: number;
  emojis: string[];
  reduceMotion: boolean;
}) {
  const fade = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      fade.value = 0.9;
      return;
    }
    fade.value = withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) });
  }, [fade, reduceMotion]);

  const style = useAnimatedStyle(() => ({ opacity: fade.value }));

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
      <Animated.View style={style}>
        <Text style={{ fontSize: cell * 0.55 }}>{emojis.join('')}</Text>
      </Animated.View>
    </Animated.View>
  );
}
