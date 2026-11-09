// Чип счётчика шапки «Собери предложение». Разнесено из
// src/app/build-sentence.tsx (2026-11-09), поведение не изменено.
// Зависит только от пропсов (значение/подпись считает экран).
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';

type ScoreChipProps = {
  emoji: string;
  value: number;
  minWidth: number;
  valueSize: number;
  label: string;
  innerRef?: (el: View | null) => void;
};

function ScoreChip({ emoji, value, minWidth, valueSize, label, innerRef }: ScoreChipProps) {
  return (
    <View
      ref={innerRef}
      style={[styles.chip, { minWidth }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{value}</Text>
    </View>
  );
}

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

export default ScoreChip;
