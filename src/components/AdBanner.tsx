import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_THEME } from '../utils/theme';
import { setBannerVisible } from '../utils/yandex';

type Props = {
  height?: number;
};

/**
 * Полоса под стики-баннер платформы (Яндекс Игры).
 *
 * Сам баннер рисует платформа поверх игры, поэтому из кода — только
 * включить/выключить и оставить пустое место, чтобы он не накрывал кнопки.
 * Высота учитывает нижний safe-area inset: на телефоне в браузере полоса
 * не должна залезать под системную панель.
 *
 * Вне веба компонент не рендерится (на native рекламы пока нет).
 */
export default function AdBanner({ height = 56 }: Props) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    void setBannerVisible(true);
    return () => {
      void setBannerVisible(false);
    };
  }, []);

  if (Platform.OS !== 'web') return null;
  return <View style={[styles.container, { height: height + insets.bottom }]} />;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: APP_THEME.hairline,
  },
});
