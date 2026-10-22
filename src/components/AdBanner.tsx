import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../utils/theme';

type Props = {
  height?: number;
};

/**
 * Заглушка баннера для веб-версии.
 *
 * Настоящий стики-баннер показывает сама платформа (Консоль → Реклама);
 * включать/выключать его из кода — через `showBannerAdv()` / `hideBannerAdv()`
 * из `utils/yandex.ts` (никогда не через `window.ysdk` — SDK его не выставляет).
 *
 * На телефоне/планшете баннер не показывается (см. study.tsx).
 */
export default function AdBanner({ height = 56 }: Props) {
  return (
    <View style={[styles.container, { height }]}>
      <View style={styles.inner}>
        <Text style={styles.emoji}>📢</Text>
        <Text style={styles.text}>Здесь будет реклама · Yandex Games</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  emoji: {
    fontSize: 18,
    marginRight: 8,
  },
  text: {
    fontSize: 12,
    color: APP_THEME.textSecondary,
    fontWeight: '500',
  },
});
