/**
 * Слово с подсветкой «опасных» букв - общий визуал «Словарных слов»
 * (список, карточка-знакомство, фидбек, итоги). Цвета и вес шрифта
 * совпадают с прежним локальным вариантом экрана.
 */
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';

export default function WordWithTricky({
  word,
  tricky,
  fontSize,
}: {
  word: string;
  tricky: number[];
  fontSize: number;
}) {
  return (
    <Text style={[styles.word, { fontSize }]}>
      {Array.from(word).map((ch, i) => (
        <Text key={`${ch}-${i}`} style={tricky.includes(i) ? styles.tricky : undefined}>
          {ch}
        </Text>
      ))}
    </Text>
  );
}

const styles = StyleSheet.create({
  word: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
  },
  tricky: {
    color: APP_THEME.danger,
    fontWeight: 'bold',
    backgroundColor: APP_THEME.surfaceLight,
  },
});
