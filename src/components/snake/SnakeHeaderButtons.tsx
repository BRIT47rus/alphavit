import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { SNAKE_STYLES as styles } from './snakeStyles';

/**
 * Кнопки шапки змейки: «Заново» и «Пропустить».
 * Верхним центрированным рядом, с пружинкой нажатия и состояниями disabled/focus.
 * На узких экранах — компактный вид (только иконка + a11y-метка).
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
  const r = useResponsive();
  const compact = r.isSmall;

  return (
    <>
      <HeaderButton
        icon="🔄"
        label="Заново"
        shortLabel="Заново"
        onPress={onShuffle}
        disabled={disabled}
        compact={compact}
      />
      <HeaderButton
        icon="⏭️"
        label="Пропустить"
        shortLabel="Пропустить"
        onPress={onSkip}
        disabled={disabled}
        compact={compact}
      />
    </>
  );
}

function HeaderButton({
  icon,
  label,
  shortLabel,
  onPress,
  disabled,
  compact,
}: {
  icon: string;
  label: string;
  shortLabel: string;
  onPress: () => void;
  disabled: boolean;
  compact: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      style={({ pressed }) => [
        styles.headerButton,
        compact && styles.headerButtonCompact,
        pressed && styles.headerButtonPressed,
        disabled && styles.headerButtonDisabled,
        focused && styles.headerButtonFocus,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={compact ? undefined : shortLabel}
      accessibilityState={{ disabled }}
    >
      <Text
        style={[
          styles.headerButtonIcon,
          compact && { fontSize: 20 },
        ]}
      >
        {icon}
      </Text>
      {!compact && (
        <Text
          style={[
            styles.headerButtonText,
            compact && styles.headerButtonTextCompact,
          ]}
        >
          {shortLabel}
        </Text>
      )}
    </Pressable>
  );
}
