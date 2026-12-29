/**
 * Подкомпоненты экрана «Словарные слова» (волна разноса 2026-12-04):
 * бейдж SRS, звезда итогов, точка прогресса, блок фидбека и анимированный
 * прогресс-бар. Все - чистые (только пропсы), стили - VOCAB_STYLES.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { useReduceMotion } from '../../utils/motion';
import { VOCAB_STYLES as styles } from './vocabStyles';

/** Бейдж SRS у выученного слова: «повторить сегодня» / «через N дн.». */
export function SrsBadge({ label, urgent, delay }: { label: string; urgent: boolean; delay: number }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    const spring = Animated.spring(scale, {
      toValue: 1,
      delay,
      friction: 5,
      tension: 170,
      useNativeDriver: true,
    });
    spring.start();
    return () => spring.stop();
  }, [delay, reduceMotion, scale]);
  return (
    <Animated.Text
      style={[
        styles.srsBadge,
        { color: urgent ? APP_THEME.redTextDark : APP_THEME.textMuted, transform: [{ scale }] },
      ]}
    >
      {label}
    </Animated.Text>
  );
}

/** Звезда итогов: появляется пружинкой одна за другой. */
export function PopStar({ index, filled }: { index: number; filled: boolean }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    const spring = Animated.spring(scale, {
      toValue: 1,
      delay: 220 + index * 190,
      friction: 4,
      tension: 170,
      useNativeDriver: true,
    });
    spring.start();
    return () => spring.stop();
  }, [index, reduceMotion, scale]);
  return (
    <Animated.Text
      style={[
        styles.star,
        { color: filled ? APP_THEME.star : APP_THEME.textSoft, transform: [{ scale }] },
      ]}
    >
      ★
    </Animated.Text>
  );
}

/** Текущая точка прогресса раунда: мягко пульсирует. */
export function PulsingDot({ style }: { style: object }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.35, duration: 700, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, scale]);
  return <Animated.View style={[style, { transform: [{ scale }] }]} />;
}

/** Блок фидбека: выезжает снизу; на ошибке - короткая встряска. */
export function FeedbackBlock({
  correct,
  style,
  children,
}: {
  correct: boolean;
  style: object;
  children: React.ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const appear = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      appear.setValue(1);
      shake.setValue(0);
      return;
    }
    const entrance = Animated.timing(appear, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    if (correct) {
      entrance.start();
      return () => entrance.stop();
    }
    // Ошибка: въезжает и встряхивается.
    const steps: Animated.CompositeAnimation[] = [];
    for (const value of [-6, 6, -4, 4, 0]) {
      steps.push(Animated.timing(shake, { toValue: value, duration: 55, useNativeDriver: true }));
    }
    const shakeSequence = Animated.sequence(steps);
    entrance.start();
    shakeSequence.start();
    return () => {
      entrance.stop();
      shakeSequence.stop();
    };
  }, [appear, correct, reduceMotion, shake]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: appear,
          transform: [
            {
              translateY: appear.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
            { translateX: shake },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// ─── Анимированный прогресс-бар «Выучено слов» ───────────

export function AnimatedStatsBar({
  pct,
  trackStyle,
  fillStyle,
  reduceMotion,
}: {
  pct: number;
  trackStyle: object;
  fillStyle: object;
  reduceMotion: boolean;
}) {
  const [trackW, setTrackW] = useState(0);
  const fillW = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = Math.round((pct / 100) * trackW);
    if (reduceMotion) {
      fillW.setValue(target);
      return;
    }
    Animated.timing(fillW, {
      toValue: target,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [fillW, pct, reduceMotion, trackW]);

  return (
    <View style={[trackStyle]} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
      <Animated.View style={[fillStyle, { width: fillW }]} />
    </View>
  );
}
