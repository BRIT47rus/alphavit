import { useCallback } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { SNAKE_STYLES as styles } from './snakeStyles';

/** Пружинка нажатия — как у кнопок «Азбуки» (волна 2026-11-16). */
const PRESS_SPRING = { damping: 14, stiffness: 320 };

/**
 * Кнопки шапки змейки: «Заново» и «Пропустить».
 * Волна v2 (2026-11-16): только иконки 44×44 — подписи переехали в
 * accessibilityLabel. Пружинка нажатия (Reanimated), disabled — opacity 0.5.
 * Фокус с клавиатуры на web подсвечивает глобальное правило `:focus-visible`
 * из `+html.tsx` (обводка accentBlue) — отдельный стиль фокуса не нужен.
 */
export default function SnakeHeaderButtons({
  onShuffle,
  onSkip,
  disabled,
}: {
  onShuffle: () => void;
  onSkip: () => void;
  disabled: boolean;
}) {
  return (
    <>
      <HeaderButton icon="🔄" label="Начать заново" onPress={onShuffle} disabled={disabled} />
      <HeaderButton icon="⏭️" label="Пропустить" onPress={onSkip} disabled={disabled} />
    </>
  );
}

function HeaderButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);

  const pressIn = useCallback(() => {
    if (!reduceMotion) scale.value = withSpring(0.9, PRESS_SPRING);
  }, [reduceMotion, scale]);
  const pressOut = useCallback(() => {
    if (!reduceMotion) scale.value = withSpring(1, PRESS_SPRING);
  }, [reduceMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={disabled}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={({ pressed }) => [
        styles.headerButton,
        r.isSmall && styles.headerButtonCompact,
        pressed && styles.headerButtonPressed,
        disabled && styles.headerButtonDisabled,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Animated.Text style={[styles.headerButtonIcon, animatedStyle]}>{icon}</Animated.Text>
    </Pressable>
  );
}
