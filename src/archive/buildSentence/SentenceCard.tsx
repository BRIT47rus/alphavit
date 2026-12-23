// Карточка с эмодзи-сценой в «Собери предложение». Разнесено из
// src/app/build-sentence.tsx (2026-11-09), поведение не изменено:
// пружинное появление при смене предложения, победный пульс,
// «дышащая» золотая рамка у золотого предложения.
// (Бейдж-медаль удалён 2026-11-16 v2 по запросу владельца - как в build-word.)
// Зависит только от пропсов.
import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Reanimated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import AnimatedWord from '../../components/study/AnimatedWord';
import ForLiveVideo from '../../components/ForLiveVideo';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';
import type { Sentence } from '../../data/buildSentences';
import type { TouchableOpacityRef } from './types';

type SentenceCardProps = {
  sentence: Sentence;
  runKey: number;
  emojiSize: number;
  font: number;
  celebrating: boolean;
  golden: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  innerRef: (el: TouchableOpacityRef | null) => void;
  /**
   * mp4-петля предложения (SENTENCE_VIDEOS). Есть - рендерится вместо эмодзи
   * (бесконечная петля, muted; волна 2026-11-18). Нет (olya-est-yabloko,
   * malchik-lovit-rybu) - эмодзи как раньше.
   */
  videoSource?: number | { uri: string };
  /** Картинка-карточка предложения (если видео-петли нет, 2026-12-23). */
  imageSource?: number | { uri: string };
  videoWidth: number;
  videoHeight: number;
  /** Горизонтальный паддинг карточки: на портрете телефона экран передаёт
   *  компактный r.s(10) (дефолт 18) - видео упирается в максимум ширины. */
  padH?: number;
};

function SentenceCard({
  sentence,
  runKey,
  emojiSize,
  font,
  celebrating,
  golden,
  reduceMotion,
  onPress,
  innerRef,
  videoSource,
  imageSource,
  videoWidth,
  videoHeight,
  padH = 18,
}: SentenceCardProps) {
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const pulse = useSharedValue(1);
  const goldPulse = useSharedValue(0);

  // Пружинное появление при смене предложения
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
      withTiming(1.1, { duration: 300 }),
      withTiming(1, { duration: 300 }),
      withTiming(1.1, { duration: 300 }),
      withTiming(1, { duration: 300 }),
    );
  }, [celebrating, reduceMotion, pulse]);

  // Золотое предложение: рамка «дышит» до победы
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
  const goldBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(goldPulse.value, [0, 1], [APP_THEME.accentGold, APP_THEME.goldBright]),
  }));

  // Эмодзи фолбэка: базовый размер экрана, но не больше 60% медиа-бокса
  // (блок B4: эмодзи адаптивный, по центру контейнера).
  const emojiFont = Math.min(emojiSize, Math.round(Math.min(videoWidth, videoHeight) * 0.6));

  return (
    <Reanimated.View style={animStyle}>
      <TouchableOpacity
        ref={innerRef}
        activeOpacity={0.85}
        disabled={celebrating}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          celebrating
            ? `Предложение ${sentence.text}`
            : `Картинка: ${sentence.text}. Нажми, чтобы услышать предложение`
        }
        accessibilityHint={celebrating ? undefined : 'Нажми, чтобы услышать предложение ещё раз'}
        style={[styles.card, { paddingHorizontal: padH }, golden && styles.cardGolden]}
      >
        {videoSource !== undefined ? (
          /* Видео-петля - КОНТЕНТ, не декор: играет всегда, включая
             reduceMotion (решение 2026-11-12 для forLive-карточек).
             key = sentence.id - «Далее» пересоздаёт плеер, ролик играет
             с начала. pointerEvents="none" внутри - тап по карточке
             («услышать ещё раз») работает как раньше.
             Блок A (layout-v2, 2026-11-18): все 23 mp4 - квадрат 608×608,
             бокс в пропорции кадра (SENTENCE_VIDEO_ASPECT = 1), contentFit
             "cover" - при совпадении пропорций cover = contain, «белых
             полос» по краям нет и смысл не обрезается. */
          <ForLiveVideo
            key={sentence.id}
            source={videoSource}
            width={videoWidth}
            height={videoHeight}
            contentFit="cover"
            fallback={
              <Text
                style={{ fontSize: emojiFont, lineHeight: emojiFont * 1.15 }}
                allowFontScaling={false}
              >
                {sentence.emoji}
              </Text>
            }
          />
        ) : imageSource !== undefined ? (
          /* Сюжетная картинка вместо эмодзи-сцены (2 предложения без видео). */
          <View style={[styles.mediaBox, { width: videoWidth, height: videoHeight }]}>
            <Image
              source={imageSource}
              style={{ width: videoWidth, height: videoHeight, borderRadius: SIZES.radiusLg }}
              contentFit="contain"
              transition={150}
            />
          </View>
        ) : (
          /* Эмодзи-фолбэк - в ТОМ ЖЕ боксе, что видео (высота карточки не
             прыгает между раундами); эмодзи по центру, ≤60% бокса (блок B4). */
          <View style={[styles.mediaBox, { width: videoWidth, height: videoHeight }]}>
            <Text
              style={{ fontSize: emojiFont, lineHeight: emojiFont * 1.15 }}
              allowFontScaling={false}
            >
              {sentence.emoji}
            </Text>
          </View>
        )}
        {celebrating && (
          <AnimatedWord text={sentence.text} runKey={runKey} fontSize={font} reduceMotion={reduceMotion} />
        )}
        {/* Бейдж-медаль удалён (волна 2026-11-16 v2, как в build-word):
            признак золотого предложения - «дышащая» рамка ниже. */}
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

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowMd,
  },
  cardGolden: {
    borderColor: APP_THEME.goldBright,
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 10, color: APP_THEME.shadowGoldColor }],
  },
  // Бокс медиа (видео/эмодзи) - общий: эмодзи по центру пустого бокса
  // (высота карточки не прыгает между раундами с видео и без).
  mediaBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldBorderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 3,
  },
});

export default SentenceCard;
