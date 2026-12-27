/**
 * Открытая буква на городском уровне: цветной кружок с буквой и подпись-слово.
 * Появляется с пружинкой на месте предмета-прятки; повторный тап по кружку
 * проигрывает букву и слово заново (`pulseTick`).
 */
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { LETTER_COLORS } from '../../utils/studyColors';
import type { CityLetterPlacement } from '../../data/cityScene';

type Props = {
  placement: CityLetterPlacement;
  left: number;
  top: number;
  /** Ширина обёртки (кружок + подпись по центру). */
  width: number;
  /** Диаметр кружка в px слоя сцены. */
  diameter: number;
  /** Тик повторного прослушивания. */
  pulseTick: number;
  reduceMotion: boolean;
};

export default function LetterBadge({ placement, left, top, width, diameter, pulseTick, reduceMotion }: Props) {
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0.2)).current;
  const bouncedMount = useRef(false);

  useEffect(() => {
    if (reduceMotion) {
      pop.setValue(1);
      return;
    }
    if (!bouncedMount.current) {
      bouncedMount.current = true;
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 170, useNativeDriver: true }).start();
      return;
    }
    pop.stopAnimation();
    pop.setValue(1);
    Animated.sequence([
      Animated.timing(pop, { toValue: 1.16, duration: 110, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
    ]).start();
  }, [pop, pulseTick, reduceMotion]);

  const letterSize = Math.max(24, Math.round(diameter * 0.56));
  const wordSize = Math.max(10, Math.min(16, Math.round(diameter * 0.2)));
  const circleColor = LETTER_COLORS[placement.letter] ?? APP_THEME.accentGold;
  const wordText = placement.word.toLowerCase();

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          left,
          top,
          width,
          zIndex: 30,
          transform: [{ scale: pop }],
        },
      ]}
    >
      <View
        style={[
          styles.circle,
          SIZES.shadowMd,
          {
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: circleColor,
            borderWidth: Math.max(2, Math.round(diameter * 0.045)),
          },
        ]}
      >
        <Text
          style={{
            fontSize: letterSize,
            lineHeight: Math.round(letterSize * 1.05),
            fontWeight: '900',
            color: APP_THEME.textOnAccent,
          }}
          numberOfLines={1}
        >
          {placement.letter}
        </Text>
      </View>
      <View style={[styles.wordPill, SIZES.shadowSm]}>
        <Text
          style={{
            fontSize: wordSize,
            lineHeight: Math.round(wordSize * 1.25),
            fontWeight: '800',
            color: APP_THEME.textPrimary,
          }}
          numberOfLines={1}
        >
          {wordText}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: APP_THEME.surface,
  },
  wordPill: {
    marginTop: 4,
    maxWidth: '100%',
    backgroundColor: APP_THEME.glassSolid,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
  },
});
