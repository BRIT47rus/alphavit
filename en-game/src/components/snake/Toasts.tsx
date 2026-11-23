import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  Easing,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { GAME_TOAST_MS, STREAK_TOAST_MS } from '../../data/snakeMechanics';

/**
 * 2.1: всплывающий тост серии 🔥 («×3») — появляется на порогах 3/5/10,
 * держится STREAK_TOAST_MS и растворяется. При reduceMotion — статично.
 */
export function StreakToast({ streak, reduceMotion }: { streak: number; reduceMotion: boolean }) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.6);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      scale.value = 1;
      return;
    }
    opacity.value = withSequence(
      withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) }),
      withDelay(STREAK_TOAST_MS - 200, withTiming(0, { duration: 350 })),
    );
    scale.value = withSpring(1, { damping: 10, stiffness: 160 });
  }, [opacity, scale, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: 8,
          paddingHorizontal: SIZES.paddingMd,
          paddingVertical: SIZES.paddingSm,
          borderRadius: SIZES.radiusXl,
          backgroundColor: APP_THEME.overlayDeep,
          zIndex: 90,
        },
        style,
      ]}
      accessibilityLabel={`Серия ${streak} букв подряд`}
    >
      <Text style={{ fontSize: 22, fontWeight: 'bold', color: APP_THEME.surface }}>
        🔥 ×{streak}
      </Text>
    </Animated.View>
  );
}

/**
 * 4.4/4.5: тост наград (ежедневная ⭐ / новый бейдж) — по центру сверху,
 * держится GAME_TOAST_MS. При reduceMotion — статично.
 */
export function BoardToast({
  text,
  reduceMotion,
}: {
  text: string;
  reduceMotion: boolean;
}) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.7);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      scale.value = 1;
      return;
    }
    opacity.value = withSequence(
      withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }),
      withDelay(GAME_TOAST_MS - 260, withTiming(0, { duration: 380 })),
    );
    scale.value = withSpring(1, { damping: 9, stiffness: 150 });
  }, [opacity, scale, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: 56,
          paddingHorizontal: SIZES.paddingLg,
          paddingVertical: SIZES.paddingMd,
          borderRadius: SIZES.radiusXl,
          backgroundColor: APP_THEME.overlayDeep,
          ...SIZES.shadowLg,
          zIndex: 95,
        },
        style,
      ]}
      accessibilityLabel={text}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: APP_THEME.surface,
          textAlign: 'center',
        }}
      >
        {text}
      </Text>
    </Animated.View>
  );
}
