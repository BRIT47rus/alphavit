import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { PianoKeyData } from '../../data/letterPianoData';

// ─────────────────────────────────────────────────────────
// Клавиша «Пианино»: прямоугольник с закруглённым низом, цвет — токен
// клавиши, буква крупно `textOnAccent` (контраст 3.9–9.5:1, как у
// подложек LETTER_COLORS).
//
// Анимации (built-in Animated — работает и на web, и на Android):
//  • нажатие — пружинка «уходит вниз» (translateY +4);
//  • пульс — текущая буква задания (постоянно) или подсказка (2 цикла);
//  • тряска — неверный тап (wrongEpoch инкрементится родителем).
// reduceMotion — всё мгновенно (звук остаётся — это контент).
// ─────────────────────────────────────────────────────────

export type PianoKeyProps = {
  data: PianoKeyData;
  width: number;
  height: number;
  letterSize: number;
  /** Текущая буква задания («Сыграй») — постоянный мягкий пульс. */
  isCurrent: boolean;
  /** Подсказка после 3 ошибок / idle — пульс 2 цикла. */
  isHint: boolean;
  /** Меняется на каждый неверный тап по ЭТОЙ клавише → тряска. */
  wrongEpoch: number;
  reduceMotion: boolean;
  onPress: () => void;
};

const PRESS_DEPTH = 4;
const HINT_CYCLES = 2;
const HINT_CYCLE_MS = 450;

export default function PianoKey({
  data,
  width,
  height,
  letterSize,
  isCurrent,
  isHint,
  wrongEpoch,
  reduceMotion,
  onPress,
}: PianoKeyProps) {
  const pressed = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const wrongAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  // Нажатие: пружинка вниз (reduceMotion — мгновенно)
  const setPressed = (down: boolean) => {
    const to = down ? 1 : 0;
    if (reduceMotion) {
      pressed.setValue(to);
      return;
    }
    pressed.stopAnimation();
    if (down) {
      Animated.spring(pressed, { toValue: to, friction: 5, tension: 260, useNativeDriver: true }).start();
    } else {
      Animated.timing(pressed, { toValue: to, duration: 90, useNativeDriver: true }).start();
    }
  };

  // Пульс: текущая буква — бесконечно, подсказка — 2 цикла
  useEffect(() => {
    if ((!isCurrent && !isHint) || reduceMotion) {
      pulse.setValue(1);
      return;
    }
    if (isCurrent) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.06, duration: 380, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 380, useNativeDriver: true }),
        ]),
      );
      anim.start();
      return () => anim.stop();
    }
    // Подсказка: ровно HINT_CYCLES цикла и стоп на 1
    const cycle = Animated.sequence([
      Animated.timing(pulse, { toValue: 1.06, duration: HINT_CYCLE_MS / 2, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: HINT_CYCLE_MS / 2, useNativeDriver: true }),
    ]);
    const anim = Animated.sequence(Array.from({ length: HINT_CYCLES }, () => cycle));
    anim.start(() => pulse.setValue(1));
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCurrent, isHint, reduceMotion]);

  // Тряска неверного тапа: ±6 px → 0 (reduceMotion — не трясём)
  useEffect(() => {
    if (wrongEpoch === 0 || reduceMotion) return;
    wrongAnimRef.current?.stop();
    shake.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(shake, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 4, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]);
    wrongAnimRef.current = anim;
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrongEpoch, reduceMotion]);

  useEffect(
    () => () => {
      pressed.stopAnimation();
      pulse.stopAnimation();
      shake.stopAnimation();
    },
    [pressed, pulse, shake],
  );

  const translateY = pressed.interpolate({ inputRange: [0, 1], outputRange: [0, PRESS_DEPTH] });
  const translateX = shake;

  return (
    <Animated.View
      style={[
        styles.keyWrap,
        { width, height, transform: [{ translateY }, { translateX }] },
      ]}
    >
      <Pressable
        style={[styles.key, { backgroundColor: data.color, borderRadius: SIZES.radiusSm }]}
        onPressIn={() => {
          setPressed(true);
          onPress();
        }}
        onPressOut={() => setPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={`Клавиша ${data.letter}, нота ${data.note}`}
        accessibilityHint="Нажми, чтобы сыграть"
        hitSlop={{ top: 2, bottom: 2, left: 2, right: 2 }}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.keyInner, { transform: [{ scale: pulse }] }]}
        >
          <Text
            style={[
              styles.letter,
              { fontSize: letterSize, color: APP_THEME.textOnAccent, lineHeight: letterSize + 4 },
            ]}
          >
            {data.letter}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  keyWrap: {
    justifyContent: 'flex-end',
  },
  key: {
    flex: 1,
    // Закруглённый низ — «пианинная» клавиша; верх почти прямой
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  keyInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: 'bold',
  },
});
