import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';

export type PopEffect = {
  id: number;
  x: number;
  y: number;
  color: string;
  emoji: string;
  anim: Animated.Value;
};

export type FlyEmoji = {
  id: number;
  x: number;
  y: number;
  emoji: string;
  anim: Animated.Value;
  fade: Animated.Value;
};

export type Ring = {
  id: number;
  x: number;
  y: number;
  color: string;
  anim: Animated.Value;
};

export type Bolt = {
  id: number;
  x: number;
  startY: number;
  fall: Animated.Value;
  opacity: Animated.Value;
};

/** Осколки одного лопнувшего шарика: группа частиц, разлетающихся по кругу */
export type Shard = {
  id: number;
  x: number;
  y: number;
  color: string;
  anim: Animated.Value;
  parts: { dx: number; dy: number }[];
};

type Props = {
  popEffects: PopEffect[];
  flyEmojis: FlyEmoji[];
  rings: Ring[];
  bolts: Bolt[];
  shards: Shard[];
  introEmoji: string | null;
  introAnim: Animated.Value;
  comboText: string;
  fieldH: number;
  s: (n: number) => number;
  /** Буква-призрак в пустом поле между раундами */
  ghostLetter: string | null;
  reduceMotion: boolean;
};

function GhostLetter({ letter, reduceMotion }: { letter: string; reduceMotion: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.ghostWrap}>
        <Animated.Text
          style={[
            styles.ghost,
            {
              opacity: reduceMotion
                ? 0.2
                : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.3] }),
            },
          ]}
        >
          {letter}
        </Animated.Text>
      </View>
    </View>
  );
}

export default function EffectsLayer({
  popEffects,
  flyEmojis,
  rings,
  bolts,
  shards,
  introEmoji,
  introAnim,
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
        <React.Fragment key={sh.id}>
          {sh.parts.map((p, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.shard,
                {
                  left: sh.x - s(4),
                  top: sh.y - s(4),
                  width: s(8),
                  height: s(8),
                  borderRadius: s(4),
                  backgroundColor: sh.color,
                  opacity: sh.anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                  transform: [
                    { translateX: sh.anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
                    { translateY: sh.anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
                    { scale: sh.anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) },
                  ],
                },
              ]}
            />
          ))}
        </React.Fragment>
      ))}

      {popEffects.map((e) => (
        <Animated.View
          key={e.id}
          style={[
            styles.popEffect,
            {
              left: e.x - 15,
              top: e.y - 15,
              opacity: e.anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
              transform: [{ translateY: e.anim.interpolate({ inputRange: [0, 1], outputRange: [0, -30] }) }],
            },
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.popEffectText, { color: e.color }]}>{e.emoji}</Text>
        </Animated.View>
      ))}

      {comboText !== '' && (
        <View style={styles.comboTextContainer} pointerEvents="none">
          <Text style={[styles.comboTextBig, { fontSize: s(32) }]}>{comboText}</Text>
        </View>
      )}

      {flyEmojis.map((f) => (
        <Animated.Text
          key={f.id}
          pointerEvents="none"
          style={[
            styles.flyEmoji,
            {
              left: f.x - s(24),
              top: f.y - s(24),
              fontSize: s(44),
              opacity: f.fade,
              transform: [{ translateY: f.anim }],
            },
          ]}
        >
          {f.emoji}
        </Animated.Text>
      ))}

      {rings.map((rr) => (
        <Animated.View
          key={rr.id}
          pointerEvents="none"
          style={[
            styles.shockRing,
            {
              left: rr.x - s(45),
              top: rr.y - s(45),
              borderColor: rr.color,
              transform: [{ scale: rr.anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.4] }) }],
              opacity: rr.anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
            },
          ]}
        />
      ))}

      {bolts.map((bo) => (
        <React.Fragment key={bo.id}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.boltBeam,
              {
                left: bo.x - s(3),
                top: bo.startY,
                height: Math.max(20, fieldH - bo.startY),
                opacity: bo.opacity,
              },
            ]}
          />
          <Animated.Text
            pointerEvents="none"
            style={[
              styles.boltStreak,
              {
                left: bo.x - s(20),
                top: bo.startY,
                fontSize: s(38),
                opacity: bo.opacity,
                transform: [
                  {
                    translateY: bo.fall.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.max(40, fieldH - bo.startY - s(30))],
                    }),
                  },
                ],
              },
            ]}
          >
            ⚡
          </Animated.Text>
        </React.Fragment>
      ))}

      {introEmoji && (
        <View style={styles.introWrap} pointerEvents="none">
          <Animated.Text
            style={[
              styles.intro,
              {
                fontSize: s(90),
                opacity: introAnim,
                transform: [{ scale: introAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.2] }) }],
              },
            ]}
          >
            {introEmoji}
          </Animated.Text>
        </View>
      )}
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
    textShadowColor: APP_THEME.inkShadow,
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  flyEmoji: { position: 'absolute', textAlign: 'center' },
  shockRing: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 4,
  },
  boltBeam: {
    position: 'absolute',
    width: 6,
    borderRadius: 3,
    backgroundColor: APP_THEME.lightningBeam,
  },
  boltStreak: { position: 'absolute', textAlign: 'center' },
  introWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  intro: { textAlign: 'center' },
});
