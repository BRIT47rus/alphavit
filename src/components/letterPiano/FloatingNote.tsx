import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

// ─────────────────────────────────────────────────────────
// Взлетающая нота «Пианино»: символ 🎼 (трелист, цветной текстовый
// глиф - красится в цвет клавиши) поднимается из клавиши вверх:
// translateY −90, opacity 1→0, scale 0.8→1.2, 700 мс.
//
// Рендерится пулом родителя (не более MAX_NOTES одновременно);
// reduceMotion - родитель не рендерит вовсе.
// ─────────────────────────────────────────────────────────

export type FloatingNoteProps = {
  /** Точка старта - центр верха клавиши (экранные координаты). */
  x: number;
  y: number;
  color: string;
  size: number;
  onDone: () => void;
};

const RISE_MS = 700;
const RISE_PX = 90;

export default function FloatingNote({ x, y, color, size, onDone }: FloatingNoteProps) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.timing(v, { toValue: 1, duration: RISE_MS, useNativeDriver: true });
    anim.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const translateY = useMemo(() => v.interpolate({ inputRange: [0, 1], outputRange: [0, -RISE_PX] }), [v]);
  const opacity = useMemo(() => v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), [v]);
  const scale = useMemo(() => v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }), [v]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.note,
        { left: x - size / 2, top: y - size, transform: [{ translateY }, { scale }], opacity },
      ]}
    >
      <Text style={{ fontSize: size, color, fontWeight: 'bold', lineHeight: size + 2 }}>🎼</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  note: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
