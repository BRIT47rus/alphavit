import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type ViewStyle,
} from 'react-native';
import { useReduceMotion } from '../../utils/motion';

export type AttachSide = 'top' | 'bottom' | 'left' | 'right';

/** Доля кота, которая остаётся под карточкой в покое. */
const HIDE = 0.6;
/** Выползание/прятание одним движением. */
const SLIDE_MS = 480;
/** Короткий выскок по нажатию. */
const POP_IN_MS = 220;
const POP_HOLD_MS = 900;
const POP_OUT_MS = 260;

type LayerProps = {
  source: ImageSourcePropType;
  /** Высота / ширина картинки. */
  ratio: number;
  /** Край карточки, из-под которого кот выглядывает. */
  side: AttachSide;
  /** Положение вдоль края, % (0 - начало, 50 - середина, 100 - конец). */
  offset?: number;
  /** Ширина кота, px. По умолчанию как на сайте: 55 на планшете/компьютере, 36 на телефоне. */
  width?: number;
  /** Задержка первого выползания, мс. */
  delayMs?: number;
  /** Период периодического выползания, мс. Без него кот выползает только один раз. */
  everyMs?: number;
  /** Сколько кот держится на виду при периодическом выползании, мс. */
  showMs?: number;
  /** Меняется (например, счётчик нажатий) - кот коротко выскакивает. */
  pulseKey?: number;
  /**
   * Размер родителя, px (из onLayout). Если задан - позиция считается в пикселях
   * (проценты по горизонтали у RN-web сдвигались); без него - по процентам.
   */
  box?: { w: number; h: number };
};

/**
 * Сам кот - абсолютный слой внутри родителя (родитель должен быть position
 * relative, что у RN по умолчанию). Ставится ПЕРВЫМ ребёнком, карточка - после
 * него, поэтому кот оказывается за ней. Размеры родителя не меняет.
 *
 * Движение: один раз выглядывает (delayMs), затем - периодически (everyMs/showMs),
 * и по смене pulseKey выскакивает. «Уменьшить движение» - стоит на месте.
 */
export function AttachedCatLayer({
  source,
  ratio,
  side,
  offset = 50,
  width: widthProp,
  delayMs = 400,
  everyMs,
  showMs = 2600,
  pulseKey,
  box,
}: LayerProps) {
  const reduceMotion = useReduceMotion();
  const { width: winW, height: winH } = useWindowDimensions();
  const width = widthProp ?? (Math.min(winW, winH) >= 600 ? 55 : 36);
  const h = width * ratio;
  const horizontal = side === 'left' || side === 'right';
  const along = horizontal ? h : width;
  const across = horizontal ? width : h;

  // Базовое выглядывание: 0 - спрятан под карточкой, 1 - виден.
  const base = useRef(new Animated.Value(0)).current;
  // Короткий выскок по нажатию: добавляется к базовому.
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      base.setValue(1);
      return;
    }
    const up = Animated.timing(base, {
      toValue: 1,
      duration: SLIDE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const down = Animated.timing(base, {
      toValue: 0,
      duration: SLIDE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    });
    const first = [Animated.delay(delayMs), up, Animated.delay(showMs), down];
    const anim = everyMs
      ? Animated.sequence([
          ...first,
          Animated.loop(Animated.sequence([Animated.delay(everyMs), up, Animated.delay(showMs), down])),
        ])
      : Animated.sequence([Animated.delay(delayMs), up]);
    anim.start();
    return () => anim.stop();
  }, [base, delayMs, everyMs, showMs, reduceMotion]);

  useEffect(() => {
    if (!pulseKey || reduceMotion) return;
    pop.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(pop, { toValue: 1, duration: POP_IN_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.delay(POP_HOLD_MS),
      Animated.timing(pop, { toValue: 0, duration: POP_OUT_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [pulseKey, pop, reduceMotion]);

  // Видимость 0..1: базовое + выскок, ограничено сверху.
  const visible = useMemo(
    () =>
      Animated.add(base, pop).interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
    [base, pop],
  );

  // Под карточкой в покое - доля HIDE, наружу - остальное.
  const hidden = across * HIDE;
  // Выезд: при видимости 0 кот полностью внутри карточки, при 1 - в покое.
  const inward = side === 'bottom' || side === 'right' ? -1 : 1;
  const translate = useMemo(
    () =>
      visible.interpolate({
        inputRange: [0, 1],
        outputRange: [inward * across, 0],
      }),
    [visible, inward, across],
  );
  const transform = horizontal ? [{ translateX: translate }] : [{ translateY: translate }];

  const place: ViewStyle = box
    ? (() => {
        const x = (offset / 100) * box.w;
        const y = (offset / 100) * box.h;
        switch (side) {
          case 'top':
            return { left: x - width / 2, top: hidden - across };
          case 'bottom':
            return { left: x - width / 2, top: box.h - hidden };
          case 'left':
            return { left: hidden - width, top: y - along / 2 };
          case 'right':
            return { left: box.w - hidden, top: y - along / 2 };
        }
      })()
    : (() => {
        switch (side) {
          case 'bottom':
            return { top: '100%', left: `${offset}%`, marginLeft: -width / 2, marginTop: -hidden };
          case 'top':
            return { bottom: '100%', left: `${offset}%`, marginLeft: -width / 2, marginBottom: -hidden };
          case 'left':
            return { right: '100%', top: `${offset}%`, marginTop: -along / 2, marginRight: -hidden };
          case 'right':
            return { left: '100%', top: `${offset}%`, marginTop: -along / 2, marginLeft: -hidden };
        }
      })();

  return (
    <Animated.View
      style={[
        { position: 'absolute', width, height: h, zIndex: 0, pointerEvents: 'none' },
        place,
        { transform },
      ]}
    >
      <Image source={source} style={{ width, height: h }} resizeMode="contain" />
    </Animated.View>
  );
}

type Props = LayerProps & {
  children: ReactNode;
  style?: ViewStyle;
};

/**
 * Карточка с котом «за» собой. Оборачивает целиком: удобно, когда у карточки
 * нет своих размеров (тогда обёртка тоже должна получить их через style).
 * Для карточек с жёсткой раскладкой используйте AttachedCatLayer внутри них.
 */
export default function AttachedCat({ children, style, ...layer }: Props) {
  // Размер обёртки: из style (числа) или измеренный onLayout - позиция в пикселях
  const flat = StyleSheet.flatten(style) ?? {};
  const [measured, setMeasured] = useState<{ w: number; h: number } | null>(null);
  const box =
    layer.box ??
    (typeof flat.width === 'number' && typeof flat.height === 'number'
      ? { w: flat.width, h: flat.height }
      : measured ?? undefined);
  return (
    <View
      onLayout={(e) => setMeasured({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[{ position: 'relative' }, style]}
    >
      <AttachedCatLayer {...layer} box={box} />
      <View style={{ zIndex: 1, flex: 1 }}>{children}</View>
    </View>
  );
}
