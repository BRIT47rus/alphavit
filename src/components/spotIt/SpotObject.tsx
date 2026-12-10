import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withRepeat,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { CaptionLine } from '../common/TwoLineCaption';
import type { SpotObject as SpotObjectType } from '../../data/spotItData';

const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);

type Props = {
  object: SpotObjectType;
  found: boolean;
  wrong: boolean;
  hint: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  containerStyle?: ViewStyle;
  /** Размер эмодзи/картинки - считается в spot-it.tsx (без подписи ячейка крупнее). */
  emojiSize?: number;
  /**
   * Подпись карточки (EN-режим, как в en-game 2026-11-24): две строки -
   * английское слово, ниже русский перевод. Слева снизу с отступами от
   * краёв карточки, без подложки; может лежать поверх картинки.
   * null (RU-режим) - подписи нет, найденная карточка затеняется целиком.
   */
  caption?: { en: string; ru: string } | null;
  showCaption?: boolean;
  /** Прозрачность подписи: найденная - 1, неверно нажатая - полупрозрачная. */
  captionOpacity?: number;
  /**
   * Разрешить тап по НАЙДЕННОЙ карточке (EN-режим, как в en-game:
   * когда раунд завершён, тап по карточке озвучивает её слово). По умолчанию
   * найденная карточка не нажимается (обычная механика поиска).
   */
  tapFound?: boolean;
};

export default function SpotObject({
  object,
  found,
  wrong,
  hint,
  reduceMotion,
  onPress,
  containerStyle,
  emojiSize = 56,
  caption = null,
  showCaption = false,
  captionOpacity = 1,
  tapFound = false,
}: Props) {
  const captionEnSize = Math.max(10, Math.round(emojiSize * 0.12));
  const captionRuSize = Math.max(9, Math.round(captionEnSize * 0.9));
  // Появление подписи - лёгкий fade; статичная прозрачность
  // (нашла/неверно) - отдельным View снаружи.
  const captionFade = useSharedValue(0);

  useEffect(() => {
    if (showCaption) {
      captionFade.value = reduceMotion
        ? 1
        : withTiming(1, { duration: 250, easing: Easing.out(Easing.quad) });
    } else {
      captionFade.value = reduceMotion ? 0 : withTiming(0, { duration: 120 });
    }
  }, [showCaption, reduceMotion, captionFade]);

  const captionAnimStyle = useAnimatedStyle(() => ({
    opacity: captionFade.value,
  }));
  const shakeX = useSharedValue(0);
  const pulse = useSharedValue(1);
  // Пружинка нажатия (блок D, волна 2026-11-17): pressed scale 0.96
  // (damping 14/stiffness 320 - общий стандарт проекта). Отдельное
  // shared-значение - не дублирует shake/wrong и pulse/hint.
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    if (wrong) {
      shakeX.value = withSequence(
        withTiming(-8, { duration: 60, easing: Easing.out(Easing.quad) }),
        withTiming(8, { duration: 60, easing: Easing.inOut(Easing.quad) }),
        withTiming(-6, { duration: 50, easing: Easing.inOut(Easing.quad) }),
        withTiming(6, { duration: 50, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 40, easing: Easing.out(Easing.quad) }),
      );
    }
  }, [wrong, reduceMotion, shakeX]);

  useEffect(() => {
    if (reduceMotion) return;
    if (hint) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 300, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 300, easing: Easing.inOut(Easing.quad) }),
        ),
        2,
        true,
      );
    } else {
      pulse.value = 1;
    }
  }, [hint, reduceMotion, pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }, { scale: pulse.value * pressScale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        pressScale.value = reduceMotion
          ? 0.96
          : withSpring(0.96, { damping: 14, stiffness: 320 });
      }}
      onPressOut={() => {
        pressScale.value = reduceMotion ? 1 : withSpring(1, { damping: 14, stiffness: 320 });
      }}
      disabled={found && !tapFound}
      style={[
        styles.cell,
        containerStyle,
        // RU (без подписи): затеняется вся карточка - прежнее поведение.
        // EN: тёмная подложка остаётся, затеняется только картинка - подпись
        // найденной карточки остаётся полностью непрозрачной (как в en-game).
        found && !caption && styles.foundCell,
        animatedStyle,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${object.word}, на букву ${object.letter}`}
      // Подпись убрана из визуала (решение владельца 2026-11-12) - слово
      // остаётся только в a11y-метке, чтобы VoiceOver читал предмет.
      accessibilityHint={found ? 'Найдено' : 'Нажми, чтобы найти'}
      accessibilityState={{ selected: found }}
      aria-selected={found}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
    >
      {/* Картинка слова из assets/images/words (если есть в LETTER_VARIANTS),
          иначе эмодзи. transition={0} - внутри Reanimated-контейнера (shake/
          pulse дрейфуют opacity), двойной fade не мигает (паттерн BackgroundDecor). */}
      {/* EN (caption != null): найденная карточка затеняется только картинкой. */}
      <View style={found && caption ? styles.foundImage : null}>
        {object.image !== null ? (
          <Image
            source={object.image}
            style={{
              width: emojiSize,
              height: emojiSize,
              // Подложка цветом в стиле: строка в placeholder ломается в Glide
              backgroundColor: APP_THEME.surfaceMuted,
            }}
            contentFit="contain"
            transition={0}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <Text style={[styles.emoji, { fontSize: emojiSize }]}>{object.emoji}</Text>
        )}
      </View>
      {found && (
        <View style={styles.check}>
          <Text style={[styles.checkText, { fontSize: Math.max(16, emojiSize * 0.45) }]}>✅</Text>
        </View>
      )}
      {/* Подпись (EN-режим): EN слово, ниже RU перевод. Абсолютно слева
          снизу с отступами от краёв карточки; без подложки, может лежать
          поверх картинки. Появляется лёгким fade (250 мс). Внешний View -
          статичная прозрачность (нашла/неверно), внутренний - анимация.
          Каждая строка - два слоя: тёмная «обводка» снизу (через тень +
          тёмный текст) и мягкий цвет сверху. pointerEvents none - тап
          проходит к карточке. */}
      {showCaption && caption ? (
        <View
          style={[
            styles.captionBox,
            // Статичная прозрачность (нашла / неверно / ещё не тапнули).
            // ВАЖНО: позиционирование (absolute + отступы) живёт на ЭТОМ
            // View - родитель имеет реальный размер карточки. Обёртка без
            // absolute дала бы нулевой размер, и подпись схлопнулась.
            { opacity: captionOpacity },
          ]}
          pointerEvents="none"
        >
          <Reanimated.View style={captionAnimStyle}>
            <CaptionLine text={caption.en} fontSize={captionEnSize} fontWeight="bold" />
            <CaptionLine text={caption.ru} fontSize={captionRuSize} fontWeight="600" />
          </Reanimated.View>
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    // Подписи нет - padding минимальный, эмодзи/картинка занимает ячейку.
    padding: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  foundCell: {
    opacity: 0.55,
  },
  // EN: найденная карточка - затеняется только картинка (подпись
  // остаётся непрозрачной, как в en-game).
  foundImage: {
    opacity: 0.55,
  },
  emoji: {
    lineHeight: undefined,
  },
  check: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  checkText: {
    fontWeight: 'bold',
  },
  // Подпись (EN-режим, как в en-game): слева снизу, отступ 9 от краёв
  // карточки; без подложки. ВАЖНО: это стили ВНЕШНЕЙ обёртки
  // (position absolute - относительно карточки, у неё реальный размер).
  // Внутри - Reanimated-слой fade + строки.
  captionBox: {
    position: 'absolute',
    left: 9,
    right: 9,
    bottom: 9,
  },
});
