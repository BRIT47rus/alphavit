import React, { memo, useId } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { House } from '../../data/house';
import { APP_THEME as t, FIGURE_COLORS as c, ROOM as p } from '../../utils/theme';
import type { Light } from '../../data/homePet';
import { Treasure } from './Keepsakes';
import Furniture from './Furniture';
import { RoomView, WindowLights } from './RoomViews';

const star = 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z';

export function CottageIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
      <G stroke={t.cocoa} strokeWidth={3.5} strokeLinejoin="round">
        <Rect x={10} y={24} width={44} height={34} rx={6} fill={t.brightGold} />
        <Path d="M22 58 V44 A10 10 0 0 1 42 44 V58Z" fill={t.accentCyan} />
        <Path d="M9 33 C4 37 0 28 5 24 L28 5 Q32 2 36 5 L58 24 C64 29 59 37 54 33 L32 15Z" fill={c.rose} />
      </G>
      <Circle cx={35} cy={48} r={2.5} fill={t.surface} />
      <Path d="M15 20 L28 9" stroke={t.parchment} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

const arch = 'M135 152 V84 C135 -1 313 -1 313 84 V152Z';

function ArchedWindow({ wall, sky, light, panorama, clip }: {
  wall: number; sky: string; light: Light; panorama?: number; clip: string;
}) {
  const [, , curtain, hem] = p.walls[wall]!;
  const night = light === 'Ночь';
  const lowSun = light === 'Вечер' || light === 'Утро';
  const sunX = light === 'Утро' ? 196 : 254;
  return (
    <G>
      <Path d={arch} fill={sky} stroke={p.timber} strokeWidth={9} />
      {panorama !== undefined ? (
        <G clipPath={`url(#${clip})`}>
          <G transform="translate(134 19)">
            <RoomView index={panorama} />
          </G>
        </G>
      ) : <>
      {night ? (
        <G fill={t.brightGold}>
          <Path d="M205 40 A21 21 0 1 0 229 66 Q201 67 205 40Z" />
          <Path d={star} transform="translate(252 58)" /><Path d={star} transform="translate(189 88) scale(.7)" />
        </G>
      ) : (
        <G>
          <Circle cx={sunX} cy={lowSun ? 84 : 57} r={25} fill={c.gold[0]} opacity={0.45} />
          <Circle cx={sunX} cy={lowSun ? 84 : 57} r={17} fill={t.honey} stroke={c.gold[0]} strokeWidth={3} />
          <Path d="M158 80 Q160 66 172 68 C177 45 204 48 207 68 Q228 65 230 80Z M247 90 Q250 79 261 82 Q274 62 285 79 Q296 77 300 90Z" fill={t.surface} />
        </G>
      )}
      <Path d="M135 113 Q177 85 231 102 T313 98 V149 H135Z" fill={night ? c.grape : t.runGround} />
      <Path d="M135 125 Q184 150 232 122 T313 117 V149 H135Z" fill={night ? c.plum : t.runGroundDark} />
      </>}
      <Path d="M135 152 V84 C135 -1 313 -1 313 84 V152Z M224 21 V150 M135 93 H313" fill="none" stroke={t.parchment} strokeWidth={6} />
      <Rect x={118} y={144} width={212} height={14} rx={7} fill={p.board} stroke={p.timber} strokeWidth={3} />
      <Rect x={119} y={142} width={210} height={8} rx={4} fill={p.shine} />
      {[false, true].map(mirror => (
        <G key={String(mirror)} transform={mirror ? 'translate(448 0) scale(-1 1)' : undefined}>
          <Path d="M112 12 Q104 51 122 95 Q106 124 105 145 Q128 158 151 145 L139 95 Q173 69 190 12Z" fill={curtain} stroke={hem} strokeWidth={3} />
          <Path d="M157 15 Q154 50 131 93 Q136 50 132 15 M123 106 L110 145 L121 148Z" fill={hem} opacity={0.65} />
          <Path d="M167 19 Q160 57 142 74 M132 111 L138 140" stroke={t.surface} strokeWidth={5} opacity={0.4} fill="none" strokeLinecap="round" />
          <Rect x={117} y={90} width={28} height={11} rx={5} fill={t.honey} stroke={t.toffee} strokeWidth={2} />
        </G>
      ))}
      <Path d="M97 10 H351" stroke={p.timber} strokeWidth={8} strokeLinecap="round" />
      <Circle cx={98} cy={10} r={8} fill={t.honey} /><Circle cx={350} cy={10} r={8} fill={t.honey} />
    </G>
  );
}

function Dresser({ display }: { display: number | null }) {
  return (
    <G>
      <Ellipse cx={70} cy={219} rx={63} ry={10} fill={t.cocoa} opacity={0.22} />
      <G stroke={p.timber} strokeWidth={3}>
        <Path d="M28 202 V218 H42 L48 202 M92 202 L98 218 H112 V202" fill={p.board} />
        <Rect x={22} y={150} width={96} height={56} rx={7} fill={p.plank} />
        <Rect x={29} y={162} width={82} height={35} rx={6} fill={p.shine} />
        <Rect x={16} y={140} width={108} height={16} rx={8} fill={p.board} />
        <Circle cx={70} cy={179} r={8} fill={t.honey} />
      </G>
      <Path d="M24 144 H116" stroke={p.shine} strokeWidth={5} strokeLinecap="round" />
      {display === null ? (
        <G>
          <Path d="M69 118 Q36 112 31 80 Q64 78 69 118 Q54 74 84 60 Q92 85 69 118 Q82 84 111 86 Q102 119 69 118Z" fill={t.runGroundDark} stroke={t.grass} strokeWidth={2} />
          <Path d="M41 88 L68 115 L97 94 M70 104 L79 74" stroke={t.runGroundTop} strokeWidth={3} fill="none" />
          <Path d="M47 111 H93 L87 141 H53Z" fill={t.parchment} stroke={p.timber} strokeWidth={3} />
          <Path d="M49 120 Q70 131 91 120" stroke={c.iris} strokeWidth={6} fill="none" />
        </G>
      ) : (
        <G transform="translate(26 56) scale(1.38)"><Treasure id={display} /></G>
      )}
    </G>
  );
}

function ReadingCorner({ furniture }: { furniture: number }) {
  return (
    <G>
      <G transform="translate(328 109)"><Furniture id={furniture} /></G>
      <Path d="M388 69 V108 M370 108 H406" stroke={t.cocoa} strokeWidth={7} strokeLinecap="round" />
      <Path d="M354 77 L369 39 H407 L422 77Z" fill={c.gold[1]} stroke={t.toffee} strokeWidth={3} />
      <Path d="M381 41 L373 74 H399 L395 41Z" fill={c.gold[0]} />
      <Path d="M412 79 V93" stroke={t.cocoa} strokeWidth={2} /><Circle cx={412} cy={96} r={5} fill={c.rose} />
    </G>
  );
}

function RoomArt({ house, light }: { house: House; light: Light }) {
  const id = 'room' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const wall = p.walls[house.wall]!;
  const rug = p.rugs[house.rug]!;
  const night = light === 'Ночь';
  const sunset = light === 'Вечер';
  const sky = {
    Ночь: [t.nightOverlay, c.plum],
    Утро: [c.cold[1], t.brightGold],
    День: [c.cold[2], c.ghost[1]],
    Вечер: [c.grape, t.accentOrange],
  }[light];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 448 304" preserveAspectRatio="none" style={{ pointerEvents: 'none' }}>
      <Defs>
        <ClipPath id={id + 'view'}><Path d={arch} /></ClipPath>
        <LinearGradient id={id + 'wall'} x2="0%" y2="100%">
          <Stop offset="0" stopColor={wall[0]} /><Stop offset="1" stopColor={wall[1]} />
        </LinearGradient>
        <LinearGradient id={id + 'sky'} x2="0%" y2="100%">
          <Stop offset="0" stopColor={sky[0]} /><Stop offset="1" stopColor={sky[1]} />
        </LinearGradient>
        <LinearGradient id={id + 'floor'} x2="0%" y2="100%">
          <Stop offset="0" stopColor={p.board} /><Stop offset="1" stopColor={p.shine} />
        </LinearGradient>
      </Defs>
      <Rect width={448} height={190} fill={`url(#${id}wall)`} />
      {Array.from({ length: 10 }, (_, i) => (
        <G key={i} transform={`translate(${10 + i * 48} 0)`} fill={t.surface}>
          <Rect width={24} height={190} opacity={0.12} />
          <Path d={star} opacity={0.65} transform={`translate(12 ${22 + (i % 2) * 23})`} />
        </G>
      ))}
      <Rect y={169} width={448} height={17} fill={t.parchment} />
      <Rect y={186} width={448} height={118} fill={`url(#${id}floor)`} />
      <Path d="M0 185 H448 M0 210 H448 M0 246 H448 M0 289 H448 M67 186 L30 210 M152 210 L137 246 M335 186 L363 210 M373 246 L411 289 M60 246 L19 289" fill="none" stroke={p.timber} strokeWidth={3} opacity={0.5} />
      <ArchedWindow wall={house.wall} light={light} sky={`url(#${id}sky)`} panorama={house.panorama} clip={id + 'view'} />
      {house.panorama !== undefined ? <WindowLights index={house.panorama} /> : <>
      <Path d="M0 7 Q55 69 103 12" stroke={p.timber} strokeWidth={3} fill="none" />
      {[c.rose, t.honey, c.iris].map((fill, i) => <Path key={fill} d="M-11 0 H11 L0 22Z" transform={`translate(${23 + i * 28} ${i === 1 ? 39 : 30}) rotate(${(1 - i) * 25})`} fill={fill} />)}
      </>}
      <ReadingCorner furniture={house.furniture ?? 0} />
      <Ellipse cx={224} cy={242} rx={165} ry={50} fill={rug[2]} />
      <Ellipse cx={224} cy={237} rx={165} ry={50} fill={rug[0]} />
      <Ellipse cx={224} cy={237} rx={154} ry={44} fill="none" stroke={c.cream[1]} strokeWidth={4} strokeDasharray="9 5" />
      <Ellipse cx={224} cy={237} rx={138} ry={36} fill={rug[1]} />
      <Dresser display={house.display} />
      {(night || sunset) && (
        <G>
          <Rect width={448} height={304} fill={night ? t.nightOverlay : c.cat[2]} opacity={night ? 0.35 : 0.13} />
          <Path d="M354 77H422L471 218Q362 255 274 210Z" fill={t.brightGold} opacity={0.19} />
          <Circle cx={388} cy={65} r={65} fill={c.gold[0]} opacity={0.16} />
          <Circle cx={388} cy={65} r={49} fill={c.gold[0]} opacity={0.27} />
          <Path d="M354 77 L369 39 H407 L422 77Z" fill={t.honey} stroke={t.toffee} strokeWidth={3} />
          <Path d="M381 41 L373 74 H399 L395 41Z" fill={c.gold[0]} />
        </G>
      )}
    </Svg>
  );
}

export default memo(RoomArt);
