import React, { memo, useEffect, useId, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import { CRITTERS, type CritterKind } from '../../utils/critters';

type Props = {
  world?: number;
  kind?: CritterKind;
  size: number;
  happy?: boolean;
  active?: boolean;
  reduceMotion?: boolean;
  facing?: number;
};

type Triplet = readonly [string, string, string];
type Paint = { fur: string; dark: string; cream: string; gold: string };
type Face = { color: Paint; happy: boolean; active: boolean };

const white = t.surface;
const purple = t.boardMaterials.castle;
const furColors: Record<CritterKind, readonly [Triplet, Triplet]> = {
  mouse: [c.smoke, c.cold],
  fox: [c.cat, c.cocoa],
  hedgehog: [c.cream, c.ear],
  puppy: [c.dog, c.ear],
  owl: [[purple[5], purple[4], purple[2]], [c.ghost[1], c.grape, c.plum]],
};

function Light({ id, stops }: { id: string; stops: Triplet }) {
  return <RadialGradient id={id} cx="34%" cy="24%" r="80%">
    <Stop offset="0" stopColor={stops[0]} />
    <Stop offset=".54" stopColor={stops[1]} />
    <Stop offset="1" stopColor={stops[2]} />
  </RadialGradient>;
}

function Eye({ x, y, closed, scale = 1, iris = c.iris }: {
  x: number; y: number; closed: boolean; scale?: number; iris?: string;
}) {
  return <G transform={`translate(${x} ${y}) scale(${scale})`}>
    {closed ? <Path d="M-7 2 Q0 -10 7 2" stroke={c.ink} fill="none" strokeWidth={4} strokeLinecap="round" /> : <>
      <Ellipse rx={10} ry={12} cy={1.7} fill={c.ink} opacity={0.16} />
      <Ellipse rx={10} ry={12} fill={white} />
      <Ellipse rx={8.3} ry={10.2} cx={1} cy={0.6} fill={c.ink} />
      <Path d="M-5 5 Q1 8 7 5 Q2 14 -5 5" fill={iris} />
      <Circle cx={-2} cy={-4} r={3.5} fill={white} />
      <Circle cx={4.6} cy={1.5} r={1.6} fill={white} />
    </>}
  </G>;
}

function Snout({ x, y, happy, nose = c.ink }: { x: number; y: number; happy: boolean; nose?: string }) {
  return <G transform={`translate(${x} ${y})`}>
    {happy && <Path d="M-7 4 Q0 1 7 4 Q5 14 0 14 Q-6 14 -7 4" fill={c.ribbon} />}
    <Path d="M0 0 V4 Q-4 9 -9 5 M0 4 Q4 9 9 5" fill="none" stroke={c.mouth} strokeLinecap="round" strokeWidth={2.2} />
    <Path d="M-7 -2 C-7 -7 7 -7 7 -2 Q4 4 0 4 Q-4 4 -7 -2" fill={nose} />
    <Ellipse cx={-2} cy={-2.6} rx={2.5} ry={1.3} fill={white} opacity={0.7} />
  </G>;
}

function Mouse({ color, happy, active }: Face) {
  return <>
    <Path d="M63 84 C94 92 78 69 92 68 Q100 68 94 76" stroke={c.rose}
      strokeWidth={5} strokeLinecap="round" fill="none" />
    <Ellipse cx={50} cy={75} rx={23} ry={18} fill={color.fur} />
    <Path d="M11 92 Q24 75 40 85 Q46 99 11 92 M89 92 Q76 75 60 85 Q54 99 89 92" fill={color.gold} />
    {[23, 77].map(x => <G key={x}>
      <Circle cx={x} cy={27} r={20} fill={color.fur} />
      <Circle cx={x} cy={27} r={13} fill={c.rose} />
      <Ellipse cx={x - 3} cy={22} rx={7} ry={4} fill={white} opacity={0.38} />
    </G>)}
    <Path d="M16 54 C16 8 84 8 84 54 Q86 78 50 80 Q14 78 16 54" fill={color.fur} />
    <Path d="M18 57 Q48 46 82 57 Q80 79 50 79 Q20 79 18 57" fill={color.cream} />
    <Path d="M3 43 H97" stroke={c.blue} strokeWidth={8} />
    <Path d="M11 43 Q13 22 36 27 Q50 30 64 27 Q87 22 89 43 L86 54 Q80 68 58 59
      Q50 54 42 59 Q20 68 14 54Z" fill={color.dark} stroke={t.lagoonEdge} strokeWidth={3} />
    <Eye x={33} y={44} closed={happy} /><Eye x={67} y={44} closed={happy} />
    <Path d="M18 41 Q21 32 30 32 M76 33 L82 38" stroke={white} strokeWidth={4} strokeLinecap="round" fill="none" />
    <Path d="M41 69 H51 V76 Q42 80 41 69" fill={white} />
    <Snout x={50} y={60} happy={happy} nose={c.ribbon} />
    <Path d="M27 62 L10 59 M26 67 L9 71 M73 62 L90 59 M74 67 L91 71"
      stroke={c.ink} strokeWidth={2} strokeLinecap="round" />
    {active && <G>
      <Circle cx={74} cy={78} r={13} fill={color.dark} stroke={white} strokeWidth={2} />
      <Path d="M66 79 Q66 71 74 71" stroke={white} strokeWidth={3} strokeLinecap="round" fill="none" />
    </G>}
  </>;
}

function Fox({ color, happy, active }: Face) {
  return <>
    <Path d="M56 87 Q67 60 96 53 Q97 92 56 87" fill={color.fur} />
    <Path d="M78 61 Q87 55 96 53 Q97 66 91 73 L84 69 L84 64Z" fill={color.cream} />
    <Ellipse cx={48} cy={78} rx={24} ry={16} fill={color.fur} />
    <Ellipse cx={34} cy={89} rx={12} ry={7} fill={color.dark} />
    <Ellipse cx={62} cy={89} rx={12} ry={7} fill={color.dark} />
    <Path d="M17 61 L50 88 L83 61" stroke={t.lagoonEdge} strokeWidth={5} fill={t.accentCyan} />
    <Circle cx={50} cy={82} r={8} fill={color.gold} />
    <G transform={active ? 'translate(0 7) scale(1 .94)' : undefined}>
      <Path d="M17 45 Q3 25 6 4 Q22 3 39 28 M83 45 Q97 25 94 4 Q78 3 61 28" fill={color.dark} />
      <Path d="M19 40 Q11 23 11 11 Q22 13 34 31 M81 40 Q89 23 89 11 Q78 13 66 31" fill={c.rose} />
      <Path d="M14 47 Q25 15 50 20 Q75 15 86 47 L95 51 L87 56 L92 61 L75 66 Q62 79 50 79 Q38 79 25 66 L8 61 L13 56 L5 51Z" fill={color.fur} />
      <Path d="M9 51 Q33 47 50 62 Q67 47 91 51 L82 56 L88 59 Q60 79 50 79 Q40 79 12 59 L18 56Z" fill={color.cream} />
      <Path d="M24 28 Q50 16 76 28 L80 35 Q52 25 20 35Z" fill={t.lagoon} />
      <Path d="M50 12 L61 24 L50 37 L39 24Z" fill={color.gold} />
      <Path d="M50 18 L55 24 L50 31 L45 24Z" fill={t.accentSeaGreen} />
      <Eye x={31} y={46} closed={happy} scale={0.94} /><Eye x={69} y={46} closed={happy} scale={0.94} />
      {active && <Path d="M22 33 L39 38 M61 38 L78 33" stroke={c.ink} strokeWidth={3} strokeLinecap="round" />}
      <Snout x={50} y={62} happy={happy} />
    </G>
  </>;
}

function Hedgehog({ color, happy, active }: Face) {
  return <>
    <Path d="M16 87 L4 77 L9 68 L1 58 L9 52 L4 37 L16 36 L14 20 L28 23 L30 8 L42 15 L52 3
      L59 14 L74 8 L75 23 L90 21 L86 35 L97 39 L90 50 L99 60 L91 67 L93 81 L81 82 L77 91 Q42 100 16 87" fill={color.dark} />
    <Path d="M14 54 L11 43 L23 47 L21 31 L34 36 L37 22 L46 33 L57 18 L63 30 L72 25 L73 37 L83 32 L82 50"
      fill={c.cocoa[0]} opacity={0.54} />
    <Path d="M57 15 Q62 2 80 4 Q78 21 57 15Z" fill={t.boardMaterials.forest[4]} />
    <Circle cx={58} cy={21} r={8} fill={c.ribbon} /><Circle cx={55} cy={18} r={2.5} fill={white} />
    <G transform={active ? 'translate(12 17) scale(.76)' : undefined}>
      <Path d="M14 61 Q13 20 50 39 C80 22 97 64 79 79 Q52 96 21 80 Q14 72 14 61" fill={color.fur} />
      <Ellipse cx={24} cy={69} rx={7} ry={4} fill={c.rose} opacity={0.8} />
      <Ellipse cx={76} cy={69} rx={7} ry={4} fill={c.rose} opacity={0.8} />
      <Eye x={33} y={55} closed={active || happy} iris={c.honey} />
      <Eye x={67} y={55} closed={active || happy} iris={c.honey} />
      <Snout x={50} y={66} happy={happy} />
    </G>
    {active ? <Path d="M9 78 L17 60 L29 78 L33 70 L43 81 L51 71 L59 83 L67 69 L78 79 L84 63 L91 81
      Q51 108 9 78" fill={color.dark} /> : <>
      <Ellipse cx={31} cy={88} rx={11} ry={7} fill={color.cream} />
      <Ellipse cx={69} cy={88} rx={11} ry={7} fill={color.cream} />
    </>}
  </>;
}

function Puppy({ color, happy, active }: Face) {
  return <>
    <Path d="M56 79 Q76 77 88 64 Q93 87 56 88" fill={color.fur} />
    <Ellipse cx={50} cy={74} rx={26} ry={18} fill={color.fur} />
    <Path d="M24 64 Q50 84 76 64" stroke={t.lagoon} strokeWidth={8} fill="none" />
    <Circle cx={50} cy={78} r={8} fill={color.gold} />
    <Ellipse cx={33} cy={87} rx={12} ry={8} fill={color.cream} />
    <Ellipse cx={68} cy={active ? 80 : 87} rx={12} ry={8} fill={color.cream} />
    <Path d="M13 44 Q14 16 50 16 Q86 16 87 44 Q92 74 50 74 Q8 74 13 44" fill={color.fur} />
    <Path d="M28 24 Q9 16 3 48 Q3 74 17 57 Q18 38 28 24 M72 24 Q91 16 97 48 Q97 74 83 57 Q82 38 72 24"
      fill={color.dark} />
    <Path d="M8 45 Q8 33 18 29 M84 31 Q88 32 91 39" stroke={white} strokeWidth={4} opacity={0.28} fill="none" strokeLinecap="round" />
    <Path d="M42 22 Q51 39 40 49 Q21 54 28 64 Q48 81 72 64 Q80 52 60 49 Q50 37 58 22" fill={color.cream} />
    <Ellipse cx={31} cy={42} rx={15} ry={16} fill={color.dark} />
    <Eye x={31} y={43} closed={happy} /><Eye x={68} y={43} closed={happy} />
    <Snout x={50} y={54} happy />
    <Path d="M19 30 Q31 -8 75 13 L96 5 L94 18 L86 20 L96 30 Q86 31 79 25 Q41 20 19 30" fill={c.ribbon} />
    <Path d="M24 22 Q36 10 54 12" stroke={c.rose} strokeWidth={5} fill="none" strokeLinecap="round" />
    <Path d="M21 27 Q51 14 79 24" stroke={c.mouth} strokeWidth={5} fill="none" strokeLinecap="round" />
    <Path d="M56 4 L59 12 L68 14 L61 19 L61 27 L55 22 L47 25 L50 18 L44 11 L52 12Z" fill={color.gold} />
    <Circle cx={12} cy={58} r={6} fill="none" stroke={t.honey} strokeWidth={4} />
  </>;
}

function Owl({ color, happy, active }: Face) {
  return <>
    <G transform={active ? 'translate(0 -5)' : undefined}>
      <Path d={active
        ? 'M34 54 Q14 45 4 25 Q-1 48 5 54 L1 57 L12 66 L7 68 Q21 81 34 71 M66 54 Q86 45 96 25 Q101 48 95 54 L99 57 L88 66 L93 68 Q79 81 66 71'
        : 'M29 48 Q5 44 5 84 Q25 83 33 66 M71 48 Q95 44 95 84 Q75 83 67 66'}
        fill={color.dark} />
      <Ellipse cx={50} cy={60} rx={34} ry={32} fill={color.fur} />
      <Ellipse cx={50} cy={66} rx={23} ry={22} fill={color.cream} />
      <Path d="M35 69 L40 72 L44 69 M54 69 L60 72 L64 69 M45 77 L50 80 L55 77"
        stroke={purple[4]} strokeWidth={3} strokeLinecap="round" fill="none" />
      {[36, 64].map(x => <Ellipse key={x} cx={x} cy={90} rx={10} ry={5} fill={color.gold} />)}
      <Path d="M14 30 L9 6 L35 17 Q50 12 65 17 L91 6 L86 30 Q98 73 50 66 Q2 73 14 30" fill={color.dark} />
      <Path d="M20 20 Q33 12 50 23 Q67 12 80 20 L50 42Z" fill={color.fur} />
      {[31, 69].map(x => <G key={x}>
        <Circle cx={x} cy={42} r={21} fill={color.cream} />
        <Circle cx={x} cy={42} r={16.5} fill={color.gold} />
        <Eye x={x} y={42} scale={1.16} iris={c.grape} closed={happy} />
      </G>)}
      <Path d="M42 54 Q50 45 58 54 L50 65Z" fill={t.accentDeepOrange} />
      <Path d="M42 54 Q50 46 58 54 L50 58Z" fill={color.gold} />
    </G>
  </>;
}

const portraits = { mouse: Mouse, fox: Fox, hedgehog: Hedgehog, puppy: Puppy, owl: Owl };

const Portrait = memo(function Portrait({ kind, size, active, happy }: {
  kind: CritterKind; size: number; active: boolean; happy: boolean;
}) {
  const id = 'exp' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const color: Paint = {
    fur: `url(#${id}fur)`, dark: `url(#${id}dark)`,
    cream: `url(#${id}cream)`, gold: `url(#${id}gold)`,
  };
  const [fur, dark] = furColors[kind];
  const Shape = portraits[kind];
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Defs>
      <Light id={id + 'fur'} stops={fur} />
      <Light id={id + 'dark'} stops={dark} />
      <Light id={id + 'cream'} stops={c.cream} />
      <Light id={id + 'gold'} stops={c.gold} />
    </Defs>
    <Ellipse cx={50} cy={91} rx={38} ry={8} fill={c.ink} opacity={0.15} />
    <Ellipse cx={50} cy={92} rx={27} ry={5} fill={c.ink} opacity={0.22} />
    <Shape color={color} active={active} happy={happy} />
  </Svg>;
});

// Одиночная реакция на игровой ход. В ожидании решения ребёнка анимация не работает.
function Companion({ world = 0, kind, size, happy = false, active = false, facing = 1, reduceMotion = false }: Props) {
  const animal = kind ?? CRITTERS[world] ?? 'mouse';
  const reaction = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    reaction.setValue(0);
    if (reduceMotion || (!active && !happy)) return;
    const motion = Animated.sequence([
      Animated.timing(reaction, { toValue: 1, duration: 180, useNativeDriver: true, easing: Easing.out(Easing.quad) }),
      Animated.timing(reaction, { toValue: 0, duration: 230, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
    ]);
    motion.start();
    return () => motion.stop();
  }, [reaction, active, happy, animal, reduceMotion]);
  const crouch = !happy && (animal === 'hedgehog' || animal === 'fox');
  return <View style={{ width: size, height: size, pointerEvents: 'none' }}>
    <Animated.View style={{ transform: [
      { scaleX: facing < 0 ? -1 : 1 },
      { scaleY: reaction.interpolate({ inputRange: [0, 1], outputRange: [1, crouch ? 0.9 : 1.035] }) },
      { translateY: reaction.interpolate({ inputRange: [0, 1], outputRange: [0, size * (crouch ? 0.05 : -0.07)] }) },
    ] }}>
      <Portrait kind={animal} size={size} active={active} happy={happy} />
    </Animated.View>
  </View>;
}

export default memo(Companion);
