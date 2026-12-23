/**
 * Вкладка панели инструментов рисовалки trace-letter («Цвета и кисти» /
 * «Формочки» / «Эмодзи-наклейки») - плавная смена цвета фона и иконки.
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useEffect } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { useThemePalette } from '../../utils/themeMode';
import { SIZES } from '../../utils/sharedStyles';

// Стили, которые таб использовал из StyleSheet экрана (те же токены)
const styles = StyleSheet.create({
  toolBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  tabBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: 'transparent',
  },
});

// ─── Вкладка панели инструментов - плавная смена цвета ───
export default function TabButton({ icon, label, height, iconSize, active, disabled, onPress }: {
  icon: string;
  label: string;
  height: number;
  iconSize: number;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  // Сырые hex-цвета текущей темы: interpolateColor не умеет CSS-переменные.
  const palette = useThemePalette();
  const progress = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(active ? 1 : 0, { duration: 200 });
  }, [active, progress]);

  const boxStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [palette.surface, palette.accentBlue]),
  }));
  const iconStyle = useAnimatedStyle(() => ({
    // Активный таб - синий фон: белая иконка даёт 2.95:1, тёмная - 4.29:1.
    color: interpolateColor(progress.value, [0, 1], [palette.textSecondary, palette.textDark]),
  }));

  return (
    <Animated.View
      style={[styles.toolBtn, styles.tabBtn, { height }, boxStyle, { opacity: disabled ? 0.6 : 1 }]}
    >
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active, disabled }}
        hitSlop={4}
        style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' }}
      >
        <Animated.Text style={[{ fontSize: iconSize }, iconStyle]}>{icon}</Animated.Text>
      </TouchableOpacity>
    </Animated.View>
  );
}
