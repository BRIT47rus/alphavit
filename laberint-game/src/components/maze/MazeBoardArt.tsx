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
      <Path d={pattern.floor} fill={orbit ? face : t.surface} opacity={orbit ? .066 : hedge ? .14 : .22} />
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
        {!light && rail(shade, .402, .084, .161, night ? .22 : .39)}
        {!light && rail(orbit ? shade : edge, .316, .076, .152, orbit ? .65 : .11)}
        {rail(orbit ? shade : edge, .26, .053, .121, orbit ? .9 : .23)}
        {rail(edge, .226, .03, .088)}
        {rail(base, .22, .014, .029)}
      </G>
      {!!pattern.facets && <Path d={pattern.facets} fill={face} opacity={.34} />}
      {!!pattern.foliage && <Path d={pattern.foliage} fill={base} transform="translate(.014 .026)" />}
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        {rail(shine, .19, -.022, -.059)}
        {rail(`url(#${id})`, .178, -.006, -.046)}
      </G>
      <G transform="translate(-.006 -.046)">
        {!!pattern.foliage && <>
          <Path d={pattern.foliage} fill={`url(#${id})`} stroke={face} strokeWidth={.012} />
          {!light && <Path d={pattern.foliage} fill={face} opacity={.54} transform="translate(-.017 -.022)" />}
        </>}
        {!!pattern.bevel && <Path d={pattern.bevel} stroke={shine} strokeWidth={.026} strokeLinecap="round" opacity={.8} />}
        {!!pattern.rim && <Path d={pattern.rim} fill={landscape === 'castle' ? edge : shine}
          opacity={hedge ? .68 : orbit ? .94 : .8} />}
        {!!pattern.posts && <>
          {!light && <Path d={pattern.posts} fill={edge} transform="translate(.029 .093)" />}
          <Path d={pattern.posts} fill={base} transform="translate(.011 .038)" />
          <Path d={pattern.posts} fill={face} stroke={shine} strokeWidth={.014} />
        </>}
        {!!pattern.inlay && <Path d={pattern.inlay} fill={jewel} opacity={.94} />}
      </G>
    </>
  );
}

export default memo(MazeBoardArt);
