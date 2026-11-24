import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

type Props = {
  letter: string;
};

/**
 * Целевая буква раунда — крупный бейдж на тёплой капсуле (волна 2026-11-17,
 * блок B): текст «Найди картинку на» удалён из визуала — ребёнок 2–3 лет
 * не читает, задание озвучивается голосом; осталась только буква-бейдж.
 * Текст задания живёт в семантике (accessibilityLabel) для скринридеров.
 * Озвучка «найти картинку» не играет (файла нет) — TTS-фолбэк не добавлять.
 */
export default function SpotTaskBar({ letter }: Props) {
  const r = useResponsive();
  const isPhoneLike = r.isSmall || r.isMobilePhone || r.width < 768;
  const fontSize = r.s(isPhoneLike ? 32 : 44);

  return (
    <View
      style={[styles.badge, { borderRadius: SIZES.radiusMd, paddingVertical: r.s(6), paddingHorizontal: r.s(18) }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Найди картинку на букву ${letter}`}
    >
      <Text style={[styles.letter, { fontSize, lineHeight: fontSize * 1.15 }]}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentYellow,
    ...SIZES.shadowSm,
  },
  letter: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
    textAlign: 'center',
    // Android-safe: без внутреннего шрифтового паддинга — буква не «съезжает»
    includeFontPadding: false,
  },
});
