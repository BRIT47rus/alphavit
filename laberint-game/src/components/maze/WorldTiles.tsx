import React, { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import type { Tile, WorldField } from '../../utils/worldPlay';
import { Asteroid, FlyingGuide, ForestMist, Lever, Passage, River } from './WorldFinds';

/** Пиктограммы поля и карточки перед стартом, в координатах 40×40. */
export function WorldIcon({ tile, unlocked = false }: { tile: Tile; unlocked?: boolean }) {
  switch (tile) {
    case 'butterfly':
    case 'firefly':
      return <FlyingGuide night={tile === 'firefly'} />;
    case 'chocolate':
    case 'bridge':
      return <River chocolate={tile === 'chocolate'} />;
    case 'lever':
      return <Lever unlocked={unlocked} />;
    case 'passage':
      return <Passage unlocked={unlocked} />;
    case 'asteroid':
      return <Asteroid />;
    case 'grass':
      return <>
        <Ellipse cx="20" cy="31" rx="17" ry="5" fill={t.grass} opacity={0.28} />
        <Path d="M5 31 2 14Q10 19 12 23L11 7Q18 14 19 22Q22 10 29 5L26 23Q32 15 38 14L33 32Q20 38 5 31Z" fill={t.grass} />
        <Path d="M6 30 3 19 14 28 13 14 21 28 26 15 25 29 36 18 32 31Q20 36 6 30Z" fill={t.accentGreen} />
        <Path d="M8 32 5 25 16 32 17 24 22 32 30 24 29 33Z" fill={t.softMint} />
        <Circle cx="10" cy="10" r="3" fill={t.surface} /><Circle cx="10" cy="10" r="1.7" fill={t.honey} />
      </>;
    case 'hollow':
      return <>
        <Path d="M4 35Q9 30 8 11Q18 4 32 10Q30 27 37 34L27 32 22 37 11 33Z" fill={t.toffee} stroke={t.cocoa} strokeWidth="2" />
        <Ellipse cx="20" cy="11" rx="13" ry="5" fill={t.biscuit} stroke={t.cocoa} strokeWidth="2" />
        <Path d="M12 33V26A8 9 0 0 1 28 26V33Z" fill={t.cocoa} />
        <Path d="M4 4Q13 3 14 12Q4 14 4 4M25 10Q25 2 36 3Q36 11 25 10" fill={t.accentGreen} stroke={t.grass} strokeWidth="1.4" />
        <Path d="M20 20 21.6 24.5 26 26 21.6 27.5 20 32 18.4 27.5 14 26 18.4 24.5Z" fill={t.brightGold} />
      </>;
    case 'spring':
      return <>
        <Rect x="7" y="30" width="26" height="6" rx="3" fill={t.accentViolet} />
        <Path d="M12 15 28 19 12 24 28 27 13 31" fill="none" stroke={t.accentIndigo} strokeWidth="3" strokeLinejoin="round" />
        <G>

          <Path d="M4 16Q5 6 11 6H29Q35 6 36 16Q35 21 29 18Q24 22 20 18Q15 22 11 18Q4 21 4 16Z" fill={t.accentPink} stroke={t.cocoa} strokeWidth="1.7" />
          <Path d="M9 13Q10 9 14 10M16 10H19" stroke={t.surfaceLight} fill="none" strokeWidth="2.4" strokeLinecap="round" />
        </G>
      </>;
    case 'syrup':
      return <>
        <Path d="M3 23Q4 18 11 18C17 16 14 9 25 11Q32 11 31 19C45 23 32 36 21 31Q-2 37 3 23Z" fill={t.toffee} />
        <Path d="M5 22Q7 19 14 19Q20 7 28 15Q29 18 29 21Q43 27 24 29Q3 33 5 22Z" fill={t.accentOrange} />
        <Path d="M9 24Q11 22 15 22M20 17Q23 14 26 17" stroke={t.brightGold} strokeWidth="3" strokeLinecap="round" fill="none" />
      </>;
    case 'key':
      return <>
        <Path d="M20 15 5 30 10 35 14 31 17 34 21 30 18 27 26 20Z" fill={t.honey} stroke={t.cocoa} strokeWidth="2" />
        <Circle cx="26" cy="14" r="10" fill={t.honey} stroke={t.cocoa} strokeWidth="2" />
        <Circle cx="26" cy="14" r="4" fill={t.parchment} stroke={t.toffee} strokeWidth="2" />
        <Path d="M20 10 23 7M10 29 17 22" stroke={t.surface} strokeWidth="2.2" strokeLinecap="round" />
      </>;
    case 'door':
      return <>
        <Path d="M6 35V17A14 14 0 1 1 34 17V35Z" fill={t.accentViolet} stroke={t.cocoa} strokeWidth="2" />
        <Path d="M11 35V17A9 9 0 1 1 29 17V35Z" fill={unlocked ? t.cocoa : t.toffee} stroke={t.biscuit} strokeWidth="2" />
        {unlocked ? <Path d="M20 13 22 20 28 22 22 24 20 31 18 24 12 22 18 20Z" fill={t.brightGold} /> : <>
          <Circle cx="20" cy="21" r="6" fill={t.honey} />
          <Path d="M19 21 17 26H23L21 21" fill={t.cocoa} /><Circle cx="20" cy="20" r="2" fill={t.cocoa} />
        </>}
      </>;
    case 'drift':
      return <>
        <Path d="M2 28Q2 18 11 18C13 4 29 5 31 19Q39 19 38 29Q20 35 2 28" fill={t.surface} stroke={t.accentBlueDark} strokeWidth="1.5" />
        <Path d="M3 26Q15 31 23 19Q26 26 37 25L37 29Q22 35 4 29Z" fill={t.iceBlue} />
        <Path d="M9 3V13M4 8H14M31 5V11M28 8H34" stroke={t.accentCyan} strokeWidth="2" />
      </>;
    case 'orbit':
      return <>
        <Circle cx="20" cy="20" r="13" fill={t.accentIndigo} stroke={t.parchment} strokeWidth="2" />
        <Ellipse cx="20" cy="20" rx="19" ry="6" transform="rotate(-27 20 20)" fill="none" stroke={t.accentCyan} strokeWidth="3" />
      </>;
  }
}

// У каждой подвижной фишки свой небольшой слой. Анимация меняет только
// transform и opacity готовой текстуры, не заставляя рисовать все стены.
const motion: Partial<Record<Tile, [number, string[], string?]>> = {
  butterfly: [1450, ['scaleX(1)', 'translateY(-5%) scaleX(.68)', 'rotate(6deg) scaleX(1)', 'translateY(3%) scaleX(.73)', 'scaleX(1)']],
  firefly: [2600, ['translate(0,0)', 'translate(-5%,-5%)', 'translate(4%,-7%)', 'translate(0,0)']],
  bridge: [2800, ['rotate(-2deg)', 'rotate(2deg)', 'rotate(-2deg)']],
  chocolate: [3100, ['translateX(-2%)', 'translateX(2%)', 'translateX(-2%)']],
  grass: [3600, ['skewX(-3deg)', 'skewX(3deg)', 'skewX(-3deg)'], '50% 80%'],
  spring: [1800, ['scaleY(1)', 'scaleY(.9)', 'scaleY(1.05)', 'scaleY(1)'], '50% 86%'],
  asteroid: [16000, ['rotate(0deg)', 'translateX(4%) rotate(120deg)', 'translateY(-5%) rotate(240deg)', 'rotate(360deg)']],
  hollow: [3600, ['translateX(-5%)', 'translate(5%,-4%)', 'translateX(-5%)']],
};

function TileSprite({ tile, cell, still, unlocked, across }: {
  tile: Tile; cell: number; still: boolean; unlocked: boolean; across: boolean;
}) {
  const part = useRef<View>(null);
  useEffect(() => {
    const plan = motion[tile];
    if (!plan || still || Platform.OS !== 'web') return;
    const [duration, frames, transformOrigin] = plan;
    const el = part.current as unknown as HTMLElement;
    const animation = el?.animate?.(frames.map(transform => ({ transform, transformOrigin: transformOrigin ?? '50% 50%' })),
      { duration, iterations: Infinity, easing: tile === 'asteroid' ? 'linear' : 'ease-in-out' });
    return () => animation?.cancel();
  }, [still, tile]);
  const art = <Svg width={cell} height={cell} viewBox="0 0 40 40">
    <G transform={across ? 'rotate(90 20 20)' : undefined}>
      <WorldIcon tile={tile} unlocked={unlocked} />
    </G>
  </Svg>;
  return tile === 'hollow' ? <>
    {art}
    <View ref={part} style={{ position: 'absolute' }}>
      <Svg width={cell} height={cell} viewBox="0 0 40 40"><ForestMist /></Svg>
    </View>
  </> : <View ref={part}>{art}</View>;
}

function WorldTiles({ field, taken, cell, reduceMotion = false }: {
  field: WorldField; taken: ReadonlySet<string>; cell: number; reduceMotion?: boolean;
}) {
  return <>{Array.from(field.tiles, ([key, tile]) => {
    if (tile === 'orbit' || (taken.has(key) && tile !== 'lever')) return null;
    const [x, y] = key.split(',').map(Number);
    return <View key={key} pointerEvents="none" style={{ position: 'absolute', top: y! * cell, left: x! * cell, width: cell, height: cell }}>
      <TileSprite tile={tile} cell={cell} still={reduceMotion} across={field.across.has(key)}
        unlocked={taken.has(tile === 'door' ? 'key' : 'lever')} />
    </View>;
  })}</>;
}
export default React.memo(WorldTiles);
