import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { APP_THEME, FIGURE_COLORS } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useReduceMotion } from '../../utils/motion';
import { isVowel } from '../../utils/mazeEngine';

/**
 * Собранная буква летит от клетки лабиринта к слову в шапке.
 * Координаты - экранные (пиксели окна): обе точки меряются
 * measureInWindow в maze.tsx, поэтому эффект рисуется на корне экрана
 * и не обрезается рамкой поля.
 */
export type FlyLetterItem = {
  char: string;
  /** Экранная точка старта (центр клетки). */
  from: { x: number; y: number };
  /** Экранная точка финиша (центр слова в шапке). */
  to: { x: number; y: number };
  key: number;
};

export default function FlyLetter({
  item,
  onDone,
}: {
  item: FlyLetterItem;
  onDone: () => void;
}) {
  const t = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    if (reduceMotion) {
      done.current();
      return;
    }
    const flight = Animated.timing(t, {
      toValue: 1,
      duration: 520,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    flight.start(({ finished }) => {
      if (finished) done.current();
    });
    // Быстрый сбор двух букв: старый полёт не гасит новый.
    return () => flight.stop();
  }, [reduceMotion, t]);

  if (reduceMotion) return null;
  const dx = item.to.x - item.from.x;
  const dy = item.to.y - item.from.y;
  const warm = isVowel(item.char);

  return (
    <View pointerEvents="none" style={[styles.origin, { left: item.from.x - 18, top: item.from.y - 18 }]}>
      {/* Маленький золотой след отстаёт от буквы вдоль той же дуги. */}
      {[0.13, 0.065].map((lag, i) => (
        <Animated.View key={lag} style={[styles.trail, {
          opacity: t.interpolate({ inputRange: [0, 0.16, 0.68, 0.94, 1], outputRange: [0, 0.85, 0.85, 0, 0] }),
          transform: [
            { translateX: t.interpolate({ inputRange: [0, lag, 1 + lag], outputRange: [0, 0, dx] }) },
            { translateY: t.interpolate({ inputRange: [0, lag, 0.5 + lag, 1 + lag], outputRange: [0, 0, dy * 0.5 - 20, dy] }) },
            { scale: i ? 1 : 0.65 },
          ],
        }]} />
      ))}
      <Animated.View style={[styles.token, {
        opacity: t.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
        transform: [
          { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) },
          {
            translateY: t.interpolate({
              inputRange: [0, 0.5, 1],
              // Лёгкая дуга: чуть выше прямой, как подброшенное вверх.
              outputRange: [0, dy * 0.5 - 20, dy],
            }),
          },
          { scale: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1.15, 0.95, 0.55] }) },
        ],
      }]}>
        <LinearGradient colors={warm ? FIGURE_COLORS.cat : FIGURE_COLORS.cold} style={styles.face}>
          <Text style={[styles.char, { color: warm ? APP_THEME.mazeVowelText : APP_THEME.mazeConsonantText }]}>
            {item.char.toUpperCase()}
          </Text>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', width: 36, height: 36 },
  token: {
    ...StyleSheet.absoluteFill,
    ...SIZES.glowStar,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: APP_THEME.accentGold,
    borderBottomColor: APP_THEME.runBlockEdge,
    backgroundColor: APP_THEME.surfaceLight,
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    borderWidth: 1,
    borderColor: APP_THEME.surface,
  },
  char: { fontSize: 23, lineHeight: 28, fontWeight: '900' },
  trail: {
    position: 'absolute', top: 12, left: 12, width: 12, height: 12,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    backgroundColor: FIGURE_COLORS.gold[0],
    ...SIZES.glowStar,
  },
});
