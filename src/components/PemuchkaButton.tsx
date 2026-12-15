import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { pemuchkaFor } from '../data/pemuchka';
import { playPemuchkaSound, stopSentenceSound } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

type Props = {
  /** Слово картинки (как в LETTER_VARIANTS). Нет факта - кнопки нет. */
  word: string;
  /** Цвет обводки - цвет буквы экрана. */
  accent: string;
};

/**
 * Кнопка «?» «Почемучки» - в левом нижнем углу карточки с картинкой слова.
 * Ставится ПОВЕРХ карточки, вне её области тапа, чтобы не листать картинки.
 * Озвучка - записанный факт (data/pemuchka.ts), без TTS.
 */
export default function PemuchkaButton({ word, accent }: Props) {
  const fact = pemuchkaFor(word);

  useEffect(() => () => stopSentenceSound(), [word]);

  if (!fact) return null;

  return (
    <Pressable
      onPress={() => void playPemuchkaSound(word)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Почемучка: ${fact.question}`}
      style={[styles.button, { borderColor: accent }, SIZES.shadowSm]}
    >
      <Text style={styles.text}>?</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    zIndex: 3,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    backgroundColor: APP_THEME.surface,
  },
  text: {
    fontSize: 20,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
  },
});
