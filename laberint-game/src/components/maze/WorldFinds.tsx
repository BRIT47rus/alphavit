import React from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';

const { meadow, forest, space, castle } = t.boardMaterials;

export function FlyingGuide({ night }: { night: boolean }) {
  return <>
    {night ? <>
      <G opacity={0.76}>

        <Path d="M5 31Q0 24 11 22Q14 15 21 21Q26 15 33 23Q41 29 33 32Z" fill={t.surface} />
        <Path d="M6 22H14M11 34H26M26 16H35" stroke={forest[1]} strokeWidth={2.5} strokeLinecap="round" />
      </G>
      <Circle cx="20" cy="21" r="16" fill={forest[6]} opacity={0.55} />
    </> : <Ellipse cx="20" cy="33" rx="9" ry="3" fill={meadow[1]} />}
    <G>

      {night ? <>
        <Path d="M19 18C7 6 1 17 10 21L18 22M21 18C33 6 39 17 30 21L22 22" fill={t.iceBlue} stroke={forest[2]} strokeWidth={1.6} />
        <Ellipse cx="20" cy="23" rx="6.5" ry="7.5" fill={t.honey} stroke={forest[2]} strokeWidth="2" />
        <Circle cx="20" cy="24" r="4" fill={t.brightGold} />
        <Circle cx="18" cy="22" r="1.7" fill={t.surface} />
        <Circle cx="20" cy="14" r="5.6" fill={forest[2]} />
        <Path d="M17 11 14 7M23 11 26 7" stroke={forest[2]} strokeWidth="1.7" strokeLinecap="round" />
        <Path d="M18 13V14M22 13V14" stroke={t.surface} strokeWidth="1.8" strokeLinecap="round" />
        <Path d="M31 22 32.5 26 36 27 32.5 28 31 32 30 28 26 27 30 26Z" fill={t.honey} />
      </> : <>
        {[false, true].map(left => <G key={String(left)} transform={left ? 'translate(40 0) scale(-1 1)' : undefined}>
          <G>

            <Path d="M20 20Q11 4 5 10Q1 14 9 22Q4 27 11 31Q16 33 20 23Z" fill={t.accentRose} stroke={t.cocoa} strokeWidth={1.65} />
            <Path d="M8 13Q13 11 16 19Q9 20 8 13" fill={t.brightGold} />
            <Circle cx="13" cy="25" r="2.7" fill={t.surface} />
          </G>
        </G>)}
        <Path d="M16 10 20 16 24 10M20 16V25" fill="none" stroke={t.cocoa} strokeWidth={2.6} strokeLinecap="round" />
        <Circle cx="20" cy="15" r="3" fill={t.cocoa} />
      </>}
    </G>
  </>;
}

/** Туман стелется у корней парных деревьев, вход и соседние фишки открыты. */
export function ForestMist() {
  return <>
    <G opacity={0.78}>

      <Path d="M4 35Q2 31 7 31Q12 25 15 31Q21 30 22 35Z" fill={t.surface} />
      <Path d="M20 36Q21 32 26 33Q31 26 34 31Q38 32 36 36Z" fill={forest[5]} />
      <Path d="M8 36H28M25 31H35" stroke={t.surface} strokeWidth="1.7" strokeLinecap="round" />
    </G>
    <G>

      <Circle cx="33" cy="21" r="4" fill={forest[6]} opacity={0.45} />
      <Circle cx="33" cy="21" r="1.8" fill={t.brightGold} stroke={t.honey} strokeWidth="0.9" />
    </G>
  </>;
}

export function River({ chocolate }: { chocolate: boolean }) {
  return <>
    <Path d="M3 9Q10 6 20 9T37 9V31Q27 34 19 31T3 31Z" fill={chocolate ? t.cocoa : t.accentBlueDark} />
    <Path d="M3 10Q10 8 20 11T37 11V27Q27 30 19 27T3 27Z" fill={chocolate ? t.toffee : t.accentCyan} />
    <G fill="none" stroke={chocolate ? t.biscuit : t.surface} strokeWidth="1.8" strokeLinecap="round">

      <Path d="M6 15Q8 14 10 15M28 22Q31 20 33 22M5 26H9" />
    </G>
    {chocolate ? <G transform="rotate(-17 20 19)">
      <Rect x="12" y="6" width="17" height="22" rx="3" fill={t.cocoa} />
      {[0, 1, 2, 3].map(i => <G key={i} transform={`translate(${13.7 + 7.3 * (i % 2)} ${7.7 + Math.floor(i / 2) * 10})`}>
        <Rect width="6" height="8" rx="1" fill={t.toffee} />
        <Path d="M1 4V1H5" fill="none" stroke={t.biscuit} strokeWidth="1.2" />
      </G>)}
    </G> : <G>

      <Path d="M13 5V35M27 5V35" strokeWidth="3" stroke={t.cocoa} />
      {[6, 13, 20, 27].map(y => <G key={y}>
        <Rect x="9" y={y} width="22" height="6" rx="1.9" fill={t.biscuit} stroke={t.cocoa} strokeWidth="1.4" />
        <Path d={`M13 ${y + 3}H14M26 ${y + 3}H27`} stroke={t.toffee} strokeWidth="2" strokeLinecap="round" />
      </G>)}
    </G>}
  </>;
}

export function Asteroid() {
  return <G>

    <Path d="M5 12 13 9M6 18 11 16M28 30 35 26" stroke={space[5]} strokeWidth="1.6" strokeLinecap="round" />
    <G>

      <Path d="M8 16 15 8 25 7 32 14 33 23 25 32 14 31 7 23Z" fill={castle[3]} stroke={space[5]} strokeWidth="1.7" />
      <Path d="M9 16 16 9 25 8 31 14 29 21 21 27 12 23Z" fill={castle[4]} />
      <Path d="M12 17 17 12 23 11" fill="none" stroke={castle[5]} strokeWidth="2" strokeLinecap="round" />
      <Circle cx="17" cy="21" r="4" fill={castle[2]} />
      <Circle cx="26" cy="16" r="2.8" fill={castle[2]} />
      <Circle cx="24" cy="26" r="1.8" fill={castle[2]} />
    </G>
  </G>;
}

export function Lever({ unlocked }: { unlocked: boolean }) {
  return <>
    <Rect x="5" y="24" width="30" height="11" rx="4" fill={castle[2]} />
    <Rect x="7" y="25" width="26" height="6" rx="2" fill={castle[4]} />
    <Path d="M11 28H29" stroke={castle[2]} strokeWidth={3} strokeLinecap="round" />
    <G transform={unlocked ? 'translate(40 0) scale(-1 1)' : undefined}>
      <Path d="M20 28 12 12" stroke={castle[2]} strokeWidth={6} strokeLinecap="round" />
      <Path d="M19 28 11 12" stroke={castle[5]} strokeWidth={2} />
      <Circle cx="12" cy="12" r="7" fill={unlocked ? t.accentGreen : t.honey} stroke={castle[2]} strokeWidth={2} />
      <Path d="M9 11Q10 8 13 9" stroke={t.surface} fill="none" strokeWidth={2} strokeLinecap="round" />
    </G>
    {!unlocked && <Path d="M23 14H33L28 9M33 14 28 19" fill="none" stroke={castle[2]} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
  </>;
}

export function Passage({ unlocked }: { unlocked: boolean }) {
  return <>
    <Path d="M5 35V19A15 15 0 0 1 35 19V35Z" fill={castle[4]} stroke={castle[2]} strokeWidth="2" />
    <Path d="M7 15 14 17M13 7 16 13M27 7 24 13M33 15 27 17M5 26H35" stroke={castle[2]} strokeWidth="1.6" />
    <Path d="M11 35V20A9 9 0 0 1 29 20V35Z" fill={castle[2]} />
    {unlocked ? <>
      <Path d="M20 12 22 17 26 18 22 20 20 24 18 20 14 18 18 17Z" fill={castle[6]} />
      <Path d="M11 33H29M14 29H26M17 25H23" stroke={castle[5]} strokeWidth="2" />
    </> : <>
      <Path d="M15 17V34M20 14V34M25 17V34" stroke={castle[5]} strokeWidth="1.8" />
      <Circle cx="20" cy="23" r="5" fill={t.honey} stroke={castle[2]} strokeWidth={1.7} />
    </>}
  </>;
}
