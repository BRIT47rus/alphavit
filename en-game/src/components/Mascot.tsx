/**
 * Mascot - рыжий котёнок-маскот, который живёт в углу экрана и реагирует на действия.
 * На нативных платформах - Rive (RiveMascot, mascot.riv); на вебе и при ошибке загрузки - эмодзи.
 *
 * Позы:
 *   idle     - 🐱  просто смотрит
 *   happy    - 😸  радуется (правильный ответ)
 *   sad      - 😿  грустит (ошибка)
 *   hint     - 🙀  удивлён (подсказка)
 *   win      - 😻  в восторге (серия 5+)
 *   thinking - 🤔  задумался (ребёнок долго бездействует)
 *
 * Анимации через Reanimated:
 *   - пружинка scale при смене позы (1 → 1.15 → 1)
 *   - покачивание вверх-вниз в idle (через withRepeat)
 * При reduceMotion - статичный, без анимации.
 */
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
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

// Rive - только вне веба: react-native-nitro-modules на вебе не работает.
const RiveMascot: typeof import('./RiveMascot').default | null =
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- на вебе модуль не грузится вовсе
  Platform.OS === 'web' ? null : require('./RiveMascot').default;

function MascotEmoji({ pose, size, reduceMotion, style }: Props) {
  // Пружинка при смене позы: scale 1 → 1.15 → 1
  const poseScale = useSharedValue(1);
  // Покачивание вверх-вниз в idle (через withRepeat)
  const idleY = useSharedValue(0);

  // При смене позы - пружинка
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

  // Покачивание в idle - бесконечный цикл вверх-вниз
  useEffect(() => {
    if (reduceMotion || pose !== 'idle') {
      cancelAnimation(idleY);
      idleY.value = 0;
      return;
    }
    idleY.value = withRepeat(
      withTiming(-size * 0.08, { duration: 900 }),
      -1, // бесконечно
      true, // yoyo - туда-обратно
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

export default function Mascot(props: Props) {
  const [riveStatus, setRiveStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const showRive = RiveMascot !== null && riveStatus === 'ready';

  return (
    <>
      {!showRive && <MascotEmoji {...props} />}
      {RiveMascot && riveStatus !== 'failed' && (
        <RiveMascot pose={props.pose} size={props.size} onStatus={setRiveStatus} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
