import React from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c, ROOM as p } from '../../utils/theme';

const sparkle = 'M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z';
const colors = [c.rose, c.grape, c.iris, c.cat[2], c.gold[1]];

/** Единая иллюстрация для медальона и окна. Область 180 × 134. */
export function RoomView({ index }: { index: number }) {
  if (index === 0) return <>
    <Rect width={180} height={134} fill={c.cold[1]} />
    <Circle cx={122} cy={38} r={20} fill={t.brightGold} />
    <Path d="M0 74Q40 52 98 77Q150 51 180 72V134H0Z" fill={t.runGround} />
    <Path d="M0 94Q42 117 100 95T180 109V134H0Z" fill={t.runGroundDark} />
    <Path d="M46 109Q56 74 40 45M46 82L69 56" stroke={p.timber} strokeWidth={8} fill="none" strokeLinecap="round" />
    {[27, 46, 65].map(x => <Circle key={x} cx={x} cy={x === 46 ? 34 : 51} r={23} fill={t.accentRose} />)}
    {[[41, 28], [68, 43], [27, 56], [112, 86], [143, 111], [66, 116]].map(([x, y]) =>
      <G key={x} transform={`translate(${x} ${y})`}>
        {[0, 60, 120].map(turn => <Ellipse key={turn} rx={4} ry={10} transform={`rotate(${turn})`} fill={t.parchment} />)}
        <Circle r={4} fill={t.honey} />
      </G>)}
  </>;
  if (index === 1) return <>
    <Rect width={180} height={134} fill={c.plum} />
    <Path d="M0 40Q29 88 71 50Q118 7 180 33V53Q132 35 91 70T0 70Z" fill={t.accentCyan} />
    <Path d="M0 58Q32 92 77 56Q130 16 180 47" fill="none" stroke={t.softMint} strokeWidth={7} />
    <Path d="M120 18A22 22 0 1 0 145 38Q119 45 120 18Z" fill={c.gold[0]} />
    <Path d="M0 120L53 72L103 122L136 76L180 118V134H0Z" fill={c.cold[2]} />
    <Path d="M27 95L53 72L75 94L61 91L56 98L45 90ZM116 104L136 76L158 98L139 91L130 99Z" fill={t.surface} />
    <Path d={sparkle} transform="translate(65 23)" fill={t.honey} />
    <Path d={sparkle} transform="translate(31 40) scale(.6)" fill={t.surface} />
  </>;
  if (index === 2) return <>
    <Rect width={180} height={134} fill={t.accentCyan} />
    <Path d="M0 24Q57 54 89 29T180 29V134H0Z" fill={t.accentBlueDark} />
    <Path d="M0 90Q84 47 180 90V134H0Z" fill={c.blue} />
    <Path d="M0 94Q64 129 116 107T180 102V134H0Z" fill={p.shine} />
    {[34, 144].map(x => <Path key={x} transform={`translate(${x} 97) scale(${x === 34 ? 1 : 0.6})`}
      d="M0 13V-39M-15 -28Q-18 -9 0 -12Q17 -8 17 -24" stroke={c.rose} strokeWidth={10} strokeLinecap="round" fill="none" />)}
    <Path d="M76 58L56 43V78L76 65C88 90 116 75 119 61Q101 29 76 58Z" fill={t.honey} stroke={p.timber} strokeWidth={3} />
    <Path d="M92 48Q87 62 94 76" stroke={t.parchment} strokeWidth={6} fill="none" />
    <Circle cx={105} cy={57} r={4} fill={c.ink} />
    <Circle cx={126} cy={42} r={5} stroke={t.iceBlue} strokeWidth={3} fill="none" />
  </>;
  if (index === 3) return <>
    <Rect width={180} height={134} fill={c.rose} />
    <Circle cx={124} cy={46} r={28} fill={c.gold[0]} />
    <Path d="M0 70Q39 83 180 63V134H0Z" fill={t.accentOrange} />
    <Path d="M0 112L63 41H92L161 117Z" fill={c.cocoa[2]} />
    <Path d="M42 65L63 41H92L128 80L99 70L88 89L73 59L61 79Z" fill={c.cat[2]} />
    <Path d="M58 48Q77 55 96 48M73 33L59 19M89 33L97 17" stroke={t.honey} strokeWidth={7} strokeLinecap="round" fill="none" />
    <Path d="M0 111Q34 80 82 110Q123 84 180 101V134H0Z" fill={t.grass} />
  </>;
  return <>
    <Rect width={180} height={134} fill={c.cold[1]} />
    {[c.rose, c.cat[1], t.honey, t.accentGreen, c.cold[2], c.grape].map((fill, i) =>
      <Path key={fill} d={`M${18 + 10 * i} 97A${72 - 10 * i} ${72 - 10 * i} 0 0 1 ${162 - 10 * i} 97`}
        fill="none" stroke={fill} strokeWidth={11} />)}
    <Path d="M0 109Q3 88 22 90Q33 67 56 88Q76 83 81 110Q97 97 117 101Q125 68 152 85Q169 79 180 96V134H0Z" fill={t.surface} />
    <Path d={sparkle} transform="translate(116 18)" fill={c.gold[0]} />
    <Path d={sparkle} transform="translate(58 84)" fill={t.honey} />
  </>;
}

export function WindowLights({ index }: { index: number }) {
  return <G>
    <Path d="M0 8Q53 55 112 9M113 9Q223 42 332 9M333 9Q395 55 448 8" stroke={t.cocoa} fill="none" strokeWidth={3} />
    {[20, 51, 84, 138, 176, 225, 270, 308, 361, 395, 427].map((x, i) => <G key={x}
      transform={`translate(${x} ${[22, 31, 26, 16, 22, 25, 22, 16, 26, 31, 22][i]})`}>
      <Circle r={14} fill={c.gold[0]} opacity={0.28} />
      <Circle r={8} fill={i % 2 ? t.brightGold : colors[index]} stroke={t.parchment} strokeWidth={2} />
      <Circle cx={-2} cy={-2} r={2.5} fill={t.surface} />
    </G>)}
  </G>;
}
