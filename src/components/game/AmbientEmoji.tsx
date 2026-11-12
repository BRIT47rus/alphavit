import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';

/**
 * Полупрозрачность: видно, но не мешает искать букву (план фазы 3 v2).
 */
const AMBIENT_OPACITY = 0.45;
/** Отступ клампинга по вертикали (глиф не наезжает на край экрана). */
const CLAMP_MARGIN = 8;

/**
 * Ambient-эмодзи при старте задания «Найди букву» (запрос владельца v2):
 * одно крупное полупрозрачное эмодзи буквы медленно плывёт через весь экран
 * по синусоиде. Не мешает тапам (pointerEvents=none), VoiceOver/TalkBack
 * молчат (accessible=false). «Уменьшить движение» — родитель не рендерит.
 */
export default function AmbientEmoji({
  emoji,
  bounds,
}: {
  emoji: string;
  /** Границы экрана для траектории/клампинга (useWindowDimensions) */
  bounds: { width: number; height: number };
}) {
  // Крупнее burst (24–32 px): 36–48 px, видно сквозь контент.
  const size = Math.min(48, Math.max(36, Math.round(bounds.width / 20)));
  // Случайность полёта — один раз на монтаж (перерендеры не меняют траекторию).
  const [flight] = useState(() => ({
    // Один цикл — 7–10 с: медленно, не отвлекает (план 3.1).
    cycleMs: 7000 + Math.random() * 3000,
    // Направление и вертикальный «этаж» — чтобы не приедалось; этаж чуть
    // выше центра (0.25–0.5 высоты) — на 568×320 реже наезжает на ряд кнопок.
    ltr: Math.random() > 0.5,
    phase: Math.random() * Math.PI * 2,
    baseYFrac: 0.25 + Math.random() * 0.25,
  }));
  // Прогресс цикла 0→2π, линейно и бесконечно; из него считаются и X, и Y.
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withRepeat(
      withTiming(Math.PI * 2, { duration: flight.cycleMs, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(p);
  }, [p, flight]);

  const style = useAnimatedStyle(() => {
    // Клампинг глифа — как в FlyingEmojiBurst (глиф ~1.36× fontSize):
    // по вертикали не выходим за экран, по горизонтали плывём «сквозь»
    // экран (заход/выход за края — так задумано, глиф успевает выйти).
    const halfY = size * 0.6 + CLAMP_MARGIN;
    const xStart = flight.ltr ? -size : bounds.width + size;
    const xEnd = flight.ltr ? bounds.width + size : -size;
    const x = xStart + ((xEnd - xStart) * p.value) / (Math.PI * 2);
    const baseY = Math.max(bounds.height * flight.baseYFrac, halfY);
    const amp = Math.max(
      0,
      Math.min(bounds.height * 0.18, bounds.height / 2 - halfY),
    );
    const y = Math.min(
      Math.max(baseY + amp * Math.sin(p.value + flight.phase), halfY),
      bounds.height - halfY,
    );
    return {
      opacity: AMBIENT_OPACITY,
      transform: [
        { translateX: x - size / 2 },
        { translateY: y - size / 2 },
      ],
    };
  });

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Animated.Text style={[styles.emoji, { fontSize: size, lineHeight: size * 1.2 }, style]}>
        {emoji}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  emoji: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
