import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { CROPS, type Garden } from '../../data/garden';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t, FIGURE_COLORS as c, ROOM as p } from '../../utils/theme';
import { Fish, Pot, Vegetable, YardIcon } from './YardArt';
import RoomIcon from './RoomIcon';

export function GardenScene({ width, beds, tend }: {
  width: number; beds: number[]; tend: (bed: number) => void;
}) {
  const size = width * 0.302;
  return <>
    {beds.map((stage, i) => <Pressable key={i} accessibilityRole="button"
      accessibilityLabel={`Грядка ${i + 1}. ${CROPS[i]}. ${['Посадить', 'Полить', 'Полить ещё', 'Собрать'][stage]}`}
      onPress={() => tend(i)}
      style={({ pressed }) => [s.absolute, { left: width * (0.023 + i * 0.326), bottom: width * 0.02, width: size, height: 1.28 * size },
        pressed && s.pressed]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 128" style={{ pointerEvents: 'none' }}>
        <Ellipse cx={50} cy={105} rx={47} ry={13} fill={t.grass} opacity={0.29} />
        <Path d="M4 74H96L90 106Q50 120 10 106Z" fill={p.board} stroke={t.cocoa} strokeWidth={3} />
        <Ellipse cx={50} cy={73} rx={46} ry={19} fill={p.shine} stroke={t.cocoa} strokeWidth={3} />
        <Ellipse cx={50} cy={74} rx={39} ry={14} fill={p.timber} />
        <Ellipse cx={50} cy={74} rx={23} ry={7} fill={t.cocoa} />
        {stage === 0 && <G>
          <Path d="M24 80V43" stroke={t.cocoa} strokeWidth={5} />
          <Rect x={3} y={14} width={43} height={42} rx={7} fill={t.parchment} stroke={p.timber} strokeWidth={2.5} />
          <G transform="translate(6 16) scale(.58)"><Vegetable index={i} /></G>
          <Path d="M58 62V82M48 72H68" stroke={t.surface} strokeWidth={5} strokeLinecap="round" />
        </G>}
        {(stage === 1 || stage === 2) && <G transform={stage === 1 ? 'translate(18 26) scale(.66)' : undefined}>
          <Path d="M49 73Q47 59 51 35" stroke={t.grass} strokeWidth={6} fill="none" strokeLinecap="round" />
          <Path d="M50 63Q18 61 14 31Q43 30 50 63Q65 33 90 43Q76 70 50 63Z" fill={t.accentGreen} stroke={t.grass} strokeWidth={3} />
          {stage === 2 && <>
            {[0, 72, 144, 216, 288].map(d => <Circle key={d} transform={`rotate(${d} 49 24)`} cx={49} cy={11} r={10} fill={t.surface} stroke={p.shine} strokeWidth={1.5} />)}
            <Circle cx={49} cy={24} r={11} fill={t.honey} stroke={t.toffee} strokeWidth={2} />
          </>}
        </G>}
        {stage === 3 && <G transform="translate(13 1) scale(1.15)">
          <Vegetable index={i} />
          <Path d="M9 0L13 8L21 11L13 15L9 23L6 15L0 11L6 8Z" fill={t.brightGold} />
        </G>}
      </Svg>
      <View pointerEvents="none" style={[s.badge, { width: size * 0.48, height: size * 0.48 }]}>
        <YardIcon kind={stage === 0 ? 'seed' : stage === 3 ? 'pick' : 'water'} size={size * 0.36} />
      </View>
    </Pressable>)}
  </>;
}

export function PondScene({ width, hook, bite, cast, pull }: {
  width: number; hook: number | null; bite: boolean; cast: (n: number) => void; pull: () => void;
}) {
  const size = width * 0.235;
  const left = [0.16, 0.49, 0.813];
  const top = [0.524, 0.43, 0.525];
  return <>
    <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 360 252" style={StyleSheet.absoluteFill}>
      <Path d="M80 99Q109 51 151 37" stroke={t.cocoa} strokeWidth={7} fill="none" strokeLinecap="round" />
      <Path d="M89 85Q111 53 150 36" stroke={p.shine} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Circle cx={102} cy={80} r={8} fill={c.rose} stroke={t.cocoa} strokeWidth={3} />
      {hook !== null && <Path d={`M151 36Q${left[hook]! * 360} 46 ${left[hook]! * 360} ${top[hook]! * 360}`}
        stroke={t.lagoonEdge} strokeWidth={2} fill="none" />}
    </Svg>
    {left.map((x, i) => {
      const active = hook === i;
      const flip = i !== 0;
      return <Pressable key={i} accessibilityRole="button" disabled={hook !== null && (!active || !bite)}
        accessibilityLabel={active ? bite ? 'Поймать рыбку' : 'Ждём поклёвку' : 'Забросить удочку ' + (i + 1)}
        onPress={() => active ? pull() : cast(i)}
        style={({ pressed }) => [s.absolute, { left: x * width - size / 2, top: top[i]! * width - size / 2,
          width: size, height: size, opacity: !active && hook !== null ? 0.52 : 1 }, pressed && s.pressed]}>
        <Svg width={size} height={size} viewBox="0 0 80 80" pointerEvents="none">
          <Ellipse cx={40} cy={47} rx={38} ry={25} fill={active && bite ? t.brightGold : t.glassLight} stroke={t.surface} strokeWidth={3} />
          <Path d="M15 72Q39 83 63 72" fill="none" stroke={t.surface} strokeWidth={3} strokeLinecap="round" opacity={0.68} />
          <G transform={flip ? 'translate(72 10) scale(-1 1)' : 'translate(8 10)'}><Fish index={i} /></G>
        </Svg>
        {active && <View pointerEvents="none" style={{ position: 'absolute', top: bite ? -size * 0.15 : -size * 0.34 }}>
          <YardIcon kind="bobber" size={size * 0.64} />
        </View>}
      </Pressable>;
    })}
  </>;
}

export function KitchenScene({ width, pan, served, onStir }: {
  width: number; pan: Garden['pan']; served: boolean; onStir: () => void;
}) {
  const size = width * 0.35;
  const ready = pan?.stirred === 2;
  return <>
    {[0, 1].map(side => <View key={side} pointerEvents="none" style={[s.absolute,
      { left: (side ? 0.735 : 0.047) * width, top: width * 0.349, width: width * 0.22, height: width * 0.22 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 80 80">
        <Ellipse cx={40} cy={55} rx={38} ry={17} fill={t.surface} stroke={c.iris} strokeWidth={3} />
        <G opacity={pan && pan.recipe !== 2 && pan.recipe !== side ? 0.3 : 1} transform="translate(8 5)">
          {side ? <Fish index={0} /> : <Vegetable index={0} />}
        </G>
      </Svg>
    </View>)}
    <Pressable accessibilityRole="button" disabled={!pan}
      accessibilityLabel={ready ? 'Подать блюдо' : pan ? 'Мешать ложкой' : 'Кастрюля'}
      onPress={onStir} style={({ pressed }) => [s.absolute, { left: width * 0.325, top: width * 0.29, width: size, height: size },
        pressed && s.pressed]}>
      {served ? <RoomIcon kind="empty" size={size} /> : <Svg width={size} height={size} viewBox="0 0 64 64" pointerEvents="none">
        <Pot filled={!!pan} stirred={pan?.stirred ?? 0} />
      </Svg>}
    </Pressable>
    {served && <View style={[s.absolute, { left: width * 0.63, top: width * 0.046 }]} pointerEvents="none">
      <RoomIcon kind="heart" size={width * 0.115} />
    </View>}
    {pan && <View style={[s.steps, { top: width * 0.64 }]} pointerEvents="none">
      {[1, 2].map(n => <Text key={n} style={[s.step, pan.stirred >= n && s.complete]}>{pan.stirred >= n ? '✓' : n}</Text>)}
    </View>}
  </>;
}

const s = StyleSheet.create({
  absolute: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  badge: { position: 'absolute', bottom: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.parchment,
    borderRadius: SIZES.radiusRound, borderWidth: 2, borderColor: t.toffee, ...SIZES.shadowSm },
  steps: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 6 },
  step: { borderRadius: SIZES.radiusRound, backgroundColor: t.parchment, color: t.cocoa, fontWeight: '900',
    fontSize: 13, textAlign: 'center', paddingHorizontal: 10, overflow: 'hidden' },
  complete: { backgroundColor: t.brightGold },
});
