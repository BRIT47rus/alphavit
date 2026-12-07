import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { CARD_STYLES, SIZES } from '../../utils/sharedStyles';
import { BigButton, SecondaryButton } from './MazeButtons';
import HowToPlay from './HowToPlay';

// ─────────────────────────────────────────────────────────
// Пауза для родителя - одна на оба режима: кадры стоят, прогресс
// не теряется. Памятка «Как играть», «Заново» и выход в меню.
// ─────────────────────────────────────────────────────────

export default function PauseOverlay({
  mode,
  dog,
  magnet = true,
  hints = true,
  sniff = true,
  onResume,
  onRestart,
  onMenu,
}: {
  mode: 'maze' | 'run';
  /** На поле есть пёсик - памятка получает строки про него. */
  dog: boolean;
  /** Памятка обещает только включённые настройки (магнит/путь/нюх). */
  magnet?: boolean;
  hints?: boolean;
  sniff?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}) {
  return (
    <View style={styles.overlayBox}>
      <View style={[CARD_STYLES.base, styles.overlayCard]}>
        <Text style={styles.emoji}>⏸</Text>
        <Text style={styles.title}>Пауза</Text>
        <Text style={styles.hint}>Котик отдыхает. Продолжим?</Text>
        <BigButton label="▶ Продолжить" a11y="Продолжить игру" onPress={onResume} />
        <HowToPlay mode={mode} dog={dog} magnet={magnet} hints={hints} sniff={sniff} />
        <View style={styles.secondaryRow}>
          <SecondaryButton label="🔁 Заново" a11y="Начать заново" onPress={onRestart} />
          <SecondaryButton label="🏠 В меню" a11y="Вернуться в меню" onPress={onMenu} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.overlaySoft,
    padding: SIZES.paddingMd,
  },
  overlayCard: {
    alignItems: 'center',
    maxWidth: 340,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingXl,
  },
  emoji: {
    fontSize: 44,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingSm,
  },
  hint: {
    fontSize: 14,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginVertical: SIZES.paddingSm,
  },
  secondaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
});
