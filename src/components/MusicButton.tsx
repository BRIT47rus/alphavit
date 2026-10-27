import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { playSfx } from '../utils/sounds';
import { useMusic } from '../contexts/MusicContext';

type Props = {
  /** Переопределить размер (в меню кнопки шапки 36–52 px). */
  size?: number;
};

/**
 * Кнопка «Музыка вкл/выкл» — правый край шапки каждого экрана.
 *
 * Это ОТДЕЛЬНАЯ настройка, не «Включить озвучку» (то — SFX и голос,
 * тумблер в родительской зоне). Состояние синхронно с тумблером через
 * MusicContext и переживает перезапуск (AsyncStorage).
 *
 * Выключенное состояние читается ребёнком без текста: эмодзи 🔇 и
 * полупрозрачность, без анимаций (просто swap — «Уменьшить движение»
 * не надо учитывать).
 */
export default function MusicButton({ size: sizeProp }: Props) {
  const { enabled, setEnabled } = useMusic();
  const r = useResponsive();
  const size = sizeProp ?? r.s(r.isSmall ? 44 : 48);

  const toggle = () => {
    playSfx('click');
    setEnabled(!enabled);
  };

  return (
    <TouchableOpacity
      onPress={toggle}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={enabled ? 'Выключить музыку' : 'Включить музыку'}
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: SIZES.radiusRound,
          opacity: enabled ? 1 : 0.5,
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.45 }}>{enabled ? '🎵' : '🔇'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    marginLeft: 6,
    ...SIZES.shadowSm,
  },
});
