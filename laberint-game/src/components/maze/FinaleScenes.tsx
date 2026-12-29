import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LANDSCAPES } from '../../data/gameArt';
import { finished, GEMS, PARTS, RECIPE, score, TRAIL, type Round } from '../../utils/finaleGame';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t } from '../../utils/theme';
import AdventureSprite from './AdventureSprite';
import { Cake, Ferry, FinaleIcon, Palace, Rocket } from './FinaleArt';

const themes = ['meadow', 'forest', 'candy', 'space', 'castle'] as const;
type Props = {
  round: Round;
  width: number;
  onTap: (id: number) => void;
  reduceMotion: boolean;
};

type ButtonProps = {
  width: number; x: number; y: number; size: number; name: string;
  onPress: () => void; children: React.ReactNode;
  selected?: boolean; miss?: boolean; disabled?: boolean;
  clear?: boolean; round?: boolean;
};

/** Единая система координат 300×210 для рисунка и сенсорного ввода. */
function spot(width: number, x: number, y: number, size: number, height = size) {
  const scale = width / 300;
  return { left: (x - size / 2) * scale, top: (y - height / 2) * scale, width: size * scale, height: height * scale };
}

function Item({ width, x, y, size, name, onPress, children, selected, miss, disabled, clear, round }: ButtonProps) {
  return (
    <Pressable disabled={disabled} accessibilityLabel={name} accessibilityRole="button"
      accessibilityState={{ disabled, selected }} onPress={onPress}
      style={({ pressed }) => [styles.item, spot(width, x, y, size), !clear && styles.tile, round && styles.round,
        selected && styles.selected, miss && styles.miss, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

// Точка выхода на берег и дуга прыжка заданы в координатах рисунка.
// При повороте проходим оставшуюся часть пути в новой системе координат.
const coats = ['pearl', 'smoke', 'calico'] as const;
function Kitten({ width, index, rescued, reduceMotion, onTap }: Omit<Props, 'round'> & { index: number; rescued: boolean }) {
  const flight = useRef(new Animated.Value(rescued ? 1 : 0)).current;
  const x = 52 + 98 * index;
  const scale = width / 300;
  useEffect(() => {
    if (!rescued || reduceMotion) {
      flight.setValue(rescued ? 1 : 0);
      return;
    }
    const animation = Animated.timing(flight, {
      toValue: 1, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [flight, reduceMotion, rescued]);
  return <Animated.View pointerEvents={rescued ? 'none' : 'auto'} style={[styles.item, spot(width, x, 161, 67), { transform: [
    { translateX: flight.interpolate({ inputRange: [0, 1], outputRange: [0, (1 - index) * 44 * scale] }) },
    { translateY: flight.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, -117 * scale, -106 * scale] }) },
    { scale: flight.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] }) },
  ] }]}>
    <Pressable accessibilityLabel={`Спасти котёнка ${index + 1}`} accessibilityRole="button"
      accessibilityState={{ disabled: rescued }} disabled={rescued} onPress={() => onTap(index)}
      style={({ pressed }) => [styles.kitten, !rescued && styles.beacon, pressed && styles.pressed]}>
      <AdventureSprite kind="cat" coat={coats[index]} state={rescued ? 'happy' : 'idle'} size={60 * scale} reduceMotion={reduceMotion} />
    </Pressable>
  </Animated.View>;
}

function Rescue({ round, ...rest }: Props) {
  return <>
    <Ferry width={rest.width} />
    {coats.map((coat, i) => <Kitten {...rest} key={coat} index={i} rescued={round.solved.includes(i)} />)}
  </>;
}

const stoneX = (id: number) => 68 + (id % 3) * 82;
const stoneY = (id: number) => 42 + Math.floor(id / 3) * 63;
const path = TRAIL.map((id, i) => (i ? 'L' : 'M') + stoneX(id) + ' ' + stoneY(id)).join(' ');
const inputRange = TRAIL.map((_, i) => i);

function Forest({ round, width, onTap, reduceMotion }: Props) {
  const progress = score(round);
  const position = useRef(new Animated.Value(progress)).current;
  const scale = width / 300;
  const size = 51 * scale;
  useEffect(() => {
    if (reduceMotion || !progress) {
      position.setValue(progress);
      return;
    }
    const step = Animated.timing(position, { toValue: progress, duration: 230, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    step.start();
    return () => step.stop();
  }, [position, progress, reduceMotion]);
  const next = TRAIL[progress + 1];
  return <>
    <Svg width={width} height={width * 0.7} viewBox="0 0 300 210">
      <Rect width="300" height="210" fill={t.grass} opacity={0.29} />
      <Path d={path} fill="none" stroke={t.lagoonEdge} strokeLinecap="round" strokeLinejoin="round" strokeWidth="17" />
      <Path d={path} fill="none" stroke={t.brightGold} strokeWidth="8" strokeLinecap="round" strokeDasharray="2 12" />
      {[0, 5, 7, 8].map(i => <Circle key={i} cx={stoneX(i)} cy={stoneY(i)} r="22" fill={t.grass} />)}
    </Svg>
    {Array.from({ length: 9 }, (_, i) => {
      const active = i === next;
      const passed = i === TRAIL[0] || round.solved.includes(i);
      return <Item key={i} x={stoneX(i)} y={stoneY(i)} width={width} size={53} round
        name={`Камень ${i + 1}${active ? ', сюда' : ''}`} onPress={() => onTap(i)}
        selected={active} miss={round.miss === i} disabled={passed}>
        <FinaleIcon kind={passed ? 'done' : i === 2 ? 'home' : active ? 'paw' : 'leaf'} size={36 * scale} />
      </Item>;
    })}
    <Animated.View pointerEvents="none" style={[styles.item, { left: 0, top: 0, transform: [
      { translateX: position.interpolate({ inputRange, outputRange: TRAIL.map(id => stoneX(id) * scale - size / 2) }) },
      { translateY: position.interpolate({ inputRange, outputRange: TRAIL.map(id => stoneY(id) * scale - size / 2 - 4 * scale) }) },
    ] }]}>
      <AdventureSprite kind="cat" state={finished(round) ? 'happy' : 'idle'} size={size} reduceMotion={reduceMotion} />
    </Animated.View>
  </>;
}

const products = ['cream', 'berry', 'flour'] as const;
const productLabels = ['Крем', 'Клубника', 'Мука'] as const;

function Kitchen({ round, width, onTap }: Props) {
  const scale = width / 300;
  const n = score(round);
  const need = RECIPE[n];
  return <>
    <Svg width={width} height={width * 0.7} viewBox="0 0 300 210">
      <Rect x="0" y="106" width="300" height="104" fill={t.boardMaterials.candy[3]} />
      {Array.from({ length: 10 }, (_, i) => <Rect key={i} x={30 * i} y="106" width="14" height="104" fill={t.surface} opacity={0.2} />)}
      <Path d="M0 106H300" stroke={t.brightGold} strokeWidth="7" />
    </Svg>
    <View pointerEvents="none" style={[styles.item, spot(width, 70, 61, 81), styles.tile, styles.round]}>
      <FinaleIcon kind={need === undefined ? 'done' : products[need]} size={63 * scale} />
    </View>
    <View pointerEvents="none" style={[styles.item, spot(width, 132, 70, 30)]}>
      <FinaleIcon kind="arrow" size={30 * scale} />
    </View>
    <View pointerEvents="none" style={[styles.item, spot(width, 216, 65, 122)]}>
      <Cake size={122 * scale} count={n} />
    </View>
    {products.map((kind, i) => {
      const used = round.solved.includes(i);
      return <Item key={i} name={productLabels[i]} x={62 + 88 * i} y={164} width={width} size={68}
        disabled={used} miss={round.miss === i} selected={round.miss !== null && i === need} onPress={() => onTap(i)}>
        <FinaleIcon kind={used ? 'done' : kind} size={51 * scale} />
      </Item>;
    })}
  </>;
}

const pieces = ['nose', 'window', 'engine'] as const;
const parts = ['нос', 'иллюминатор', 'двигатель'] as const;

function Workshop({ round, width, onTap }: Props) {
  const scale = width / 300;
  const choice = round.selected === null ? null : PARTS[round.selected];
  return <>
    <Rocket width={width} ready={finished(round)} />
    {pieces.map((piece, i) => {
      const placed = round.solved.includes(i);
      const show = i === choice || placed;
      return <Item key={i} x={95} y={40 + i * 59} size={54} width={width} clear
        name={`Место ${i + 1}, ${parts[i]}`} onPress={() => onTap(i + 3)} disabled={placed} miss={round.miss === i + 3}>
        {show && <View style={{ opacity: placed ? 1 : 0.64 }}><FinaleIcon kind={piece} size={51 * scale} /></View>}
      </Item>;
    })}
    {PARTS.map((part, i) => {
      const used = round.solved.includes(part);
      return <Item key={i} x={241} y={41 + i * 64} size={57} width={width} onPress={() => onTap(i)}
        name={`Деталь ${i + 1}, ${parts[part]}`} selected={part === choice} disabled={used}>
        <FinaleIcon kind={used ? 'done' : pieces[part]} size={45 * scale} />
      </Item>;
    })}
  </>;
}

const jewelNames = { heart: 'сердце', star: 'звезда', moon: 'месяц' };

function Princess({ round, width, onTap, reduceMotion }: Props) {
  const scale = width / 300;
  const n = score(round);
  const complete = finished(round);
  return <>
    <Palace width={width} count={n} />
    <View pointerEvents="none" style={[styles.item, spot(width, 150, 43, 74)]}>
      <AdventureSprite kind="cat" coat="pearl" skin="crown" state={complete ? 'happy' : 'idle'} size={74 * scale} reduceMotion={reduceMotion} />
    </View>
    {!complete && <Svg style={StyleSheet.absoluteFill} width={width} height={width * 0.7} viewBox="0 0 300 210">
      <Path d="M75 64Q150 77 225 64" fill="none" stroke={t.cocoa} strokeWidth="4" strokeLinecap="round" />
      <Path d="M75 64Q150 77 225 64" fill="none" stroke={t.brightGold} strokeWidth="3" strokeDasharray="4 3" />
    </Svg>}
    {[85, 150, 215].slice(n).map(x => <View pointerEvents="none" key={x} style={[styles.item, spot(width, x, 66, 34)]}>
      <FinaleIcon size={34 * scale} kind="lock" />
    </View>)}
    {GEMS.map((gem, i) => {
      const used = round.solved.includes(i);
      const selected = round.selected === i;
      const open = round.misses >= 2 || selected || round.revealed.includes(i);
      return <Item key={i} name={`Карточка ${i + 1}${open ? ', ' + jewelNames[gem] : ''}`} x={74 + (i % 3) * 76}
        y={120 + Math.floor(i / 3) * 59} width={width} size={53} selected={selected}
        miss={round.revealed.includes(i)} disabled={used} onPress={() => onTap(i)}>
        <FinaleIcon kind={used ? 'done' : open ? gem : 'lock'} size={40 * scale} />
      </Item>;
    })}
  </>;
}

const scenes = [Rescue, Forest, Kitchen, Workshop, Princess] as const;

export default function FinaleScenes(props: Props) {
  const { width, round } = props;
  const Puzzle = scenes[round.stage] ?? Rescue;
  const theme = themes[round.stage] ?? 'meadow';
  return (
    <View style={[styles.scene, { width, height: width * 0.7, backgroundColor: t.boardMaterials[theme][0] }]}>
      <Image source={LANDSCAPES[theme]} style={styles.backdrop} resizeMode="cover" accessible={false} />
      {/* На web абсолютный фон перекрывает SVG без собственного слоя. */}
      <View style={StyleSheet.absoluteFill}>
        <Puzzle {...props} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: 'hidden', borderRadius: SIZES.radiusLg },
  backdrop: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  item: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  tile: {
    borderRadius: SIZES.radiusMd, backgroundColor: t.parchment, ...SIZES.shadowSm,
    borderColor: t.biscuit, borderWidth: 2, borderBottomWidth: 4,
  },
  round: { borderRadius: SIZES.radiusRound },
  selected: { backgroundColor: t.brightGold, borderColor: t.toffee, ...SIZES.glowStar },
  miss: { backgroundColor: t.softMint, borderWidth: 3, borderColor: t.lagoon, borderRadius: SIZES.radiusMd },
  pressed: { opacity: 0.78 },
  kitten: { flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center', borderRadius: SIZES.radiusRound },
  beacon: { backgroundColor: t.glassLight, borderColor: t.brightGold, borderWidth: 2 },
});
