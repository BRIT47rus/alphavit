import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { PianoKeyData } from '../../data/letterPianoData';

// ─────────────────────────────────────────────────────────
// Клавиша «Пианино»: прямоугольник с закруглённым низом, цвет - токен
// клавиши, буква/слог крупно `textOnAccent` (контраст 3.9–9.5:1).
//
// Анимации (built-in Animated - работает и на web, и на Android):
//  • нажатие - пружинка «уходит вниз» (translateY +4);
// reduceMotion - всё мгновенно (звук остаётся - это контент).
// ─────────────────────────────────────────────────────────

export type PianoKeyProps = {
  data: PianoKeyData;
  width: number;
  height: number;
  labelSize: number;
  reduceMotion: boolean;
  onPress?: () => void;
  onPressIn: () => void;
  onPressOut: () => void;
  accessibilityLabel: string;
};

const PRESS_DEPTH = 4;

export default function PianoKey({
  data,
  width,
  height,
  labelSize,
  reduceMotion,
  onPress,
  onPressIn,
  onPressOut,
  accessibilityLabel,
}: PianoKeyProps) {
  const pressed = useRef(new Animated.Value(0)).current;

  // Нажатие: пружинка вниз (reduceMotion - мгновенно)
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

  useEffect(
    () => () => {
      pressed.stopAnimation();
    },
    [pressed],
  );

  const translateY = useMemo(
    () => pressed.interpolate({ inputRange: [0, 1], outputRange: [0, PRESS_DEPTH] }),
    [pressed],
  );

  const label = data.kind === 'syllable' ? data.syllable : data.note;
  // Длинные слоги/ноты («Соль») - чуть меньше, чтобы не лезли на края.
  const fittedSize = label.length >= 4 ? Math.floor(labelSize * 0.85) : labelSize;

  return (
    <Animated.View
      style={[
        styles.keyWrap,
        { width, height, transform: [{ translateY }] },
      ]}
    >
      <Pressable
        style={[styles.key, { backgroundColor: data.color, borderRadius: SIZES.radiusSm }]}
        onPress={onPress}
        onPressIn={() => {
          setPressed(true);
          onPressIn();
        }}
        onPressOut={() => {
          setPressed(false);
          onPressOut();
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Нажми, чтобы сыграть"
        hitSlop={{ top: 2, bottom: 2, left: 2, right: 2 }}
      >
        <Animated.View style={styles.keyInner}>
          <Text
            style={[
              styles.label,
              { fontSize: fittedSize, color: APP_THEME.textOnAccent, lineHeight: fittedSize + 4 },
            ]}
          >
            {label}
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
    // Закруглённый низ - «пианинная» клавиша; верх почти прямой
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
  label: {
    fontWeight: 'bold',
  },
});
