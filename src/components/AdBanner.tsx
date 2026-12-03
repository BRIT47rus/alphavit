import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_THEME } from '../utils/theme';
import { setBannerVisible } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import { IS_VK_BUILD } from '../config/platform';

type Props = {
  height?: number;
};

/**
 * Полоса под стики-баннер платформы (Яндекс Игры).
 *
 * Сам баннер рисует платформа поверх игры, поэтому из кода - только
 * включить/выключить и оставить пустое место, чтобы он не накрывал кнопки.
 * Высота учитывает нижний safe-area inset: на телефоне в браузере полоса
 * не должна залезать под системную панель.
 *
 * Вне веба компонент не рендерится (на native рекламы пока нет).
 * При активной подписке «Буквоша+» - тоже (баннер выключается, место не резервируется).
 */
export default function AdBanner({ height = 56 }: Props) {
  const insets = useSafeAreaInsets();
  const subscriptionActive = useSubscriptionActive();
  const show = Platform.OS === 'web' && !subscriptionActive && !IS_VK_BUILD;

  useEffect(() => {
    if (!show) return;
    void setBannerVisible(true);
    return () => {
      void setBannerVisible(false);
    };
  }, [show]);

  if (!show) return null;
  return <View style={[styles.container, { height: height + insets.bottom }]} />;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: APP_THEME.hairline,
  },
});
