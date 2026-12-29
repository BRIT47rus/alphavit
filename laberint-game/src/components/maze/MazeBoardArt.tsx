import React, { memo, useId, useMemo } from 'react';
import { Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Landscape } from '../../data/gameArt';
import { boardRelief, wallContour } from '../../utils/boardRelief';
import type { DecorCell, WallSegment } from '../../utils/mazeEngine';
import type { Weather } from '../../utils/roundWeather';
import { APP_THEME as t } from '../../utils/theme';

type BoardProps = {
  size: number;
  columns?: number;
  radius: number;
  landscape: Landscape;
  walls: readonly WallSegment[];
  interior: string;
  decor: readonly DecorCell[];
  night?: boolean;
  weather?: Weather;
  light?: boolean;
};

function MazeBoardArt({
  size, columns = size, radius, landscape, walls, interior, decor, night = false, weather = 'sun', light = false,
}: BoardProps) {
  const id = 'ridge' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [paper, shade, edge, base, face, glint, jewel] = t.boardMaterials[landscape];
  const pattern = useMemo(() => boardRelief(landscape, walls, size, columns, decor, light),
    [landscape, walls, size, columns, decor, light]);
  const contour = useMemo(() => wallContour(interior, columns, size, radius), [interior, columns, size, radius]);
  const orbit = landscape === 'space';
  const hedge = landscape === 'forest' || landscape === 'meadow';
  const rain = weather === 'rain';
  const sunny = !night && (weather === 'sun' || weather === 'rainbow');
  const shine = night ? t.moonPool : rain ? t.shell : glint;
  const daylight = sunny ? t.parchment : weather === 'mist' ? t.surface : t.shell;
  // Один широкий световой градиент на всё поле. Ночью он виден строго
  // внутри лучей уже существующей маски NightLayer.
  const floorLight = orbit ? t.accentPeriwinkle : night ? t.moonMist : daylight;
  const floorEdge = orbit ? t.nightOverlay : night ? t.moonSky : rain ? t.moonWater : shade;
  const rail = (stroke: string, width: number, x: number, y: number, opacity = 1) => (
    <Path d={contour} transform={`translate(${x} ${y})`} stroke={stroke} strokeWidth={width} opacity={opacity} />
  );

  return (
    <>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={columns} y2={size}>
          <Stop offset="0" stopColor={face} />
          <Stop offset=".39" stopColor={base} />
          <Stop offset=".7" stopColor={face} />
          <Stop offset="1" stopColor={base} />
        </LinearGradient>
        {!light && <RadialGradient id={id + 'Sky'} cx="32%" cy="26%" r="86%">
          <Stop offset="0" stopColor={floorLight} stopOpacity={orbit ? .31 : .48} />
          <Stop offset=".54" stopColor={floorLight} stopOpacity={night ? .18 : .025} />
          <Stop offset="1" stopColor={floorEdge} stopOpacity={rain || night ? .19 : .37} />
        </RadialGradient>}
      </Defs>

      <Rect width={columns} height={size} rx={radius} fill={paper} />
      <Path d={pattern.floor} fill={orbit ? face : t.surface} opacity={orbit ? .066 : .24} />
      {!light && <Rect width={columns} height={size} rx={radius} fill={`url(#${id}Sky)`} />}
      {sunny && !light && (
        <Path transform={`scale(${columns} ${size})`} fill={t.surface} opacity={.13}
          d="M.03 0H.27L.83 1H.53Z M.35 0H.4L.99 1H.91Z" />
      )}
      {!!pattern.flecks && <Path d={pattern.flecks} fill={orbit ? glint : face} opacity={orbit ? .59 : .32} />}
      {!!pattern.stamps && <Path d={pattern.stamps} fill={orbit ? jewel : base} opacity={orbit ? .53 : .22} />}

      {/* Свет слева сверху. Каждый слой повторяет реальный контур стен,
          смещение в долях клетки одинаково на телефоне и на компьютере. */}
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        {!light && rail(shade, .35, .074, .146, night ? .33 : .53)}
        {rail(orbit ? shade : edge, .257, .056, .114, orbit ? .9 : .19)}
        {rail(edge, .222, .032, .069)}
        {rail(base, .217, .011, .018)}
      </G>
      {!!pattern.facets && <Path d={pattern.facets} fill={face} opacity={.34} />}
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        {rail(shine, .19, -.022, -.059)}
        {rail(`url(#${id})`, .178, -.006, -.046)}
      </G>
      <G transform="translate(-.006 -.046)">
        {!!pattern.rim && <Path d={pattern.rim} fill={landscape === 'castle' ? edge : shine}
          opacity={hedge ? .68 : orbit ? .94 : .8} />}
        {!!pattern.posts && <>
          {!light && <Path d={pattern.posts} fill={edge} transform="translate(.026 .056)" />}
          <Path d={pattern.posts} fill={face} stroke={base} strokeWidth={.021} />
        </>}
        {!!pattern.inlay && <Path d={pattern.inlay} fill={jewel} opacity={.94} />}
      </G>
    </>
  );
}

export default memo(MazeBoardArt);
