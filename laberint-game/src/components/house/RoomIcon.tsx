import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import { Toy, Treasure } from './Keepsakes';

type Icon = 'room' | 'cat' | 'chests' | 'gift' | 'heart' | 'feed' | 'empty' | 'play' | 'sleep' | 'wake' | 'lock' | 'star' | 'plant';
const spark = 'M32 2L38 22 60 32 38 40 32 61 24 40 3 32 24 23Z';

function Shape({ kind, toy }: { kind: Icon; toy: number }) {
  switch (kind) {
    case 'room': return (
      <G>
        <Path d="M30 4C-8 7-5 61 31 60C49 59 20 34 47 37C72 40 63 1 30 4Z" fill={t.brightGold} stroke={t.cocoa} strokeWidth={3} />
        <Circle cx={22} cy={18} r={6} fill={c.rose} /><Circle cx={39} cy={15} r={6} fill={c.iris} />
        <Circle cx={14} cy={34} r={6} fill={c.blue} /><Circle cx={22} cy={48} r={6} fill={c.grape} />
        <Circle cx={48} cy={27} r={5} fill={t.parchment} stroke={t.cocoa} strokeWidth={2} />
      </G>
    );
    case 'cat': return (
      <G stroke={t.cocoa} strokeWidth={3} strokeLinejoin="round">
        <Path d="M6 35 5 6 22 16Q32 13 42 16L59 6 58 35C62 66 2 66 6 35Z" fill={c.cat[1]} />
        <Path d="M24 17L27 25 31 16 35 25 39 17" stroke="none" fill={c.cat[2]} />
        <Path d="M15 34Q20 26 25 34M39 34Q44 26 49 34" strokeLinecap="round" fill="none" />
        <Ellipse cx={32} cy={44} rx={14} ry={9} stroke="none" fill={t.parchment} />
        <Path d="M28 40H36L32 44Z" fill={c.rose} stroke={c.rose} /><Path d="M24 46Q28 51 32 45Q36 51 40 46" fill="none" />
      </G>
    );
    case 'chests': return (
      <G stroke={c.blue} strokeWidth={3} strokeLinejoin="round">
        <Path d="M3 25 17 7H47L61 25 32 59Z" fill={c.cold[1]} />
        <Path d="M3 25H61L32 59Z" fill={c.cold[2]} />
        <Path d="M32 7 19 25 32 59 45 25Z" fill={c.ghost[1]} />
        <Path d="M19 25H45M17 7 19 25M47 7 45 25" />
      </G>
    );
    case 'gift': return (
      <G stroke={t.cocoa} strokeLinejoin="round" strokeWidth={3}>
        <Path d="M32 20C-4 19 10-12 32 20C54-12 68 19 32 20Z" fill={t.honey} />
        <Rect x={9} y={24} width={46} height={34} rx={4} fill={c.rose} />
        <Rect x={5} y={18} width={54} height={13} rx={4} fill={c.rose} />
        <Rect x={26} y={18} width={12} height={40} fill={t.honey} />
      </G>
    );
    case 'heart': return (
      <G>
        <Path d="M32 57C26 53-6 33 6 14Q16-2 32 14Q48-2 58 14C70 33 38 53 32 57Z" fill={c.rose} stroke={c.ribbon} strokeWidth={4} />
        <Path d="M13 21Q14 15 21 15" stroke={t.parchment} strokeWidth={5} fill="none" strokeLinecap="round" />
      </G>
    );
    case 'feed':
    case 'empty': return (
      <G stroke={t.cocoa} strokeWidth={2.8} strokeLinejoin="round">
        <Path d="M3 52 10 29H54L61 52Q31 64 3 52Z" fill={c.iris} />
        <Ellipse cx={32} cy={29} rx={22} ry={7} fill={t.parchment} />
        {kind === 'feed' && <G>
          <Path d="M9 21Q18 7 39 16L52 7 50 22 54 32 38 27Q17 36 9 21Z" fill={c.cat[1]} />
          <Path d="M23 13Q31 21 23 30M35 14Q42 22 35 29" fill="none" stroke={t.parchment} strokeWidth={3} />
          <Circle cx={17} cy={20} r={2} stroke="none" fill={t.cocoa} />
        </G>}
        <Path d="M25 42Q28 39 32 43Q36 39 39 42Q43 46 32 53Q21 46 25 42" stroke="none" fill={t.surface} />
      </G>
    );
    case 'play': return <Toy id={toy} />;
    case 'sleep': return (
      <G>
        <Path d="M29 4A28 28 0 1 0 60 39Q27 48 29 4Z" stroke={t.toffee} fill={t.honey} strokeWidth={3} strokeLinejoin="round" />
        <Path d={spark} transform="translate(30 3) scale(.5)" fill={c.grape} stroke={c.plum} strokeWidth={4} />
      </G>
    );
    case 'wake': return (
      <G stroke={t.toffee} strokeWidth={4} strokeLinecap="round">
        <Circle cx={32} cy={32} r={18} fill={t.honey} />
        {Array.from({ length: 8 }, (_, i) => <Path key={i} d="M32 3V8" transform={`rotate(${i * 45} 32 32)`} />)}
        <Path d="M23 34Q32 43 41 34" strokeWidth={3} fill="none" />
      </G>
    );
    case 'lock': return (
      <G stroke={t.cocoa} strokeWidth={5}>
        <Rect x={18} y={6} width={28} height={40} rx={14} fill="none" />
        <Rect x={9} y={24} width={46} height={34} rx={8} fill={t.honey} />
        <Path d="M32 38V47" strokeWidth={8} strokeLinecap="round" />
      </G>
    );
    case 'star': return <Path d="M32 3 41 22 62 25 46 40 50 60 32 50 14 60 18 40 2 25 23 22Z" stroke={t.toffee} strokeWidth={3} fill={t.honey} strokeLinejoin="round" />;
    case 'plant': return <Treasure id={0} />;
  }
}

export default function RoomIcon({ kind, size, toy = 0 }: { kind: Icon; size: number; toy?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
      <Shape kind={kind} toy={toy} />
    </Svg>
  );
}
