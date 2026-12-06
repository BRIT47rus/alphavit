import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { Path, Rect, G } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';

// react-native-web's Animated добавляет `collapsable: false` к пропсам
// анимированного компонента. Для DOM-элементов SVG это невалидный атрибут
// (React пишет ошибку в консоль), поэтому снимаем его перед рендером.
type RectProps = React.ComponentProps<typeof Rect>;
type PathProps = React.ComponentProps<typeof Path>;

const RectClean = React.forwardRef<Rect, RectProps>((props, ref) => {
  const clean = { ...props } as RectProps & { collapsable?: boolean };
  delete clean.collapsable;
  return <Rect ref={ref} {...clean} />;
});

const PathClean = React.forwardRef<Path, PathProps>((props, ref) => {
  const clean = { ...props } as PathProps & { collapsable?: boolean };
  delete clean.collapsable;
  return <Path ref={ref} {...clean} />;
});

RectClean.displayName = 'RectClean';
PathClean.displayName = 'PathClean';

const AnimatedPath = Animated.createAnimatedComponent(PathClean);
const AnimatedRect = Animated.createAnimatedComponent(RectClean);

type Props = {
  interior: string;
  size: number;
  rx: number;
  reduceMotion?: boolean;
};

/**
 * Мягкое радужное переливание поверх стен лабиринта.
 * Несколько цветных слоёв плавно сменяют прозрачность.
 */
export default function RainbowWalls({ interior, size, rx, reduceMotion = false }: Props) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      t.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: 7000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: false, // opacity on svg animated component
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [t, reduceMotion]);

  const layers = [
    { color: APP_THEME.accentPink, a: [0.0, 0.28, 0.06, 0.0] },
    { color: APP_THEME.accentCyan, a: [0.06, 0.0, 0.26, 0.06] },
    { color: APP_THEME.accentGold, a: [0.22, 0.05, 0.0, 0.22] },
    { color: APP_THEME.accentViolet, a: [0.04, 0.18, 0.24, 0.04] },
  ];

  return (
    <G>
      {layers.map((l, i) => {
        const opacity = t.interpolate({
          inputRange: [0, 0.33, 0.66, 1],
          outputRange: l.a,
        });
        return (
          <React.Fragment key={i}>
            <AnimatedRect
              x={0.065}
              y={0.065}
              width={size - 0.13}
              height={size - 0.13}
              rx={rx}
              fill="none"
              stroke={l.color as any}
              strokeWidth={0.13 as any}
              opacity={opacity as any}
            />
            <AnimatedPath
              d={interior}
              stroke={l.color as any}
              strokeWidth={0.13 as any}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity={opacity as any}
            />
          </React.Fragment>
        );
      })}
    </G>
  );
}
