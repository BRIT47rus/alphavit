import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type ViewStyle,
} from 'react-native';
import { useReduceMotion } from '../../utils/motion';

export type AttachSide = 'top' | 'bottom' | 'left' | 'right';

type Props = {
  source: ImageSourcePropType;
  /** Высота / ширина картинки (для web - заранее известна). */
  ratio: number;
  /** Край карточки, из-под которого кот выглядывает. */
  side: AttachSide;
  /** Положение вдоль края, % (0 - начало, 50 - середина, 100 - конец). */
  offset?: number;
  /** Ширина кота, px. По умолчанию как на сайте: 55 на планшете/компьютере, 36 на телефоне. */
  width?: number;
  /** Задержка первого выползания, мс. */
  delayMs?: number;
  children: ReactNode;
  style?: ViewStyle;
};

/** Доля кота, которая остаётся под карточкой в покое. */
const HIDE = 0.6;
const SLIDE_MS = 500;

/**
 * Карточка с котом «за» собой: кот стоит ПОД карточкой (z-index ниже) и
 * выглядывает из-под выбранного края. Касания не перехватывает (как на сайте:
 * на телефоне кот не реагирует). Выползание - один раз при появлении;
 * «Уменьшить движение» - сразу в покое.
 */
export default function AttachedCat({
  source,
  ratio,
  side,
  offset = 50,
  width: widthProp,
  delayMs = 400,
  children,
  style,
}: Props) {
  const reduceMotion = useReduceMotion();
  const { width: winW, height: winH } = useWindowDimensions();
  const width = widthProp ?? (Math.min(winW, winH) >= 600 ? 55 : 36);
  const h = width * ratio;
  const horizontal = side === 'left' || side === 'right';
  const along = horizontal ? h : width;
  const across = horizontal ? width : h;

  // 1 - кот весь под карточкой, 0 - выглянул в покое
  const progress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(0);
      return;
    }
    const anim = Animated.sequence([
      Animated.delay(delayMs),
      Animated.timing(progress, {
        toValue: 0,
        duration: SLIDE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delayMs, progress, reduceMotion]);

  // Под карточкой в покое - доля HIDE, наружу - остальное.
  const hidden = across * HIDE;
  // В начале кот полностью внутри карточки, затем выползает к 0.
  const inward = side === 'bottom' || side === 'right' ? -1 : 1;
  const translate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, inward * across],
  });
  const transform = horizontal
    ? [{ translateX: translate }]
    : [{ translateY: translate }];

  const place: ViewStyle = (() => {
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
    <View style={[{ position: 'relative' }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', width, height: h, zIndex: 0 }, place, { transform }]}
      >
        <Image source={source} style={{ width, height: h }} resizeMode="contain" />
      </Animated.View>
      <View style={{ zIndex: 1, flex: 1 }}>{children}</View>
    </View>
  );
}
