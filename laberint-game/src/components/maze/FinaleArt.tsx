import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';

type Icon = 'flour' | 'cream' | 'berry' | 'nose' | 'engine' | 'window' | 'star' | 'heart' | 'moon'
  | 'home' | 'again' | 'done' | 'paw' | 'leaf' | 'lock' | 'arrow';

const { cocoa, honey, lagoon, lagoonEdge, surface, brightGold, biscuit, toffee } = t;
const outlines = { strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function drawing(kind: Icon) {
  switch (kind) {
    case 'again':
      return <Path d="M43 18A17 17 0 1 1 19 10L10 15M10 5V15H22" stroke={lagoon} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    case 'home':
      return <>
        <Rect x="10" y="20" width="31" height="24" rx="4" fill={t.brightGold} stroke={cocoa} />
        <Path d="M4 23 25 4 46 23H37L25 13 13 23Z" fill={t.accentRose} stroke={cocoa} />
        <Path d="M19 44V33A6 6 0 1 1 31 33V44Z" fill={cocoa} />
      </>;
    case 'arrow':
      return <Path d="M7 25H42L28 12M42 25 28 38" stroke={cocoa} strokeWidth="6" fill="none" />;
    case 'done':
      return <Path d="M8 24 20 36 42 13" fill="none" stroke={t.grass} strokeWidth="7" />;
    case 'lock':
      return <>
        <Path d="M15 22V15A10 10 0 1 1 35 15V22" stroke={t.goldTextDark} fill="none" strokeWidth="5" />
        <Rect x="9" y="19" width="32" height="24" rx="6" fill={honey} stroke={cocoa} />
        <Circle cx="25" cy="29" r="4" fill={cocoa} />
        <Path d="M22 37 25 29 28 37Z" fill={cocoa} />
      </>;
    case 'paw':
      return <G fill={lagoon}>
        <Path d="M10 32Q24 11 39 31Q45 44 31 40Q26 38 18 40Q6 44 10 32" />
        <Circle cx="9" cy="21" r="4.5" /><Circle cx="19" cy="12" r="5" />
        <Circle cx="31" cy="12" r="5" /><Circle cx="41" cy="21" r="4.5" />
      </G>;
    case 'leaf':
      return <>
        <Path d="M10 38Q0 10 43 7Q41 48 10 38Z" fill={t.accentGreen} stroke={t.grass} />
        <Path d="M6 43 32 19M19 30V20M24 25H33" stroke={t.grass} fill="none" />
      </>;
    case 'flour':
      return <>
        <Path d="M9 8H41L37 15Q48 37 38 44H12Q3 39 13 15Z" fill={t.surfaceLight} stroke={cocoa} />
        <Path d="M13 16H37M10 39H40" stroke={toffee} />
        <Path d="M25 37V22M25 34Q18 34 17 28Q24 28 25 34M25 31Q31 31 33 25Q26 25 25 31M25 27Q20 22 25 19Q30 22 25 27" fill={toffee} stroke={toffee} strokeWidth="1.7" />
      </>;
    case 'cream':
      return <>
        <Path d="M6 26Q3 20 13 17Q11 12 20 11Q28 10 23 4Q38 6 36 17Q47 18 44 26Z" fill={surface} stroke={lagoon} />
        <Path d="M6 25H44Q41 45 26 45Q10 45 6 25" fill={t.accentCyan} stroke={lagoon} />
        <Path d="M16 19Q28 20 33 15M13 31Q15 36 20 37" stroke={t.shell} fill="none" />
      </>;
    case 'berry':
      return <>
        <Path d="M25 13C4 3 -2 29 25 46C52 29 46 3 25 13Z" fill={t.accentRed} stroke={t.boardMaterials.candy[2]} />
        <Path d="M25 11 14 5 17 12 9 16 21 16 25 22 30 16 41 16 33 12 36 5Z" fill={t.accentGreen} stroke={t.grass} strokeWidth="2" />
        <Path d="M15 23V25M35 23V25M20 30V32M30 30V32M25 36V38" stroke={brightGold} />
      </>;
    case 'nose':
      return <>
        <Path d="M4 44 25 4 46 44Z" fill={t.accentRose} stroke={t.boardMaterials.candy[2]} />
        <Path d="M19 34 25 21" stroke={t.parchment} />
      </>;
    case 'window':
      return <>
        <Circle cx="25" cy="25" r="21" fill={t.accentCyan} stroke={lagoonEdge} />
        <Circle cx="25" cy="25" r="15" fill={t.accentBlueDark} />
        <Path d="M15 26Q15 17 24 16" stroke={surface} fill="none" strokeWidth="4" />
        <Circle cx="30" cy="31" r="3" fill={t.accentCyan} />
      </>;
    case 'engine':
      return <>
        <Rect x="6" y="6" width="38" height="38" rx="5" fill={t.accentOrange} stroke={cocoa} />
        <Path d="M14 16H36M14 25H36M14 34H36" stroke={cocoa} strokeWidth="4" />
      </>;
    case 'heart':
      return <>
        <Path d="M25 44C-16 20 14 -4 25 14C38 -5 65 21 25 44Z" fill={t.accentRose} stroke={t.boardMaterials.candy[2]} />
        <Path d="M12 19Q12 15 16 15" stroke={surface} fill="none" />
      </>;
    case 'star':
      return <>
        <Path d="M25 3 32 17 47 19 36 30 39 45 25 38 11 45 14 30 3 19 18 17Z" fill={honey} stroke={toffee} />
        <Path d="M21 25 25 16" stroke={brightGold} />
      </>;
    case 'moon':
      return <>
        <Path d="M31 4Q16 31 46 28A21 21 0 1 1 31 4Z" fill={t.accentPeriwinkle} stroke={t.boardMaterials.space[2]} />
        <Path d="M12 25Q12 18 17 15" stroke={surface} fill="none" />
        <Path d="M38 5 40 11 46 13 40 15 38 21 36 15 30 13 36 11Z" fill={honey} />
      </>;
  }
}

export function FinaleIcon({ kind, size }: { kind: Icon; size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 50 50">
    <G {...outlines}>{drawing(kind)}</G>
  </Svg>;
}

export function Ferry({ width }: { width: number }) {
  return <Svg width={width} height={width * 0.7} viewBox="0 0 300 210">
    <Path d="M0 66Q85 43 163 66Q230 86 300 55V150Q220 161 154 143T0 155Z" fill={t.accentCyan} />
    <Path d="M0 118Q110 103 154 124T300 106V148Q220 163 154 146T0 157Z" fill={t.accentBlue} opacity=".7" />
    <G stroke={surface} strokeWidth="3" strokeLinecap="round" fill="none" opacity={0.8}>
      <Path d="M12 86Q20 90 30 86M21 123Q33 129 44 123M86 134Q109 139 126 134M221 126Q244 131 259 125M263 77Q270 81 277 77" />
    </G>
    <Path d="M53 80Q149 91 247 80L223 112Q153 126 77 112Z" fill={toffee} stroke={cocoa} {...outlines} />
    <Path d="M50 79Q149 90 250 79" fill="none" stroke={honey} strokeWidth="8" strokeLinecap="round" />
    {[98, 150, 203].map(x => <Circle key={x} cx={x} cy={101} r="7" fill={lagoon} stroke={brightGold} strokeWidth="3" />)}
    {[52, 150, 248].map(x => <G key={x} transform={`translate(${x} 187)`}>
      <Path d="M-39 6Q-50 -26 -25 -19Q-20 -40 2 -29Q26 -40 28 -17Q48 -14 37 7Z" fill={t.boardMaterials.meadow[3]} />
      <Path d="M-36 4 -39 -16 -22 1 -21 -16 -11 4Q15 -4 23 2L38 -15 31 7Z" fill={t.boardMaterials.meadow[4]} />
    </G>)}
  </Svg>;
}

export function Cake({ count, size }: { count: number; size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 120 120">
    <Ellipse cx="60" cy="101" rx="58" ry="12" fill={lagoon} />
    <Ellipse cx="60" cy="97" rx="58" ry="12" fill={t.shell} />
    <Ellipse cx="60" cy="97" rx="46" ry="8" fill={t.accentCyan} opacity=".45" />
    {count >= 1 && <>
      <Path d="M15 57H105V91Q105 110 60 105Q15 106 15 91Z" fill={toffee} stroke={cocoa} {...outlines} />
      <Path d="M17 65Q60 77 103 65V83Q61 94 17 83Z" fill={biscuit} />
      <Path d="M17 71Q61 84 103 71V77Q61 88 17 77Z" fill={t.parchment} />
      <Ellipse cx="60" cy="56" rx="45" ry="12" fill={biscuit} stroke={cocoa} strokeWidth="3" />
    </>}
    {count >= 2 && <>
      <Path d="M13 53Q12 39 60 39Q106 39 107 52V70Q102 80 96 69Q92 57 87 69C86 84 70 84 72 69Q65 59 59 75C59 85 43 84 44 72Q41 61 36 67Q29 82 24 68Q22 63 17 68Q11 66 13 53Z" fill={t.accentRose} stroke={t.boardMaterials.candy[2]} strokeWidth="3" />
      <Ellipse cx="60" cy="50" rx="42" ry="10" fill={surface} />
    </>}
    {count >= 3 && [25, 50, 75].map(x => <G key={x} transform={`translate(${x - 3} 23) scale(.56)`} {...outlines}>{drawing('berry')}</G>)}
  </Svg>;
}

export function Rocket({ width, ready }: { width: number; ready: boolean }) {
  const frame = t.boardMaterials.space;
  return <Svg width={width} height={width * 0.7} viewBox="0 0 300 210">
    <Rect x="195" y="6" width="93" height="198" rx="26" fill={frame[0]} opacity={0.75} />
    <G stroke={frame[0]} {...outlines}>
      <Path d="M56 116Q22 122 22 179L68 154M134 116Q168 122 168 179L122 154" fill={t.accentRose} />
      {ready && <Path d="M77 181Q79 195 95 208Q114 195 114 181Z" fill={honey} />}
      <Path d="M61 69Q46 83 61 153Q95 176 129 153Q144 83 129 69Z" fill={t.shell} />
      <Path d="M61 69 95 12 129 69Z" fill={frame[3]} />
      <Path d="M73 122H117L124 184H66Z" fill={frame[3]} />
    </G>
    <Path d="M63 81Q60 89 63 108" stroke={surface} strokeWidth="5" strokeLinecap="round" fill="none" />
    <G stroke={frame[5]} strokeDasharray="4 4" strokeWidth="2.5" fill={frame[0]}>
      <Path d="M73 61 95 19 117 61Z" />
      <Circle cx="95" cy="99" r="22" />
      <Rect x="74" y="137" width="42" height="42" rx="5" />
    </G>
  </Svg>;
}

export function Palace({ width, count }: { width: number; count: number }) {
  const tower = t.boardMaterials.castle;
  return <Svg width={width} height={width * 0.7} viewBox="0 0 300 210">
    <Path d="M93 85V42C93 -8 207 -8 207 42V85Z" fill={tower[3]} stroke={tower[2]} strokeWidth="3" />
    <Path d="M106 80V43C106 -1 194 -1 194 43V80Z" fill={count === 3 ? brightGold : tower[5]} stroke={biscuit} strokeWidth="4" />
    {[85, 215].map(x => <G key={x} transform={`translate(${x} 3)`}>
      <Rect x="-14" y="37" width="28" height="46" fill={tower[4]} stroke={tower[2]} strokeWidth="3" />
      <Path d="M-19 39 0 0 19 39Z" fill={t.accentRose} stroke={tower[2]} strokeWidth="3" />
      <Circle cy="7" r="5" fill={honey} />
      <Path d="M-5 72V55Q0 45 5 55V72Z" fill={tower[2]} />
    </G>)}
    <Rect x="50" y="77" width="200" height="9" rx="4" fill={honey} stroke={cocoa} strokeWidth="2" />
    {[27, 247].map(x => <G key={x} transform={`translate(${x} 25) scale(.5)`} {...outlines}>{drawing('star')}</G>)}
  </Svg>;
}
