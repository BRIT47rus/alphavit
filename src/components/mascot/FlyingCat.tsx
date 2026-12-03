import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { useReduceMotion } from '../../utils/motion';

/** Точка пути в долях экрана: 0..1 - внутри, меньше 0 / больше 1 - за краем. */
export type FlightPoint = { x: number; y: number };

type Props = {
  source: ImageSourcePropType;
  /** Высота / ширина картинки. */
  ratio: number;
  /** Куда смотрит сам кот на картинке (по направлению носа/лап). */
  facing: 'left' | 'right';
  /** Откуда и куда летит кот (доли экрана). */
  from: FlightPoint;
  to: FlightPoint;
  /** Первый пролёт через, мс. */
  delayMs?: number;
  /** Пауза между пролётами, мс. */
  everyMs?: number;
  /** Длительность пролёта, мс. */
  flightMs?: number;
};

/**
 * Супермен-кот пролетает по фону экрана за игровым полем: нос (передние лапы)
 * смотрит по направлению полёта, полёт может быть наискосок. Касания не
 * перехватывает. «Уменьшить движение» - не летает.
 */
export default function FlyingCat({
  source,
  ratio,
  facing,
  from,
  to,
  delayMs = 6000,
  everyMs = 22000,
  flightMs = 4200,
}: Props) {
  const reduceMotion = useReduceMotion();
  const { width: winW, height: winH } = useWindowDimensions();
  const w = Math.min(winW, winH) >= 600 ? 80 : 56;
  const h = w * ratio;

  // 0 - старт за краем, 1 - финиш за краем
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    t.setValue(0);
    const anim = Animated.sequence([
      Animated.delay(delayMs),
      Animated.loop(
        Animated.sequence([
          Animated.timing(t, {
            toValue: 1,
            duration: flightMs,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(everyMs),
          Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ),
    ]);
    anim.start();
    return () => anim.stop();
  }, [t, delayMs, everyMs, flightMs, reduceMotion]);

  const x0 = from.x * winW;
  const y0 = from.y * winH;
  const x1 = to.x * winW;
  const y1 = to.y * winH;
  // Угол полёта; если кот смотрит влево, поворачиваем на 180° и отражаем по вертикали,
  // чтобы он оставался прямым и носом по направлению полёта.
  const flight = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const angle = facing === 'left' ? flight + 180 : flight;
  const flipY = facing === 'left' ? -1 : 1;

  const translateX = useMemo(
    () => t.interpolate({ inputRange: [0, 1], outputRange: [x0, x1] }),
    [t, x0, x1],
  );
  const translateY = useMemo(
    () => t.interpolate({ inputRange: [0, 1], outputRange: [y0, y1] }),
    [t, y0, y1],
  );

  if (reduceMotion) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -w / 2,
        top: -h / 2,
        width: w,
        height: h,
        zIndex: 0,
        transform: [{ translateX }, { translateY }, { rotate: `${angle}deg` }, { scaleY: flipY }],
      }}
    >
      <Image source={source} style={{ width: w, height: h }} resizeMode="contain" />
    </Animated.View>
  );
}
