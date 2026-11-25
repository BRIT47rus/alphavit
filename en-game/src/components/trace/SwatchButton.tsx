/**
 * Кружок цвета в палитре рисовалки trace-letter: активный - крупнее,
 * с белой обводкой. Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useEffect } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// Стиль, который кружок использовал из StyleSheet экрана (те же значения)
const styles = StyleSheet.create({
  swatch: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
});

// ─── Кружок цвета в палитре: активный - крупнее, с белой обводкой ──
export default function SwatchButton({ color, label, size, active, disabled, onPress }: {
  color: string;
  label: string;
  size: number;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const activeScale = useSharedValue(active ? 1.15 : 1);
  useEffect(() => {
    activeScale.value = withSpring(active ? 1.15 : 1, { damping: 10 });
  }, [active, activeScale]);

  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: activeScale.value }] }));

  return (
    <Animated.View
      style={[
        scaleStyle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          // Активный - белая обводка + тень: видно на любой подложке
          borderWidth: 3,
          borderColor: active ? APP_THEME.surface : 'transparent',
          ...(active ? SIZES.shadowMd : {}),
        },
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`Цвет: ${label}`}
        accessibilityState={{ selected: active, disabled }}
        hitSlop={4}
        style={[
          styles.swatch,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            // Белому кружку нужна рамка - иначе сливается с карточкой
            borderColor: color === APP_THEME.surface ? APP_THEME.hairline : 'transparent',
          },
        ]}
      />
    </Animated.View>
  );
}
