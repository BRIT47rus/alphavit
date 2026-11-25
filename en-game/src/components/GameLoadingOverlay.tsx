import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import GradientBackground from './GradientBackground';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

/**
 * Блокирующий экран загрузки игры (волна 2026-11-09): показывается над
 * игровым экраном, пока не готов «пакет этой игры» (mp3 слов/слогов -
 * `preloadRouteCapped` в `_layout`). Игра под ним уже монтируется -
 * оверлей только перехватывает касания (`pointerEvents="auto"`) и гаснет
 * fade-out'ом по готовности.
 *
 * • Текст «Загружаем игру…» - для родителя; ребёнку 2–7 лет он не озвучивается
 * (TTS нет осознанно: загрузка - не задание). Ребёнку - точки и полоса.
 * • Прогресс реальный (файлы пакета), пока пакет не доложил первый файл -
 * полоса скрыта, играют только точки.
 * • reduceMotion: без пульсации точек и fade'ов - мгновенные состояния.
 * • Потолок ожидания (6 с) - на стороне `_layout`: оверлей снимется
 * принудительно, а недогруженное дообслужится по требованию.
 */

export type GameLoadingProgress = { done: number; total: number } | null;

type Props = {
  visible: boolean;
  progress: GameLoadingProgress;
};

/** Три пружинящие точки - как на статичном boot-splash, но на RN Animated. */
function PulsingDots({ reduceMotion }: { reduceMotion: boolean }) {
  const values = useRef<Animated.Value[]>(
    Array.from({ length: 3 }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (reduceMotion) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const stops: (() => void)[] = [];
    values.forEach((value, i) => {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration: 480,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 480,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      timers.push(
        setTimeout(() => {
          anim.start();
          stops.push(() => anim.stop());
        }, i * 160),
      );
    });
    return () => {
      timers.forEach(clearTimeout);
      stops.forEach((stop) => stop());
    };
  }, [reduceMotion, values]);

  return (
    <View style={styles.dots}>
      {values.map((value, i) => (
        <Animated.View
          key={i}
          style={
            reduceMotion
              ? [styles.dot, styles.dotStatic]
              : [
                  styles.dot,
                  {
                    opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
                    transform: [
                      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) },
                    ],
                  },
                ]
          }
        />
      ))}
    </View>
  );
}

export default function GameLoadingOverlay({ visible, progress }: Props) {
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  // «Когда-нибудь показывался»: до первого гейта слой вообще не рендерится.
  // ref, а не setState - setState в эффекте даёт каскад рендеров (линт).
  const everShown = useRef(false);
  everShown.current = everShown.current || visible;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(visible ? 1 : 0);
      return;
    }
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: visible ? 160 : 220,
      useNativeDriver: true,
    }).start();
  }, [visible, reduceMotion, opacity]);

  if (!everShown.current) return null;

  const pct = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, { opacity }]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityViewIsModal={visible}
      accessibilityLabel="Загрузка игры"
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    >
      <GradientBackground animated={!reduceMotion}>
        <View style={styles.center}>
          <PulsingDots reduceMotion={reduceMotion} />
          {pct !== null && (
            <View
              style={styles.bar}
              accessibilityRole="progressbar"
              accessibilityLabel="Загрузка игры"
              accessibilityValue={{ min: 0, max: 100, now: pct }}
            >
              <View style={[styles.barFill, { width: `${Math.max(8, pct)}%`}]} />
            </View>
          )}
          <Text style={styles.caption}>Загружаем игру…</Text>
        </View>
      </GradientBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 1000,
    elevation: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  dots: {
    flexDirection: 'row',
    gap: 14,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentPeriwinkle,
  },
  dotStatic: {
    opacity: 0.8,
  },
  bar: {
    width: '72%',
    maxWidth: 420,
    height: 16,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.glassLight,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentViolet,
  },
  caption: {
    fontSize: 17,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
});
