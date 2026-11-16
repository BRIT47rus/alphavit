// Карточка с эмодзи (тап — услышать слово ещё раз) — субкомпонент экрана
// «Собери слово». Разнесено из src/app/build-word.tsx, поведение
// (Reanimated-значения, эффекты) не изменено.
import React, { useEffect } from 'react';
import { Text, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import AnimatedWord from '../study/AnimatedWord';
import CelebrateIcon from '../CelebrateIcon';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { WordImage } from '../../utils/wordImages';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  cancelAnimation,
  interpolateColor,
} from 'react-native-reanimated';
import type { BuildWord } from '../../data/buildWords';
import type { TouchableOpacityRef } from './types';

const styles = StyleSheet.create({
  wordCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    // Волна 2026-11-16 (блок C): победный рост эмодзи (winEmojiScale 1.3–1.5)
    // не должен вылезать за карточку — клип по скруглённому прямоугольнику.
    // Пружинки карточки (enter 0→1, победный пульс 1.18) остаются: это
    // «поп» самой карточки, а не содержимого.
    overflow: 'hidden',
    ...SIZES.shadowMd,
  },
  wordCardGolden: {
    borderColor: APP_THEME.goldBright,
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 10, color: APP_THEME.shadowGoldColor }],
  },
  // Точка роста эмодзи — низ: раздувается вверх (2.3)
  emojiScaleAnchor: {
    transformOrigin: 'center bottom',
  },
  // Бейдж-слот золотого слова: картинка медали (CelebrateIcon, часть G)
  goldTrophy: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  // Пульсирующая золотая обводка поверх статичной (2.4)
  goldBorderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 3,
  },
});

type WordCardProps = {
  word: BuildWord;
  runKey: number;
  emojiSize: number;
  font: number;
  celebrating: boolean;
  /** Каждое 5-е слово — золотое (обводка + свечение) */
  golden: boolean;
  /** Во сколько раз растёт эмодзи на победе (2.3; на маленьких экранах меньше) */
  winEmojiScale: number;
  /** Картинка слова (native asset id / web URI) или null — рисуем эмодзи */
  image?: WordImage | null;
  reduceMotion: boolean;
  onPress: () => void;
  /** Для measureInWindow — стартовая точка полёта звезды */
  innerRef?: (el: TouchableOpacityRef | null) => void;
};

function WordCard({ word, runKey, emojiSize, font, celebrating, golden, winEmojiScale, image, reduceMotion, onPress, innerRef }: WordCardProps) {
  const r = useResponsive();
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const pulse = useSharedValue(1);
  // Эмодзи на победе плавно растёт (2.3)
  const emojiScale = useSharedValue(1);
  // Золотая рамка «дышит» ещё ДО победы (2.4)
  const goldPulse = useSharedValue(0);

  // Пружинное появление при смене слова
  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withSpring(1, { damping: 9, stiffness: 150 });
  }, [runKey, reduceMotion, enter]);

  // Победный пульс карточки
  useEffect(() => {
    if (!celebrating || reduceMotion) return;
    pulse.value = withSequence(
      withTiming(1.18, { duration: 300 }),
      withTiming(1, { duration: 300 }),
      withTiming(1.18, { duration: 300 }),
      withTiming(1, { duration: 300 }),
    );
  }, [celebrating, reduceMotion, pulse]);

  // Эмодзи: 1 → winEmojiScale на победе; reduceMotion — сразу статично 1.15 (2.3)
  useEffect(() => {
    if (!celebrating) {
      emojiScale.value = withTiming(1, { duration: 180 });
      return;
    }
    if (reduceMotion) {
      emojiScale.value = 1.15;
      return;
    }
    emojiScale.value = withSpring(winEmojiScale, { damping: 8, stiffness: 140 });
  }, [celebrating, reduceMotion, winEmojiScale, emojiScale]);

  // Золотое слово: рамка пульсирует ДО победы (2.4); reduceMotion — статичная
  useEffect(() => {
    if (!golden || reduceMotion) {
      cancelAnimation(goldPulse);
      goldPulse.value = 0;
      return;
    }
    goldPulse.value = 0;
    goldPulse.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
    return () => cancelAnimation(goldPulse);
  }, [golden, reduceMotion, goldPulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ scale: enter.value * pulse.value }],
  }));
  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emojiScale.value }],
  }));
  const goldBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(goldPulse.value, [0, 1], [APP_THEME.accentGold, APP_THEME.goldBright]),
  }));

  return (
    <Reanimated.View style={animStyle}>
      <TouchableOpacity
        ref={innerRef}
        activeOpacity={0.85}
        disabled={celebrating}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Слово ${word.text}. Нажми, чтобы услышать ещё раз`}
        style={[styles.wordCard, golden && styles.wordCardGolden]}
      >
        {/* Точка роста — низ эмодзи: на победе он тянется вверх, не заезжая на слово.
            Картинка слова (webp, блок B волны 2026-11-16) — по тем же координатам,
            что и эмодзи-фолбэк; transition=0 внутри Reanimated-контейнера (scale
            дрейфует opacity — двойной fade мигает, паттерн SpotObject). */}
        <Reanimated.View style={[emojiStyle, styles.emojiScaleAnchor]}>
          {image != null ? (
            <Image
              source={image}
              style={{ width: emojiSize, height: emojiSize }}
              contentFit="contain"
              placeholder={APP_THEME.surfaceMuted}
              transition={0}
              priority="high"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Text style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.15 }}>{word.emoji}</Text>
          )}
        </Reanimated.View>
        {celebrating && (
          <AnimatedWord
            text={word.text}
            runKey={runKey}
            fontSize={font}
            reduceMotion={reduceMotion}
          />
        )}
        {/* Золотой бейдж — картинка медали вместо эмодзи (часть G); виден
            ЗАРАНЕЕ — ребёнок понимает, что слово особенное (2.4) */}
        {golden && (
          <View style={styles.goldTrophy} pointerEvents="none">
            <CelebrateIcon
              kind="medal"
              size={r.s(r.isSmall ? 28 : 36)}
              reduceMotion={reduceMotion}
              animate="bounce"
            />
          </View>
        )}
        {/* Пульс золотой рамки — поверх статичной золотой обводки */}
        {golden && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.goldBorderOverlay, { borderRadius: SIZES.radiusXl }, goldBorderStyle]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

export default WordCard;
