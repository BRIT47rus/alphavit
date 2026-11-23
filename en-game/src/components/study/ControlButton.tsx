import React, { useCallback } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { styles } from './studyStyles';

/** Параметры пружинки нажатия — как у GameButton в меню (волна 2026-11-16). */
const PRESS_SPRING = { damping: 14, stiffness: 320 };

type Props = {
  emoji: string;
  /** Подпись рядом с иконкой; в режиме icon-only не показывается. */
  label?: string;
  /** Компактный режим планшета/телефона (< 1024 px) — паддинги меньше. */
  compact?: boolean;
  /** Телефонная компактная шапка: только иконка 44×44 (a11y-подпись остаётся). */
  iconOnly?: boolean;
  accent: 'repeat' | 'rhyme';
  disabled?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
};

/**
 * Кнопка «Повторить»/«Стих» экрана «Азбука»: пружинка нажатия (Reanimated,
 * damping 14 / stiffness 320), disabled — opacity 0.5. Фокус с клавиатуры на
 * web подсвечивает глобальное правило `:focus-visible` из `+html.tsx`
 * (обводка accentBlue) — отдельная логика тут не нужна.
 */
export default function ControlButton({
  emoji,
  label,
  compact = false,
  iconOnly = false,
  accent,
  disabled = false,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: Props) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const pressIn = useCallback(() => {
    scale.value = withSpring(0.94, PRESS_SPRING);
  }, [scale]);
  const pressOut = useCallback(() => {
    scale.value = withSpring(1, PRESS_SPRING);
  }, [scale]);

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled}
        style={[
          styles.controlButton,
          compact && styles.controlButtonCompact,
          iconOnly && styles.controlButtonIcon,
          accent === 'repeat' ? styles.repeatButton : styles.rhymeButton,
          disabled && styles.controlButtonDisabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        // P2-4 (2026-11-12): VoiceOver поясняет, почему кнопка неактивна
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
      >
        <Text
          style={[
            styles.controlButtonEmoji,
            compact && styles.controlButtonEmojiCompact,
            iconOnly && styles.controlButtonEmojiIcon,
          ]}
        >
          {emoji}
        </Text>
        {!iconOnly && label ? (
          <Text
            numberOfLines={1}
            style={[
              styles.controlButtonText,
              compact && styles.controlButtonTextCompact,
              // Подпись не переносится в 2 строки в сжатой шапке: она ужмётся,
              // но не сломает один ряд (минимум кнопки — 44 px соблюдён).
              styles.controlButtonTextNoWrap,
            ]}
          >
            {label}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
