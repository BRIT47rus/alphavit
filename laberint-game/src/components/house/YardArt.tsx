import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c, ROOM as p, RUN_SCENE as r } from '../../utils/theme';
import type { YardArea } from '../../data/garden';
import { Treasure } from './Keepsakes';

export function Vegetable({ index }: { index: number }) {
  if (index === 0) return <G transform="rotate(28 32 32)">
    <Path d="M32 23Q7 6 16 5Q21 2 28 14Q23 0 32 1Q38 1 36 14Q44 1 49 6Q54 12 32 23Z" fill={t.accentGreen} stroke={t.grass} strokeWidth={2} />
    <Path d="M15 27C15 14 49 14 49 27Q44 53 32 61Q21 56 15 27Z" fill={t.accentOrange} stroke={t.cocoa} strokeWidth={3} />
    <Path d="M18 31H27M36 40H45M24 49H32" stroke={t.toffee} strokeWidth={3} strokeLinecap="round" />
    <Path d="M23 25Q27 21 32 22" stroke={t.parchment} strokeWidth={4} strokeLinecap="round" fill="none" />
  </G>;
  if (index === 1) return <G>
    <Path d="M31 24Q22 13 34 4H43Q34 13 38 24" fill={t.accentEmerald} stroke={t.grass} strokeWidth={3} />
    {[19, 45, 32].map(x => <Ellipse key={x} cx={x} cy={38} rx={x === 32 ? 12 : 16} ry={x === 32 ? 23 : 21}
      fill={x === 32 ? t.accentOrange : t.accentTangerine} stroke={t.cocoa} strokeWidth={2.5} />)}
    <Path d="M10 35Q10 26 17 26M28 34Q29 24 33 23" stroke={p.shine} strokeWidth={4} fill="none" strokeLinecap="round" />
  </G>;
  return <G>
    <Path d="M5 34C4 8 26 16 32 16C65 10 66 44 48 56C29 70 3 55 5 34Z" fill={t.accentRed} stroke={c.mouth} strokeWidth={3} />
    <Path d="M16 12L29 14L34 3L38 15L53 11L43 21L45 28L32 22L20 27L23 19Z" fill={t.runGround} stroke={t.grass} strokeWidth={2} />
    <Path d="M12 37Q11 32 15 29" fill="none" stroke={t.parchment} strokeWidth={5} strokeLinecap="round" />
  </G>;
}

export function Fish({ index }: { index: number }) {
  const tones = [c.cat, c.cold, c.ghost] as const;
  const color = tones[index] ?? c.cat;
  return <G>
    <Path d="M34 22Q27 3 46 12L44 25M27 44Q27 59 42 54L41 40" fill={color[2]} stroke={c.outline} strokeWidth={2} />
    <Path d="M17 29L3 17Q0 31 4 48L17 39C28 60 59 49 61 34C57 16 31 10 17 29Z" fill={index === 2 ? c.grape : color[1]} stroke={c.outline} strokeWidth={2.5} strokeLinejoin="round" />
    <Path d="M27 23Q23 36 29 44M37 20Q32 37 40 48" stroke={t.parchment} strokeWidth={4} fill="none" />
    <Circle cx={48} cy={30} r={6} fill={t.parchment} /><Circle cx={50} cy={30} r={4} fill={c.ink} />
    <Path d="M49 38Q53 42 58 38" stroke={c.ink} strokeWidth={2} fill="none" />
  </G>;
}

export function Pot({ filled, stirred }: { filled: boolean; stirred: number }) {
  const tilt = stirred === 1 ? -30 : 31;
  return <G>
    <Path d="M12 36H6Q-2 26 12 29M52 36H58Q66 26 52 29" fill="none" stroke={t.lagoonEdge} strokeWidth={5} strokeLinecap="round" />
    <Path d="M10 25H54V44Q54 58 32 58Q10 58 10 44Z" fill={c.rose} stroke={c.mouth} strokeWidth={3} />
    <Path d="M16 33V43Q16 49 23 50" fill="none" stroke={c.cream[0]} strokeWidth={3} strokeLinecap="round" />
    <Ellipse cy={25} cx={32} rx={22} ry={6} fill={filled ? t.honey : t.lagoon} stroke={c.mouth} strokeWidth={3} />
    {filled && <>
      <Circle cx={21} cy={26} r={3} fill={t.accentRed} /><Circle cx={42} cy={24} r={3} fill={t.runGroundDark} />
      <Path d="M17 19Q20 15 16 11M32 16Q38 11 31 5" fill="none" stroke={t.surface} strokeWidth={4} strokeLinecap="round" />
      {stirred < 2 && <Path d="M32 25V2" transform={`rotate(${tilt} 32 26)`} fill="none" stroke={p.timber} strokeWidth={6} strokeLinecap="round" />}
    </>}
    {!filled && <G>
      <Path d="M10 25Q15 6 32 10Q51 10 54 25Z" fill={t.accentRed} stroke={c.mouth} strokeWidth={3} />
      <Rect x={24} y={5} width={16} height={7} rx={3} fill={t.honey} stroke={c.mouth} strokeWidth={2} />
    </G>}
  </G>;
}

export function LoftItem({ play, item }: { play: boolean; item: number }) {
  if (play && item === 0) return <G stroke={t.lagoonEdge} strokeLinejoin="round" strokeWidth={3}>
    <Path d="M5 55L13 16H24V56M9 35H24M7 45H24" fill="none" />
    <Path d="M11 25V10Q21 4 28 13C40 22 33 46 59 46V56C26 62 32 24 18 24Z" fill={t.honey} />
    <Path d="M18 15Q29 15 32 34T55 50" fill="none" stroke={t.accentTangerine} />
  </G>;
  if (play && item === 1) return <G>
    {[c.iris, c.grape, c.rose].map((fill, i) => <G key={fill} transform={`translate(${i === 2 ? 18 : 4 + 29 * i} ${i === 2 ? 3 : 31})`}>
      <Rect x={1} width={27} height={27} rx={5} fill={fill} stroke={t.lagoonEdge} strokeWidth={2.5} />
      {i === 0 ? <Circle cx={15} cy={13} r={7} fill={t.surface} /> : <Path d={i === 1 ? 'M8 7H21V20H8Z' : 'M14 4L24 21H5Z'} fill={t.brightGold} />}
    </G>)}
  </G>;
  if (play) return <G stroke={t.cocoa} strokeWidth={3} strokeLinejoin="round">
    <Path d="M23 3L56 55M40 3L8 54" fill="none" strokeLinecap="round" />
    <Path d="M27 14H36L61 56Q41 65 3 56Z" fill={c.cold[1]} />
    <Path d="M17 33L23 29L32 35L41 29L46 33" stroke={c.blue} fill="none" />
    <Path d="M19 59L32 36L45 59Z" fill={c.plum} />
  </G>;
  if (item === 0) return <G stroke={t.cocoa} strokeWidth={2.5} strokeLinejoin="round">
    <Path d="M5 53V16Q14 9 23 16V52M52 46V57H57V46" fill={p.board} />
    <Rect x={9} y={25} width={21} height={13} rx={6} fill={t.surface} />
    <Path d="M8 47V36Q17 35 25 36L27 24H49Q58 24 58 36V47Z" fill={c.rose} />
    <Path d="M28 28L25 44" stroke={t.surface} strokeWidth={5} />
    <Rect x={4} y={44} width={56} height={8} rx={3} fill={p.plank} />
  </G>;
  if (item === 1) return <G stroke={p.timber} strokeWidth={2.5} strokeLinejoin="round">
    <Rect x={8} y={6} width={48} height={54} rx={5} fill={p.plank} />
    <Rect x={13} y={12} width={38} height={41} rx={3} fill={p.shine} />
    <Path d="M32 12V53" /><Circle cx={25} cy={34} r={3} fill={c.rose} /><Circle cx={39} cy={34} r={3} fill={c.rose} />
    <Rect x={5} y={4} width={54} height={7} rx={3} fill={p.board} />
  </G>;
  return <G stroke={c.plum} strokeWidth={3} strokeLinejoin="round">
    <Path d="M32 28V55M19 55H45" strokeWidth={6} strokeLinecap="round" />
    <Path d="M18 6H46L56 34Q33 41 8 34Z" fill={t.honey} />
    <Path d="M32 9L35 17L45 18L38 24L39 32L32 27L25 32L26 24L19 18L29 17Z" fill={t.parchment} stroke="none" />
  </G>;
}

export type YardIconKind = YardArea | 'water' | 'seed' | 'drop' | 'veggie' | 'bobber' | 'pick' | 'fish' | 'dish';
export function YardIcon({ kind, size }: { kind: YardIconKind; size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
    {kind === 'garden' ? <Treasure id={0} /> :
      kind === 'bedroom' || kind === 'playroom' ? <LoftItem play={kind === 'playroom'} item={0} /> :
      kind === 'pond' || kind === 'fish' ? <Fish index={0} /> :
      kind === 'veggie' ? <Vegetable index={0} /> :
      kind === 'kitchen' || kind === 'dish' ? <Pot filled={kind === 'dish'} stirred={0} /> :
      kind === 'drop' ? <Path d="M32 3C25 21 12 29 12 41A20 20 0 0 0 52 41Q52 32 32 3Z" fill={t.accentCyan} stroke={c.blue} strokeWidth={4} /> :
      kind === 'water' ? <G stroke={c.blue} strokeWidth={3} strokeLinejoin="round">
        <Circle cx={50} cy={33} r={11} fill="none" />
        <Path d="M19 24H48V53H19V44L5 20L19 32Z" fill={t.accentCyan} />
        <Path d="M26 19Q30 4 42 19" fill="none" />
      </G> :
      kind === 'bobber' ? <G stroke={c.mouth} strokeWidth={3}>
        <Path d="M32 3V60" strokeWidth={5} />
        <Ellipse cx={32} cy={33} rx={16} ry={21} fill={t.surface} />
        <Path d="M16 33A16 21 0 0 1 48 33Z" fill={c.rose} />
      </G> :
      kind === 'pick' ? <G stroke={p.timber} strokeWidth={4}>
        <Path d="M16 31Q25 -5 47 31" fill="none" />
        <Path d="M4 28H60L53 55H11Z" fill={t.honey} />
        <Path d="M11 40H54" />
      </G> : <G>
        <Path d="M32 42Q28 4 8 12Q8 33 32 42Q39 9 56 15Q55 34 32 42Z" fill={t.runGround} stroke={t.grass} strokeWidth={3} />
        <Ellipse cx={32} cy={48} rx={20} ry={10} fill={p.plank} stroke={p.timber} strokeWidth={3} />
      </G>}
  </Svg>;
}

function Outdoors({ pond }: { pond: boolean }) {
  return <G>
    <Rect width={360} height={252} fill={r.sky} />
    <Circle cx={282} cy={39} r={25} fill={t.brightGold} />
    <Path d="M40 45Q45 28 60 33C68 4 99 10 107 30Q126 26 132 45Z M237 57Q248 40 257 48Q273 25 289 44Q307 43 314 57Z" fill={t.surface} />
    <Path d="M0 66Q85 46 163 77Q262 30 360 74V252H0Z" fill={r.leaf} />
    <Path d="M0 94Q104 55 222 85Q290 52 360 73V252H0Z" fill={r.meadow} />
    {[21, 339].map(x => <G key={x} transform={`translate(${x} 59)`}>
      <Path d="M0 40V4" stroke={r.darkWood} strokeWidth={12} />
      <Path d="M-25 16Q-52 7 -33 -11Q-36 -30 -17 -31Q-6 -54 14 -33Q39 -34 35 -13Q49 12 27 16Z" fill={r.leaf} stroke={t.grass} strokeWidth={3} />
      <Circle cx={-19} cy={-11} r={7} fill={t.accentRed} /><Circle cx={17} cy={2} r={7} fill={t.accentRed} />
    </G>)}
    {pond ? <>
      <Path d="M0 115Q119 76 211 93Q248 76 360 109V252H0Z" fill={t.accentCyan} stroke={r.meadowLight} strokeWidth={6} />
      <Path d="M0 170Q95 103 196 143Q284 158 360 128V252H0Z" fill={c.blue} opacity={0.24} />
      <Path d="M0 103H112L133 132H0Z" fill={p.plank} stroke={p.timber} strokeWidth={4} strokeLinejoin="round" />
      <Path d="M0 115H118M13 135V146M111 135V146" stroke={p.timber} strokeWidth={5} />
      {[20, 130, 263].map(x => <Path key={x} d={`M${x} 223 q11 6 22 0t22 0m-20 -81q10 5 20 0`} fill="none" stroke={r.haze} strokeWidth={3} strokeLinecap="round" />)}
    </> : <>
      {[79, 103].map(y => <Path key={y} d={`M0 ${y}h360`} stroke={p.board} strokeWidth={9} />)}
      {Array.from({ length: 10 }, (_, i) => <Path key={i} d={`M${8 + i * 36} 113v-43l9 -9l9 9v43Z`} fill={t.parchment} stroke={p.board} strokeWidth={2} />)}
      <Path d="M0 125Q92 98 180 121T360 127V252H0Z" fill={r.grass} />
      <Path d="M0 169Q124 120 360 176V252H0Z" fill={r.meadowLight} />
    </>}
  </G>;
}

export function YardBackdrop({ area, fed }: { area: YardArea; fed: number }) {
  const kitchen = area === 'kitchen';
  const blue = area === 'bedroom';
  return <Svg width="100%" height="100%" viewBox="0 0 360 252" style={StyleSheet.absoluteFill} pointerEvents="none">
    {area === 'garden' || area === 'pond' ? <Outdoors pond={area === 'pond'} /> : <>
      <Rect width={360} height={252} fill={kitchen ? t.shell : blue ? c.ghost[1] : p.walls[2][1]} />
      {Array.from({ length: 12 }, (_, i) => <Rect key={i} x={i * 32} width={16} height={140} fill={t.surface} opacity={0.26} />)}
      <Rect y={105} width={360} height={147} fill={p.shine} />
      <Path d="M0 104H360M0 135H360M0 180H360M0 230H360M73 105L62 135M204 135L218 180M291 180L314 230" stroke={p.board} strokeWidth={3} fill="none" />
      <Rect x={128} y={10} width={104} height={85} rx={18} fill={blue ? c.plum : r.sky} stroke={p.board} strokeWidth={6} />
      {blue ? <Path d="M198 16A21 21 0 1 0 220 34Q198 39 198 16Z" fill={t.brightGold} /> : <Circle cx={206} cy={34} r={14} fill={t.honey} />}
      <Path d="M180 11V94M129 53H231" stroke={t.surface} strokeWidth={5} />
      {kitchen ? <>
        <Rect x={12} y={13} width={90} height={83} rx={9} fill={c.rose} stroke={c.mouth} strokeWidth={3} />
        <Path d="M56 13V95" stroke={c.mouth} strokeWidth={3} />
        <Circle cx={68} cy={66} r={6} fill={p.shine} /><Circle cx={44} cy={66} r={6} fill={p.shine} />
        <Rect x={250} y={23} width={102} height={76} rx={13} fill={t.accentEmerald} stroke={t.lagoonEdge} strokeWidth={4} />
        <Path d="M251 55H351M266 66V87" stroke={t.lagoonEdge} strokeWidth={4} strokeLinecap="round" />
        <Rect y={150} width={360} height={102} fill={p.plank} />
        <Path d="M0 148H360M0 224H360" stroke={p.timber} strokeWidth={6} />
        <Path d="M0 178H360" stroke={p.shine} strokeWidth={4} />
        <Rect y={225} width={360} height={27} fill={p.board} />
      </> : <>
        <Ellipse cx={180} cy={172} rx={143} ry={58} fill={blue ? c.cold[2] : c.rose} />
        <Ellipse cx={180} cy={172} rx={129} ry={48} fill="none" stroke={t.parchment} strokeDasharray="7 8" strokeWidth={4} />
        <Path d="M0 11Q88 62 126 11M234 11Q323 62 360 11" fill="none" stroke={p.timber} strokeWidth={3} />
        {[23, 58, 90, 265, 300, 334].map((x, i) =>
          <Path key={x} transform={`translate(${x} ${i === 0 || i === 5 ? 21 : 32})`}
            d="M0 -3 5 5 15 6 8 13 11 23 0 18 -11 23 -8 13 -15 6 -5 4Z" fill={i < fed ? t.honey : t.surface}
            stroke={i < fed ? t.toffee : t.biscuit} strokeWidth={2} />)}
      </>}
    </>}
  </Svg>;
}
