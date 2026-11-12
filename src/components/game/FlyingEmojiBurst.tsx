import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';

/** Длительность полёта (план фазы 2: opacity 0–150–800–1000, полёт 1000 мс) */
const FLIGHT_MS = 1000;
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
}: {
  char: string;
  dx: number;
  dy: number;
  size: number;
  left: number;
  top: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: withSequence(
      withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 650 }),
      withTiming(0, { duration: 200 }),
    ),
    transform: [
      // Полёт — withTiming out(cubic) (не spring — плавнее для «полёта»)
      { translateX: withTiming(dx, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) }) },
      { translateY: withTiming(dy, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) }) },
      {
        scale: withSequence(
          withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 650 }),
          withTiming(0.6, { duration: 200 }),
        ),
      },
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
        // Равномерный радиальный burst (не орбита — отдельная волна)
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        const distance = 80 + (i % 3) * 20; // 80–120 px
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
