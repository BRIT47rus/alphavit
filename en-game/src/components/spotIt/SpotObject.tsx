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
import { SIZES, textShadowStyle } from '../../utils/sharedStyles';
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
  /** Размер эмодзи/картинки — считается в spot-it.tsx (без подписи ячейка крупнее). */
  emojiSize?: number;
  /**
   * Подпись карточки (лёгкий режим, 2026-11-24): две строки — английское
   * слово, ниже русский перевод. Слева снизу с отступами от краёв карточки,
   * без подложки; может лежать поверх картинки.
   */
  caption?: { en: string; ru: string } | null;
  showCaption?: boolean;
  /** Прозрачность подписи: найденная — 1, неверно нажатая — полупрозрачная. */
  captionOpacity?: number;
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
}: Props) {
  const captionEnSize = Math.max(11, Math.round(emojiSize * 0.15));
  const captionRuSize = Math.max(10, Math.round(captionEnSize * 0.9));
  const shakeX = useSharedValue(0);
  const pulse = useSharedValue(1);
  // Пружинка нажатия (блок D, волна 2026-11-17): pressed scale 0.96
  // (damping 14/stiffness 320 — общий стандарт проекта). Отдельное
  // shared-значение — не дублирует shake/wrong и pulse/hint.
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
      disabled={found}
      style={[
        styles.cell,
        containerStyle,
        animatedStyle,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${object.word}, на букву ${object.letter}`}
      // Подпись убрана из визуала (решение владельца 2026-11-12) — слово
      // остаётся только в a11y-метке, чтобы VoiceOver читал предмет.
      accessibilityHint={found ? 'Найдено' : 'Нажми, чтобы найти'}
      accessibilityState={{ selected: found }}
      aria-selected={found}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
    >
      {/* Картинка слова из assets/images/words (если есть в LETTER_VARIANTS),
          иначе эмодзи. transition={0} — внутри Reanimated-контейнера (shake/
          pulse дрейфуют opacity), двойной fade не мигает (паттерн BackgroundDecor). */}
      {/* Найденная карточка затеняется только картинкой — подпись остаётся
          полностью непрозрачной (задача владельца 2026-11-24). */}
      <View style={found ? styles.foundImage : null}>
        {object.image !== null ? (
          <Image
            source={object.image}
            style={{ width: emojiSize, height: emojiSize }}
            contentFit="contain"
            placeholder={APP_THEME.surfaceMuted}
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
      {/* Подпись (лёгкий режим): EN слово, ниже RU перевод. Абсолютно слева
          снизу с отступами от краёв карточки; без подложки, может лежать
          поверх картинки. pointerEvents none — тап проходит к карточке. */}
      {showCaption && caption ? (
        <View style={[styles.captionBox, { opacity: captionOpacity }]} pointerEvents="none">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.captionEn,
              { fontSize: captionEnSize, lineHeight: Math.round(captionEnSize * 1.2) },
            ]}
          >
            {caption.en}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.captionRu,
              { fontSize: captionRuSize, lineHeight: Math.round(captionRuSize * 1.2) },
            ]}
          >
            {caption.ru}
          </Text>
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
    // Подписи нет — padding минимальный, эмодзи/картинка занимает ячейку.
    padding: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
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
  // Подпись (лёгкий режим, 2026-11-24): слева снизу, отступ 6 от краёв
  // карточки; без подложки. Тень — для читаемости поверх картинки.
  captionBox: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    alignItems: 'flex-start',
  },
  captionEn: {
    fontWeight: 'bold',
    color: APP_THEME.spotCaptionText,
    textAlign: 'left',
    ...textShadowStyle(0, 1, 3, APP_THEME.spotCaptionShadow),
  },
  captionRu: {
    fontWeight: '600',
    color: APP_THEME.spotCaptionText,
    textAlign: 'left',
    ...textShadowStyle(0, 1, 3, APP_THEME.spotCaptionShadow),
  },
});
