// Кнопка слова в «Собери предложение». Разнесено из src/app/build-sentence.tsx
// (2026-11-09), поведение не изменено: каскадное появление, таяние «использованного»,
// тряска промаха, пульс подсказки, press-пружинка, long press.
// Зависит только от пропсов; тайминги оркестрации — в экране.
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  cancelAnimation,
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
import { hexToRgba } from '../../utils/studyColors';
import type { ShuffledWord } from './types';

type SentenceWordButtonProps = {
  word: ShuffledWord;
  color: string;
  index: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  paddingH: number;
  wrong: { id: number; token: number };
  hintId: number | null;
  celebrating: boolean;
  /** Слово летит в слот — кнопка приглушена и заблокирована */
  dimmed: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
  buttonRef: (el: View | null) => void;
};

function SentenceWordButton({
  word,
  color,
  index,
  height,
  radius,
  margin,
  font,
  paddingH,
  wrong,
  hintId,
  celebrating,
  dimmed,
  reduceMotion,
  onPress,
  onLongPress,
  buttonRef,
}: SentenceWordButtonProps) {
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const press = useSharedValue(1);
  const used = useSharedValue(word.used ? 1 : 0);
  const shake = useSharedValue(0);
  const hintPulse = useSharedValue(1);
  const longPressedRef = useRef(false);

  // Каскадное появление при новой раздаче (key = word.id → remount)
  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withDelay(index * 70, withSpring(1, { damping: 10, stiffness: 180 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  // «Использованное» слово плавно тает, но остаётся на месте (ряд не прыгает)
  useEffect(() => {
    used.value = withTiming(word.used ? 1 : 0, { duration: word.used ? 260 : 120 });
  }, [word.used, used]);

  // Тряска при промахе (по токену — повторный промах по той же кнопке тоже трясётся)
  useEffect(() => {
    if (wrong.token === 0 || wrong.id !== word.id || reduceMotion) return;
    shake.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-5, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  }, [wrong, word.id, reduceMotion, shake]);

  // Подсказка: пульс правильного слова, пока его не поставили
  const isHint = hintId === word.id && !word.used;
  useEffect(() => {
    if (!isHint || reduceMotion) {
      cancelAnimation(hintPulse);
      hintPulse.value = 1;
      return;
    }
    hintPulse.value = withRepeat(
      withSequence(withTiming(1.08, { duration: 340 }), withTiming(1, { duration: 340 })),
      -1,
      false,
    );
    return () => cancelAnimation(hintPulse);
  }, [isHint, reduceMotion, hintPulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: enter.value * (dimmed ? 0.3 : 1),
    transform: [
      { scale: enter.value * press.value * hintPulse.value },
      { translateX: shake.value },
    ],
  }));
  const textFadeStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.6 * used.value }));

  const disabled = word.used || celebrating || dimmed;

  return (
    <Reanimated.View style={animStyle}>
      <Pressable
        ref={buttonRef}
        disabled={disabled}
        onPress={() => {
          if (longPressedRef.current) return;
          onPress();
        }}
        onLongPress={() => {
          longPressedRef.current = true;
          onLongPress();
        }}
        delayLongPress={500}
        onPressIn={() => {
          longPressedRef.current = false;
          press.value = withTiming(0.93, { duration: 70 });
        }}
        onPressOut={() => {
          press.value = withSpring(1, { damping: 8, stiffness: 160 });
        }}
        accessibilityRole="button"
        accessibilityLabel={`Слово ${word.text}`}
        accessibilityHint="Нажми, чтобы поставить в предложение. Удерживай — услышишь медленно"
        accessibilityState={{ disabled }}
        style={[
          styles.wordButton,
          {
            minHeight: height,
            marginHorizontal: margin,
            paddingHorizontal: paddingH,
            borderRadius: radius,
            backgroundColor: word.used ? hexToRgba(color, 0.35) : color,
          },
          isHint && styles.wordButtonHint,
        ]}
      >
        <Reanimated.Text
          style={[styles.wordButtonText, { fontSize: font }, textFadeStyle]}
          numberOfLines={1}
          allowFontScaling={false}
        >
          {word.text}
        </Reanimated.Text>
        {word.used && (
          <Text style={[styles.wordUsedCheck, { fontSize: Math.max(14, font * 0.7) }]}>✅</Text>
        )}
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  wordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
    ...SIZES.shadowMd,
  },
  wordButtonHint: {
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
  },
  wordButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
    textAlign: 'center',
  },
  wordUsedCheck: {
    position: 'absolute',
    right: 2,
    top: 0,
  },
});

export default SentenceWordButton;
