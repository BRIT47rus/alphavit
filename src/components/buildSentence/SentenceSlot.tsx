// Слот предложения «Собери предложения». Разнесено из src/app/build-sentence.tsx
// (2026-11-09), поведение не изменено: пружинка/вспышка при установке,
// пульс «следующего», победный хоровод, тройной пульс по токену 💡.
// Зависит только от пропсов; тайминги оркестрации — в экране.
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';
import { wordColor } from '../../utils/buildSentenceColors';
import type { ShuffledWord, TouchableOpacityRef } from './types';

/** «первое/второе/третье» — порядок слота; 4-сложных предложений нет (данных нет). */
const SLOT_ORDINALS = ['первое', 'второе', 'третье'] as const;

function slotOrdinal(index: number): string {
  return SLOT_ORDINALS[index] ?? `${index + 1}-е`;
}

type SentenceSlotProps = {
  index: number;
  word: ShuffledWord | null;
  isNext: boolean;
  celebrating: boolean;
  width: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  /** Токен кнопки 💡 — инкремент запускает тройной пульс следующего слота */
  pulseToken: number;
  /** Цвет обводки «следующего» слота = цвет нужного слова; null → accentBlue */
  correctColor: string | null;
  reduceMotion: boolean;
  onPress: () => void;
  slotRef: (el: TouchableOpacityRef | null) => void;
};

function SentenceSlot({
  index,
  word,
  isNext,
  celebrating,
  width,
  height,
  radius,
  margin,
  font,
  pulseToken,
  correctColor,
  reduceMotion,
  onPress,
  slotRef,
}: SentenceSlotProps) {
  const fill = useSharedValue(1);
  const flash = useSharedValue(0);
  const pulse = useSharedValue(1);
  const prevIdRef = useRef<number | null>(word ? word.id : null);

  // Слово встало: пружинка + вспышка
  useEffect(() => {
    const id = word ? word.id : null;
    const appeared = id !== null && prevIdRef.current !== id;
    prevIdRef.current = id;
    if (!appeared) return;
    if (reduceMotion) {
      fill.value = 1;
      flash.value = 0;
      return;
    }
    fill.value = 0;
    fill.value = withSpring(1, { damping: 9, stiffness: 220 });
    flash.value = withSequence(withTiming(0.65, { duration: 90 }), withTiming(0, { duration: 260 }));
  }, [word, fill, flash, reduceMotion]);

  // Пульс «следующего» пустого слота — куда класть
  useEffect(() => {
    if (!isNext || celebrating || word || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 650, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [isNext, celebrating, word, reduceMotion, pulse]);

  // Победный «хоровод» заполненных слотов
  useEffect(() => {
    if (!celebrating || !word) return;
    if (reduceMotion) {
      fill.value = 1;
      return;
    }
    fill.value = withSequence(
      withTiming(1.14, { duration: 260 }),
      withTiming(1, { duration: 260 }),
      withDelay(140, withTiming(1.14, { duration: 260 })),
      withTiming(1, { duration: 260 }),
    );
  }, [celebrating, word, reduceMotion, fill]);

  // 💡 Подсказка: тройной пульс следующего слота (по токену)
  useEffect(() => {
    if (!pulseToken || !isNext || word || reduceMotion) return;
    fill.value = withSequence(
      withTiming(1.16, { duration: 220 }),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.16, { duration: 220 })),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.16, { duration: 220 })),
      withTiming(1, { duration: 220 }),
    );
    // Намеренно только pulseToken: реагируем на каждый инкремент кнопки 💡
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseToken]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.62 + 0.38 * fill.value }, { scale: pulse.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  return (
    <Reanimated.View style={fillStyle}>
      <TouchableOpacity
        ref={slotRef}
        activeOpacity={0.8}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          word
            ? `Слово ${word.text}, ${slotOrdinal(index)} в предложении. Нажми, чтобы вернуть`
            : `${slotOrdinal(index)} место в предложении, пустое`
        }
        accessibilityHint={word ? undefined : 'Сюда нужно поставить слово'}
        style={[
          styles.slot,
          {
            minWidth: width,
            minHeight: height,
            borderRadius: radius,
            marginHorizontal: margin,
            paddingHorizontal: SIZES.paddingSm,
          },
          word
            ? [styles.slotFilled, { backgroundColor: wordColor(word), borderColor: wordColor(word) }]
            : [
                styles.slotEmpty,
                isNext && !celebrating && { borderColor: correctColor ?? APP_THEME.accentBlue },
              ],
        ]}
      >
        {word ? (
          <>
            <Text
              style={[styles.slotText, { fontSize: font }]}
              numberOfLines={1}
              allowFontScaling={false}
            >
              {word.text}
            </Text>
            {!celebrating && (
              <Text style={[styles.slotUndo, { fontSize: Math.max(12, font * 0.4) }]}>↩️</Text>
            )}
          </>
        ) : (
          <>
            <Text style={styles.slotNumber}>{index + 1}</Text>
            <Text style={styles.slotDot}>•</Text>
          </>
        )}
        {word && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.slotFlash, { borderRadius: radius }, flashStyle]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  slot: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
  },
  slotEmpty: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderColor: APP_THEME.borderWarm,
    borderStyle: 'dashed',
  },
  slotFilled: {
    borderStyle: 'solid',
    ...SIZES.shadowMd,
  },
  slotText: {
    fontWeight: 'bold',
    // Пастельная подложка LETTER_COLORS → тёмный текст (textOnAccent 3.9–9.5:1)
    color: APP_THEME.textOnAccent,
    textAlign: 'center',
  },
  slotUndo: {
    position: 'absolute',
    right: 3,
    top: 2,
  },
  slotNumber: {
    position: 'absolute',
    top: 3,
    left: 6,
    fontWeight: 'bold',
    fontSize: 12,
    color: APP_THEME.slotNumberText,
  },
  slotDot: {
    fontSize: 18,
    color: APP_THEME.borderWarm,
  },
  slotFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.flashWhite,
  },
});

export default SentenceSlot;
