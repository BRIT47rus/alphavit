import React from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';

export type PlayGlyph = 'sound' | 'heart' | 'empty' | 'star' | 'pause' | 'play' | 'arrow' | 'check'
  | 'repeat' | 'home' | 'listen' | 'close' | 'spark' | 'magnet' | 'camp' | 'book' | 'medal';

const heart = 'M20 35C15 30 3 23 3 13A9 9 0 0 1 20 9A9 9 0 0 1 37 13C37 23 25 30 20 35Z';
const star = 'M20 2Q21 2 26 13L38 15 29 24 31 37 20 31 9 37 11 24 2 15 14 13Q19 2 20 2Z';
function glyph(kind: PlayGlyph) {
  switch (kind) {
    case 'heart':
    case 'empty': return <>
      <Path d={heart} fill={kind === 'empty' ? t.surfaceMuted : t.accentRed} stroke={kind === 'empty' ? t.borderWarm : t.danger} strokeWidth="2.6"/>
      <Path d="M8 14Q8 10 12 10" fill="none" stroke={t.surface} strokeWidth="3" />
    </>;
    case 'medal':
    case 'star': return <>
      <Path d={star} fill={t.honey} stroke={t.toffee} strokeWidth="2.2" />
      <Path d="M9 17 16 16 20 8" stroke={t.parchment} strokeWidth="3" fill="none" />
    </>;
    case 'spark': return <Path d="M20 2 24 16 38 20 24 24 20 38 16 24 2 20 16 16Z" fill={t.honey} stroke={t.toffee} strokeWidth="2" />;
    case 'pause': return <>
      <Rect x="8" y="6" width="9" height="28" rx="3" fill={t.cocoa}/>
      <Rect x="23" y="6" width="9" height="28" rx="3" fill={t.cocoa}/>
    </>;
    case 'sound': return <>
      <Path d="M4 14H11L21 5V35L11 26H4Z" fill={t.accentBlue} stroke={t.lagoonEdge} strokeWidth="2.5" />
      <Path d="M27 13Q34 20 27 27M32 8Q43 20 32 32" stroke={t.lagoon} fill="none" strokeWidth="3.3" />
    </>;
    case 'listen': return <>
      <Path d="M5 25V17A15 15 0 0 1 35 17V25" fill="none" stroke={t.lagoonEdge} strokeWidth="5" />
      {[3, 26].map(x => <Rect key={x} x={x} y="17" width="11" height="17" rx="5" stroke={t.cocoa} strokeWidth="2" fill={t.honey} />)}
      <Path d="M17 25V21M21 27V18" stroke={t.lagoon} strokeWidth="2"/>
    </>;
    case 'play': return <Path d="M11 5 35 20 11 35Z" fill={t.lagoonEdge} />;
    case 'arrow': return <Path d="M5 20H34M22 8 34 20 22 32" fill="none" stroke={t.lagoonEdge} strokeWidth="5" />;
    case 'close': return <Path d="M9 9 31 31M9 31 31 9" stroke={t.cocoa} strokeWidth="5"/>;
    case 'check': return <Path d="M5 20 16 31 35 8" stroke={t.grass} fill="none" strokeWidth="6" />;
    case 'repeat': return <Path d="M6 17A14 14 0 1 1 9 29M5 6V18H17" fill="none" stroke={t.lagoon} strokeWidth="4"/>;
    case 'magnet': return <>
      <Path d="M10 6V22A10 10 0 0 0 30 22V6" fill="none" stroke={t.accentRose} strokeWidth="10" strokeLinecap="butt"/>
      <Path d="M10 6V11M30 6V11" stroke={t.lagoon} strokeWidth="10" strokeLinecap="butt"/>
    </>;
    case 'camp': return <>
      <Path d="M7 36L31 31M9 31L33 36" stroke={t.cocoa} strokeWidth="4" />
      <Path d="M18 29Q3 25 14 10L16 17Q21 12 19 3Q41 26 22 29Z" fill={t.accentOrange} stroke={t.toffee} strokeWidth="2"/>
      <Path d="M19 29Q14 25 21 18Q28 26 21 29" fill={t.brightGold}/>
    </>;
    case 'home': return <>
      <Path d="M7 17 20 5 33 17V34H7Z" fill={t.brightGold} stroke={t.cocoa} strokeWidth="2" />
      <Path d="M3 19 20 4 37 19" fill="none" stroke={t.toffee} strokeWidth="5" />
      <Rect x="15" y="21" width="10" height="14" rx="3" fill={t.toffee} />
    </>;
    case 'book': return <>
      <Path d="M2 7Q11 4 20 10Q29 4 38 7V32Q29 29 20 35Q11 29 2 32Z" fill={t.surfaceLight} stroke={t.toffee} strokeWidth="2.5"/>
      <Path d="M20 11V33M7 15 15 17M7 21 15 23M25 17 33 15M25 23 33 21" stroke={t.toffee} strokeWidth="2"/>
    </>;
  }
}
function PlayIcon({ kind, size = 26 }: { kind: PlayGlyph; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 40 40"><G strokeLinejoin="round" strokeLinecap="round">{glyph(kind)}</G></Svg>;
}
export default React.memo(PlayIcon);
