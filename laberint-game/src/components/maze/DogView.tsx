import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import AdventureSprite from './AdventureSprite';
import type { Landscape } from '../../data/gameArt';
import ToyIcon from './ToyIcon';

type DogProps = {
  world?: Landscape;
  investigating?: boolean;
  scenting?: boolean;
  distracted?: boolean;
  night?: boolean;
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion: boolean;
  chase: boolean;
  resting?: boolean;
  waking?: boolean;
  frozen?: boolean;
  bone?: boolean;
  hintOpacity: Animated.Value;
  angle?: Animated.Value;
};

/** В патруле hintOpacity растёт от 0 до 1 по мере узнавания котёнка.
 * Во время погони 1 означает поиск по следу, 0 — котёнок на виду. */
function DogView({
  anim, cell, reduceMotion, chase, resting = false, frozen = false, bone = false, hintOpacity, angle,
  world = 'meadow', investigating = false, scenting = false, distracted = false, night = false, waking = false,
}: DogProps) {
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const appeared = useRef(false);
  useEffect(() => {
    // Возврат из паузы не должен повторять появление щенка.
    if (reduceMotion || appeared.current) {
      appeared.current = true;
      pop.setValue(1);
      return;
    }
    const appear = Animated.sequence([
      Animated.spring(pop, { toValue: 1.15, speed: 28, bounciness: 8, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 24, bounciness: 6, useNativeDriver: true }),
    ]);
    appear.start(({ finished }) => { if (finished) appeared.current = true; });
    return () => appear.stop();
  }, [pop, reduceMotion]);

  // Тот же сигнал, что зажигает «?». Пёс нюхает воздух при подозрении
  // и на потерянном следе. Поворот глаз следует за лучом, а не за котом.
  const [pose, setPose] = useState({ x: 0, y: 0, sniff: false });
  useEffect(() => {
    let x = 0, y = 0, sniff = false;
    const hintId = hintOpacity.addListener(({ value }) => {
      if (sniff === (value >= 0.07)) return;
      sniff = value >= 0.07;
      setPose({ x, y, sniff });
    });
    const angleId = angle?.addListener(({ value }) => {
      const radians = value * Math.PI / 180;
      const dx = Math.cos(radians), dy = Math.sin(radians);
      const nextX = Math.abs(dx) < 0.4 ? 0 : Math.sign(dx);
      const nextY = Math.abs(dy) < 0.4 ? 0 : Math.sign(dy);
      if (x === nextX && y === nextY) return;
      x = nextX;
      y = nextY;
      setPose({ x, y, sniff });
    });
    return () => {
      hintOpacity.removeListener(hintId);
      if (angleId !== undefined) angle?.removeListener(angleId);
    };
  }, [angle, hintOpacity]);

  const relaxed = resting || bone || frozen;
  const warning = !relaxed && !chase && !investigating && !scenting && !distracted;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', width: cell, height: cell,
      transform: [...anim.getTranslateTransform(), { scale: pop }],
    }}>
      <Animated.View style={warning && !reduceMotion && {
        transform: [
          { translateY: hintOpacity.interpolate({ inputRange: [0, .6, 1], outputRange: [0, 0, cell * .064] }) },
          { scaleY: hintOpacity.interpolate({ inputRange: [0, .6, 1], outputRange: [1, 1, .87] }) },
        ],
      }}>
        <AdventureSprite kind="dog" size={cell} world={world} reduceMotion={reduceMotion} night={night}
          cue={frozen ? undefined : bone ? (resting ? 'treat' : 'fetch') : resting && waking ? 'scratch' : undefined}
          alert={!relaxed && (investigating || scenting || pose.sniff || distracted)}
          lookX={resting || frozen ? 0 : pose.x} lookY={resting || frozen ? 0 : pose.y}
          state={frozen ? 'frozen' : bone ? (resting ? 'happy' : 'run') : resting ? (waking ? 'sniff' : 'rest') :
            investigating || scenting || pose.sniff || distracted ? 'sniff' : chase ? 'chase' : 'walk'} />
      </Animated.View>
    </Animated.View>
  );
}

export default memo(DogView);

// Отдельный слой над обоими питомцами. Если котёнок прыгнул прямо
// на щенка, предупреждение всё равно видно над ушком.
export const DogSignal = memo(function DogSignal({
  anim, cell, hintOpacity, reduceMotion, chase, resting, bone, frozen,
  distracted, investigating, scenting, waking,
}: DogProps) {
  // Значок над правым ухом не накрывает глаз даже на клетке 44 px.
  const diameter = Math.min(34, Math.max(12, cell * 0.35));
  const size = { width: diameter, height: diameter, right: -diameter * 0.08, top: -diameter * 0.11 };
  const lettering = [styles.text, { fontSize: diameter * 0.73, lineHeight: diameter }];
  const relaxed = resting || bone || frozen;
  const warning = !relaxed && !chase && !investigating && !scenting && !distracted;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', width: cell, height: cell,
      transform: anim.getTranslateTransform(),
    }}>
      {bone && resting && !frozen ? null : relaxed ? (
        <View style={[styles.badge, size, { backgroundColor: t.surface }]}>
          {frozen || bone
            ? <ToyIcon kind={frozen ? 'freeze' : 'bone'} size={diameter * 0.84} />
            : waking ? (
              <Svg width={diameter} height={diameter} viewBox="0 0 30 30">
                <Circle cx="15" cy="15" r="6" fill={t.honey} stroke={t.toffee} strokeWidth={2} />
                <Path d="M15 3V5 M15 25V27 M3 15H5 M25 15H27 M6 6L8 8 M22 22L24 24 M6 24L8 22 M22 8L24 6"
                  stroke={t.toffee} strokeWidth={2.5} strokeLinecap="round" />
              </Svg>
            )
            : (
              <Svg width={diameter} height={diameter} viewBox="0 0 30 30">
                <Path d="M5 15 H13 L5 23 H13 M15 6 H24 L15 16 H24" fill="none"
                  stroke={t.lagoon} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            )}
        </View>
      ) : distracted ? (
        <View style={[styles.badge, size, { backgroundColor: t.shell }]}>
          <Svg width={diameter} height={diameter} viewBox="0 0 30 30">
            <Path d="M5 10 L5 4 L12 8 Q15 7 18 8 L25 4 L25 11 C32 29 -2 29 5 10Z" fill={t.accentIndigo} />
            <Path d="M10 15 V16 M20 15 V16 M13 19 H17" stroke={t.surface} strokeWidth={3} strokeLinecap="round" />
          </Svg>
        </View>
      ) : scenting ? null : investigating ? (
        <View style={[styles.badge, size, { backgroundColor: t.shell }]}>
          <Svg width={diameter} height={diameter} viewBox="0 0 30 30">
            <Path d="M5 12 H9 L14 7 V23 L9 18 H5Z" fill={t.lagoonEdge} />
            <Path d="M18 11 Q22 15 18 19 M21 7 Q29 15 21 23" fill="none"
              stroke={t.lagoon} strokeWidth={2.8} strokeLinecap="round" />
          </Svg>
        </View>
      ) : (
        <>
          {chase && (
            <Animated.View style={[styles.badge, size, {
              backgroundColor: t.accentRed,
              opacity: hintOpacity.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            }]}>
              <Text style={lettering}>!</Text>
            </Animated.View>
          )}
          <Animated.View style={[styles.badge, size, {
            backgroundColor: chase ? t.brightGold : t.surface, overflow: 'hidden',
            opacity: hintOpacity.interpolate({ inputRange: [0, 0.07, 1], outputRange: [0, 1, 1] }),
            transform: reduceMotion ? [] : [{
              scale: hintOpacity.interpolate({ inputRange: [0, 1], outputRange: [0.78, 1.1] }),
            }],
          }]}>
            {warning && <Animated.View style={[StyleSheet.absoluteFill, {
              backgroundColor: t.accentOrange,
              transform: [{ translateY: hintOpacity.interpolate({ inputRange: [0, 1], outputRange: [diameter, 0] }) }],
            }]} />}
            <Text style={lettering}>?</Text>
          </Animated.View>
        </>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', alignItems: 'center', justifyContent: 'center',
    borderColor: t.surface, borderRadius: SIZES.radiusRound, borderWidth: 1,
    ...SIZES.shadowSm,
  },
  text: { fontWeight: '900', color: t.mazeVowelText, textAlign: 'center' },
});
