import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c, ROOM as p } from '../../utils/theme';

const star = 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z';

/** У всех предметов одна система координат. На тумбочке и в коллекции та же игрушка. */
export function Treasure({ id }: { id: number }) {
  switch (id) {
    case 0:
      return (
        <G>
          <Path d="M32 46 V21" stroke={t.grass} strokeWidth={4} />
          <Path d="M32 44 Q5 44 6 29 Q24 27 32 44 Q42 28 57 29 Q56 44 32 44Z" fill={t.accentGreen} stroke={t.grass} strokeWidth={2} />
          {Array.from({ length: 10 }, (_, i) =>
            <Ellipse key={i} cx={32} cy={8} rx={5} ry={8} transform={`rotate(${i * 36} 32 20)`} fill={t.honey} stroke={c.gold[2]} strokeWidth={1.4} />)}
          <Circle cx={32} cy={20} r={11} fill={t.cocoa} />
          <Path d="M25 21 Q32 27 39 21" fill="none" stroke={t.accentOrange} strokeWidth={2} />
          <Path d="M17 43 H47 L43 60 H21Z" fill={c.iris} stroke={c.teal} strokeWidth={3} />
          <Rect x={15} y={41} width={34} height={7} rx={3} fill={t.shell} stroke={c.teal} strokeWidth={2} />
        </G>
      );
    case 1:
      return (
        <G>
          <Path d="M23 27 H41 C40 46 56 60 32 60 S21 46 23 27Z" fill={t.brightGold} stroke={t.toffee} strokeWidth={3} />
          <Path d="M4 28 C7 -2 57 -6 60 28 Q62 39 32 39 T4 28Z" fill={t.accentRed} stroke={c.mouth} strokeWidth={3} />
          <G fill={t.parchment}><Circle cx={19} cy={23} r={6} /><Circle cx={36} cy={13} r={5} /><Circle cx={46} cy={28} r={5} /></G>
          <Path d="M47 36 V48" stroke={t.cocoa} strokeWidth={2} /><Circle cx={47} cy={49} r={4} fill={c.teal} />
        </G>
      );
    case 2:
      return (
        <G stroke={c.plum} strokeWidth={2.5}>
          <Path d="M14 28 L29 46 M49 27 L36 46 M32 12 V43" />
          {[c.grape, c.rose, c.iris].map((color, i) => (
            <G key={i} transform={`translate(${i * 18 + 14} ${i === 1 ? 14 : 27})`}>
              <Circle r={12} fill={color} />
              <Path d="M0 0 C1 -7 8 0 4 4 C-3 10 -13 -3 -2 -8" fill="none" stroke={t.surface} strokeWidth={3} strokeLinecap="round" />
            </G>
          ))}
          <Path d="M15 42 H49 L44 60 H20Z" fill={t.honey} />
        </G>
      );
    case 3:
      return (
        <G>
          <Path d="M33 42 V57 M18 58 H46" strokeWidth={6} stroke={c.plum} strokeLinecap="round" />
          <G transform="rotate(-22 32 28)">
            <Circle cx={32} cy={28} r={21} fill={c.grape} stroke={c.plum} strokeWidth={3} />
            <Path d="M14 18 Q32 26 50 18 M14 37 Q32 44 50 37" stroke={c.rose} strokeWidth={5} fill="none" />
            <Path d="M10 25 C-31 45 95 39 54 25" stroke={c.gold[1]} strokeWidth={6} fill="none" />
            <Circle cx={26} cy={14} r={4} fill={t.surface} />
          </G>
          <Path d={star} fill={t.honey} transform="translate(53 10)" />
        </G>
      );
    default:
      return (
        <G stroke={t.toffee} strokeWidth={2.6} strokeLinejoin="round">
          <Path d="M6 20 L21 31 L32 9 L43 31 L58 20 L51 55 H13Z" fill={t.honey} />
          <Rect x={11} y={49} width={42} height={10} rx={4} fill={c.gold[0]} />
          <Path d="M32 25 L41 36 L32 46 L23 36Z" fill={c.rose} stroke={c.ribbon} />
          <G fill={c.gold[0]}><Circle cx={6} cy={19} r={4} /><Circle cx={32} cy={9} r={5} /><Circle cx={58} cy={19} r={4} /></G>
        </G>
      );
  }
}

export function Toy({ id }: { id: number }) {
  switch (id) {
    case 1: return (
      <G stroke={t.toffee} strokeWidth={2.4} strokeLinejoin="round">
        <Path d="M12 36 C-3 8 36 2 37 25 Q36 35 59 26 Q64 54 33 55 Q4 55 12 36Z" fill={t.honey} />
        <Path d="M13 24 L2 29 L16 32Z" fill={c.rose} />
        <Circle cx={21} cy={24} r={2.6} fill={t.cocoa} />
        <Path d="M25 39 Q33 35 47 37 Q38 53 25 43" fill={t.brightGold} />
      </G>
    );
    case 2: return (
      <G stroke={c.blue} strokeWidth={2.5} strokeLinejoin="round">
        <Path d="M44 26 L58 17 Q64 33 58 47 L44 38 Q22 63 4 32 Q23 2 44 26Z" fill={t.accentCyan} />
        <Path d="M27 21 Q35 32 27 43" fill="none" stroke={t.surface} strokeWidth={6} />
        <Circle cx={17} cy={31} r={3} fill={t.textOnColor} />
      </G>
    );
    case 3: return (
      <G stroke={t.cocoa} strokeWidth={2.4}>
        <Path d="M13 34 L10 16 H22 L19 34" fill={c.iris} />
        <Rect x={5} y={26} width={44} height={20} rx={4} fill={c.rose} />
        <Rect x={31} y={12} width={25} height={34} rx={4} fill={t.honey} />
        <Rect x={28} y={10} width={32} height={8} rx={3} fill={c.iris} />
        <Rect x={38} y={23} width={11} height={10} rx={2} fill={c.cold[1]} />
        <Circle cx={16} cy={48} r={7} fill={t.parchment} /><Circle cx={44} cy={46} r={10} fill={t.parchment} />
      </G>
    );
    default: return (
      <G stroke={c.ribbon} strokeWidth={2.8} fill="none">
        <Path d="M27 49 C9 43 23 65 1 54" />
        <Circle cx={35} cy={32} r={23} fill={c.rose} />
        <Path d="M13 28 Q17 45 39 54 M18 18 Q20 38 49 50 M23 13 Q24 34 55 43 M25 23 Q34 16 47 13 M30 29 Q40 22 54 20 M36 35 Q47 29 57 29" />
        <Path d="M20 33 Q24 40 29 42" stroke={t.parchment} strokeLinecap="round" />
      </G>
    );
  }
}

export function Chest({ id, ready }: { id: number; ready: boolean }) {
  return (
    <Svg width={42} height={42} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
      <G stroke={t.cocoa} strokeWidth={2.8} strokeLinejoin="round" fill={p.gifts[id]}>
        <Rect x={5} y={24} width={54} height={33} rx={6} />
        <Path d="M4 32 V24 Q4 10 18 10 H46 Q60 10 60 24 V32Z" />
        <Path d="M13 13 Q16 10 21 10 V56 H13Z M43 10 Q51 10 51 13 V56 H43Z" fill={t.honey} strokeWidth={1.8} />
        <Rect x={3} y={28} width={58} height={7} rx={2} fill={t.brightGold} />
        <Rect x={23} y={25} width={18} height={18} rx={5} fill={t.honey} />
      </G>
      {ready
        ? <G fill={c.gold[0]}><Path d={star} transform="translate(32 34)" /><Path d={star} transform="translate(53 13) scale(1.6)" /></G>
        : <Path d="M31 35 a3 3 0 1 1 2 0 l2 4 h-6Z" fill={t.cocoa} />}
    </Svg>
  );
}
