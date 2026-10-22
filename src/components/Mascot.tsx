/**
 * Mascot — рыжий котёнок-маскот, который живёт в углу экрана и реагирует на действия.
 * Пока используется эмодзи; позже можно заменить на видео.
 *
 * Позы:
 *   idle     — 🐱  просто смотрит
 *   happy    — 😸  радуется (правильный ответ)
 *   sad      — 😿  грустит (ошибка)
 *   hint     — 🙀  удивлён (подсказка)
 *   win      — 😻  в восторге (серия 5+)
 *   thinking — 🤔  задумался (ребёнок долго бездействует)
 *
 * Анимации через Reanimated:
 *   - пружинка scale при смене позы (1 → 1.15 → 1)
 *   - покачивание вверх-вниз в idle (через withRepeat)
 * При reduceMotion — статичный, без анимации.
 */
import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  cancelAnimation,
} from 'react-native-reanimated';

export type MascotPose = 'idle' | 'happy' | 'sad' | 'hint' | 'win' | 'thinking';

const POSE_EMOJI: Record<MascotPose, string> = {
  idle: '🐱',
  happy: '😸',
  sad: '😿',
  hint: '🙀',
  win: '😻',
  thinking: '🤔',
};

type Props = {
  pose: MascotPose;
  size: number;
  reduceMotion: boolean;
  /** Опциональная подпись-подсказка рядом (для родителей/обучения) */
  style?: object;
};

export default function Mascot({ pose, size, reduceMotion, style }: Props) {
  // Пружинка при смене позы: scale 1 → 1.15 → 1
  const poseScale = useSharedValue(1);
  // Покачивание вверх-вниз в idle (через withRepeat)
  const idleY = useSharedValue(0);

  // При смене позы — пружинка
  useEffect(() => {
    if (reduceMotion) {
      poseScale.value = 1;
      return;
    }
    poseScale.value = withSequence(
      withSpring(1.15, { damping: 6, stiffness: 200 }),
      withSpring(1, { damping: 8, stiffness: 120 }),
    );
  }, [pose, reduceMotion, poseScale]);

  // Покачивание в idle — бесконечный цикл вверх-вниз
  useEffect(() => {
    if (reduceMotion || pose !== 'idle') {
      cancelAnimation(idleY);
      idleY.value = 0;
      return;
    }
    idleY.value = withRepeat(
      withTiming(-size * 0.08, { duration: 900 }),
      -1, // бесконечно
      true, // yoyo — туда-обратно
    );
  }, [pose, reduceMotion, idleY, size]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: poseScale.value }, { translateY: idleY.value }],
  }));

  return (
    <Reanimated.View
      style={[styles.container, { width: size, height: size }, animatedStyle, style]}
      pointerEvents="none"
      accessibilityRole="image"
      accessibilityLabel="Котёнок-помощник"
    >
      <Text style={{ fontSize: size * 0.78, lineHeight: size * 0.88 }}>
        {POSE_EMOJI[pose]}
      </Text>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
