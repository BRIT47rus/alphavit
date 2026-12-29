import React, { memo, useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';

export type ToyKind = 'fish' | 'shield' | 'freeze' | 'slow' | 'bone' | 'jump'
  | 'sniff' | 'guide' | 'lamp' | 'gift' | 'album' | 'run';

// Подсветка сверху, насыщенная грань снизу. Палитры совпадают с фигурками.
const paint = {
  fish: c.cat,
  shield: c.cold,
  freeze: c.cold,
  slow: c.cold,
  bone: c.cream,
  jump: c.cat,
  sniff: [c.cream[0], c.rose, c.ribbon],
  guide: c.gold,
  lamp: c.gold,
  gift: [c.rose, t.accentRed, c.ribbon],
  album: [c.ghost[1], c.iris, c.teal],
  run: [c.rose, t.accentRed, c.ribbon],
} as const;

const star = 'M0 -11 L3 -4 L11 -3 L5 2 L7 10 L0 6 L-7 10 L-5 2 L-11 -3 L-3 -4 Z';
const shine = { stroke: t.surface, strokeWidth: 3, fill: 'none', opacity: 0.88 };

function artwork(kind: ToyKind, fill: string) {
  switch (kind) {
    case 'fish':
      return (
        <G stroke={c.outline} strokeWidth={2.5}>
          <Path d="M14 15 Q20 3 30 8 L29 17 M16 32 Q25 46 30 38 L27 30" fill={t.accentOrange} />
          <Path d="M32 24 Q50 2 44 24 Q50 46 32 29Z" fill={fill} />
          <Path d="M3 25 C7 8 27 6 36 24 C30 42 8 42 3 25Z" fill={fill} />
          <Path d="M23 15 Q29 24 22 34" stroke={c.cream[1]} strokeWidth={5} fill="none" />
          <Circle cx={13} cy={23} r={4} fill={c.ink} stroke="none" />
          <Circle cx={12} cy={21.5} r={1.4} fill={t.surface} stroke="none" />
          <Path d="M10 17 Q14 14 18 14" {...shine} />
        </G>
      );
    case 'shield':
      return (
        <G>
          <Path d="M24 3 Q34 9 44 10 C44 29 39 38 24 45 C9 38 4 29 4 10 Q14 9 24 3Z"
            fill={fill} stroke={t.mazeConsonantText} strokeWidth={2.8} />
          <Path d="M24 9 Q30 13 38 14 Q38 31 24 39 Q10 31 10 14Z" fill={c.blue} />
          <Path d="M24 9 V39 Q10 31 10 14Z" fill={t.accentBlue} />
          <Path d={star} transform="translate(24 23)" fill={c.gold[1]} stroke={c.gold[0]} strokeWidth={1.6} />
          <Path d="M8 13 Q15 12 22 8" {...shine} />
        </G>
      );
    case 'freeze':
      return (
        <G>
          {[c.blue, fill].map((stroke, layer) => (
            <G key={stroke} stroke={stroke} strokeWidth={layer ? 3.8 : 7.5} fill="none">
              {[0, 60, 120, 180, 240, 300].map(angle => (
                <Path key={angle} d="M24 24 V4 M18 9 L24 14 L30 9" transform={`rotate(${angle} 24 24)`} />
              ))}
            </G>
          ))}
          <Path d="M24 16 L31 20 V28 L24 32 L17 28 V20Z" fill={t.surface} stroke={t.accentBlue} strokeWidth={2.5} />
        </G>
      );
    case 'slow':
      return (
        <G transform="translate(1.7 1.7) scale(.93) rotate(10 24 24)" stroke={c.plum} strokeWidth={2.6}>
          <Path d="M11 8 H37 C37 20 29 20 28 24 C29 28 37 28 37 40 H11 C11 28 19 28 20 24 C19 20 11 20 11 8Z" fill={fill} />
          <Path d="M16 14 H32 L24 23Z M14 38 Q24 22 34 38Z" stroke="none" fill={t.accentGold} />
          <Path d="M24 22 V29" stroke={t.accentGold} />
          {[3, 38].map(y => <Rect key={y} x={7} y={y} width={34} height={7} rx={3.5} fill={c.grape} />)}
          <Path d="M12 6 H23 M12 41 H19" {...shine} />
        </G>
      );
    case 'bone':
      return (
        <G transform="translate(2.4 2.4) scale(.9) rotate(-42 24 24)">
          <Path d="M13 17 C13 6 0 7 0 17 Q0 22 4 24 C-6 34 11 46 13 31 H35 C37 46 54 34 44 24 Q48 22 48 17 C48 7 35 6 35 17 Z"
            stroke={c.outline} strokeWidth={3} fill={fill} />
          <Path d="M5 18 Q5 14 8 15 M14 21 H32" {...shine} />
        </G>
      );
    case 'jump':
      return (
        <G stroke={c.outline} strokeWidth={2.4} transform="rotate(14 24 24)">
          <Path d="M15 27 Q24 12 33 27 C46 37 35 44 28 40 Q24 38 20 40 C13 44 2 37 15 27Z" fill={fill} />
          <Ellipse cx={8} cy={20} rx={4.6} ry={6.6} transform="rotate(-24 8 20)" fill={fill} />
          <Ellipse cx={18} cy={11} rx={5} ry={7.3} fill={fill} />
          <Ellipse cx={30} cy={11} rx={5} ry={7.3} fill={fill} />
          <Ellipse cx={40} cy={20} rx={4.6} ry={6.6} transform="rotate(24 40 20)" fill={fill} />
          <Path d="M15 34 Q17 30 20 28" {...shine} />
        </G>
      );
    case 'sniff':
      return (
        <G stroke={c.mouth} strokeWidth={2.8}>
          <Path d="M13 18 Q5 15 3 10 M12 25 L3 23 M35 18 Q43 15 45 10 M36 25 L45 23" fill="none" />
          <Ellipse cx={24} cy={23} rx={16} ry={13.5} fill={fill} />
          <Path d="M18 22 V26 M30 22 V26" strokeWidth={5} />
          <Path d="M14 18 Q17 14 24 14" {...shine} />
          <Path d="M15 40 Q24 45 33 40" stroke={c.ribbon} fill="none" />
        </G>
      );
    case 'guide':
      return (
        <G>
          <Path d="M24 6 V2 M9 12 L5 8 M39 12 L43 8 M7 24 H3 M41 24 H45" stroke={c.gold[2]} strokeWidth={3.5} />
          <Path d="M17 37 C17 31 10 30 10 22 A14 14 0 0 1 38 22 C38 30 31 31 31 37Z" stroke={c.outline} strokeWidth={2.6} fill={fill} />
          <Path d="M19 23 L24 28 L29 23 M24 28 V36" stroke={c.stripe} strokeWidth={2.8} fill="none" />
          <Rect x={16} y={35} width={16} height={9} rx={4} fill={c.cold[2]} stroke={t.mazeConsonantText} strokeWidth={2.5} />
          <Path d="M15 21 Q15 16 21 14 M20 39 H25" {...shine} />
        </G>
      );
    case 'lamp':
      return (
        <G stroke={c.outline} strokeWidth={2.6}>
          <Circle cx={24} cy={10} r={7} fill="none" />
          <Rect x={10} y={16} width={28} height={24} rx={5} fill={fill} />
          <Path d="M6 17 Q24 2 42 17 V20 H6Z M10 37 H38 L41 44 H7Z" fill={t.accentRed} />
          <Path d="M15 24 V31 M15 16 H22" {...shine} />
          <Path d={star} transform="translate(26 28) scale(.65)" stroke="none" fill={c.gold[0]} />
        </G>
      );
    case 'gift':
      return (
        <G stroke={c.mouth} strokeWidth={2.5}>
          <Path d="M24 15 C6 18 5 1 15 4 Q21 6 24 15 Q27 6 33 4 C43 1 42 18 24 15Z" fill={c.gold[1]} />
          <Rect x={7} y={19} width={34} height={25} rx={4} fill={fill} />
          <Rect x={4} y={14} width={40} height={11} rx={3} fill={fill} />
          <Path d="M20 14 H28 V44 H20Z" fill={c.gold[1]} strokeWidth={1.7} />
          <Path d="M9 18 H15 M12 30 V35 M23 17 V21" {...shine} />
        </G>
      );
    case 'album':
      return (
        <G transform="rotate(-8 24 24)" stroke={t.mazeConsonantText} strokeWidth={2.6}>
          <Rect x={8} y={9} width={32} height={34} rx={4} fill={c.cream[1]} />
          <Rect x={7} y={5} width={34} height={31} rx={4} fill={fill} />
          <Path d="M15 6 V36" stroke={c.teal} />
          <Path d="M30 36 V45 L34 42 L38 45 V36" fill={t.accentRed} strokeWidth={1.8} />
          <Path d={star} transform="translate(27 20) scale(.9)" fill={c.gold[1]} stroke={c.gold[0]} strokeWidth={1.6} />
          <Path d="M11 10 V20 M19 9 H27" {...shine} />
        </G>
      );
    case 'run':
      return (
        <G strokeWidth={2.6}>
          <Path d="M4 13 H12 M2 20 H9 M3 27 H6" stroke={c.blue} strokeWidth={3.3} />
          <G transform="rotate(-13 26 26)" stroke={c.mouth}>
            <Path d="M9 30 L14 13 Q21 18 25 11 L36 23 Q47 26 43 34 H10Z" fill={fill} />
            <Path d="M9 31 Q29 35 44 31 Q47 39 39 39 H11 Q6 39 9 31Z" fill={c.cream[1]} />
            <Path d="M14 24 L20 28 L29 24 M24 19 L28 16 M29 22 L32 20" fill="none" stroke={t.surface} strokeWidth={3} />
          </G>
        </G>
      );
  }
}

function ToyIcon({ kind, size }: { kind: ToyKind; size: number }) {
  const id = 'toyIcon' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const colors = paint[kind];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" style={{ pointerEvents: 'none' }}>
      <Defs>
        <LinearGradient id={id} x1="25%" y1="0%" x2="42%" y2="100%">
          <Stop offset="0" stopColor={colors[0]} />
          <Stop offset="0.5" stopColor={colors[1]} />
          <Stop offset="1" stopColor={colors[2]} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={24} cy={43} rx={16} ry={3.2} fill={c.ink} opacity={0.14} />
      <G strokeLinecap="round" strokeLinejoin="round">{artwork(kind, `url(#${id})`)}</G>
    </Svg>
  );
}

export default memo(ToyIcon);
