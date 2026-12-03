import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  type ImageSourcePropType,
  type ViewStyle,
} from 'react-native';
import { useReduceMotion } from '../../utils/motion';

type Side = 'top' | 'bottom' | 'left' | 'right';

export type MascotAuto = {
  /** Через сколько мс после появления экрана кот выползет впервые */
  delayMs: number;
  /** Пауза между выползаниями (с разбросом ±30%) */
  everyMs: number;
  /** Сколько мс кот держится на экране */
  showMs: number;
};

export type Props = {
  source: ImageSourcePropType;
  side: Side;
  /** Высота / ширина картинки (известна заранее - react-native-web не умеет resolveAssetSource) */
  ratio: number;
  place: ViewStyle;
  auto?: MascotAuto;
};

/** Доля кота, спрятанная за краем экрана в покое (виден остаток ~30%). */
const HIDE = 0.7;
const DURATION_MS = 420;

/**
 * Котик-стикер у края экрана: в покое почти спрятан за краем, по тапу или сам
 * (auto) выползает на экран и прячется обратно. На телефоне 36 px, на планшете
 * и компьютере 55 px - как на сайте.
 */
export default function MascotPeek({ source, side, ratio, place, auto }: Props) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();

  const w = Math.min(width, height) >= 600 ? 55 : 36;
  const h = w * ratio;

  const progress = useRef(new Animated.Value(0)).current;
  const [out, setOut] = useState(false);

  const isHorizontal = side === 'left' || side === 'right';
  const hidden = isHorizontal ? w * HIDE : h * HIDE;
  const sign = side === 'right' || side === 'bottom' ? 1 : -1;
  const offset = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [sign * hidden, 0] }),
    [progress, sign, hidden],
  );
  const transform = isHorizontal ? [{ translateX: offset }] : [{ translateY: offset }];

  const runTo = useCallback(
    (value: 0 | 1) => {
      Animated.timing(progress, {
        toValue: value,
        duration: reduceMotion ? 0 : DURATION_MS,
        useNativeDriver: true,
      }).start();
      setOut(value === 1);
    },
    [progress, reduceMotion],
  );

  const delayMs = auto?.delayMs;
  const everyMs = auto?.everyMs;
  const showMs = auto?.showMs;

  useEffect(() => {
    if (delayMs === undefined || everyMs === undefined || showMs === undefined || reduceMotion) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const cycle = (wait: number) => {
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          runTo(1);
          timers.push(
            setTimeout(() => {
              if (cancelled) return;
              runTo(0);
              const jitter = 0.7 + Math.random() * 0.6;
              cycle(everyMs * jitter);
            }, showMs),
          );
        }, wait),
      );
    };
    cycle(delayMs);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [delayMs, everyMs, showMs, reduceMotion, runTo]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, place, { width: w, height: h, transform }]}
    >
      <Pressable
        accessible={false}
        hitSlop={8}
        onPress={() => runTo(out ? 0 : 1)}
        style={{ width: w, height: h }}
      >
        <Image source={source} style={{ width: w, height: h }} resizeMode="contain" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    zIndex: 3,
  },
});
