import React, { memo, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { CharacterState } from './AdventureSprite';
import { POSE_MS, type PetCue } from './petMotion';

// Одинаковая раскладка у обоих рендеров Blender. Ноги на 95% высоты.
const sheets = {
  Bukwosha: require('../../../assets/images/Bukwosha-v5.webp'),
  Bublik: require('../../../assets/images/Bublik-v5.webp'),
};
const home = require('../../../assets/images/Bukwosha-home-v5.webp');
// Те же движения, что в 3D-комнате, в порядке строк маленького атласа.
const gestures: readonly { clip: string; ms: number }[] = [
  { clip: 'Wash', ms: POSE_MS.wash },
  { clip: 'Stretch', ms: POSE_MS.stretch },
  { clip: 'Sleep', ms: 3100 },
];
const columns = 8;
const clips = ['Idle', 'Walk', 'Run', 'Joy', 'Worried', 'Surprise', 'Hello', 'Curious', 'Jump', 'Sit'] as const;
type Clip = typeof clips[number];

type Motion = {
  state: CharacterState;
  cue?: PetCue;
  scared?: boolean;
  watching?: boolean;
  delighted?: boolean;
  landing?: boolean;
};

function chooseClip({ state, cue, scared, watching, delighted }: Motion): Clip {
  if (state === 'jump') return 'Jump';
  if (state === 'sad') return 'Worried';
  if (state === 'happy') return 'Joy';
  if (state === 'rest' || cue === 'yawn') return 'Sit';
  if (state === 'startled' || cue === 'notice') return 'Surprise';
  if (state === 'run' || state === 'chase' || (state === 'walk' && scared)) return 'Run';
  if (state === 'walk') return 'Walk';
  if (scared) return 'Worried';
  if (watching || state === 'sniff' || cue === 'wash') return 'Curious';
  if (cue === 'stretch' || delighted) return 'Hello';
  return 'Idle';
}

// В покое и на паузе выбираем выразительную фазу. Сама игра переносит
// фигурку в прыжке, здесь меняем только позу отрыва и посадки.
const hold: Record<Clip, number> = {
  Idle: 0, Walk: 1, Run: 1, Joy: 2, Worried: 4, Surprise: 3, Hello: 3, Curious: 4, Jump: 3, Sit: 4,
};
const period: Record<Clip, number> = {
  Idle: 2650, Walk: 850, Run: 620, Joy: 880, Worried: 1650, Surprise: 800, Hello: 1420, Curious: 1800, Jump: 0, Sit: 0,
};

type Props = Motion & {
  actor: keyof typeof sheets;
  size: number;
  still: boolean;
  onError: () => void;
};

export default memo(function CastFrames({ actor, size, still, onError, ...motion }: Props) {
  const clip = chooseClip(motion);
  const row = clips.indexOf(clip);
  const [homeReady, setHomeReady] = useState(false);
  const gesture = actor !== 'Bukwosha' ? -1
    : motion.state === 'rest' ? 2 : motion.cue === 'wash' ? 0 : motion.cue === 'stretch' ? 1 : -1;
  const showHome = gesture >= 0 && homeReady;
  const duration = still ? 0 : showHome ? gestures[gesture]!.ms : period[clip];
  const [phase, setPhase] = useState(0);
  // Меняется только положение одного изображения. Родитель с игровым
  // полем не перерисовывается, на паузе и при уменьшении движения таймеров нет.
  useEffect(() => {
    if (!duration) return;
    setPhase(0);
    const timer = setInterval(() => setPhase(i => (i + 1) % columns), duration / columns);
    return () => clearInterval(timer);
  }, [duration, clip]);
  const column = duration ? phase : clip === 'Jump' && motion.landing ? 5 : hold[clip];
  return (
    <View style={styles.window}>
      <Image source={sheets[actor]} accessible={false} resizeMode="stretch" fadeDuration={0} onError={onError}
        style={{ position: 'absolute', width: size * columns, height: size * clips.length, left: -column * size,
          top: -row * size, opacity: showHome ? 0 : 1 }} />
      {/* Открываем только при первом жесте. Пока идёт загрузка, в кадре остаётся обычная поза. */}
      {actor === 'Bukwosha' && (gesture >= 0 || homeReady) && (
        <Image source={home} accessible={false} resizeMode="stretch" fadeDuration={0} onLoad={() => setHomeReady(true)}
          style={{ position: 'absolute', width: size * columns, height: size * gestures.length,
            left: -column * size, top: -Math.max(0, gesture) * size, opacity: showHome ? 1 : 0 }} />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  window: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
