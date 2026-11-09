import { Text, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// ─── Чип счётчика «эмодзи + число» (как в build-word) ─────
type ScoreChipProps = {
  emoji: string;
  value: number;
  /** Необязательный хвост «/N» внутри чипа (например «из 9»): без нового state */
  suffix?: number;
  minWidth: number;
  valueSize: number;
  label: string;
};

function ScoreChip({ emoji, value, suffix, minWidth, valueSize, label }: ScoreChipProps) {
  const shown = suffix !== undefined ? `${value}/${suffix}` : `${value}`;
  return (
    <View
      style={[styles.chip, { minWidth }]}
      accessibilityLabel={`${label}: ${value}${suffix !== undefined ? ` из ${suffix}` : ''}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{shown}</Text>
    </View>
  );
}

export default ScoreChip;

// Стили `chip` и `chipValue` — ЛОКАЛЬНЫЕ КОПИИ стилей экрана mosaic.tsx:
// они общие (чип «Уровень N×N» в шапке экрана рисуется в mosaic.tsx
// собственными стилями), поэтому оригиналы остаются в StyleSheet экрана.
// Меняя их здесь, не забудь синхронно поменять в mosaic.tsx (иначе чипы разъедутся).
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
