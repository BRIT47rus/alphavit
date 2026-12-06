import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

// ─────────────────────────────────────────────────────────
// Общая шапка обоих режимов: назад · «кто я» · сердечки · пауза ·
// музыка · добавка. Раньше экраны расходились порядком и размером
// кнопки паузы (36 px в лабиринте против 48 в забеге) - теперь один
// компонент, одна сетка и один тап-размер (44+).
// ─────────────────────────────────────────────────────────

export default function MazeHud({
  identity,
  hearts,
  badges = [],
  paused,
  onPause,
  extra,
  height,
}: {
  /** Кто я в этом режиме: буква уровня (лабиринт) или чип «Слоги n/m» (забег). */
  identity: React.ReactNode;
  /** Сколько сердечек осталось (из 3). */
  hearts: number;
  /** Активные бонусы: 🫧 щит, 🐟 рывок, ❄️ заморозка, ⏳ замедление. */
  badges?: readonly string[];
  paused: boolean;
  onPause: () => void;
  /** Добавка справа: слоты слова в классическом режиме. */
  extra?: React.ReactNode;
  /** Высота шапки (у экранов свои замеры). */
  height: number;
}) {
  const r = useResponsive();
  return (
    <View style={[styles.topBar, { height, paddingHorizontal: SIZES.paddingSm }]}>
      <BackButton size={r.s(r.isSmall ? 40 : 46)} />
      {identity}
      <View style={styles.hearts} accessibilityLabel={`Жизни: ${hearts} из 3`}>
        {[0, 1, 2].map((i) => (
          <Text key={i} style={styles.heart}>
            {i < hearts ? '❤️' : '🤍'}
          </Text>
        ))}
        {badges.map((b, i) => (
          <Text key={`${b}-${i}`} style={styles.badge}>
            {b}
          </Text>
        ))}
      </View>
      <Pressable
        onPress={onPause}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={paused ? 'Продолжить' : 'Пауза'}
        style={({ pressed }) => [styles.pauseBtn, pressed && styles.pauseBtnPressed]}
      >
        <Text style={styles.pauseText}>{paused ? '▶' : '⏸'}</Text>
      </Pressable>
      <MusicButton size={r.s(r.isSmall ? 38 : 42)} />
      {extra}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  hearts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 2,
    marginRight: 2,
    flexShrink: 0,
  },
  heart: {
    fontSize: 16,
  },
  badge: {
    fontSize: 15,
    marginLeft: 1,
  },
  pauseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    flexShrink: 0,
  },
  pauseBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.9,
  },
  pauseText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 16,
  },
});
