import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';

// Общий чип счётчика шапки «эмодзи + число» (Волна 0, 2026-11-18):
// объединены копии components/mosaic/ScoreChip.tsx (с suffix «N/M») и
// components/buildSentence/ScoreChip.tsx (innerRef; её потребитель был удалён
// волной шапки 2026-11-16 — файл был сиротой). Поведение обоих сохранено:
// prop suffix опционален, innerRef опционален; accessible+role="text" —
// унификация a11y (buildSentence-версия так и работала).
type ScoreChipProps = {
  emoji: string;
  value: number;
  /** Необязательный знаменатель «N/M» (например «из 9»): без нового state */
  suffix?: number;
  minWidth: number;
  valueSize: number;
  label: string;
  /** Колбэк-ref на View (для measureInWindow при полёте звезды) */
  innerRef?: (el: View | null) => void;
};

function ScoreChip({ emoji, value, suffix, minWidth, valueSize, label, innerRef }: ScoreChipProps) {
  const shown = suffix !== undefined ? `${value}/${suffix}` : `${value}`;
  return (
    <View
      ref={innerRef}
      style={[styles.chip, { minWidth }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${value}${suffix !== undefined ? ` из ${suffix}` : ''}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{shown}</Text>
    </View>
  );
}

export default ScoreChip;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
    marginHorizontal: 2,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  chipEmoji: { fontSize: 14 },
  chipValue: {
    fontWeight: 'bold',
    fontSize: 16,
    color: APP_THEME.textPrimary,
  },
});
