import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import type { PixelPoint } from '../../utils/snakeEngine';

/**
 * Стрелка-подсказка: стоит рядом с буквой со стороны змейки и указывает
 * на неё. Появляется, если ребёнок не нажимал управление 10 секунд.
 * Правка B: from/to в ПИКСЕЛЯХ (голова змейки и центр клетки буквы).
 */
export function HintArrow({
  from,
  to,
  cell,
  boardW,
  boardH,
  reduceMotion,
}: {
  from: PixelPoint;
  to: PixelPoint;
  cell: number;
  boardW: number;
  boardH: number;
  reduceMotion: boolean;
}) {
  const fromCx = from.x;
  const fromCy = from.y;
  const toCx = to.x;
  const toCy = to.y;

  // Направление «от змейки к букве»
  const angle = Math.atan2(toCy - fromCy, toCx - fromCx);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const arrow = Math.max(20, Math.min(cell, 34));
  // Стрелка рядом с буквой, но со стороны змейки (букву не перекрывает)
  const cx = toCx - cosA * cell * 1.55;
  const cy = toCy - sinA * cell * 1.55;
  const left = Math.max(0, Math.min(boardW - arrow, cx - arrow / 2));
  const top = Math.max(0, Math.min(boardH - arrow, cy - arrow / 2));

  const bob = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.28, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 450, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, cell, reduceMotion]);

  // Покачивание вдоль оси стрелки - «иди сюда»
  const bobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cosA * bob.value }, { translateY: sinA * bob.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left, top, width: arrow, height: arrow, alignItems: 'center', justifyContent: 'center' },
        bobStyle,
      ]}
    >
      <Text
        style={{
          fontSize: arrow * 0.85,
          transform: [{ rotate: `${(angle * 180) / Math.PI}deg` }],
        }}
      >
        ➡️
      </Text>
    </Animated.View>
  );
}

/**
 * 2.4: ПОСТОЯННАЯ тонкая пунктирная линия от головы змейки к целевой букве
 * (opacity 0.25) - ребёнок всегда видит, куда искать, не дожидаясь
 * HintArrow через 10 с. Точки лежат по линейной интерполяции «голова →
 * центр буквы»; при reduceMotion - та же статичная линия.
 * Линия рисуется только когда буква дальше полутора клеток (вплотную - шум).
 */
export function GuidelineDots({
  from,
  to,
  cell,
}: {
  from: PixelPoint;
  to: PixelPoint;
  cell: number;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < cell * 1.5) return null;

  const n = Math.max(4, Math.min(14, Math.round(dist / (cell * 0.45))));
  const dot = Math.max(3, cell * 0.09);

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { zIndex: 55 }]}
      accessibilityLabel="Линия-подсказка к букве"
    >
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / (n + 1);
        return (
          <View
            key={`dot-${i}`}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: from.x + dx * t - dot / 2,
              top: from.y + dy * t - dot / 2,
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: APP_THEME.textDark,
              opacity: 0.25,
            }}
          />
        );
      })}
    </View>
  );
}

/**
 * Этап 3: пульсирующая стрелка у края холста - буква стоит в крайнем
 * столбце, значит возможен wrap-around: стрелка подсказывает, что «за
 * краем» есть выход с противоположной стороны. Без текста (ребёнок
 * не читает), только пульс; при «Уменьшить движение» - статичная.
 */
export function EdgeLetterArrow({
  side,
  top,
  cell,
  reduceMotion,
}: {
  side: 'left' | 'right';
  top: number;
  cell: number;
  reduceMotion: boolean;
}) {
  const pulse = useSharedValue(0.5);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 0.9;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.45, { duration: 700, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const size = Math.max(16, cell * 0.45);

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top,
          fontSize: size,
          ...(side === 'left' ? { left: 2 } : { right: 2, transform: [{ rotate: '180deg' }] }),
        },
        style,
      ]}
    >
      ➡️
    </Animated.Text>
  );
}
