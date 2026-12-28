// Слот для слога - субкомпонент экрана «Собери слово». Разнесено из
// src/app/build-word.tsx, поведение (Reanimated-значения, эффекты) не изменено.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Text, StyleSheet, TouchableOpacity, View, type ViewStyle } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { syllableColor } from '../../utils/buildWordColors';
import BlockRim from './BlockRim';
import type { ShuffledSyllable, TouchableOpacityRef } from './types';

// Фокус клавиатурой - обводка accentBlue (web, паттерн PressButton).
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
  slot: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotEmpty: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    borderStyle: 'dashed',
    // Мягкая подложка пустых слотов (блок E, по аналогии со study)
    ...SIZES.shadowSm,
  },
  slotFilled: {
    ...SIZES.shadowMd,
  },
  slotText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  slotInner: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotNumber: {
    position: 'absolute',
    top: 4,
    left: 6,
    fontSize: 14,
    fontWeight: '600',
    color: APP_THEME.slotNumberText,
  },
  slotDot: {
    color: APP_THEME.borderWarm,
  },
  slotUndo: {
    position: 'absolute',
    top: 2,
    right: 4,
    opacity: 0.7,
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

type WordSlotProps = {
  index: number;
  syllable: ShuffledSyllable | null;
  isNext: boolean;
  celebrating: boolean;
  width: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  /** Токен кнопки 💡 - инкремент запускает тройной пульс следующего слота */
  pulseToken: number;
  /** Цвет обводки «следующего» слота = цвет правильного слога (2.7); null → accentBlue */
  correctColor: string | null;
  reduceMotion: boolean;
  onPress: () => void;
  /** Для measureInWindow - цель полёта слога */
  slotRef: (el: TouchableOpacityRef | null) => void;
};

function WordSlot({
  index,
  syllable,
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
}: WordSlotProps) {
  // Заполнение: entrance scale 0.6 → 1 (fill 0 → 1); в победном пульсе fill уходит выше 1
  const fill = useSharedValue(1);
  const flash = useSharedValue(0);
  // Нажатие: пружинка сжатия (блок E, как GameButton/SyllableButton)
  const press = useSharedValue(1);
  // Пульс «следующего» слота - подсказка «сюда кладём» (не пульсирует, когда слово собрано)
  const pulse = useSharedValue(1);
  // Фокус клавиатурой - обводка (web)
  const [focused, setFocused] = useState(false);
  const prevIdRef = useRef<number | null>(syllable ? syllable.id : null);

  // Слог встал: пружинка + вспышка
  useEffect(() => {
    const id = syllable ? syllable.id : null;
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
  }, [syllable, fill, flash, reduceMotion]);

  // Пульс следующего пустого слота - только пока есть куда класть
  useEffect(() => {
    if (!isNext || celebrating || syllable || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 650, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [isNext, celebrating, syllable, reduceMotion, pulse]);

  // Победный «хоровод» заполненных слотов
  useEffect(() => {
    if (!celebrating || !syllable) return;
    if (reduceMotion) {
      fill.value = 1;
      return;
    }
    fill.value = withSequence(
      withTiming(1.18, { duration: 260 }),
      withTiming(1, { duration: 260 }),
      withDelay(140, withTiming(1.18, { duration: 260 })),
      withTiming(1, { duration: 260 }),
    );
  }, [celebrating, syllable, reduceMotion, fill]);

  // 💡 Подсказка: тройной пульс следующего слота (по токену)
  useEffect(() => {
    if (!pulseToken || !isNext || syllable || reduceMotion) return;
    fill.value = withSequence(
      withTiming(1.18, { duration: 220 }),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.18, { duration: 220 })),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.18, { duration: 220 })),
      withTiming(1, { duration: 220 }),
    );
    // Намеренно только pulseToken: реагируем на каждый инкремент кнопки 💡
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseToken]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: 0.6 + 0.4 * fill.value },
      { scale: pulse.value },
      { scale: press.value },
    ],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  return (
    <Reanimated.View style={fillStyle}>
      <TouchableOpacity
        ref={slotRef}
        activeOpacity={0.8}
        onPress={onPress}
        onPressIn={() => {
          if (!reduceMotion) press.value = withSpring(0.96, { damping: 14, stiffness: 320 });
        }}
        onPressOut={() => {
          if (!reduceMotion) press.value = withSpring(1, { damping: 14, stiffness: 320 });
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={
          syllable
            ? `Слот ${index + 1}, слог ${syllable.text}. Нажми, чтобы вернуть`
            : `Слот ${index + 1}, пустой`
        }
        style={[
          styles.slot,
          {
            minWidth: width,
            height,
            borderRadius: radius,
            marginHorizontal: margin,
          },
          syllable
            ? styles.slotFilled
            : [
                styles.slotEmpty,
                // Обводка следующего слота - цветом правильного слога (2.7)
                isNext && !celebrating && { borderColor: correctColor ?? APP_THEME.accentBlue },
              ],
          focused ? FOCUS_RING : null,
        ]}
      >
        {syllable ? (
          <>
            <BlockRim color={syllableColor(syllable.sound)} />
            <Text style={[styles.slotText, { fontSize: Math.min(font, width * 0.97 / syllable.text.length) }]}>{syllable.text}</Text>
            {!celebrating && <Text style={[styles.slotUndo, { fontSize: Math.max(12, font * 0.4) }]}>↩️</Text>}
          </>
        ) : (
          <View style={styles.slotInner}>
            <Text style={styles.slotNumber}>{index + 1}</Text>
            <Text style={styles.slotDot}>•</Text>
          </View>
        )}
        {syllable && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.slotFlash,
              { borderRadius: radius },
              flashStyle,
            ]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

export default WordSlot;
