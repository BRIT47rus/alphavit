import { useReduceMotion, lightDecorNeeded } from '../../utils/motion';
import React from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';

const { forest, candy, castle, space, winter, meadow } = t.boardMaterials;
export const PALETTES = [
  [winter[0], t.accentCyan, winter[2], t.accentBlueDark],
  [t.parchment, t.brightGold, t.cocoa, t.biscuit],
  [forest[0], forest[4], forest[2], meadow[2]],
  [t.shell, t.accentSeaGreen, t.lagoonEdge, t.lagoon],
  [castle[0], castle[5], castle[2], t.accentPeriwinkle],
] as const;
export type Piece = 'land' | 'rock' | 'bonus' | 'trap' | 'hide' | 'wind' | 'cloud';

function Palm() {
  return <G>
    <Path d="M20 33Q17 22 22 12" fill="none" stroke={t.cocoa} strokeWidth="4" />
    <Path d="M22 14Q11 4 3 19L16 15Q9 17 11 25L22 15 32 23Q36 17 27 14L39 15Q35 6 24 11Q29 3 18 2Z" fill={t.accentGreen} stroke={t.grass} strokeWidth="1.5" />
    <Circle cx="20" cy="15" r="2" fill={t.toffee} /><Circle cx="24" cy="15" r="2" fill={t.cocoa} />
  </G>;
}
function Cloud() {
  return <Path d="M9 29C-1 29 1 16 8 17C8 8 17 7 20 12C26 3 36 11 33 17C40 18 40 30 30 29Z" fill={t.surface} stroke={t.accentBlue} strokeWidth="1.7" />;
}
function Coral() {
  return <G>
    <Path d="M22 35 20 6M20 21Q8 23 8 10M21 27Q33 28 33 13M14 19V15M27 25V17" stroke={candy[2]} strokeWidth="7" fill="none" />
    <Path d="M21 34 19 6M19 20Q7 22 7 10M20 26Q32 27 32 13M14 19V15M27 25V17" stroke={t.accentRose} strokeWidth="4.5" fill="none" />
    <Path d="M19 16V9M8 16V12" stroke={t.surface} strokeWidth="2" />
    <Circle cx="29" cy="6" r="3" fill={t.iceBlue} stroke={t.accentBlue} />
  </G>;
}
function Pyramid() {
  return <>
    <Path d="M2 32 22 5 38 32Z" fill={t.honey} stroke={t.cocoa} strokeWidth="1.5" />
    <Path d="M22 5 18 31H37Z" fill={t.toffee} />
    <Path d="M9 24H30M15 17H28M22 24V31M13 25V30" stroke={t.cocoa} opacity={0.4} />
    <Path d="M16 13 22 5 27 13Z" fill={t.brightGold} />
  </>;
}
function Volcano() {
  return <>
    <Path d="M1 34 14 12H26L39 34Z" fill={t.sloganWarm} stroke={t.cocoa} strokeWidth="2" />
    <Path d="M8 22 14 12H26L32 23 24 19 22 27 17 17 14 21Z" fill={t.accentRed} />
    <Path d="M14 12H26M16 7 12 3M21 6V3M26 7 30 4" stroke={t.accentGold} strokeWidth="3" />
    <Path d="M4 35 8 27 12 33 18 30 26 34 29 27 37 34Z" fill={forest[4]} />
  </>;
}
function Ship() {
  return <>
    <Path d="M19 27V4L33 8 19 11M4 25H36L28 34H11Z" fill={t.toffee} stroke={t.cocoa} strokeWidth="2" />
    <Path d="M17 6 4 22H17ZM22 12 33 22H22Z" fill={t.surface} stroke={t.lagoonEdge} strokeWidth="1.5" />
    <Path d="M4 34Q8 30 12 34T20 34T28 34T36 34" stroke={t.accentCyan} strokeWidth="3" fill="none" />
  </>;
}
function Tower() {
  return <>
    <Path d="M7 29V15H32V30M14 21V10H25V21" fill={castle[5]} stroke={castle[2]} strokeWidth="1.6" />
    <Path d="M4 16 10 8 16 16M24 16 30 8 36 16M11 11 20 1 28 11" fill={t.accentRose} stroke={castle[2]} strokeWidth="1.6" />
    <Path d="M20 17V21M10 19V21M30 19V21" stroke={castle[2]} strokeWidth="2" />
    <G transform="translate(0 22) scale(1 .5)"><Cloud /></G>
  </>;
}
const lands = [Coral, Pyramid, Volcano, Ship, Tower] as const;
function Art({ world, kind }: { world: number; kind: Piece }) {
  if (kind === 'land') {
    const Icon = lands[world]!;
    return <Icon />;
  }
  if (kind === 'cloud') return <Cloud />;
  if (kind === 'rock') {
    if (world === 0) return <Coral />;
    if (world === 1) return <Pyramid />;
    if (world === 2) return <Volcano />;
    if (world === 3) return <Palm />;
    return <Tower />;
  }
  if (kind === 'wind') return <>
    <Path d="M6 20H34L25 11M34 20 25 29" stroke={t.lagoonEdge} strokeWidth="4" fill="none" />
    <Path d="M6 13H14M8 27H17" stroke={t.accentCyan} strokeWidth="3" />
  </>;
  if (kind === 'hide') return <>
    <Path d="M6 32Q-1 25 8 20Q5 11 14 13Q19 3 26 14Q36 12 33 22Q40 30 33 33Z" fill={forest[4]} stroke={t.grass} strokeWidth="2" />
    <Path d="M9 23 13 19 18 22M21 16 25 20" fill="none" stroke={forest[5]} strokeWidth="2.5" />
  </>;
  if (kind === 'bonus') {
    if (world === 0) return <>
      <Circle cx="20" cy="22" r="13" fill={t.iceBlue} stroke={t.accentBlueDark} strokeWidth="2" />
      <Circle cx="31" cy="8" r="4" fill={t.surface} stroke={t.accentBlue} />
      <Path d="M12 21Q12 15 18 14M26 29 29 25" stroke={t.surface} strokeWidth="3" fill="none" />
    </>;
    if (world === 1) return <>
      <Path d="M7 33 25 15M12 28 18 33" stroke={t.cocoa} strokeWidth="8" /><Path d="M7 33 25 15M12 28 18 33" stroke={t.honey} strokeWidth="5" />
      <Circle cx="26" cy="14" r="9" stroke={t.cocoa} strokeWidth="2" fill={t.honey} /><Circle cx="26" cy="14" r="3" fill={t.cocoa} />
    </>;
    if (world === 2) return <>
      <Path d="M20 4C29 4 41 36 20 36S11 4 20 4Z" fill={forest[5]} stroke={t.grass} strokeWidth="2" />
      <Circle cx="17" cy="14" r="3" fill={forest[3]} /><Circle cx="23" cy="24" r="5" fill={forest[3]} />
    </>;
    if (world === 3) return <>
      <Path d="M4 11 14 6 25 10 35 6V30L25 34 15 30 4 35Z" fill={t.brightGold} stroke={t.cocoa} strokeWidth="2" />
      <Path d="M9 27Q8 16 23 21" fill="none" stroke={t.cocoa} strokeWidth="2" strokeDasharray="2 3" />
      <Path d="M22 14 30 23M30 14 22 23" stroke={t.danger} strokeWidth="3" />
    </>;
    return <Path d="M20 31Q4 32 3 9Q14 10 20 20Q26 10 37 9Q36 32 20 31Z" fill={t.surface} stroke={castle[3]} strokeWidth="2.4" />;
  }
  if (world === 4) return <Cloud />;
  if (world === 2) return <>
    <Path d="M9 14 14 6M18 10 22 4M29 12 32 6" stroke={t.danger} strokeWidth="3" />
    <Path d="M5 31 12 17 26 14 35 31Z" fill={t.textSecondary} stroke={t.textDark} strokeWidth="2" />
  </>;
  if (world === 3) return <>
    <Path d="M13 25 6 13 30 5 35 13Z" fill={space[0]} stroke={space[1]} strokeWidth="2" />
    <Circle cx="14" cy="26" r="9" stroke={t.cocoa} fill={t.biscuit} strokeWidth="2" /><Circle cx="14" cy="26" r="3" fill={t.cocoa} />
    <Circle cx="29" cy="30" r="5" fill={space[0]} />
  </>;
  return world === 1 ? <>
    <Rect x="8" y="5" width="24" height="31" rx="10" fill={t.parchment} stroke={t.cocoa} strokeWidth="2" />
    <Path d="M11 10 31 15M10 22 31 25M11 31 30 27" stroke={t.biscuit} strokeWidth="3" />
    <Path d="M13 18H27" stroke={t.cocoa} strokeWidth="7" />
    <Circle cx="16" cy="18" r="1.6" fill={t.honey} /><Circle cx="24" cy="18" r="1.6" fill={t.honey} />
  </> : <>
    <Path d="M12 24Q4 36 3 27M17 24Q16 38 12 33M24 25Q25 37 29 32M28 24Q35 36 37 27" stroke={candy[3]} strokeWidth="4" fill="none" />
    <Circle cx="20" cy="17" r="12" fill={candy[4]} stroke={candy[2]} strokeWidth="2" />
    <Path d="M16 16V19M24 16V19" stroke={t.cocoa} strokeWidth="3" />
  </>;
}

export function Emblem({ world, size, kind = 'land', turn = 0 }: { world: number; size: number; kind?: Piece; turn?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 40 40">
    <G strokeLinecap="round" strokeLinejoin="round" transform={`rotate(${turn} 20 20)`}><Art world={world} kind={kind} /></G>
  </Svg>;
}

function ReefFish({ gold }: { gold: boolean }) {
  const scale = gold ? t.accentOrange : t.accentRose;
  return <G>
    <Path d="M25 14Q46 -4 39 15Q45 33 25 19Z" fill={scale} />
    <Path d="M10 9Q14 -4 23 6L27 14" fill={t.brightGold} />
    <Ellipse cx="16" cy="16" rx="15" ry="10" fill={scale} />
    <Path d="M16 7Q22 15 16 25M23 9Q29 15 23 23" stroke={t.parchment} strokeWidth="3" fill="none" />
    <Circle cx="8" cy="14" r="3" fill={t.surface} />
    <Circle cx="7" cy="14" r="1.8" fill={t.lagoonEdge} />
  </G>;
}

// Рельеф растягивается до краёв окна. Персонажи и декор сохраняют пропорции
// при повороте. Сцену не перерисовываем вслед за каждым шагом котёнка.
export const Sky = React.memo(function Sky({ world }: { world: number }) {
  const [, light, dark, tone] = PALETTES[world]!;
  const { width, height } = useWindowDimensions();
  const w = Math.round(640 * width / Math.max(1, height));
  const sea = world === 0;
  const sky = React.useRef<View>(null);
  const reduce = useReduceMotion();
  React.useEffect(() => {
    if (reduce || lightDecorNeeded() || Platform.OS !== 'web') return;
    const background = sky.current as unknown as HTMLElement;
    const animation = background?.animate?.([
      { opacity: .14, transform: 'scale(1.05)' },
      { opacity: 1, transform: 'scale(1)' },
    ], { duration: 450, easing: 'ease-out' });
    return () => animation?.cancel();
  }, [world, reduce]);
  return <View ref={sky} style={StyleSheet.absoluteFill} pointerEvents="none">
    <Svg width="100%" height="100%" viewBox={'0 0 ' + w + ' 640'} preserveAspectRatio="none">
      {sea ? <G fill={t.surface}>
        <Path d={`M${w * .25} 0l-290 490 170 -25L${w * .30} 0Z`} opacity={0.14} />
        <Path d={`M${w * .32} 0l-95 370 44 -18L${w * .35} 0Z`} opacity={0.13} />
        <Path d={`M${w * .7} 0l-170 455 216 -25L${w * .76} 0Z`} opacity={0.13} />
      </G> : <G>
        <Circle cx={w * .81} cy="115" r="67" fill={t.surface} opacity={0.24} />
        <Circle cx={w * .81} cy="115" r="49" fill={t.brightGold} />
        <Circle cx={w * .81 - 15} cy="101" r="16" fill={t.parchment} opacity={0.36} />
      </G>}
      <G transform={`scale(${w / 360} 1)`}>
        <Path d="M0 450Q75 265 165 422Q264 315 360 419V640H0Z" fill={light} opacity={0.85} />
        <Path d="M0 485Q124 407 180 476Q269 533 360 415V640H0Z" fill={tone} opacity={0.66} />
        <Path d="M0 515Q135 595 360 493V640H0Z" fill={dark} opacity={0.44} />
      </G>
      {Array.from({ length: Math.max(7, Math.floor(w / 75)) }, (_, n) =>
        <G key={n} transform={`translate(${(n * 137 + 25) % w} ${60 + (n * 139) % 372})`} opacity={0.62}>
          {sea ? <>
            <Circle cx="12" cy="14" r={n % 2 ? 7 : 12} fill={t.iceBlue} stroke={t.surface} strokeWidth="1.5" />
            <Circle cx="9" cy="11" r="2" fill={t.surface} />
            <Circle cx="26" cy="28" r="3" fill={t.surface} />
          </> : <Cloud />}
        </G>)}
      {sea && <G opacity={0.88}>
        <G transform="translate(37 223) scale(1.25)"><ReefFish gold /></G>
        <G transform="translate(94 196) scale(.8)"><ReefFish gold={false} /></G>
        <G transform={`translate(${w - 59} 337) scale(-1.3 1.3)`}><ReefFish gold /></G>
        <G transform={`translate(${w - 109} 380) scale(-.84 .84)`}><ReefFish gold={false} /></G>
      </G>}
      {Array.from({ length: 6 }, (_, i) => {
        const size = [3.8, 1.85, 1.25, 1.1, 2.4, 3.6][i]!;
        const x = [0.035, .165, .31, .69, .855, .975][i]! * w;
        const y = [610, 540, 594, 560, 574, 625][i]!;
        return <G key={i} transform={`translate(${x - size * 20} ${y - size * 35}) scale(${size})`}
          strokeLinecap="round" strokeLinejoin="round">
          <Ellipse cx="20" cy="36" rx="24" ry="4" fill={dark} opacity={0.32} />
          <Art kind={i % 2 ? 'land' : 'rock'} world={world} />
          <Ellipse cx="4" cy="37" rx="4" ry="2" fill={light} />
        </G>;
      })}
    </Svg>
  </View>;
});
