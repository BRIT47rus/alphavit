/**
 * Прогресс обводки «Нарисуй букву» в шапке: компактная капсула — полоска
 * заполнения и процент. Декор и индикатор, не кнопка: pointerEvents none,
 * a11y — progressbar с текущим значением. Заполнение плавное (250 мс);
 * «Уменьшить движение» — мгновенно.
 */
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

type Props = {
  /** Заполнено, 0…100 */
  percent: number;
  reduceMotion: boolean;
};

export default function ProgressPill({ percent, reduceMotion }: Props) {
  const r = useResponsive();
  const fill = useSharedValue(percent);

  useEffect(() => {
    fill.value = reduceMotion
      ? percent
      : withTiming(percent, { duration: 250, easing: Easing.out(Easing.cubic) });
  }, [percent, reduceMotion, fill]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value}%` }));

  // Поп при 100% (scale 1 → 1.1 → 1, 260 мс); «Уменьшить движение» — статично
  const pop = useSharedValue(1);
  useEffect(() => {
    if (percent < 100 || reduceMotion) {
      pop.value = 1;
      return;
    }
    pop.value = withSequence(
      withTiming(1.1, { duration: 130, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 130, easing: Easing.in(Easing.cubic) }),
    );
  }, [percent, reduceMotion, pop]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Заполнено ${percent} процентов`}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[
        styles.pill,
        {
          paddingHorizontal: r.s(10),
          paddingVertical: r.s(4),
          borderRadius: r.s(14),
        },
        popStyle,
      ]}
    >
      <View
        style={[
          styles.track,
          {
            width: r.s(r.isSmall ? 64 : 80),
            height: r.s(8),
            borderRadius: r.s(4),
          },
        ]}
      >
        <Animated.View style={[styles.fill, { borderRadius: r.s(4) }, fillStyle]} />
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.text,
          {
            fontSize: r.s(r.isSmall ? 14 : 16),
            marginLeft: r.s(6),
            minWidth: r.s(40),
          },
        ]}
      >
        {percent}%
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  track: {
    overflow: 'hidden',
    backgroundColor: APP_THEME.surfaceMuted,
  },
  fill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
  },
  text: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
});
