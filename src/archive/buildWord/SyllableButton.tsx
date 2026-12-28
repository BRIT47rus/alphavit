// Кнопка слога - субкомпонент экрана «Собери слово». Разнесено из
// src/app/build-word.tsx, поведение (Reanimated-значения, эффекты) не изменено.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, StyleSheet, View, type ViewStyle } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  cancelAnimation,
} from 'react-native-reanimated';
import { hexToRgba } from '../../utils/studyColors';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { ShuffledSyllable } from './types';
import BlockRim from './BlockRim';

// Фокус клавиатурой - обводка accentBlue (web, паттерн PressButton/SnakeHeaderButtons).
// Вне StyleSheet.create: Platform.select с undefined не типизируется внутри create.
const FOCUS_RING = Platform.select({
  web: {
    outlineWidth: 2,
    outlineColor: APP_THEME.accentBlue,
    outlineStyle: 'solid',
    outlineOffset: 2,
  },
}) as unknown as ViewStyle | undefined;

const styles = StyleSheet.create({
  syllableButton: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    ...SIZES.shadowMd,
  },
  syllableHint: {
    borderColor: APP_THEME.accentGold,
  },
  syllableText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  syllableUsedCheck: {
    position: 'absolute',
    top: 2,
    right: 4,
    fontSize: 12,
  },
});

type SyllableButtonProps = {
  syl: ShuffledSyllable;
  color: string;
  index: number;
  height: number;
  width?: number;
  radius: number;
  margin: number;
  font: number;
  wrong: { id: number; token: number };
  hintId: number | null;
  celebrating: boolean;
  /** Слог летит в слот - кнопка приглушена и заблокирована */
  dimmed: boolean;
  /** Горизонтальный паддинг кнопки (дефолт 22 - «пухлые» кнопки; портрет
   *  телефона передаёт компактный r.s(12), чтобы ряд слогов влезал в ширину
   *  экрана и не переносился под РСЯ-полосу, волна 2026-11-18). */
  padH?: number;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
  /** Для measureInWindow - стартовая точка полёта слога */
  buttonRef: (el: View | null) => void;
};

function SyllableButton({
  syl,
  color,
  index,
  height,
  width,
  radius,
  margin,
  font,
  wrong,
  hintId,
  celebrating,
  dimmed,
  padH = 22,
  reduceMotion,
  onPress,
  onLongPress,
  buttonRef,
}: SyllableButtonProps) {
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const press = useSharedValue(1);
  const used = useSharedValue(syl.used ? 1 : 0);
  const shake = useSharedValue(0);
  const hintPulse = useSharedValue(1);
  // Long press (медленное произношение) - отменяет обычный тап
  const longPressedRef = useRef(false);
  // Фокус клавиатурой - обводка (web)
  const [focused, setFocused] = useState(false);

  // Каскадное появление при новой раздаче (key = syl.id → remount)
  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withDelay(index * 70, withSpring(1, { damping: 10, stiffness: 180 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  // «Использованная» кнопка плавно тает (остаётся призраком, чтобы ряд не прыгал)
  useEffect(() => {
    used.value = withTiming(syl.used ? 1 : 0, { duration: syl.used ? 260 : 120 });
  }, [syl.used, used]);

  // Тряска при промахе (по токену - повторные промахи по той же кнопке тоже трясутся)
  useEffect(() => {
    if (wrong.token === 0 || wrong.id !== syl.id || reduceMotion) return;
    shake.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-5, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  }, [wrong, syl.id, reduceMotion, shake]);

  // Подсказка: пульс правильной кнопки, пока её не поставили
  const isHint = hintId === syl.id && !syl.used;
  useEffect(() => {
    if (!isHint || reduceMotion) {
      cancelAnimation(hintPulse);
      hintPulse.value = 1;
      return;
    }
    hintPulse.value = withRepeat(
      withSequence(withTiming(1.1, { duration: 340 }), withTiming(1, { duration: 340 })),
      -1,
      false,
    );
    return () => cancelAnimation(hintPulse);
  }, [isHint, reduceMotion, hintPulse]);

  const animStyle = useAnimatedStyle(() => ({
    // Использованный слог остаётся на месте (без уменьшения) - «призрак» с галочкой ✅
    opacity: enter.value * (dimmed ? 0.3 : 1),
    transform: [
      { scale: enter.value * press.value * hintPulse.value },
      { translateX: shake.value },
    ],
  }));
  // Текст «тает», но не исчезает полностью: 1 → 0.35
  const textFadeStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.65 * used.value }));

  return (
    <Reanimated.View style={animStyle}>
      <Pressable
        ref={buttonRef}
        disabled={syl.used || celebrating || dimmed}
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
          // Пружинка нажатия (блок E): damping 14 / stiffness 320 - как GameButton
          if (!reduceMotion) press.value = withSpring(0.96, { damping: 14, stiffness: 320 });
        }}
        onPressOut={() => {
          if (!reduceMotion) press.value = withSpring(1, { damping: 14, stiffness: 320 });
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={`Слог ${syl.text}`}
        style={[
          styles.syllableButton,
          {
            height,
            width,
            marginHorizontal: margin,
            // Кнопка по содержимому: «МА» уже, чем «МАШ» (крупнее - 1.5)
            minWidth: 56,
            paddingHorizontal: padH,
            borderRadius: radius,
            // Использованная - бледная подложка (2.1), текст гасится анимацией
            backgroundColor: syl.used ? hexToRgba(color, 0.35) : undefined,
          },
          isHint && styles.syllableHint,
          focused && !syl.used && !celebrating ? FOCUS_RING : null,
        ]}
      >
        {!syl.used && <BlockRim color={color} />}
        <Reanimated.Text style={[styles.syllableText, { fontSize: font }, textFadeStyle]}>
          {syl.text}
        </Reanimated.Text>
        {/* Галочка у использованного слога - яркая, ребёнку понятно «уже взяли» (2.1) */}
        {syl.used && <Text style={styles.syllableUsedCheck}>✅</Text>}
      </Pressable>
    </Reanimated.View>
  );
}

export default SyllableButton;
