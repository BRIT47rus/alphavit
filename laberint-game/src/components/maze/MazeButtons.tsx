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
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.bigButton,
        tone === 'violet' ? { backgroundColor: APP_THEME.accentViolet } : null,
        { transform: [{ scale: pressed ? 0.95 : 1 }], opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <Text
        style={[styles.bigButtonText, tone === 'violet' ? { color: APP_THEME.surface } : null]}
      >
        {label}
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
      <Text style={styles.winSecondaryText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bigButton: {
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingMd,
    paddingHorizontal: SIZES.paddingXl,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  bigButtonText: {
    // Тёмные чернила на ярком зелёном (контраст 6.3:1); для фиолетового
    // тона белый задаётся инлайном в BigButton.
    color: APP_THEME.textOnColor,
    fontWeight: 'bold',
    fontSize: 18,
  },
  winSecondary: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    paddingVertical: SIZES.paddingMd,
    paddingHorizontal: SIZES.paddingLg,
    minHeight: 48,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winSecondaryText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
