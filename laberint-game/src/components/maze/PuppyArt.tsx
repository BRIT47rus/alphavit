import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import type { Landscape } from '../../data/gameArt';

const woods = t.boardMaterials.forest;
const sweets = t.boardMaterials.candy;
const night = t.boardMaterials.space;

export const puppyFur = {
  meadow: { fur: c.dog, ear: c.ear, collar: c.teal },
  forest: { fur: c.cocoa, ear: c.ear, collar: woods[4] },
  candy: { fur: c.cream, ear: [sweets[5], sweets[4], sweets[2]], collar: c.ribbon },
  space: { fur: c.smoke, ear: c.cold, collar: night[5] },
  castle: { fur: c.cat, ear: c.cocoa, collar: c.plum },
  winter: { fur: c.pearl, ear: c.smoke, collar: c.blue },
} as const;

/** У каждого щенка своя форма головного убора. Силуэт важен на маленьком поле. */
export function PuppyHat({ world }: { world: Landscape }) {
  switch (world) {
    case 'forest':
      return <G transform="rotate(-8 50 18)" strokeLinejoin="round">
        <Path d="M25 19 Q42 -7 67 11 L77 20Z" fill={woods[4]} stroke={woods[2]} strokeWidth={2} />
        <Path d="M54 19 Q72 -1 84 7 Q79 19 54 19" fill={woods[5]} stroke={woods[2]} strokeWidth={2} />
        <Path d="M17 23 Q46 10 82 22 Q60 28 17 23Z" fill={woods[3]} stroke={woods[2]} strokeWidth={2} />
        <Circle cx={54} cy={18} r={5} fill={t.brightGold} />
      </G>;
    case 'candy':
      return <G transform="rotate(18 70 17)" stroke={sweets[2]} strokeWidth={2}>
        <Path d="M53 16 L41 9 Q37 18 42 25Z M73 16 L86 9 Q90 18 85 25Z" fill={sweets[4]} />
        <Circle cx={63} cy={16} r={12} fill={sweets[3]} />
        <Path d="M54 16 Q55 5 66 8 Q76 12 70 20 Q63 26 60 19 Q57 13 64 13 Q67 13 66 16"
          fill="none" stroke={t.surface} strokeWidth={3} strokeLinecap="round" />
      </G>;
    case 'space':
      return <G>
        <Path d="M57 18 L67 6" stroke={night[5]} strokeWidth={4} />
        <Circle cx={68} cy={7} r={6} fill={c.honey} stroke={t.surface} strokeWidth={2} />
        <Path d="M19 24 Q50 -1 81 24 Q49 18 19 24Z" fill={night[4]} stroke={night[5]} strokeWidth={2.5} />
        <Path d="M10 29 V47 M90 29 V47" fill="none" stroke={c.blue} strokeWidth={14} strokeLinecap="round" />
        <Path d="M10 29 V44 M90 29 V44" fill="none" stroke={night[5]} strokeWidth={8} strokeLinecap="round" />
      </G>;
    case 'castle':
      return <G>
        <Path d="M29 22 L25 4 L42 13 L50 2 L58 13 L75 4 L71 22Z" fill={t.honey}
          stroke={c.outline} strokeWidth={2.6} strokeLinejoin="round" />
        <Path d="M50 8 L56 15 L50 21 L44 15Z" fill={c.plum} />
        <Path d="M30 21 Q50 18 70 21" fill="none" stroke={c.cream[0]} strokeWidth={4} strokeLinecap="round" />
      </G>;
    case 'winter':
      return <G>
        <Path d="M23 18 Q43 -7 72 9 L81 21Z" fill={c.blue} />
        <Circle cx={75} cy={9} r={8} fill={t.honey} />
        <Path d="M23 21 Q50 12 77 21" stroke={c.cold[1]} strokeWidth={11} strokeLinecap="round" fill="none" />
        <Path d="M32 14 V22 M44 11 V21 M56 11 V21 M68 14 V22" stroke={t.surface} strokeWidth={3} />
      </G>;
    default: return null;
  }
}

export function PuppyPatch({ world }: { world: Landscape }) {
  const left = world === 'forest' || world === 'winter' || world === 'meadow';
  return <G transform={left ? 'translate(33 39) rotate(-12)' : 'translate(67 39) rotate(12)'}>
    <Ellipse rx={15.5} ry={18.5} fill={puppyFur[world].ear[1]} opacity={0.75} />
    <Path d="M-6 -12 Q0 -15 5 -11" stroke={c.cream[1]} strokeWidth={3}
      strokeLinecap="round" fill="none" opacity={0.9} />
  </G>;
}
