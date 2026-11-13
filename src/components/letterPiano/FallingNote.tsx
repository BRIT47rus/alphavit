import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

// ─────────────────────────────────────────────────────────
// Падающая нота для режима «Мелодия».
//
// Падает сверху (startY) к hitLineY (линия удара у верха клавиши).
// Родитель следит за попаданием по времени (±300 мс от hitTime); компонент
// сообщает, когда ЗАКРЫЛОСЬ окно попадания (onWindowClosed = hitTime + 300 мс),
// чтобы родитель засчитал «мимо». Позднее попадание (до закрытия окна) — валидно.
// reduceMotion — нота статична у hit-line.
// ─────────────────────────────────────────────────────────

export type FallingNoteState = 'falling' | 'hit' | 'missed';

export type FallingNoteProps = {
  label: string;
  color: string;
  size: number;
  /** Горизонтальный центр ноты (координаты окна). */
  centerX: number;
  startY: number;
  hitLineY: number;
  durationMs: number;
  /** Абсолютное время, когда нота достигает hitLineY. */
  hitTime: number;
  reduceMotion: boolean;
  state: FallingNoteState;
  /** Вызывается, когда закрылось окно попадания (hitTime + 300 мс), нота не сыграна. */
  onWindowClosed: () => void;
};

/** Окно попадания — синхронно с экраном (родитель решает по hitTime ± это окно). */
const HIT_WINDOW_MS = 300;

const HIT_ANIM_MS = 200;

export default function FallingNote({
  label,
  color,
  size,
  centerX,
  startY,
  hitLineY,
  durationMs,
  hitTime,
  reduceMotion,
  state,
  onWindowClosed,
}: FallingNoteProps) {
  const top = useRef(new Animated.Value(startY)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const initialized = useRef(false);
  const stateRef = useRef<FallingNoteState>(state);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      stateRef.current = state;
      top.setValue(startY);
      scale.setValue(1);
      opacity.setValue(1);

      if (reduceMotion) {
        top.setValue(hitLineY);
      } else {
        Animated.timing(top, {
          toValue: hitLineY,
          duration: durationMs,
          useNativeDriver: true,
        }).start();
      }

      const delay = hitTime + HIT_WINDOW_MS - Date.now();
      const t = setTimeout(() => {
        if (stateRef.current === 'falling') onWindowClosed();
      }, Math.max(0, delay));
      return () => clearTimeout(t);
    }
    // Монтирование: падение + таймер окна — один раз на жизнь ноты.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    stateRef.current = state;
    if (state === 'hit') {
      Animated.parallel([
        Animated.timing(scale, { toValue: 1.5, duration: HIT_ANIM_MS, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: HIT_ANIM_MS, useNativeDriver: true }),
      ]).start();
    } else if (state === 'missed') {
      Animated.timing(opacity, { toValue: 0, duration: HIT_ANIM_MS, useNativeDriver: true }).start();
    }
  }, [state, scale, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.note,
        {
          left: centerX - size / 2,
          top,
          transform: [{ scale }],
          opacity,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: size, color, lineHeight: size + 4 }]}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  note: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: 'bold',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.15)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});
