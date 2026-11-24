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
   * Подпись карточки «EN слово · перевод» (задача владельца 2026-11-24):
   * показывается, когда showCaption и подпись есть. Полупрозрачная полоса
   * внизу карточки (токен spotCaptionBg), текст белый жирный.
   */
  caption?: string | null;
  showCaption?: boolean;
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
}: Props) {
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
        found && styles.foundCell,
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
      {found && (
        <View style={styles.check}>
          <Text style={[styles.checkText, { fontSize: Math.max(16, emojiSize * 0.45) }]}>✅</Text>
        </View>
      )}
      {/* Подпись «EN слово · перевод» (задача владельца 2026-11-24): полоса
          внизу карточки, полупрозрачная (токен spotCaptionBg). pointerEvents
          none — тап проходит к карточке. adjustsFontSizeToFit — длинные слова
          («WATERMELON · арбуз») ужимаются, не обрезаются. */}
      {showCaption && caption ? (
        <View style={styles.captionStrip} pointerEvents="none">
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[
              styles.captionText,
              { fontSize: Math.max(11, Math.round(emojiSize * 0.18)) },
            ]}
          >
            {caption}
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
  foundCell: {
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
  // Полупрозрачная полоса подписи внизу карточки (лёгкий режим, 2026-11-24)
  captionStrip: {
    position: 'absolute',
    left: 3,
    right: 3,
    bottom: 3,
    backgroundColor: APP_THEME.spotCaptionBg,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  captionText: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
