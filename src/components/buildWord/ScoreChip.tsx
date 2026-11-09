// Чип счётчика «эмодзи + число» — субкомпонент экрана «Собери слово».
// Разнесено из src/app/build-word.tsx, поведение не изменено.
import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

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

type ScoreChipProps = {
  emoji: string;
  value: number;
  minWidth: number;
  valueSize: number;
  label: string;
  /** Для measureInWindow — цель полёта звезды (нужен только у чипа ⭐) */
  innerRef?: (el: View | null) => void;
};

function ScoreChip({ emoji, value, minWidth, valueSize, label, innerRef }: ScoreChipProps) {
  return (
    <View
      ref={innerRef}
      style={[styles.chip, { minWidth }]}
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{value}</Text>
    </View>
  );
}

export default ScoreChip;
