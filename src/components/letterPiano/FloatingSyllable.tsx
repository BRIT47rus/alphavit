import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

// ─────────────────────────────────────────────────────────
// Большой полупрозрачный слог/нота при удержании клавиши.
//
// Появляется ВВЕРХУ ПО ЦЕНТРУ (origin - под шапкой и переключателем
// режимов; решение владельца 2026-11-13: раньше глиф привязывался к клавише
// и наполовину «уезжал» ниже клавиатуры), падает сверху, масштаб 1 → 1.5,
// «танцует» (rotate ±5°), opacity 0.45.
// При отпускании улетает к СВОЕЙ клавише (anchor - центр низа клавиши):
// уменьшается до 0.3, fade-out 500 мс.
// reduceMotion - статично на месте (масштаб 1, без танца/полёта), fade 200 мс.
// ─────────────────────────────────────────────────────────

export type FloatingSyllableProps = {
  label: string;
  color: string;
  /** Точка появления - верх-центр экрана (координаты окна). */
  origin: { x: number; y: number };
  /** Центр низа клавиши - точка, к которой уходит глиф при отпускании. */
  anchor: { x: number; y: number };
  size: number;
  reduceMotion: boolean;
  visible: boolean;
  onDone?: () => void;
};

const DROP_MS = 250;
const WIGGLE_MS = 500;
const HOLD_MS = 1200;
const RELEASE_MS = 500;

export default function FloatingSyllable({
  label,
  color,
  origin,
  anchor,
  size,
  reduceMotion,
  visible,
  onDone,
}: FloatingSyllableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.45)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-100)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const initialized = useRef(false);
  const released = useRef(false);
  // Хендл wiggle-цикла (аудит QA-2, 2026-12-10): Animated.loop без stop
  // не завершается сам - осиротевшая анимация тикала вечно после выхода
  // из «Пианино» с висящим глифом. Останавливаем на релизе и на анмаунте.
  const wiggleRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      // Стартовая позиция - верх-центр (origin задаёт left/top снаружи);
      // появление - падение сверху на место.
      scale.setValue(1);
      opacity.setValue(0.45);
      rotate.setValue(0);

      if (reduceMotion) {
        translateY.setValue(0);
        return;
      }
      Animated.timing(translateY, { toValue: 0, duration: DROP_MS, useNativeDriver: true }).start();
      Animated.timing(scale, {
        toValue: 1.5,
        duration: HOLD_MS,
        useNativeDriver: true,
      }).start();

      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(rotate, { toValue: -5, duration: WIGGLE_MS / 2, useNativeDriver: true }),
          Animated.timing(rotate, { toValue: 5, duration: WIGGLE_MS, useNativeDriver: true }),
          Animated.timing(rotate, { toValue: 0, duration: WIGGLE_MS / 2, useNativeDriver: true }),
        ]),
      );
      wiggleRef.current = loop;
      loop.start();
      return;
    }

    if (!visible && !released.current) {
      released.current = true;
      // Гасим wiggle-цикл явно (раньше он переживал релиз и улетал с глифом)
      wiggleRef.current?.stop();
      wiggleRef.current = null;
      // Останавливаем «удержание»
      scale.stopAnimation();
      rotate.stopAnimation();
      translateY.stopAnimation();
      translateX.stopAnimation();

      if (reduceMotion) {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(onDone);
        return;
      }

      // Улетает к своей клавише: центр глифа → anchor.
      const toX = anchor.x - origin.x;
      const toY = anchor.y - origin.y - size / 2;
      Animated.parallel([
        Animated.timing(scale, { toValue: 0.3, duration: RELEASE_MS, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: RELEASE_MS, useNativeDriver: true }),
        Animated.timing(translateX, { toValue: toX, duration: RELEASE_MS, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: toY, duration: RELEASE_MS, useNativeDriver: true }),
      ]).start(onDone);
    }
  }, [visible, reduceMotion, size, anchor, origin, scale, opacity, rotate, translateY, translateX, onDone]);

  // Страх размонтирования: экран закрыли, пока глиф «танцует» - цикл гасим.
  useEffect(
    () => () => {
      wiggleRef.current?.stop();
      wiggleRef.current = null;
    },
    [],
  );

  const rotation = useMemo(
    () =>
      rotate.interpolate({
        inputRange: [-5, 5],
        outputRange: ['-5deg', '5deg'],
      }),
    [rotate],
  );

  // Полноширинный слой центрует внутренний вид по горизонтали (ширина глифа -
  // авто, равна тексту, поэтому left: origin.x - size/2 давал бы сдвиг вправо
  // на (textWidth − size)/2). Внутренний вид анимируется: drop/танец/полёт.
  return (
    <View pointerEvents="none" style={[styles.layer, { top: origin.y }]}>
      <Animated.View
        style={[
          styles.glyph,
          {
            transform: [{ translateX }, { translateY }, { scale }, { rotate: rotation }],
            opacity,
          },
        ]}
      >
        <Text style={[styles.text, { fontSize: size, color, lineHeight: size + 4 }]}>{label}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
    elevation: 100,
  },
  glyph: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: 'bold',
    opacity: 0.45,
  },
});
