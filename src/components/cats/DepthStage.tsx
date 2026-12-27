import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Asset } from 'expo-asset';
import Svg, { ClipPath, Defs, Image as Painting, Path } from 'react-native-svg';
import Motion, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { type Hideout, KITTENS, type Round } from '../../data/hideouts';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { LETTER_COLORS } from '../../utils/studyColors';

type Camera = { x: SharedValue<number>; y: SharedValue<number> };
type Props = {
  round: Round;
  spots: Hideout[];
  found: Set<string>;
  width: number;
  height: number;
  camera: Camera;
  still: boolean;
  hint: string | null;
  nudge: { id: string; n: number } | null;
  pulse: { id: string; n: number } | null;
};

// Восстанавливаем переднюю часть предметов поверх слоя пряток.
// Вершина параболы и касательная задаются художником для каждого тайника.
function edge(p: Hideout) {
  const x = p.x * 1200;
  const y = p.y * 896;
  const size = p.size * 896;
  const r = size * 0.68;
  const d = p.bend * size * (r * 2 / size) ** 2;
  const dy = r * p.slope;
  return 'M' + (x-r) + ' ' + (y+d-dy) + ' Q' + x + ' ' + (y-d) + ' ' +
    (x+r) + ' ' + (y+d+dy) + ' V' + (y+size*1.35) + ' H' + (x-r) + ' Z';
}

function Front({ round, spots }: Pick<Props, 'round' | 'spots'>) {
  const id = 'hide-' + round.id;
  const source = useMemo(() => Platform.OS === 'web' ? { uri: Asset.fromModule(round.bg).uri } : round.bg, [round.bg]);
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 1200 896" preserveAspectRatio="none">
      <Defs>
        <ClipPath id={id}>{spots.map(p => <Path key={p.id} d={edge(p)} />)}</ClipPath>
      </Defs>
      <Painting href={source} width={1200} height={896} preserveAspectRatio="none" clipPath={'url(#' + id + ')'} />
    </Svg>
  );
}

type FigureProps = Pick<Props, 'width' | 'height' | 'camera' | 'still'> & {
  p: Hideout; order: number; active: boolean; tick: number; revealed: boolean;
};

function Figure({ p, order, width, height, camera, still, active, tick, revealed }: FigureProps) {
  const anim = useRef(new Animated.Value(0)).current;
  const size = p.size * height;
  const depth = (0.045 + 0.07 * p.y) * size;
  const { x, y } = camera;
  const shift = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value * depth }, { translateY: y.value * depth * 0.6 }],
  }));
  useEffect(() => {
    anim.setValue(0);
    if (still) return;
    const to = (value: number, duration: number) => Animated.timing(anim, {
      toValue: value, duration, useNativeDriver: Platform.OS !== 'web',
    });
    const cycle = revealed
      ? Animated.sequence([to(1, 200), to(0, 340)])
      : Animated.loop(Animated.sequence([
          Animated.delay(active || tick ? 0 : 500 + order * 460),
          to(1, 530), Animated.delay(490), to(0, 810), Animated.delay(1600 + (order % 3) * 750),
        ]));
    cycle.start();
    return () => cycle.stop();
  }, [active, anim, order, revealed, still, tick]);
  const d = revealed && p.letter ? size * 0.81 : size;
  const left = Math.max(0, Math.min(width - d, p.x * width - d/2));
  const top = revealed ? Math.max(1, p.y * height - d * 0.68) : p.y * height - d * p.rise;
  const color = LETTER_COLORS[p.letter] ?? T.accentBlueDark;
  const lift = active || tick ? 0.21 : 0.115;
  const body = (
    <Animated.View style={{
      width: d, height: d, alignItems: 'center', justifyContent: 'center',
      transform: [
        { translateY: anim.interpolate({ inputRange: [0,1], outputRange: [0, -lift*d] }) },
        { rotate: anim.interpolate({ inputRange: [0,1], outputRange: [revealed ? '0deg' : p.tilt+'deg', -p.tilt*0.55+'deg'] }) },
        { scale: anim.interpolate({ inputRange: [0,1], outputRange: [1, revealed ? 1.24 : 1.025] }) },
      ],
    }}>
      {p.letter ? (
        <View style={[styles.chip, { width: d, height: d, borderColor: revealed ? color : T.white,
          borderWidth: d * 0.055, backgroundColor: revealed ? T.white : color }]}>
          <Text style={{ color: revealed ? T.flashOnWarm : T.white, fontWeight: '900', fontSize: d*0.65,
            lineHeight: d*0.83, textAlign: 'center', includeFontPadding: false }}>{p.letter}</Text>
        </View>
      ) : <Image source={KITTENS[p.coat]} style={{ width: d, height: d }} contentFit="contain" />}
      {revealed && (
        <Animated.Text style={{ position: 'absolute', top: -d*0.1, right: -d*0.08, fontSize: d*0.3,
          opacity: anim.interpolate({ inputRange: [0,1], outputRange: [p.letter ? 0 : 1, 1] }) }}>⭐</Animated.Text>
      )}
    </Animated.View>
  );
  return <Motion.View style={[styles.figure, { left, top }, !revealed && !still && shift]}>{body}</Motion.View>;
}

function Dust({ camera, height, water }: { camera: Camera; height: number; water: boolean }) {
  const { x, y } = camera;
  const shift = useAnimatedStyle(() => ({
    transform: [{ translateX: -x.value * height * 0.039 }, { translateY: -y.value * height * 0.034 }],
  }));
  return (
    <Motion.View style={[StyleSheet.absoluteFill, shift]}>
      {[2, 7, 91, 64, 34, 96, 27, 73, 43, 14].map((pos, i) => (
        <Text key={pos} style={{ position: 'absolute', left: (pos + '%') as `${number}%`,
          top: ((i*29+23)%97 + '%') as `${number}%`, opacity: water ? 0.6 : 0.8, color: T.white,
          fontSize: height * (0.019 + (i % 3) * 0.011) }}>{water ? '○' : '✦'}</Text>
      ))}
    </Motion.View>
  );
}

export default function DepthStage({ round, spots, found, width, height, camera, still, hint, nudge, pulse }: Props) {
  const actors = spots.map((p, order) => {
    const revealed = found.has(p.id);
    const signal = revealed ? pulse : nudge;
    return <Figure key={p.id} p={p} order={order} width={width} height={height} camera={camera}
      still={still} revealed={revealed} active={hint === p.id} tick={signal?.id === p.id ? signal.n : 0} />;
  });
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Image source={round.bg} style={StyleSheet.absoluteFill} contentFit="fill" />
      {actors.filter((_, i) => !found.has(spots[i].id))}
      <Front round={round} spots={spots} />
      {actors.filter((_, i) => found.has(spots[i].id))}
      {!still && <Dust camera={camera} height={height} water={round.id === 'sea'} />}
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { position: 'absolute' },
  chip: { alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound, ...SIZES.shadowSm },
});
