import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../utils/theme';

type Props = {
  height?: number;
};

/**
 * Заглушка баннера для веб-версии.
 *
 * Позже здесь будет вызов Yandex Games SDK:
 *   window.ysdk.adv.showBannerAdv();
 *
 * На телефоне/планшете баннер не показывается (см. index.tsx).
 */
export default function AdBanner({ height = 100 }: Props) {
  return (
    <View style={[styles.container, { height }]}>
      <View style={styles.inner}>
        <Text style={styles.emoji}>📢</Text>
        <View style={styles.textWrap}>
          <Text style={styles.title}>Здесь будет реклама</Text>
          <Text style={styles.subtitle}>Yandex Games Banner · не влияет на игру</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emoji: {
    fontSize: 32,
    marginRight: 14,
  },
  textWrap: {
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 15,
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
  },
  subtitle: {
    fontSize: 12,
    color: APP_THEME.textMuted,
    marginTop: 2,
  },
});
