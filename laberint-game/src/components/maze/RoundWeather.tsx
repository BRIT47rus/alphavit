import React, { memo, useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Cell } from '../../utils/mazeEngine';
import { splashAge, WATER_LINE, type PawHistory } from '../../utils/footprints';
import type { Weather } from '../../utils/roundWeather';
import { APP_THEME as t } from '../../utils/theme';

export const WeatherSky = memo(function WeatherSky({ width, height, weather, still }: {
  width: number; height: number; weather: Weather; still: boolean;
}) {
  const layer = useRef<View>(null);
  useEffect(() => {
    if (still || Platform.OS !== 'web') return;
    const node = layer.current as unknown as HTMLElement;
    const animation = weather === 'stars'
      ? node?.animate?.([
        { opacity: 0, transform: 'translate(0,0)' },
        { opacity: 1, offset: .06 }, { opacity: 0, offset: .21, transform: 'translate(-25vw,25vh)' },
        { opacity: 0, transform: 'translate(-25vw,25vh)' },
      ], { duration: 8400, iterations: Infinity })
      : node?.animate?.([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 950, easing: 'ease-out' });
    return () => animation?.cancel();
  }, [weather, still]);
  if (weather !== 'stars' && weather !== 'rainbow' && weather !== 'mist') return null;
  // Над серединой экрана лежит непрозрачная доска. Оставляем дугу
  // в просвете над пейзажем или сбоку от кнопок на телефоне.
  const margin = (width - Math.min(700, height * .8)) / 2;
  const wide = margin >= 95;
  const arc = wide ? Math.min(300, margin * .74) : Math.min(width * .24, 108);
  const cx = width - (wide ? margin / 2 : arc * .64);
  const cy = wide ? Math.max(32, height * .055) + arc * .48 : height * .83 - 15;
  return (
    <View ref={layer} style={{ position: 'absolute', top: height * .075, left: 0 }}>
      <Svg width={width} height={height * .85}>
        {weather === 'rainbow' && (
          <G transform={`translate(${cx} ${cy}) scale(${arc / 460})`}>
            {[t.accentRose, t.accentTangerine, t.accentYellow, t.accentGreen, t.accentCyan, t.accentIndigo].map((c, i) => {
              const r = 220 - 12 * i;
              return <Path key={c} d={`M-${r} 0 A${r} ${r} 0 0 1 ${r} 0`} fill="none" stroke={c}
                strokeWidth={12.5} opacity={.88} />;
            })}
            {[-1, 1].map(side => <G key={side} transform={`translate(${side * 190} 0)`} fill={t.frosted}>
              <Path d="M-45 12C-68 5 -56 -28 -32 -23C-24 -64 23 -56 28 -24C64 -32 70 13 40 13Z"/>
              <Ellipse rx={48} ry={4} cy={18} opacity={.42}/>
            </G>)}
          </G>
        )}
        {weather === 'mist' && <>
          <Defs><LinearGradient id="valleyMist" x1="0%" x2="0%" y1="0%" y2="100%">
            <Stop offset="0" stopColor={t.surface} stopOpacity={0}/>
            <Stop offset=".65" stopColor={t.shell} stopOpacity={.54}/>
            <Stop offset="1" stopColor={t.surface} stopOpacity={0}/>
          </LinearGradient></Defs>
          <Path d={`M0 0H${width}V${height * .8}H0Z`} fill="url(#valleyMist)"/>
        </>}
        {weather === 'stars' && [0.27, .91].map((x, i) =>
          <G key={x} transform={`translate(${width*x} ${height*(.18+i*.06)}) scale(${1-i*.25})`}>
            <Path d="M-1 -3L62 -60L3 1Z" fill={t.surface} opacity={.72}/>
            <Circle r={9} fill={t.honey} opacity={.3}/>
            <Path d="M-9 0L-2 -2L0 -10L2 -2L9 0L2 2L0 10L-2 2Z" fill={t.parchment}/>
          </G>
        )}
      </Svg>
    </View>
  );
});

const pool = 'M-.37 0Q-.34-.17-.11-.13C.04-.23.21-.19.26-.11Q.44-.06.34.08Q.23.2.03.16Q-.14.22-.21.14Q-.4.14-.37 0Z';

/** Земля и отражение не меняются, когда по поверхности расходится волна. */
const Water = memo(function Water({ light, paint }: { light: boolean; paint: string }) {
  return <>
    {!light && <Path d={pool} transform="translate(.008 .035)" fill={t.surface} opacity={.95} />}
    <Path d={pool} fill={light ? t.accentCyan : paint} stroke={t.moonWater} strokeWidth={.018} opacity={.8} />
    <Path d="M-.3-.02Q-.26-.09-.15-.075M.05-.11H.14M.09.09Q.2.12.26.06"
      fill="none" stroke={t.surface} strokeWidth={.033} strokeLinecap="round"/>
  </>;
});

export const Puddles = memo(function Puddles({ spots, trail, light = false }: {
  spots: readonly Cell[]; trail: PawHistory; light?: boolean;
}) {
  const { points, now } = useSyncExternalStore(trail.subscribe, trail.snapshot, trail.snapshot);
  const id = 'pool' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return <>
    {!light && <Defs>
      <LinearGradient id={id} x1="20%" y1="0%" x2="65%" y2="100%">
        <Stop offset="0" stopColor={t.moonWater} />
        <Stop offset=".47" stopColor={t.accentCyan} />
        <Stop offset="1" stopColor={t.moonPool} />
      </LinearGradient>
    </Defs>}
    {spots.map((spot) => {
      const age = light ? null : splashAge(points, spot, now);
      return <G key={spot.x + ',' + spot.y} transform={`translate(${spot.x + .5} ${spot.y + WATER_LINE})`}>
        <Water light={light} paint={`url(#${id})`} />
        {age !== null && <Ellipse rx={.14 + age * .054} ry={.067 + age * .024}
          stroke={t.surface} opacity={.98 - age * .19} fill="none" strokeWidth={.034} />}
        {age === 0 && <Path fill={t.accentCyan} stroke={t.surface} strokeWidth={.012}
          d="M-.24-.16Q-.35-.2-.3-.25Q-.24-.26-.24-.16Z M.23-.17Q.24-.3.3-.26Q.35-.21.23-.17Z M.29.16a.03.03 0 1 1 .001 0" />}
      </G>;
    })}
  </>;
});
