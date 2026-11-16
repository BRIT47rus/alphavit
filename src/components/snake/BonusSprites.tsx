import { useEffect } from 'react';
import { Text } from 'react-native';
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

/**
 * Волна v3 (D): предмет-собака 🐕 на поле — пульсирует, как бонусная звезда.
 * Съел — выбегает собака (DogSprite) и гонится за котом.
 */
export function DogItemSprite({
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
        withTiming(1.12, { duration: 480, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 480, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel="Собака"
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
      <Animated.Text style={[{ fontSize: cell * 0.62 }, style]}>🐕</Animated.Text>
    </Animated.View>
  );
}

/** Волна v3 (D): собака в погоне за котом — лёгкий боб; reduceMotion — статично */
export function DogSprite({
  pos,
  cell,
  reduceMotion,
}: {
  pos: Point;
  cell: number;
  reduceMotion: boolean;
}) {
  const bob = useSharedValue(0);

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
      <Animated.Text style={[{ fontSize: cell * 0.62 }, style]}>🐕</Animated.Text>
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

/**
 * Волна v3 (E): предмет-подруга 🐍 на поле — пульсирует; съел — выбегает
 * змейка-помощник (FriendSnakeSprite).
 */
export function FriendItemSprite({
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
        withTiming(1.12, { duration: 480, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 480, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel="Змейка-помощник"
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
      <Animated.Text style={[{ fontSize: cell * 0.62 }, style]}>🐍</Animated.Text>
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
