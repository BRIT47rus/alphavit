import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';

/**
 * Собранная буква летит от клетки лабиринта к слову в шапке.
 * Координаты - экранные (пиксели окна): обе точки меряются
 * measureInWindow в maze.tsx, поэтому эффект рисуется на корне экрана
 * и не обрезается рамкой поля.
 */
export type FlyLetterItem = {
  char: string;
  /** Экранная точка старта (центр клетки). */
  from: { x: number; y: number };
  /** Экранная точка финиша (центр слова в шапке). */
  to: { x: number; y: number };
  key: number;
};

export default function FlyLetter({
  item,
  onDone,
}: {
  item: FlyLetterItem;
  onDone: () => void;
}) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: 520,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onDone();
    });
    // Одноразовая анимация по key - эффект не перезапускается.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dx = item.to.x - item.from.x;
  const dy = item.to.y - item.from.y;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: item.from.x - 18,
        top: item.from.y - 18,
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: t.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
        transform: [
          { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) },
          {
            translateY: t.interpolate({
              inputRange: [0, 0.5, 1],
              // Лёгкая дуга: чуть выше прямой, как подброшенное вверх.
              outputRange: [0, dy * 0.5 - 20, dy],
            }),
          },
          { scale: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1.15, 0.95, 0.55] }) },
        ],
      }}
    >
      <Text style={{ fontSize: 24, fontWeight: 'bold', color: APP_THEME.accentBlueDark }}>
        {item.char}
      </Text>
    </Animated.View>
  );
}
