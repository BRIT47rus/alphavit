/**
 * Кнопка с состояниями (общая: trace-letter, build-word, index — волна 2026-11-16,
 * перенесена в components/common в Волне 0 2026-11-18):
 * - pressed — пружинка сжатия 0.96 (damping 14 / stiffness 320, как у GameButton
 *   меню); «Уменьшить движение» — без анимации;
 * - disabled — opacity 0.5 (передаётся в style вызывающей стороной);
 * - фокус клавиатурой — обводка accentBlue (web, паттерн SnakeHeaderButtons).
 * Обёртка над TouchableOpacity: layout-стили (width/flex) остаются в `style`,
 * transform-анимация добавляется поверх.
 */
import React, { useCallback, useState } from 'react';
import {
  Platform,
  TouchableOpacity,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';

const SpringTouchable = Reanimated.createAnimatedComponent(TouchableOpacity);

// Обводка фокуса — только web (нативные платформы дают фокус по-своему)
const FOCUS_RING = Platform.select({
  web: {
    outlineWidth: 2,
    outlineColor: APP_THEME.accentBlue,
    outlineStyle: 'solid',
    outlineOffset: 2,
  },
}) as unknown as StyleProp<ViewStyle>;

type Props = {
  onPress: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  disabled?: boolean;
  reduceMotion: boolean;
  hitSlop?: number | { top?: number; bottom?: number; left?: number; right?: number };
  accessibilityLabel: string;
  accessibilityHint?: string;
  accessibilityState?: {
    disabled?: boolean;
    selected?: boolean;
    checked?: boolean;
    busy?: boolean;
    expanded?: boolean;
  };
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

export default function PressButton({
  onPress,
  onPressIn,
  onPressOut,
  disabled = false,
  reduceMotion,
  hitSlop,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  style,
  children,
}: Props) {
  const scale = useSharedValue(1);
  const [focused, setFocused] = useState(false);

  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = useCallback(
    (_e: GestureResponderEvent) => {
      if (!reduceMotion) scale.value = withSpring(0.96, { damping: 14, stiffness: 320 });
      onPressIn?.();
    },
    [reduceMotion, scale, onPressIn],
  );
  const handlePressOut = useCallback(
    (_e: GestureResponderEvent) => {
      if (!reduceMotion) scale.value = withSpring(1, { damping: 14, stiffness: 320 });
      onPressOut?.();
    },
    [reduceMotion, scale, onPressOut],
  );

  return (
    <SpringTouchable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      style={[style, pressStyle, focused && !disabled ? FOCUS_RING : null]}
    >
      {children}
    </SpringTouchable>
  );
}
