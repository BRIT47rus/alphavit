import { useReduceMotion, lightDecorNeeded } from '../../utils/motion';
import { WeatherSky } from './RoundWeather';
import type { Weather } from '../../utils/roundWeather';
import React, { memo, useEffect, useRef } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, RadialGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Landscape } from '../../data/gameArt';
import { APP_THEME as t } from '../../utils/theme';

/** Декор на композиторе браузера. Без поддержки Web Animations остаётся
 * неподвижный рисунок. Физика и жесты не зависят от кадров этого слоя. */
function useBreeze(still: boolean, from: string, to: string, duration: number) {
  const ref = useRef<View>(null);
  useEffect(() => {
    if (still || Platform.OS !== 'web') return;
    const node = ref.current as unknown as HTMLElement;
    const animation = node?.animate?.([{ transform: from }, { transform: to }],
      { duration, easing: 'ease-in-out', direction: 'alternate', iterations: Infinity });
    return () => animation?.cancel();
  }, [still, from, to, duration]);
  return ref;
}

function Scenery({ scene, still, night, weather }: { weather?: Weather; scene: Landscape; still: boolean; night: boolean }) {
  const { width, height } = useWindowDimensions();
  const sky = useBreeze(still, 'translateX(-4%)', 'translateX(4%)', 15600);
  const wave = useBreeze(still, 'translateX(-3%)', 'translateX(3%)', 4300);
  const reeds = useBreeze(still, 'skewX(3deg)', 'skewX(-4deg)', 2600);
  const shimmer = useBreeze(still, 'translate(0, 6px)', 'translate(-11px, -7px)', 2260);
  const butterfly = useBreeze(still, 'translate(2px, 0) rotate(6deg)', 'translate(34px,-32px) rotate(-13deg)', 3600);
  const veil = useBreeze(still, 'translateX(-1%)', 'translateX(6%)', 8800);
  const rain = useRef<View>(null);
  const rainy = weather ? weather === 'rain' : scene === 'forest' && !night;
  const moonX = Math.min(width * 0.145, 147);
  const moonY = Math.max(70, height * 0.178);
  useEffect(() => {
    if (!rainy || still || Platform.OS !== 'web') return;
    const drops = (rain.current as unknown as HTMLElement)?.animate?.([
      { transform: 'translate(0,-95px)', opacity: 0 },
      { opacity: 0.48, offset: 0.25 }, { opacity: 0.3, offset: 0.84 },
      { transform: 'translate(-42px,110px)', opacity: 0 },
    ], { duration: 2150, iterations: Infinity });
    return () => drops?.cancel();
  }, [rainy, still]);
  const sceneRef = useRef<View>(null);
  const reduce = useReduceMotion();
  const pond = scene === 'forest' || scene === 'meadow' || scene === 'castle';
  const [paper, , , edge, , light] = t.boardMaterials[scene];
  const depth = Math.max(70, Math.min(140, height * 0.19));
  const parts = Math.min(12, Math.max(3, Math.ceil(width / 194)));
  useEffect(() => {
    if (reduce || lightDecorNeeded() || Platform.OS !== 'web') return;
    const node = sceneRef.current as unknown as HTMLElement;
    const intro = node?.animate?.([{ opacity: .86 }, { opacity: 0 }],
      { duration: 430, easing: 'cubic-bezier(.23,1,.32,1)' });
    return () => intro?.cancel();
  }, [scene, reduce, night]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      {night && <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="moonVeil" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={t.moonEdge} stopOpacity={0.96}/>
            <Stop offset=".54" stopColor={t.moonSky} stopOpacity={0.22}/>
            <Stop offset="1" stopColor={t.moonWater} stopOpacity={0.35}/>
          </LinearGradient>
          <RadialGradient id="lunarHalo">
            <Stop offset="0" stopColor={t.moonGlow} stopOpacity={0.63} />
            <Stop offset="1" stopColor={t.moonMist} stopOpacity={0}/>
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#moonVeil)" />
        {Array.from({ length: Math.min(42, Math.round(width / 19)) }, (_, i) =>
          <Path key={i} d="M0 -7L1 -1L6 0L1 1L0 7L-1 1L-6 0L-1 -1Z"
            transform={`translate(${(i * 197 + 24) % width} ${49 + (i * 41) % Math.max(60,height * .34)}) scale(${0.42 + i % 4 * .2})`}
            fill={i % 3 ? t.moonMist : t.brightGold} />)}
        <G transform={`translate(${moonX} ${moonY}) scale(${width < 560 ? .8 : 1.18})`}>
          <Circle r={79} fill="url(#lunarHalo)" />
          <Path d="M0 -30A31 31 0 1 0 29 11Q-12 21 0 -30" fill={t.moonGlow} />
          <Path d="M0 -30A28 28 0 1 0 29 11Q-12 21 0 -30" fill={t.parchment} />
          <Circle cx="-16" cy="5" r="3" fill={t.moonGlow} />
          <Circle cx="-12" cy="13" r="2" fill={t.moonGlow} />
        </G>
      </Svg>}
      {weather && <WeatherSky width={width} height={height} weather={weather} still={still}/>}
      <View ref={sky} style={[styles.sky, night && { opacity: .14 }]}>
        <Svg width="100%" height="100%" viewBox="0 0 960 180" preserveAspectRatio="xMidYMin slice">
          {scene === 'space' ? [69,243,601,832,907].map((x,i) =>
            <Path key={x} transform={`translate(${x} ${90 + Math.sin(x)*60}) scale(${0.5 + i * 0.08})`}
              d="M0-12 2-2 12 0 2 2 0 12 -2 2 -12 0 -2-2Z" fill={t.surface} />) :
            [0,321,710].map((x,i) => <G key={x} transform={`translate(${x} ${i === 1 ? 49 : 94}) scale(${i === 0 ? 1 : 0.76})`}>
              <Path d="M8 32Q-6 2 32 7Q48-43 92-17Q125-61 152 0Q207-2 201 28Q131 41 8 32" fill={t.surface} opacity={0.62} />
              <Path d="M18 45Q108 39 150 45H18" fill={t.surface} opacity={0.75} />
            </G>)}
        </Svg>
      </View>
      {pond && <View style={[styles.pond, { height: depth }]}>
        <Svg width="100%" height="100%" viewBox="0 0 900 128" preserveAspectRatio="none">
          <Defs><LinearGradient id="stream" x1={0} x2={0} y1={0} y2={1}>
            <Stop offset="0" stopColor={night ? t.moonWater : t.accentSeaGreen}/><Stop offset="1" stopColor={night ? t.moonEdge : t.lagoon} />
          </LinearGradient></Defs>
          <Path d="M0 37Q100 17 200 44T514 35T900 33V128H0Z" fill={t.grass} opacity={0.67} />
          <Path d="M0 43Q100 23 200 50T514 41T900 39V128H0Z" fill="url(#stream)" stroke={t.softMint} strokeWidth="2" />
        </Svg>
        <View ref={wave} style={styles.water}>
          <Svg width="100%" height="100%" viewBox="0 0 1000 80" preserveAspectRatio="none">
            {Array.from({ length: 10 }, (_,i) => <Path key={i} d="M0 15q12 2 30 0M38 15h7M13 21h9M-14 40h36M29 40h11M55 60h26"
              transform={`translate(${i * 103} ${(i % 3) * 5})`} stroke={t.softMint} strokeWidth="2.8" opacity={0.65} fill="none" strokeLinecap="round" />)}
          </Svg>
        </View>
        {night && <View ref={shimmer} style={{ position: 'absolute', top: '39%', left: moonX - 56 }}>
          <Svg width={112} height={80}>
            {[36, 22, 43, 26, 19, 9].map((r, i) => <Ellipse key={i} cx={56 + Math.sin(i * 5) * 7}
              cy={i * 11 + 8} rx={r} ry={2.2} fill={t.moonGlow} opacity={0.65 - i * .09} />)}
          </Svg>
        </View>}
        <View ref={reeds} style={[styles.reeds, night && { opacity: 0.56 }]}>
          <Svg width="100%" height={64}>
            {Array.from({ length: parts }, (_,i) => <G key={i} transform={`translate(${(i + 0.5) * width / parts} 64)`}>
              <Path d="M-55 0Q-48-20-20-16L-41-36Q-25-35-12-24L-16-54Q0-45 0-19Q19-51 26-44L17-21Q51-28 62 0" fill={t.grass}/>
              <Path d="M-39 0Q-26-16-8-6L-23-31 1-15Q3-29 12-29L9-8Q26-21 45 0" fill={t.accentGreen}/>
              <Circle cx={30} cy={-21} r="5" fill={t.parchment}/><Circle cx={30} cy={-21} r="2" fill={t.honey}/>
            </G>)}
          </Svg>
        </View>
      </View>}
      {(rainy || night || weather === 'mist') && <View ref={veil} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Svg width={width} height={height}>
          {[.38, .68, .87].map((y,i) => <Ellipse key={i} cx={i % 2 ? .82 * width : 0} cy={height * y}
            rx={width * .49} ry={14+i*6} fill={t.moonMist} opacity={weather === 'mist' ? .35 : .095} />)}
        </Svg>
      </View>}
      {rainy && !still && <View ref={rain} style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          {Array.from({ length: 28 }, (_,i) => <Path key={i} d="M2 -9L-1 6" stroke={t.surface} strokeWidth={1.6}
            strokeLinecap="round" transform={`translate(${(i*101+41)%width} ${(i*121+29)%height})`}/>)}
        </Svg>
      </View>}
      {pond && <View ref={butterfly} style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          {[0,1,2,3,4,5].map(i => <G key={i} transform={`translate(${i % 2 ? width - 63 - i*12 : 37 + i*14} ${height * (.32 + .092*i)})`}>
            {night ? <>
              <Circle r={11} fill={t.honey} opacity={.14} />
              <Circle r={5} fill={t.honey} opacity={.35} />
              <Circle r={2.6} fill={t.parchment} />
            </> : i < 3 && !rainy && <>
              <Path d="M0 0C-14 -20 -21 -3 -9 0C-16 12 -3 13 0 0C7 15 16 6 9 0C20 -8 12 -19 0 0" fill={i === 0 ? t.honey : t.accentRose}
                stroke={t.parchment} strokeWidth={1.4} />
              <Ellipse rx={1.7} ry={6} fill={t.cocoa} />
            </>}
          </G>)}
        </Svg>
      </View>}
      <View ref={sceneRef} style={[StyleSheet.absoluteFill, styles.fade]}>
        <Svg width="100%" height="100%"><Rect width="100%" height="100%" fill={night ? t.lagoonEdge : paper}/>
          <Circle cx="50%" cy="50%" r="35%" fill={edge} opacity={0.15} />
          <Circle cx="50%" cy="50%" r="23%" fill={light} opacity={0.27} />
        </Svg>
      </View>
    </View>
  );
}
export default memo(Scenery);

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  sky: { position: 'absolute', top: 10, left: '-6%', right: '-6%', height: '32%' },
  pond: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  water: { position: 'absolute', bottom: 0, height: '60%', left: '-7%', right: '-7%' },
  reeds: { position: 'absolute', bottom: -7, left: 0, right: 0 },
  fade: { opacity: 0 },
});
