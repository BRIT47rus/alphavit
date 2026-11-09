// Карточка с эмодзи-сценой в «Собери предложение». Разнесено из
// src/app/build-sentence.tsx (2026-11-09), поведение не изменено:
// пружинное появление при смене предложения, победный пульс,
// «дышащая» золотая рамка у золотого предложения, бейдж-медаль.
// Зависит только от пропсов.
import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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

import AnimatedWord from '../study/AnimatedWord';
import CelebrateIcon from '../CelebrateIcon';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';
import { useResponsive } from '../../utils/responsive';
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
}: SentenceCardProps) {
  const r = useResponsive();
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
        style={[styles.card, golden && styles.cardGolden]}
      >
        <Text
          style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.15 }}
          allowFontScaling={false}
        >
          {sentence.emoji}
        </Text>
        {celebrating && (
          <AnimatedWord text={sentence.text} runKey={runKey} fontSize={font} reduceMotion={reduceMotion} />
        )}
        {/* Золотой бейдж — картинка медали вместо эмодзи (часть G) */}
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
  goldTrophy: {
    position: 'absolute',
    top: 6,
    right: 6,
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
