import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  withDelay,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';

/** Длительность полёта по умолчанию (волна v2: 1800 мс - эмодзи летят, пока
 *  звучит озвучка; было 1000 мс при паузе 1800). Переопределяется пропом
 *  flightMs (build-word: 1200 - слово уже собрано, праздник короче). */
export const DEFAULT_FLIGHT_MS = 1800;
/** Стаггер: каждый следующий эмодзи стартует позже (не «залп»). */
const STAGGER_MS = 40;
/** Клампинг: эмодзи не вылетают за экран (568×320 - важно) */
const CLAMP_MARGIN = 18;

type Point = { x: number; y: number };

/** Один летящий эмодзи: радиальный полёт от точки + fade in/hold/fade out.
 *  Анимации - shared-значения из эффекта (паттерн AnimatedOptionButton/
 *  AmbientEmoji): worklet-созданные withDelay-анимации на web (Reanimated 4)
 *  не заводятся - burst «зависал» в конечных значениях (замер 2026-11-12 v2). */
function BurstEmoji({
  char,
  dx,
  dy,
  size,
  left,
  top,
  delay,
  flightMs,
}: {
  char: string;
  dx: number;
  dy: number;
  size: number;
  left: number;
  top: number;
  /** Стаггер запуска (мс) - не все одновременно. */
  delay: number;
  /** Длительность полёта (мс) - проп flightMs родителя. */
  flightMs: number;
}) {
  // Полёт: 0 → dx/dy (out-cubic). Прозрачность: 0→1 (150) → hold → 0 (450).
  // Масштаб: 0.5→1 (150) → hold → 0.6 (конец).
  const fadeHoldMs = Math.max(0, flightMs - 600);
  const flyX = useSharedValue(0);
  const flyY = useSharedValue(0);
  const fade = useSharedValue(0);
  const scale = useSharedValue(0.5);

  useEffect(() => {
    flyX.value = withDelay(delay, withTiming(dx, { duration: flightMs, easing: Easing.out(Easing.cubic) }));
    flyY.value = withDelay(delay, withTiming(dy, { duration: flightMs, easing: Easing.out(Easing.cubic) }));
    fade.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: fadeHoldMs }),
        withTiming(0, { duration: 450 }),
      ),
    );
    scale.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: fadeHoldMs }),
        withTiming(0.6, { duration: 450 }),
      ),
    );
    return () => {
      cancelAnimation(flyX);
      cancelAnimation(flyY);
      cancelAnimation(fade);
      cancelAnimation(scale);
    };
  }, [flyX, flyY, fade, scale, dx, dy, delay, flightMs, fadeHoldMs]);

  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateX: flyX.value },
      { translateY: flyY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[styles.emoji, { left, top, fontSize: size, lineHeight: size * 1.2 }, style]}
    >
      {char}
    </Animated.Text>
  );
}

/**
 * Праздник угаданной буквы: эмодзи этой буквы разлетаются радиально от центра
 * угаданной кнопки (координаты окна - measureInWindow). Только на web/native
 * без «Уменьшить движение»: при reduceMotion родитель не рендерит компонент.
 * Декор: VoiceOver/TalkBack не читают (accessible=false).
 */
export default function FlyingEmojiBurst({
  emojis,
  origin,
  bounds,
  size,
  flightMs = DEFAULT_FLIGHT_MS,
  radiusFactor = 0.55,
  onDone,
}: {
  emojis: string[];
  /** Центр угаданной кнопки в координатах окна */
  origin: Point;
  /** Границы экрана для клампинга (useWindowDimensions) */
  bounds: { width: number; height: number };
  /** Размер эмодзи 24–32 px (на 568×320 карточки маленькие - не 40) */
  size: number;
  /** Длительность полёта (мс); по умолчанию 1800 (game/missing-letter) */
  flightMs?: number;
  /** Радиус разлёта в долях меньшей стороны экрана; по умолчанию 0.55 */
  radiusFactor?: number;
  /** Конец полёта - для очистки, если родителю нужно раньше таймера раунда */
  onDone?: () => void;
}) {
  useEffect(() => {
    if (!onDone) return undefined;
    // Конец полёта последнего эмодзи (стаггер) - для очистки, если родителю
    // нужно раньше таймера раунда
    const t = setTimeout(onDone, flightMs + STAGGER_MS * emojis.length + 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onDone]);

  // Цели полёта считаются ОДИН РАЗ на burst (примитивные deps): случайная
  // дистанция и клампинг не должны пересчитываться при перерисовке родителя
  // посреди праздника (unmount видео-реакции ~1850 мс) - иначе props dx/dy
  // меняются и эффект BurstEmoji перезапускает полёт с середины (замер v2).
  const targets = useMemo(
    () =>
      emojis.map((char, i) => {
        // Радиальный burst (по умолчанию до краёв экрана - волна v2; было
        // 80–120 px): доля меньшей стороны, у каждого - 70–100% от неё
        // (разлёт «облаком»).
        const maxDist = Math.min(bounds.width, bounds.height) * radiusFactor;
        const distance = maxDist * (0.7 + Math.random() * 0.3);
        const count = emojis.length;
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        let dx = Math.cos(angle) * distance;
        let dy = Math.sin(angle) * distance;
        // Клампинг в границы экрана (568×320 - важно). Глиф эмодзи шире
        // fontSize (~1.36×, замер 768×1024: 🌹 38px при 28), поэтому к отступу
        // добавляем полу-ширину/полу-высоту глифа - визуальный правый/нижний
        // край не выходит за экран.
        const halfX = size * 0.7;
        const halfY = size * 0.6;
        const mx = CLAMP_MARGIN + halfX;
        const my = CLAMP_MARGIN + halfY;
        const fx = Math.min(
          Math.max(origin.x + dx, mx),
          Math.max(bounds.width - mx, mx),
        );
        const fy = Math.min(
          Math.max(origin.y + dy, my),
          Math.max(bounds.height - my, my),
        );
        return { char, dx: fx - origin.x, dy: fy - origin.y, delay: i * STAGGER_MS };
      }),
    // примитивные deps: bounds приходит объектом на каждый рендер родителя
    [emojis, origin.x, origin.y, bounds.width, bounds.height, size, radiusFactor],
  );

  if (targets.length === 0) return null;

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {targets.map(({ char, dx, dy, delay }, i) => {
        return (
          <BurstEmoji
            key={`${char}-${i}`}
            char={char}
            dx={dx}
            dy={dy}
            size={size}
            left={origin.x - size / 2}
            top={origin.y - size / 2}
            delay={delay}
            flightMs={flightMs}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  emoji: {
    position: 'absolute',
  },
});
