/**
 * Двухстрочная подпись «EN слово / RU перевод» с тёмной обводкой букв
 * (EN-режим, порт из en-game 2026-11-24): строчка - два слоя, тёмный
 * «обводочный» снизу (текст + собственная тень) и мягкий цветной сверху.
 * Работает одинаково на web и native (у нативного Text одна тень - поэтому
 * двухслойность, а не массив textShadow).
 *
 * Читают: SpotObject (подпись карточки spot-it в EN-режиме) и
 * TransformationOverlay (подпись «ожившей» карточки draw-letter).
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { textShadowStyle } from '../../utils/sharedStyles';

export function CaptionLine({
  text,
  fontSize,
  fontWeight,
  align = 'left',
}: {
  text: string;
  fontSize: number;
  fontWeight: 'bold' | '600';
  align?: 'left' | 'center';
}) {
  const common = { fontSize, lineHeight: Math.round(fontSize * 1.15), fontWeight };
  const textAlignStyle = align === 'center' ? styles.center : styles.left;
  return (
    <View style={styles.line}>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.outline, common, textAlignStyle]}>
        {text}
      </Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.fill, common, textAlignStyle]}>
        {text}
      </Text>
    </View>
  );
}

/**
 * Подпись целиком: EN слово (крупнее), ниже - русский перевод (мельче).
 * Нет перевода - только EN строка.
 */
export default function TwoLineCaption({
  en,
  ru,
  enSize,
  ruSize,
  align = 'left',
}: {
  en: string;
  ru: string;
  enSize: number;
  ruSize: number;
  align?: 'left' | 'center';
}) {
  return (
    <View style={styles.box}>
      <CaptionLine text={en} fontSize={enSize} fontWeight="bold" align={align} />
      {ru ? <CaptionLine text={ru} fontSize={ruSize} fontWeight="600" align={align} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'stretch',
  },
  line: {
    alignSelf: 'stretch',
  },
  left: {
    textAlign: 'left',
  },
  center: {
    textAlign: 'center',
  },
  outline: {
    color: APP_THEME.spotCaptionOutline,
    // Обводка через тень: радиус 4 - заметный тёмный кант вокруг букв
    ...textShadowStyle(0, 0, 4, APP_THEME.spotCaptionShadow),
  },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    color: APP_THEME.spotCaptionText,
  },
});
