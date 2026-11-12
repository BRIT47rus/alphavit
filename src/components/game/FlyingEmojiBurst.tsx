import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

/** Длительность полёта (волна v2: 1800 мс — эмодзи летят, пока звучит озвучка;
 *  было 1000 мс при паузе 1800). */
const FLIGHT_MS = 1800;
/** Стаггер: каждый следующий эмодзи стартует позже (не «залп»). */
const STAGGER_MS = 40;
/** Клампинг: эмодзи не вылетают за экран (568×320 — важно) */
const CLAMP_MARGIN = 18;

type Point = { x: number; y: number };

/** Один летящий эмодзи: радиальный полёт от точки + fade in/hold/fade out. */
function BurstEmoji({
  char,
  dx,
  dy,
  size,
  left,
  top,
  delay,
}: {
  char: string;
  dx: number;
  dy: number;
  size: number;
  left: number;
  top: number;
  /** Стаггер запуска (мс) — не все одновременно. */
  delay: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: FLIGHT_MS - 600 }),
        withTiming(0, { duration: 450 }),
      ),
    ),
    transform: [
      // Полёт — withTiming out(cubic) (не spring — плавнее для «полёта»)
      { translateX: withDelay(delay, withTiming(dx, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) })) },
      { translateY: withDelay(delay, withTiming(dy, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) })) },
      {
        scale: withDelay(
          delay,
          withSequence(
            withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: FLIGHT_MS - 600 }),
            withTiming(0.6, { duration: 450 }),
          ),
        ),
      },
    ],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        styles.emoji,
        // До старта анимации эмодзи невидим (opacity 0 / scale 0.5) —
        // нет вспышки в точке старта, полёт растёт из 0.5 (план фазы 2 v2).
        { left, top, fontSize: size, lineHeight: size * 1.2, opacity: 0, transform: [{ scale: 0.5 }] },
        style,
      ]}
    >
      {char}
    </Animated.Text>
  );
}

/**
 * Праздник угаданной буквы: эмодзи этой буквы разлетаются радиально от центра
 * угаданной кнопки (координаты окна — measureInWindow). Только на web/native
 * без «Уменьшить движение»: при reduceMotion родитель не рендерит компонент.
 * Декор: VoiceOver/TalkBack не читают (accessible=false).
 */
export default function FlyingEmojiBurst({
  emojis,
  origin,
  bounds,
  size,
  onDone,
}: {
  emojis: string[];
  /** Центр угаданной кнопки в координатах окна */
  origin: Point;
  /** Границы экрана для клампинга (useWindowDimensions) */
  bounds: { width: number; height: number };
  /** Размер эмодзи 24–28 px (на 568×320 карточки маленькие — не 40) */
  size: number;
  /** Конец полёта — для очистки, если родителю нужно раньше таймера раунда */
  onDone?: () => void;
}) {
  useEffect(() => {
    if (!onDone) return undefined;
    const t = setTimeout(onDone, FLIGHT_MS + 50);
    return () => clearTimeout(t);
  }, [onDone]);

  const count = emojis.length;
  if (count === 0) return null;

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {emojis.map((char, i) => {
        // Радиальный burst до краёв экрана (волна v2 — было 80–120 px):
        // 55% меньшей стороны, у каждого — 70–100% от неё (разлёт «облаком»).
        const maxDist = Math.min(bounds.width, bounds.height) * 0.55;
        const distance = maxDist * (0.7 + Math.random() * 0.3);
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        let dx = Math.cos(angle) * distance;
        let dy = Math.sin(angle) * distance;
        // Клампинг в границы экрана (568×320 — важно). Глиф эмодзи шире
        // fontSize (~1.36×, замер 768×1024: 🌹 38px при 28), поэтому к отступу
        // добавляем полу-ширину/полу-высоту глифа — визуальный правый/нижний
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
        dx = fx - origin.x;
        dy = fy - origin.y;
        return (
          <BurstEmoji
            key={`${char}-${i}`}
            char={char}
            dx={dx}
            dy={dy}
            size={size}
            left={origin.x - size / 2}
            top={origin.y - size / 2}
            delay={i * STAGGER_MS}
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
