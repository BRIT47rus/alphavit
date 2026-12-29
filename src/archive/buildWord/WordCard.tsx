// Карточка с эмодзи (тап - услышать слово ещё раз) - субкомпонент экрана
// «Собери слово». Разнесено из src/app/build-word.tsx, поведение
// (Reanimated-значения, эффекты) не изменено.
import React, { useEffect } from 'react';
import { Text, StyleSheet, View, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import AnimatedWord from '../../components/study/AnimatedWord';
import ForLiveVideo from '../../components/ForLiveVideo';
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

/** Статичный масштаб эмодзи при reduceMotion (2.3; синхронно с эффектом ниже) */
export const WIN_STATIC_SCALE = 1.15;
/** Страховочный запас резервного контейнера (px) - пружинка может перескочить масштаб */
const EMOJI_BOX_PAD = 8;

/**
 * Резервный контейнер картинки (волна v2, блок A): вместо клипа карточка
 * резервирует место под эмодзи/картинку в её максимальном победном размере,
 * поэтому картинка целиком внутри карточки - ни обрезки, ни выхода за границы.
 * Вне праздника контейнер равен базовому размеру (карточка не раздувается).
 */
export function reservedEmojiBox(
  emojiSize: number,
  maxScale: number,
  celebrating: boolean,
): { width: number; height: number } {
  if (!celebrating) return { width: emojiSize, height: emojiSize };
  const reserved = Math.ceil(emojiSize * maxScale) + EMOJI_BOX_PAD;
  return { width: reserved, height: reserved };
}

const styles = StyleSheet.create({
  wordCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusPicture,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 3,
    borderColor: APP_THEME.white,
    // Волна v2 (блок A): клип убран - картинка вмещается резервным контейнером
    // (reservedEmojiBox), за границы карточки не выходит и не обрезается.
    ...SIZES.shadowTile,
  },
  wordCardGolden: {
    borderColor: APP_THEME.goldBright,
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 10, color: APP_THEME.shadowGoldColor }],
  },
  // Резервный контейнер: эмодзи прижат к низу - на победе растёт вверх,
  // не наезжая на слово (точка роста «низ» сохранена из 2.3)
  emojiBox: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  // Точка роста эмодзи - низ: раздувается вверх (2.3)
  emojiScaleAnchor: {
    transformOrigin: 'center bottom',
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
  reading?: number | 'whole' | null;
  word: BuildWord;
  runKey: number;
  emojiSize: number;
  font: number;
  celebrating: boolean;
  /** Каждое 5-е слово - золотое (обводка + свечение) */
  golden: boolean;
  /** Во сколько раз растёт эмодзи на победе (2.3; на маленьких экранах меньше) */
  winEmojiScale: number;
  /** Картинка слова (native asset id / web URI) или null - рисуем эмодзи */
  image?: WordImage | null;
  /** Горизонтальный паддинг карточки: на портрете телефона экран передаёт
   *  компактный r.s(10) (дефолт 18) - картинка упирается в максимум ширины
   *  (образец SentenceCard.padH, волна 2026-11-18). */
  padH?: number;
  reduceMotion: boolean;
  onPress: () => void;
  /** Для measureInWindow - стартовая точка полёта звезды */
  innerRef?: (el: TouchableOpacityRef | null) => void;
};

function WordCard({ word, runKey, emojiSize, font, celebrating, golden, winEmojiScale, image, padH = 18, reduceMotion, onPress, innerRef, reading }: WordCardProps) {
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

  // Эмодзи: 1 → winEmojiScale на победе; reduceMotion - сразу статично 1.15 (2.3)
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

  // Золотое слово: рамка пульсирует ДО победы (2.4); reduceMotion - статичная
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

  // Резерв под победный масштаб (волна v2, блок A): вне праздника - базовый
  // размер, на победе контейнер вмещает картинку целиком (maxScale с запасом).
  const maxWinScale = celebrating ? (reduceMotion ? WIN_STATIC_SCALE : winEmojiScale) : 1;
  const emojiBox = reservedEmojiBox(emojiSize, maxWinScale, celebrating);
  // Постер-фолбэк видео: картинка слова, иначе эмодзи (Q2 по умолчанию)
  const fallbackNode =
    image != null ? (
      <Image
        source={image}
        style={{
          width: emojiSize,
          height: emojiSize,
          // Подложка цветом в стиле: строка в placeholder ломается в Glide
          backgroundColor: APP_THEME.surfaceMuted,
        }}
        contentFit="contain"
        transition={0}
        priority="high"
        accessibilityIgnoresInvertColors
      />
    ) : (
      <Text style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.15 }}>{word.emoji}</Text>
    );

  return (
    <Reanimated.View style={animStyle}>
      <TouchableOpacity
        ref={innerRef}
        activeOpacity={0.85}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Слово ${word.text}. Нажми, чтобы услышать ещё раз`}
        style={[styles.wordCard, { paddingHorizontal: padH }, golden && styles.wordCardGolden]}
      >
        {/* Резервный контейнер картинки: на победе растёт до полного размера
            картинки - клип не нужен (блок A волны v2). Картинка слова (webp,
            блок B волны v1) или forLive-видео (v2, автоплей/loop/muted);
            reduceMotion - только постер-фолбэк. transition=0 внутри
            Reanimated-контейнера (scale дрейфует opacity - двойной fade
            мигает, паттерн SpotObject). */}
        <View style={[styles.emojiBox, { width: emojiBox.width, height: emojiBox.height }]}>
          <Reanimated.View style={[emojiStyle, styles.emojiScaleAnchor, { borderRadius: SIZES.radiusXl, overflow: 'hidden' }]}>
            <ForLiveVideo
              word={word.text}
              width={emojiSize}
              height={emojiSize}
              contentFit="contain"
              fallback={fallbackNode}
              reduceMotion={reduceMotion}
            />
          </Reanimated.View>
        </View>
        {celebrating && reading != null && (
          <Text style={{ marginTop: 4, fontSize: font, fontWeight: 'bold', color: APP_THEME.textPrimary }}>
            {word.syllables.map((s, i) => (
              <Text key={i} style={reading === i || reading === 'whole'
                ? { backgroundColor: APP_THEME.glowYellow, color: APP_THEME.textOnAccent, textDecorationLine: 'underline' }
                : undefined}>
                {s.text}
              </Text>
            ))}
          </Text>
        )}
        {celebrating && reading == null && (
          <AnimatedWord
            text={word.text}
            runKey={runKey}
            fontSize={font}
            reduceMotion={reduceMotion}
          />
        )}
        {/* Медаль и бейдж золотого слова убраны (волны 2026-11-16 D и v2 B):
            особенность золотого слова показывает только пульсирующая рамка
            (goldBorderOverlay) */}
        {golden && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.goldBorderOverlay, { borderRadius: SIZES.radiusPicture }, goldBorderStyle]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

export default WordCard;
