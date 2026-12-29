import PlayIcon, { type PlayGlyph } from './PlayIcon';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// ─────────────────────────────────────────────────────────
// Кнопки оверлеев игрового поля: большая «действие» («Погнали!»,
// «Дальше: Б») и вторичные карточки победы («Ещё раз», «Все буквы»).
// Вынесены из maze.tsx - тот слишком велик, чтобы держать ещё и кнопки.
// ─────────────────────────────────────────────────────────

/** Большая кнопка оверлея: зелёная по умолчанию, фиолетовая - по тону. */
function buttonTitle(label: string) {
  const icons: Record<string, PlayGlyph> = {
    '▶': 'play', '↻': 'repeat', '🔁': 'repeat', '🏠': 'home', '🔤': 'book',
  };
  const first = label.split(' ')[0]!;
  const icon = icons[first];
  return { icon, text: icon ? label.slice(first.length + 1) : label };
}

export function BigButton({
  label,
  a11y,
  onPress,
  tone = 'green',
}: {
  label: string;
  a11y: string;
  onPress: () => void;
  tone?: 'green' | 'violet';
}) {
  const title = buttonTitle(label);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.bigButton,
        tone === 'violet' ? { backgroundColor: APP_THEME.accentViolet, borderBottomColor: APP_THEME.textOnColor } : null,
        { transform: [{ scale: pressed ? 0.95 : 1 }], opacity: pressed ? 0.9 : 1 },
      ]}
    >
      {!!title.icon && <PlayIcon kind={title.icon} size={21} />}
      <Text
        style={[styles.bigButtonText, tone === 'violet' ? { color: APP_THEME.surface } : null]}
      >
        {title.text}
      </Text>
    </Pressable>
  );
}

/** Вторичная кнопка карточки победы: светлая, без акцентной заливки. */
export function SecondaryButton({
  label,
  a11y,
  onPress,
}: {
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  const title = buttonTitle(label);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.winSecondary,
        { transform: [{ scale: pressed ? 0.95 : 1 }], opacity: pressed ? 0.9 : 1 },
      ]}
    >
      {!!title.icon && <PlayIcon kind={title.icon} size={19} />}
      <Text style={styles.winSecondaryText}>{title.text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bigButton: {
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    borderBottomWidth: 4,
    borderBottomColor: APP_THEME.mazeWallStops[3],
    minHeight: 48,
    flexDirection: 'row', gap: 5,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  bigButtonText: {
    flexShrink: 1,
    // Тёмные чернила на ярком зелёном (контраст 6.3:1); для фиолетового
    // тона белый задаётся инлайном в BigButton.
    color: APP_THEME.textOnColor,
    fontWeight: 'bold',
    fontSize: 18,
    textAlign: 'center',
  },
  winSecondary: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingSm,
    minHeight: 48,
    flexDirection: 'row', gap: 5,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: APP_THEME.borderWarm,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winSecondaryText: {
    flexShrink: 1,
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
});
