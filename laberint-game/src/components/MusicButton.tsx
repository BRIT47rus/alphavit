import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { playSfx } from '../utils/sounds';
import { useMusic } from '../contexts/MusicContext';
import { useReduceMotion } from '../utils/motion';

type Props = {
  /** Переопределить размер (в шапке 44–48 px). */
  size?: number;
};

const MIN_TAP = 44;

/**
 * Кнопка «Музыка вкл/выкл» - правый край шапки. Настройка отдельная от
 * эффектов и переживает перезапуск (AsyncStorage, см. musicPlayer).
 */
export default function MusicButton({ size: sizeProp }: Props) {
  const { enabled, setEnabled } = useMusic();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const size = sizeProp ?? r.s(r.isSmall ? 44 : 48);
  // Визуал меньше 44 - тап-зону добираем hitSlop, чтобы не уменьшать касание
  const slop = Math.max(0, Math.ceil((MIN_TAP - size) / 2));

  // «Дыхание» кнопки, пока музыка играет (scale 1 ↔ 1.05, 1.2 с).
  // «Уменьшить движение» - статичная ветка.
  const breathe = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!enabled || reduceMotion) {
      breathe.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1.05,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enabled, reduceMotion, breathe]);

  const toggle = () => {
    playSfx('click');
    setEnabled(!enabled);
  };

  return (
    <Animated.View style={{ transform: [{ scale: breathe }] }}>
      <TouchableOpacity
        onPress={toggle}
        hitSlop={{ top: slop, bottom: slop, left: slop, right: slop }}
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
        <Svg width={size * 0.61} height={size * 0.61} viewBox="0 0 32 32">
          <Path d="M10 7L28 3V23C28 29 16 31 16 25Q16 20 24 20V11L14 13V25C14 31 2 33 2 27Q2 21 10 22Z" fill={APP_THEME.accentIndigo} />
          {!enabled && <Path d="M3 3L29 29" stroke={APP_THEME.danger} strokeWidth="4" strokeLinecap="round"/>}
        </Svg>
      </TouchableOpacity>
    </Animated.View>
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
