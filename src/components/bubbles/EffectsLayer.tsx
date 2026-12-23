import React, { useEffect } from 'react';
// Easing - ТОЛЬКО из react-native-reanimated (worklet-безопасный): RN-версия в
// reanimated-анимациях на Android падает FATAL-ом «Tried to synchronously
// call a Remote Function» (easing = remote-функция на UI-ране; на вебе не
// проявлялось). См. react-native-gesture-handler PR #4298.
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { getBuildWordImage } from '../../data/buildWordImages';
import ReAnimated, {
  useSharedValue,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  useAnimatedStyle,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { textShadowStyle } from '../../utils/sharedStyles';

export type PopEffect = {
  id: number;
  x: number;
  y: number;
  color: string;
  emoji: string;
};

export type FlyEmoji = {
  id: number;
  x: number;
  y: number;
  emoji: string;
  /** Слово подарка - по нему ищем картинку (webp), эмодзи остаётся фолбэком. */
  word?: string;
};

export type Ring = {
  id: number;
  x: number;
  y: number;
  color: string;
};

export type GlowRing = {
  id: number;
  x: number;
  y: number;
  color: string;
  size?: number;
};

export type Flash = {
  id: number;
  x: number;
  y: number;
  color: string;
  size?: number;
};

export type Bolt = {
  id: number;
  x: number;
  startY: number;
};

/** Осколки одного лопнувшего шарика: группа частиц, разлетающихся по кругу */
export type Shard = {
  id: number;
  x: number;
  y: number;
  color: string;
  parts: { dx: number; dy: number }[];
};

type Props = {
  popEffects: PopEffect[];
  flyEmojis: FlyEmoji[];
  rings: Ring[];
  glowRings: GlowRing[];
  flashes: Flash[];
  bolts: Bolt[];
  shards: Shard[];
  comboText: string;
  fieldH: number;
  s: (n: number) => number;
  /** Буква-призрак в пустом поле между раундами */
  ghostLetter: string | null;
  reduceMotion: boolean;
};

// Отдельные компоненты для каждого типа эффекта с Reanimated анимацией

function PopEffectItem({ effect }: { effect: PopEffect }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.quad) });
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.7, 1], [1, 1, 0]),
    transform: [{ translateY: interpolate(progress.value, [0, 1], [0, -30]) }],
  }));

  return (
    <ReAnimated.View
      style={[styles.popEffect, { left: effect.x - 15, top: effect.y - 15 }, style]}
      pointerEvents="none"
    >
      <Text style={[styles.popEffectText, { color: effect.color }]}>{effect.emoji}</Text>
    </ReAnimated.View>
  );
}

function FlyEmojiItem({
  emoji,
  word,
  x,
  y,
  s,
}: {
  emoji: string;
  word?: string;
  x: number;
  y: number;
  s: (n: number) => number;
}) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    translateY.value = withTiming(-110, { duration: 1100 });
    opacity.value = withDelay(650, withTiming(0, { duration: 450 }));
  }, [translateY, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const img = word ? getBuildWordImage(word) : null;
  if (img) {
    const size = s(54);
    return (
      <ReAnimated.View
        style={[styles.flyImage, { left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}
        pointerEvents="none"
      >
        <Image source={img} style={{ width: size, height: size }} contentFit="contain" />
      </ReAnimated.View>
    );
  }

  return (
    <ReAnimated.Text
      style={[styles.flyEmoji, { left: x - s(24), top: y - s(24), fontSize: s(44) }, style]}
      pointerEvents="none"
    >
      {emoji}
    </ReAnimated.Text>
  );
}

function RingItem({ ring, s }: { ring: Ring; s: (n: number) => number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 550 });
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.3, 2.4]) }],
    opacity: interpolate(progress.value, [0, 1], [0.9, 0]),
  }));

  return (
    <ReAnimated.View
      style={[
        styles.shockRing,
        { left: ring.x - s(45), top: ring.y - s(45), borderColor: ring.color },
        style,
      ]}
      pointerEvents="none"
    />
  );
}

function GlowRingItem({ ring, s }: { ring: GlowRing; s: (n: number) => number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) });
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: progress.value * 1 + 0.5 }],
    opacity: (1 - progress.value) * 0.85,
  }));

  const size = s(ring.size ?? 50);

  return (
    <ReAnimated.View
      style={[
        styles.glowRing,
        {
          left: ring.x - size / 2,
          top: ring.y - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: ring.color,
        },
        style,
      ]}
      pointerEvents="none"
    />
  );
}

function FlashItem({ flash, s }: { flash: Flash; s: (n: number) => number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) });
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.75,
    transform: [{ scale: progress.value * 1.1 + 0.25 }],
  }));

  const size = s(flash.size ?? 24);

  return (
    <ReAnimated.View
      style={[
        styles.flash,
        {
          left: flash.x - size / 2,
          top: flash.y - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: flash.color,
        },
        style,
      ]}
      pointerEvents="none"
    />
  );
}

function BoltItem({ bolt, s, fieldH }: { bolt: Bolt; s: (n: number) => number; fieldH: number }) {
  const fall = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    // Мигание молнии
    opacity.value = withSequence(
      withTiming(1, { duration: 50 }),
      withTiming(0.3, { duration: 70 }),
      withTiming(1, { duration: 50 }),
      withTiming(0, { duration: 110 }),
    );
    // Падение
    fall.value = withTiming(1, { duration: 260, easing: Easing.in(Easing.quad) });
  }, [fall, opacity]);

  const beamStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const streakStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      {
        translateY: interpolate(fall.value, [0, 1], [0, Math.max(40, fieldH - bolt.startY - s(30))]),
      },
    ],
  }));

  return (
    <>
      <ReAnimated.View
        pointerEvents="none"
        style={[
          styles.boltBeam,
          { left: bolt.x - s(3), top: bolt.startY, height: Math.max(20, fieldH - bolt.startY) },
          beamStyle,
        ]}
      />
      <ReAnimated.Text
        pointerEvents="none"
        style={[
          styles.boltStreak,
          { left: bolt.x - s(20), top: bolt.startY, fontSize: s(38) },
          streakStyle,
        ]}
      >
        ⚡
      </ReAnimated.Text>
    </>
  );
}

function ShardItem({ shard, s }: { shard: Shard; s: (n: number) => number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) });
  }, [progress]);

  return (
    <>
      {shard.parts.map((p, i) => (
        <ShardPart key={i} progress={progress} part={p} shard={shard} s={s} />
      ))}
    </>
  );
}

function ShardPart({
  progress,
  part,
  shard,
  s,
}: {
  progress: ReturnType<typeof useSharedValue<number>>;
  part: { dx: number; dy: number };
  shard: Shard;
  s: (n: number) => number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [1, 0]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, part.dx]) },
      { translateY: interpolate(progress.value, [0, 1], [0, part.dy]) },
      { scale: interpolate(progress.value, [0, 1], [1, 0.3]) },
    ],
  }));

  return (
    <ReAnimated.View
      pointerEvents="none"
      style={[
        styles.shard,
        {
          left: shard.x - s(4),
          top: shard.y - s(4),
          width: s(8),
          height: s(8),
          borderRadius: s(4),
          backgroundColor: shard.color,
        },
        style,
      ]}
    />
  );
}

function GhostLetter({ letter, reduceMotion }: { letter: string; reduceMotion: boolean }) {
  const pulse = useSharedValue(0);
  // Плавное проявление буквы нового задания (вместо мгновенного появления)
  const entry = useSharedValue(0);

  useEffect(() => {
    entry.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) });
  }, [entry]);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    return () => {
      pulse.value = 0;
    };
  }, [pulse, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: (pulse.value * 0.18 + 0.12) * entry.value,
  }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.ghostWrap}>
        <ReAnimated.Text
          style={[
            styles.ghost,
            reduceMotion ? { opacity: 0.2 } : animatedStyle,
          ]}
        >
          {letter}
        </ReAnimated.Text>
      </View>
    </View>
  );
}

export default function EffectsLayer({
  popEffects,
  flyEmojis,
  rings,
  glowRings,
  flashes,
  bolts,
  shards,
  comboText,
  fieldH,
  s,
  ghostLetter,
  reduceMotion,
}: Props) {
  return (
    <>
      {ghostLetter && <GhostLetter letter={ghostLetter} reduceMotion={reduceMotion} />}

      {shards.map((sh) => (
        <ShardItem key={sh.id} shard={sh} s={s} />
      ))}

      {popEffects.map((e) => (
        <PopEffectItem key={e.id} effect={e} />
      ))}

      {comboText !== '' && (
        <View style={styles.comboTextContainer} pointerEvents="none">
          <Text style={[styles.comboTextBig, { fontSize: s(32) }]}>{comboText}</Text>
        </View>
      )}

      {flyEmojis.map((f) => (
        <FlyEmojiItem key={f.id} emoji={f.emoji} word={f.word} x={f.x} y={f.y} s={s} />
      ))}

      {rings.map((rr) => (
        <RingItem key={rr.id} ring={rr} s={s} />
      ))}

      {glowRings.map((gr) => (
        <GlowRingItem key={gr.id} ring={gr} s={s} />
      ))}

      {flashes.map((f) => (
        <FlashItem key={f.id} flash={f} s={s} />
      ))}

      {bolts.map((bo) => (
        <BoltItem key={bo.id} bolt={bo} s={s} fieldH={fieldH} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  ghostWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ghost: {
    fontSize: 160,
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
  },
  shard: { position: 'absolute' },
  popEffect: {
    position: 'absolute',
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  popEffectText: { fontSize: 24 },
  comboTextContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  comboTextBig: {
    fontWeight: 'bold',
    color: APP_THEME.accentOrange,
    ...textShadowStyle(1, 1, 4, APP_THEME.inkShadow),
  },
  flyEmoji: { position: 'absolute', textAlign: 'center' },
  flyImage: { position: 'absolute' },
  shockRing: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 4,
  },
  glowRing: {
    position: 'absolute',
    borderWidth: 3,
  },
  flash: {
    position: 'absolute',
  },
  boltBeam: {
    position: 'absolute',
    width: 6,
    borderRadius: 3,
    backgroundColor: APP_THEME.lightningBeam,
  },
  boltStreak: { position: 'absolute', textAlign: 'center' },
});
