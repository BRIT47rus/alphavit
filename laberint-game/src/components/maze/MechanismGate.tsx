import React, { memo, useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Mechanism } from '../../utils/mazeMechanism';
import { APP_THEME as t } from '../../utils/theme';

type Kind = Mechanism['kind'];
type Props = { plan: Mechanism; open: boolean; cell: number; still: boolean };

/** Рельефная кнопка под лапами. В замке вместо кнопки уже нарисован ключ. */
function Plate({ kind, open }: { kind: Kind; open: boolean }) {
  const rim = t.boardMaterials[kind][2];
  return <Svg width="100%" height="100%" viewBox="0 0 100 100">
    <G opacity={open ? 0.6 : 1}>
      <Ellipse cx="50" cy="59" rx="33" ry="29" fill={t.shadowLgColor} />
      <Ellipse cx="50" cy="55" rx="32" ry="28" fill={rim} />
      <G transform={open ? 'translate(0 7)' : undefined}>
        <Ellipse cx="50" cy="46" rx="31" ry="27" stroke={rim} strokeWidth="3" fill={open ? t.softMint : t.honey} />
        <Path d="M25 42Q29 23 54 25" stroke={t.parchment} strokeWidth="5" strokeLinecap="round" fill="none" />
        {open ? <Path d="M35 46 46 56 65 36" stroke={t.grass} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          : <G fill={t.cocoa}>
              <Path d="M38 52Q50 34 62 52C70 69 55 60 50 61S30 69 38 52" />
              <Ellipse cx="34" cy="43" rx="4" ry="6" />
              <Ellipse cx="45" cy="36" rx="4" ry="6" />
              <Ellipse cx="56" cy="36" rx="4" ry="6" />
              <Ellipse cx="67" cy="43" rx="4" ry="6" />
            </G>}
      </G>
    </G>
  </Svg>;
}

/** Верхняя половинка заслонки. Нижнюю отражаем вокруг центра стены. */
function Panel({ kind }: { kind: Kind }) {
  const [, , base, edge, face, light] = t.boardMaterials[kind];
  if (kind === 'forest') return <>
    <Path d="M38 0H62V50H38Z" fill={t.accentBlueDark} />
    <Path d="M43 0Q35 13 44 24T44 50M56 0Q49 12 57 23T57 50" fill="none" stroke={t.accentCyan} strokeWidth="6" />
    <Path d="M36 5H64V16H36ZM36 28H64V39H36Z" fill={t.biscuit} stroke={t.cocoa} strokeWidth="3" />
    <Path d="M40 17V27M60 17V27" stroke={t.toffee} strokeWidth="4" />
  </>;
  if (kind === 'candy') return <>
    <Rect x="36" y="0" width="28" height="51" rx="4" fill={t.cocoa} />
    {[2, 27].map(y => <G key={y} transform={`translate(39 ${y})`}>
      <Rect width="22" height="21" rx="4" fill={t.sloganWarm} />
      <Path d="M1 19V2H21L16 7H6V14Z" fill={t.toffee} />
      <Path d="M4 5H13" stroke={t.biscuit} strokeWidth="2" strokeLinecap="round" />
    </G>)}
  </>;
  if (kind === 'winter') return <>
    <Path d="M39 2H59L65 14 60 32 64 50 44 47 35 32Z" fill={face} stroke={base} strokeWidth="3" />
    <Path d="M39 31 44 6 57 6ZM45 35 59 19 57 29Z" fill={light} />
    <Path d="M36 27 49 32 46 39 61 46" fill="none" stroke={base} strokeWidth="3" />
  </>;
  return <>
    <Rect x="37" y="1" width="26" height="49" rx="5" stroke={base} strokeWidth="3" fill={edge} />
    <Rect x="40" y="4" width="20" height="37" rx="4" fill={face} />
    <Path d="M43 17V9H50" stroke={light} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    {kind === 'space'
      ? <Path d="M43 22 50 16 57 22M43 34 50 28 57 34" stroke={light} strokeWidth="4" fill="none" />
      : <Path d="M40 23H60M40 33H60" stroke={base} strokeWidth="3" />}
    <Rect x="35" y="40" width="30" height="8" rx="3" fill={t.honey} />
  </>;
}

function Opening({ kind }: { kind: Kind }) {
  if (kind === 'forest') return <>
    <Rect x="37" width="26" height="100" fill={t.accentCyan} />
    <Path d="M42 0V100M57 0V100" stroke={t.iceBlue} strokeWidth="4" />
    {[24, 42, 60].map(x => <G key={x}>
      <Rect x={x} y="14" width="16" height="72" rx="4" stroke={t.cocoa} strokeWidth="3" fill={t.biscuit} />
      <Path d={`M${x + 4} 21v51`} stroke={t.surfaceLight} strokeWidth="3" />
      <Circle cx={x + 8} cy="23" r="3" fill={t.cocoa} />
      <Circle cx={x + 8} cy="77" r="3" fill={t.cocoa} />
    </G>)}
  </>;
  const crumb = kind === 'candy' || kind === 'winter';
  const base = kind === 'candy' ? t.sloganWarm : t.boardMaterials[kind][2];
  const face = kind === 'candy' ? t.toffee : t.boardMaterials[kind][4];
  return <>{[false, true].map(flipped =>
    <G key={String(flipped)} transform={flipped ? 'rotate(180 50 50)' : undefined}>
      {crumb ? <>
        <Path d="M36 3H62L55 15 42 17ZM26 15 32 13 35 21 28 22Z" fill={face} stroke={base} strokeWidth="2" />
        <Path d="M41 6H54" stroke={t.surfaceLight} strokeWidth="3" strokeLinecap="round" />
      </> : <>
        <Rect x="37" width="26" height="16" rx="5" fill={base} />
        <Rect x="40" y="3" width="20" height="8" rx="4" fill={t.softMint} />
      </>}
    </G>)}</>;
}

/** Координаты — середина общей грани, а не центр одной из соседних клеток.
 * Единственная анимация запускается при открытии и не меняет размер поля. */
function MechanismGate({ plan, open, cell, still }: Props) {
  const { from, to, trigger, kind } = plan;
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    if (!open || still) {
      progress.setValue(open ? 1 : 0);
      return;
    }
    const slide = Animated.timing(progress, { toValue: 1, duration: 360, useNativeDriver: Platform.OS !== 'web' });
    slide.start();
    return () => slide.stop();
  }, [open, progress, still]);

  const fade = progress.interpolate({ inputRange: [0, 0.66, 1], outputRange: [1, 0.92, 0] });
  const tile = { width: cell, height: cell, position: 'absolute' as const };
  return <View style={StyleSheet.absoluteFill} pointerEvents="none">
    {kind !== 'castle' && <View style={{ ...tile, left: trigger.x * cell, top: trigger.y * cell }}>
      <Plate kind={kind} open={open} />
    </View>}
    <View style={{ ...tile, left: (from.x + to.x) * cell / 2, top: (from.y + to.y) * cell / 2,
      transform: [{ rotate: from.y === to.y ? '0deg' : '90deg' }] }}>
      {open && <Svg width={cell} height={cell} viewBox="0 0 100 100"><Opening kind={kind} /></Svg>}
      {[-1, 1].map(side => <Animated.View key={side} style={[StyleSheet.absoluteFill, {
        opacity: fade,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, side * cell * 0.32] }) }],
      }]}>
        <Svg width={cell} height={cell} viewBox="0 0 100 100">
          <G transform={side === 1 ? 'rotate(180 50 50)' : undefined}><Panel kind={kind} /></G>
        </Svg>
      </Animated.View>)}
      {!open && kind === 'castle' && <Svg width={cell} height={cell} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Circle cx="50" cy="50" r="16" stroke={t.cocoa} strokeWidth="3" fill={t.honey} />
        <Circle cx="50" cy="47" r="5" fill={t.cocoa} />
        <Path d="M48 48 45 60H55L52 48Z" fill={t.cocoa} />
      </Svg>}
    </View>
  </View>;
}

export default memo(MechanismGate);
