import React, { memo, useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import type { atlasLayout } from '../../data/islands';

const gemPaint = [
  [t.brightGold, t.honey, t.toffee],
  [t.softMint, t.accentGreen, t.lagoon],
  [t.parchment, c.rose, c.ribbon],
  [c.ghost[1], t.accentBlue, c.blue],
  [t.shell, c.grape, c.plum],
] as const;

export function Gem({ stage, size, dim = false }: { stage: number; size: number; dim?: boolean }) {
  const [light, mid, deep] = dim ? [t.surface, t.surfaceMuted, t.textMuted] : gemPaint[stage]!;
  return (
    <Svg width={size} height={size} viewBox="0 0 42 39">
      <Path d="M2 14 11 3H31L40 14 21 36Z" fill={deep} stroke={deep} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M2 14 11 3H31L40 14Z" fill={light} />
      <Path d="M2 14H40L21 36ZM11 3H31L21 14Z" fill={mid} />
      <Path d="M2 14H12L21 36Z" fill={light} />
      <Path d="M30 14H40L21 36Z" fill={deep} />
      <Path d="M10 12 14 6H21" stroke={t.surface} strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function AtlasIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M2 10 14 5 26 10 38 5V31L26 36 14 31 2 36Z" fill={t.brightGold} stroke={t.cocoa} strokeWidth="2" strokeLinejoin="round" />
      <Path d="M14 5 26 10V36L14 31Z" fill={t.biscuit} /><Path d="M6 29Q20 9 23 22T33 12" stroke={t.lagoon} fill="none" strokeWidth="2.8" strokeDasharray="2 4" strokeLinecap="round" />
      <Path d="M27 8 36 17M36 8 27 17" stroke={c.ribbon} strokeWidth="4" strokeLinecap="round" />
      <Circle cx={7} cy={28} r={3.5} fill={t.lagoon} />
    </Svg>
  );
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Rect x={-3} y={-20} width={6} height={23} rx={2} fill={t.cocoa} />
      <Path d="M0 -47 -12 -24H-7L-17 -12H-11L-21 -4Q0 3 21 -4L11 -12H17L7 -24H12Z" fill={t.grass} />
      <Path d="M0 -47 -12 -24H-7L-17 -12H-11L-21 -4 0 -7Z" fill={t.accentGreen} />
      <Path d="M-11 -24Q-1 -20 11 -24M-16 -12Q-1 -7 16 -12" stroke={t.softMint} strokeWidth={2} fill="none" />
    </G>
  );
}

const star = 'M0 -10 3 -3 10 -3 5 2 7 9 0 5 -7 9 -5 2 -10 -3 -3 -3Z';
function Relief({ n, lit }: { n: number; lit: boolean }) {
  if (n === 0) return <>
    <Tree x={34} y={70} scale={0.85} /><Tree x={132} y={69} scale={1.18} />
    <Rect x={53} y={38} width={53} height={36} rx={4} fill={t.biscuit} stroke={t.cocoa} strokeWidth={2.5} />
    <Path d="M55 43H104V68H55Z" fill={t.parchment} />
    <Path d="M92 29V15H101V39" fill={t.biscuit} stroke={t.cocoa} strokeWidth={3} />
    <Path d="M43 44 79 13 117 44Z" fill={t.accentRed} stroke={t.cocoa} strokeWidth={3} strokeLinejoin="round" />
    <Path d="M54 39 79 19 92 30" stroke={t.accentOrange} strokeWidth={4} fill="none" />
    <Path d="M63 74V59A9 9 0 0 1 81 59V74Z" fill={t.toffee} stroke={t.cocoa} strokeWidth={2.5} />
    <Circle cx={76} cy={63} r={2} fill={t.honey} />
    <Circle cx={94} cy={58} r={7} fill={t.accentCyan} stroke={t.lagoon} strokeWidth={2.3} />
    <Path d="M89 58H99M94 53V63" stroke={t.surface} strokeWidth={1.8} />
    <Circle cx={79} cy={33} r={5} fill={t.brightGold} stroke={t.toffee} strokeWidth={2} />
  </>;
  if (n === 1) return <>
    <Tree x={50} y={65} scale={1.12} /><Tree x={122} y={67} scale={1.3} /><Tree x={25} y={69} scale={0.7} />
    <Path d="M65 70Q74 53 69 40H96L102 70Q84 81 65 70Z" fill={t.parchment} stroke={t.cocoa} strokeWidth={2} />
    <Path d="M53 40Q59 14 78 13Q106 10 113 40Q114 53 66 50Q47 49 53 40Z" fill={c.rose} stroke={t.cocoa} strokeWidth={2.5} />
    <Path d="M54 42Q78 48 112 39Q108 52 67 50Z" fill={c.ribbon} />
    <Circle cx={69} cy={32} r={6} fill={t.surface} /><Circle cx={87} cy={22} r={5} fill={t.surface} />
    <Circle cx={99} cy={34} r={4} fill={t.parchment} />
    <Path d="M77 73V63A7 7 0 0 1 91 63V73Z" fill={t.toffee} stroke={t.cocoa} strokeWidth={2} />
    <Circle cx={86} cy={65} r={1.8} fill={t.brightGold} />
  </>;
  if (n === 2) return <>
    <Path d="M44 69 38 31 M117 71 124 31" stroke={t.cocoa} strokeWidth={8} />
    <Path d="M44 69 38 31 M117 71 124 31" stroke={t.parchment} strokeWidth={4} />
    {([[38, 35, c.ribbon], [124, 26, c.plum]] as const).map(([x, y, color]) => <G key={x} transform={`translate(${x} ${y})`}>
      <Circle r={18} cx={0} cy={0} fill={t.surface} stroke={color} strokeWidth={2} />
      <Path d="M0 -17Q20 -10 0 0Q-5 -14 -15 -8Q-12 -17 0 -17M0 0Q12 6 16 -5Q21 12 6 16Q12 6 0 0M0 0Q-9 10 2 17Q-14 17 -16 3Q-7 12 0 0" fill={color} />
    </G>)}
    <Path d="M61 49H102L95 73Q83 77 68 73Z" fill={t.accentOrange} stroke={t.cocoa} strokeWidth={2.3} />
    <Path d="M72 55L75 71 M82 55V73 M92 55 89 71" stroke={t.parchment} strokeWidth={3} />
    <Path d="M59 44Q53 31 71 30Q83 12 94 32Q102 27 105 41Q117 60 91 54Q84 64 72 54Q51 61 59 44" fill={t.parchment} stroke={t.accentPink} strokeWidth={3} />
    <Circle cx={81} cy={21} r={7} fill={c.ribbon} />
  </>;
  if (n === 3) return <>
    <Circle cx={40} cy={39} r={16} fill={c.grape} stroke={c.plum} strokeWidth={2.5} />
    <Ellipse cx={40} cy={39} rx={27} ry={5.5} stroke={t.brightGold} strokeWidth={4} transform="rotate(-25 40 39)" fill="none" />
    <Path d="M75 41Q60 52 64 69L78 62 94 62 108 69Q110 46 95 39" fill={t.accentRed} stroke={c.mouth} strokeWidth={2.5} />
    <Path d="M77 59Q63 23 85 5Q109 22 94 59Z" fill={t.surface} stroke={t.lagoonEdge} strokeWidth={3} />
    <Path d="M73 23 85 5 98 23Z" fill={t.accentRed} />
    <Circle cx={85} cy={37} r={7} fill={t.accentCyan} stroke={t.lagoonEdge} strokeWidth={2.5} />
    <Path d="M80 61Q80 74 85 79Q91 74 91 61" fill={t.honey} />
    <Path d={star} fill={t.honey} transform="translate(126 47)" /><Path d={star} fill={t.brightGold} transform="translate(111 19) scale(.65)" />
  </>;
  if (n === 4) return <>
    <Tree x={26} y={69} scale={0.69} /><Tree x={135} y={69} scale={0.85} />
    <Path d="M42 70V40H62V24H98V40H118V70Z" fill={c.ghost[1]} stroke={c.plum} strokeWidth={2.5} />
    <Path d="M56 26 80 3 104 26Z" fill={c.grape} stroke={c.plum} strokeWidth={2.4} />
    {[48, 112].map(x => <G key={x} transform={`translate(${x} 0)`}>
      <Rect x={-12} y={34} width={24} height={39} rx={4} fill={t.parchment} stroke={c.plum} strokeWidth={2} />
      <Path d="M-16 35 0 14 16 35Z" fill={c.rose} stroke={c.plum} strokeWidth={2.4} />
      <Rect x={-3} y={42} rx={3} width={6} height={13} fill={c.plum} />
    </G>)}
    <Path d="M70 73V59A10 10 0 0 1 90 59V73Z" fill={t.toffee} stroke={c.plum} strokeWidth={2} />
    <Path d={star} transform="translate(80 37)" fill={t.honey} stroke={t.toffee} strokeWidth={1.3} />
  </>;
  return <>
    {lit && <Path d="M79 26 5 5V43L80 35 155 43V5Z" fill={t.brightGold} opacity={0.76} />}
    <Path d="M59 75 69 29H91L100 75Z" fill={t.parchment} stroke={t.cocoa} strokeWidth={3} />
    <Path d="M63 60 95 42 98 55 59 72Z" fill={t.accentRed} />
    <Rect x={68} y={21} width={24} height={16} fill={lit ? t.honey : t.accentCyan} stroke={t.lagoonEdge} strokeWidth={3} />
    <Path d="M61 21 80 6 99 21Z" fill={t.accentRed} stroke={t.cocoa} strokeWidth={2} />
    <Path d="M61 38H99" stroke={t.lagoonEdge} strokeWidth={5} />
    <Tree x={34} y={72} scale={0.66} /><Tree x={124} y={72} scale={0.8} />
  </>;
}

const land = [t.boardMaterials.meadow, t.boardMaterials.forest, t.boardMaterials.candy, t.boardMaterials.space, t.boardMaterials.castle, t.boardMaterials.winter] as const;

export const Island = memo(function Island({ index, width, cloud, lit }: { index: number; width: number; cloud: boolean; lit: boolean }) {
  const [, , edge, low, top, shine] = land[index]!;
  return (
    <Svg width={width} height={width * 0.63} viewBox="0 0 160 101">
      <Ellipse cx="80" cy="79" rx="76" ry="19" fill={t.lagoon} opacity={0.28} />
      <Path d="M7 68Q5 52 40 48Q95 37 143 53Q160 63 148 79Q130 94 80 94Q33 95 12 80Z" fill={t.biscuit} stroke={t.parchment} strokeWidth={3} />
      <Path d="M12 61V72Q19 89 78 88Q142 88 147 73V62Z" fill={edge} />
      <Ellipse cx="80" cy="64" rx="68" ry="20" fill={top} stroke={low} strokeWidth={3} />
      <Path d="M20 68Q23 77 56 77M102 78Q127 77 137 70" stroke={shine} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Relief n={index} lit={lit} />
      {cloud && <G opacity={0.87}>
        <Path d="M15 68C-1 67 4 46 19 49C21 32 49 30 55 50C74 44 82 68 63 70Z M107 80C89 80 91 58 110 61C112 40 140 41 141 61C158 54 164 82 143 80Z" fill={t.shell} stroke={t.surface} strokeWidth={2} />
        <Path d="M13 61Q10 51 24 54C19 42 46 32 52 55Q64 51 66 61Z M102 71Q97 64 115 65Q123 36 140 67Q150 60 151 71Z" fill={t.surface} />
      </G>}
    </Svg>
  );
});

export const Water = memo(function Water({ w, h, islands }: ReturnType<typeof atlasLayout>) {
  const id = 'sea' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1={0} x2={0.1} y1={0} y2={1}>
          <Stop offset="0" stopColor={c.ghost[1]} />
          <Stop offset="0.62" stopColor={t.accentCyan} />
          <Stop offset="1" stopColor={t.accentSeaGreen} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
      {islands.map(({ x, y }, i) => <G key={i}>
        <Ellipse cx={x} cy={y + h * 0.1} rx={w * 0.48} ry={h * 0.29} fill={t.surface} opacity={0.16} />
        <Path d={`M${x - w * 0.46} ${y - h * 0.27} q5 4 10 0t10 0t10 0 M${x + w * 0.29} ${y + h * 0.38} q5 4 10 0t10 0`} stroke={t.surface} strokeWidth={2} opacity={0.75} fill="none" />
      </G>)}
      {islands.slice(1).map(({ x, y }, i) => {
        const from = islands[i]!;
        const route = `M${from.x} ${from.y}L${x} ${y}`;
        return i === 4
          ? <Path key={i} d={route} stroke={t.brightGold} strokeWidth={5} strokeDasharray="1 9" strokeLinecap="round" />
          : <G key={i}>
            <Path d={route} stroke={t.lagoon} strokeWidth={16} opacity={0.46} transform="translate(0 3)" />
            <Path d={route} stroke={t.cocoa} strokeWidth={13} />
            <Path d={route} stroke={t.biscuit} strokeWidth={16} strokeDasharray="5 2" />
            <Path d={route} stroke={t.parchment} strokeWidth={10} strokeDasharray="2 5" />
          </G>;
      })}
    </Svg>
  );
});
