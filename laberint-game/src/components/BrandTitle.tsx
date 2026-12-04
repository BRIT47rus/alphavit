import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../utils/theme';
import { textShadowStyle } from '../utils/sharedStyles';

// ─────────────────────────────────────────────────────────
// Заголовок игры в фирменной манере меню Буквоша: каждая буква своим
// акцентом темы + тёмная тень для читаемости на светлом градиенте
// (тот же приём, что у заголовка «БУКВОША» в корневом меню).
// ─────────────────────────────────────────────────────────

const TITLE_LETTERS: { letter: string; color: string }[] = [
  { letter: 'Л', color: APP_THEME.accentBlue },
  { letter: 'А', color: APP_THEME.accentGreen },
  { letter: 'Б', color: APP_THEME.accentOrange },
  { letter: 'И', color: APP_THEME.accentViolet },
  { letter: 'Р', color: APP_THEME.accentRose },
  { letter: 'И', color: APP_THEME.accentPink },
  { letter: 'Н', color: APP_THEME.accentCyan },
  { letter: 'Т', color: APP_THEME.accentPeriwinkle },
  { letter: 'Ы', color: APP_THEME.accentGold },
];

export default function BrandTitle({
  size = 28,
  showSlogan = true,
}: {
  /** Кегль заголовка (px). */
  size?: number;
  /** Показывать слоган «проведи котёнка к звезде». */
  showSlogan?: boolean;
}) {
  return (
    <View style={styles.block}>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel="Лабиринты"
        style={styles.row}
      >
        {TITLE_LETTERS.map(({ letter, color }, i) => (
          <Text
            key={`${letter}-${i}`}
            style={[
              styles.letter,
              { fontSize: size, color },
              textShadowStyle(0, 2, 4, APP_THEME.overlaySoft),
            ]}
          >
            {letter}
          </Text>
        ))}
      </View>
      {showSlogan && (
        <Text style={[styles.slogan, { fontSize: Math.max(11, Math.round(size * 0.42)) }]}>
          проведи котёнка к звезде
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    alignItems: 'flex-start',
  },
  row: {
    flexDirection: 'row',
  },
  letter: {
    fontWeight: 'bold',
  },
  slogan: {
    color: APP_THEME.sloganWarm,
    fontWeight: 'bold',
    marginTop: 1,
  },
});
