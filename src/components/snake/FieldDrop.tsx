import { useEffect, type ReactNode } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

/**
 * Событие, упавшее на холст змейки: центр (x, y) в пикселях холста, квадрат size.
 * Стартует над верхним краем холста и пружинкой садится на место.
 * При «Уменьшить движение» появляется сразу. Касания пустой области не перехватывает.
 */
export default function FieldDrop({
  x,
  y,
  size,
  reduceMotion,
  children,
}: {
  x: number;
  y: number;
  size: number;
  reduceMotion: boolean;
  children: ReactNode;
}) {
  const fall = useSharedValue(reduceMotion ? 0 : -(y + size));

  useEffect(() => {
    fall.value = withSpring(0, { damping: 11, stiffness: 110, mass: 0.8 });
  }, [fall]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: fall.value }],
  }));

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        {
          position: 'absolute',
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          zIndex: 40,
        },
        animated,
      ]}
    >
      {children}
    </Animated.View>
  );
}
