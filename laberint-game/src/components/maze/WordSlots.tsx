import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

type Props = {
  /** Слово уровня (регистр отображения - верхний). */
  word: string;
  /** Собранные буквы: по индексу символа слова. */
  collected: boolean[];
  /** Размер слота (px). */
  slotSize?: number;
};

/**
 * Слоты слова («_ _ _ _ _» печатного листа): буква появляется в слоте
 * с pop-анимацией, когда котёнок её собирает. Пустой слот - тёплая
 * песочная рамка; собранный - буква синим для текста (accentBlueDark).
 */
export default function WordSlots({ word, collected, slotSize: sizeProp }: Props) {
  const r = useResponsive();
  const size = sizeProp ?? r.s(r.isSmall ? 24 : 30);

  return (
    <View
      style={styles.row}
      accessibilityLabel={`Слово из ${word.length} букв, собрано ${collected.filter(Boolean).length}`}
    >
      {word.split('').map((ch, i) => (
        <Slot key={i} char={ch.toUpperCase()} filled={collected[i] ?? false} size={size} />
      ))}
    </View>
  );
}

function Slot({ char, filled, size }: { char: string; filled: boolean; size: number }) {
  const pop = useRef(new Animated.Value(filled ? 1 : 0)).current;

  useEffect(() => {
    if (filled) {
      pop.setValue(0);
      Animated.spring(pop, {
        toValue: 1,
        speed: 26,
        bounciness: 9,
        useNativeDriver: true,
      }).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pop-анимация только в момент заполнения
  }, [filled]);

  return (
    <Animated.View
      style={[
        styles.slot,
        {
          width: size,
          height: size * 1.3,
          borderRadius: size * 0.22,
          backgroundColor: filled ? APP_THEME.surfaceLight : APP_THEME.surfaceMuted,
          transform: [{ scale: pop }],
        },
      ]}
    >
      {filled ? (
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.char, { fontSize: size * 0.8, color: APP_THEME.accentBlueDark }]}
        >
          {char}
        </Text>
      ) : (
        <Text style={[styles.dash, { fontSize: size * 0.55 }]}>_</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowSm,
  },
  char: {
    fontWeight: 'bold',
  },
  dash: {
    color: APP_THEME.textMuted,
    fontWeight: 'bold',
  },
});
