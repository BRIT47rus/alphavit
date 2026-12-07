import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../utils/theme';

export type PulsePoint = { x: number; y: number } | null;

type Props = {
  /**
   * Номер вспышки: растёт на каждый верный ответ (0/null - не рисуем).
   * Растёт ВМЕСТЕ с точкой, поэтому точка в deps эффекта не нужна.
   */
  trigger: number;
  /** Точка тапа в координатах экрана (pageX/pageY из события нажатия). */
  point: PulsePoint;
  /** Цвет кольца - токен темы; по умолчанию акцент успеха. */
  color?: string;
  /** Конечный радиус кольца в px. */
  radius?: number;
  /** Задержка старта (мс) - для каскад из нескольких колец (волна 4). */
  delayMs?: number;
  reduceMotion: boolean;
};

/**
 * Радиальная волна от тапа при верном ответе (волна 3, 2026-12-07): кольцо
 * разлетается из точки касания за ~450 мс и гаснет. «Телесный» фидбек -
 * верный ответ подтверждается не только звуком и конфетти.
 *
 * • Animated (не Reanimated): слой один, вспышка - по тапу, не в 60 fps цикле.
 * • Хост стоит смонтированным всегда (opacity 0 вне анимации): без setState
 *   в эффекте; pointerEvents="none" - касаний не перехватывает.
 * • reduceMotion: не рисуем вовсе (звук/вибрация остаются).
 * • Точка приходит в координатах страницы - компонент кладётся в корень
 *   экрана (SafeArea на вебе = 0).
 */
export default function RadialPulse({
  trigger,
  point,
  color = APP_THEME.accentGreen,
  radius = 120,
  delayMs = 0,
  reduceMotion,
}: Props) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!trigger || !point || reduceMotion) return;
    scale.setValue(0);
    opacity.setValue(0.75);
    const anim = Animated.parallel([
      // delay - внутри timing: каскад колец стартует со сдвигом (волна 4)
      Animated.timing(scale, { toValue: 1, duration: 450, delay: delayMs, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 450, delay: delayMs, useNativeDriver: true }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
    // point идёт в паре с trigger - отдельной зависимости не требует
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger, reduceMotion, delayMs]);

  if (!point || reduceMotion) return null;
  const size = radius * 2;
  return (
    <View
      pointerEvents="none"
      style={[styles.host, { left: point.x - radius, top: point.y - radius, width: size, height: size }]}
    >
      <Animated.View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth: 6,
          borderColor: color,
          opacity,
          transform: [{ scale }],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
