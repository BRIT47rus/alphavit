import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
// expo-image: иконка музыки без «дыры»
import { Image } from 'expo-image';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { playSfx } from '../utils/sounds';
import { useMusic } from '../contexts/MusicContext';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../utils/uiIcons';
import { useReduceMotion } from '../utils/motion';
import { IS_VK_BUILD } from '../config/platform';

type Props = {
  /** Переопределить размер (в меню кнопки шапки 36–52 px). */
  size?: number;
};

const MIN_TAP = 44;

/**
 * Кнопка «Музыка вкл/выкл» - правый край шапки каждого экрана.
 *
 * Это ОТДЕЛЬНАЯ настройка, не «Включить озвучку» (то - SFX и голос,
 * тумблер в родительской зоне). Состояние синхронно с тумблером через
 * MusicContext и переживает перезапуск (AsyncStorage).
 *
 * Выключенное состояние читается ребёнком без текста: отдельная картинка
 * ui-music-off (или эмодзи 🔇 если файла нет) и полупрозрачность, без
 * анимаций (просто swap - «Уменьшить движение» учитывать не надо).
 */
export default function MusicButton({ size: sizeProp }: Props) {
  const { enabled, setEnabled } = useMusic();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const size = sizeProp ?? r.s(r.isSmall ? 44 : 48);
  // Визуал меньше 44 - тап-зону добираем hitSlop, чтобы не уменьшать касание
  const slop = Math.max(0, Math.ceil((MIN_TAP - size) / 2));
  // VK-сборка: поверх правого верхнего угла окна висят системные кнопки ВК
  // (закрыть/свернуть) - сдвигаем кнопку музыки левее, чтобы тап-зоны не
  // конфликтовали (лимит VK «не перекрывать кнопки», PROJECT_STATE 2026-12-03;
  // настройка кабинета «Над окном» убирает кнопки в шапку ВК - этот инсет
  // страхует остальные режимы). Телефонам нужно больше (две кнопки ~44 px).
  const vkTopInset = IS_VK_BUILD ? (r.isMobilePhone ? 56 : 48) : 0;

  // Волна 2 (study): «дыхание» кнопки, пока музыка играет (enabled) -
  // scale 1 ↔ 1.05, 1.2 с. «Уменьшить движение» - статичная ветка.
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
    <Animated.View style={{ transform: [{ scale: breathe }], marginRight: vkTopInset }}>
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
        {/* Иконка - картинка из uiIcons (волна 3A): своя на вкл/выкл; файла
            нет - эмодзи-фолбэк. С 2026-11-06 файлы - прозрачные webp
            (перегенерация владельца), поэтому без круглой маски: contain
            и 0.7 кнопки. */}
        {enabled && UI_ICONS_AVAILABLE.musicOn ? (
          <Image
            source={UI_ICONS.musicOn}
            style={{ width: size * 0.7, height: size * 0.7 }}
            contentFit="contain"
            // Тумблер - мгновенный swap иконки (по решению волны 3: без анимаций)
            transition={0}
            priority="high"
          />
        ) : !enabled && UI_ICONS_AVAILABLE.musicOff ? (
          <Image
            source={UI_ICONS.musicOff}
            style={{ width: size * 0.7, height: size * 0.7 }}
            contentFit="contain"
            transition={0}
            priority="high"
          />
        ) : (
          <Text style={{ fontSize: size * 0.45, lineHeight: size * 0.5 }}>{enabled ? '🎵' : '🔇'}</Text>
        )}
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
