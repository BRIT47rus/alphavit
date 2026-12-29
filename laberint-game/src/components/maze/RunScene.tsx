import React, { memo, useId, useMemo } from 'react';
import { Animated, Image, StyleSheet } from 'react-native';
import { LANDSCAPES, type Landscape } from '../../data/gameArt';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { APP_THEME as T, RUN_SCENE as C } from '../../utils/theme';
import { parallaxShift, type RunLevel } from '../../utils/wordMazeEngine';

/** Неподвижная геометрия рисуется один раз в сотых долях клетки.
 * К камере привязаны только два сдвига, без перерисовки SVG на каждом шаге. */
export default memo(function RunScene({ level, cell, camera, reduceMotion, viewW }: {
  viewW: number;
  level: RunLevel;
  cell: number;
  camera: Animated.Value;
  reduceMotion: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const width = level.width * 100;
  const ground = level.groundY * 100;
  const size = { width: level.width * cell, height: level.height * cell, viewBox: `0 0 ${width} ${level.height * 100}` };
  const scene = level.world.scene;
  const [, , edge, grassEdge, grass, glint] = T.boardMaterials[scene];
  const outdoor = scene === 'forest' || scene === 'meadow';
  const depth = reduceMotion ? 0 : 0.19;
  const skyWidth = Math.ceil(viewW + (level.width * cell - viewW) * depth);
  const sky = useMemo(() => Animated.multiply(camera, -parallaxShift(1, depth)), [camera, depth]);
  const hills = useMemo(() => Animated.multiply(camera, -parallaxShift(1, reduceMotion ? 0 : 0.56)), [camera, reduceMotion]);
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { width: skyWidth, transform: [{ translateX: sky }] }]}>
        <Image source={LANDSCAPES[scene]} resizeMode="cover" accessible={false}
          style={{ width: skyWidth, height: level.height * cell }} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateX: hills }] }]}>
        <Svg {...size}>
          {Array.from({ length: Math.ceil(width / 430) + 1 }, (_, i) => (
            <G key={i} transform={`translate(${i * 430} ${ground}) scale(${i % 2 ? 0.65 : 0.87})`}>
              <Scenery scene={scene} />
            </G>
          ))}
          <Rect width={width} height={ground} fill={scene === 'space' ? T.boardMaterials.space[1] : T.mazePaper} opacity={0.19} />
        </Svg>
      </Animated.View>
      <Svg {...size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id + 'Wood'} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={outdoor ? C.woodFace : grassEdge} />
            <Stop offset="1" stopColor={outdoor ? C.wood : edge} />
          </LinearGradient>
        </Defs>
        <G transform={`translate(0 ${ground})`}>
          <Rect width={width} height={100} fill={`url(#${id}Wood)`} />
          {Array.from({ length: Math.ceil(width / 160) }, (_, i) => (
            <G key={i} transform={`translate(${i * 160} 0)`}>
              <Path d="M0 10 H160 V37 Q144 62 113 43 Q88 74 53 47 Q16 65 0 37Z" fill={grassEdge} />
              <Path d="M0 0 H160 V28 Q144 53 113 34 Q88 65 53 38 Q16 56 0 28Z" fill={grass} />
              <Path d="M25 67 h22 M110 82 h30" stroke={glint} strokeWidth={8} opacity={0.4} strokeLinecap="round" />
            </G>
          ))}
          <Rect width={width} height={8} fill={glint} />
          {level.pads.map((pad) => (
            <G key={pad.x} transform={`translate(${pad.x * 100} 0)`}>
              {pad.kind === 'spring' ? (
                <>
                  <Path d="M23 27 H122 L23 6 H122 L23 -14 H122" stroke={T.lagoonEdge} strokeWidth={8} fill="none" strokeLinejoin="round" />
                  <Rect y={-21} width={145} height={16} rx={8} fill={T.accentRed} stroke={T.cocoa} strokeWidth={4} />
                  <Path d="M47 -15 L72 -30 L97 -15" stroke={glint} strokeWidth={7} fill="none" />
                </>
              ) : pad.kind === 'ice' ? (
                <>
                  <Rect y={-4} width={265} height={42} rx={10} fill={T.accentCyan} stroke={glint} strokeWidth={5} />
                  <Path d="M34 30 l24 -26 M60 30 l24 -26 M177 30 l24 -26 M200 30 l24 -26" stroke={glint} strokeWidth={8} />
                </>
              ) : (
                <>
                  <Path d="M0 0 Q125 -19 265 0 V15 Q227 25 217 50 Q207 76 189 42 C146 12 85 66 64 34 Q36 17 0 22Z" fill={T.toffee} />
                  <Path d="M4 3 Q126 -16 260 3 V12 Q174 14 153 23 Q121 41 83 21 Q56 12 4 15Z" fill={T.accentOrange} />
                  <Path d="M24 4 Q80 -2 125 0 M156 1 H191" stroke={T.surfaceLight} strokeLinecap="round" strokeWidth={6} />
                </>
              )}
            </G>
          ))}
        </G>
        {level.platforms.filter((p) => p.kind !== 'ground').map((p) => (
          <G key={p.x} transform={`translate(${p.x * 100} ${p.y * 100})`}>
            <Rect width={p.w * 100} height={p.h * 100} rx={8} fill={outdoor ? C.darkWood : edge} />
            <Rect y={2} x={2} width={p.w * 100 - 4} height={p.h * 100 - 9} rx={6} fill={`url(#${id}Wood)`} />
            <Rect x={2} width={p.w * 100 - 4} height={8} rx={4} fill={outdoor ? C.woodLight : glint} />
            {p.kind === 'block' && scene === 'castle' && (
              <Path d="M1 43 H109 M1 66 H109 M55 44 V66 M28 66 V91 M83 66 V91" stroke={grass} strokeWidth={5} opacity={0.72} />
            )}
            {[13, p.w * 100 - 13].map((cx) => <Circle key={cx} cx={cx} cy={p.h * 46 + 2} r={4} fill={C.darkWood} />)}
            {p.kind === 'block' && <Path d="M38 28 L55 15 L72 28" stroke={T.surfaceLight} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
          </G>
        ))}
      </Svg>
    </>
  );
});

function Scenery({ scene }: { scene: Landscape }) {
  const [, , edge, shade, main, light, accent] = T.boardMaterials[scene];
  if (scene === 'space') return (
    <G transform="translate(0 -425) rotate(-23)">
      <Circle r={43} fill={shade} />
      <Circle cx={-7} cy={-7} r={36} fill={main} />
      <Ellipse rx={76} ry={13} stroke={light} strokeWidth={6} fill="none" />
      <Circle cx={-15} cy={-19} r={8} fill={light} />
      <Circle cx={180} cy={48} r={7} fill={accent} />
    </G>
  );
  if (scene === 'candy') return (
    <G>
      <Rect x={-10} y={-180} width={20} height={180} fill={light} />
      <Circle cy={-180} r={69} fill={main} stroke={shade} strokeWidth={7} />
      <Path d="M0 -180 a13 13 0 1 1 13 13 a26 26 0 1 1 -26 -26 a39 39 0 1 1 39 39 a52 52 0 1 1 -52 -52" stroke={light} strokeWidth={11} fill="none" />
    </G>
  );
  if (scene === 'castle') return (
    <G>
      <Path d="M-39 0 V-168 H39 V0" fill={main} />
      <Path d="M-59 -168 L0 -276 L59 -168Z" fill={shade} />
      <Path d="M0 -270 v-51 l52 15 -52 15" fill={accent} />
      <Rect x={-12} y={-139} rx={12} width={24} height={54} fill={edge} />
    </G>
  );
  if (scene === 'meadow') return (
    <G>
      <Ellipse cy={-6} rx={160} ry={77} fill={shade} />
      <Ellipse cx={-60} cy={-15} rx={80} ry={85} fill={main} />
      <Circle cx={-73} cy={-76} r={18} fill={light} />
      <Circle cx={-73} cy={-76} r={8} fill={T.honey} />
    </G>
  );
  return (
    <G>
      <Rect x={-14} y={-65} width={28} height={65} fill={edge} />
      <Path d="M-122 -28 L0 -214 L122 -28Z" fill={shade} />
      <Path d="M-92 -116 L0 -272 L92 -116Z" fill={main} />
      <Path d="M-61 -195 L0 -290 L61 -195Z" fill={light} />
    </G>
  );
}

export const RunCoinView = memo(function RunCoinView({ cell }: { cell: number }) {
  return (
    <Svg width={cell * 0.54} height={cell * 0.54} viewBox="0 0 48 48">
      <Circle cx={24} cy={25} r={22} fill={T.accentDeepOrange} />
      <Circle cx={24} cy={22} r={21} fill={T.accentYellow} stroke={T.surfaceLight} strokeWidth={2} />
      <Circle cx={24} cy={22} r={17} fill={T.accentGold} />
      <Path d="M24 7 L28 17 L39 18 L31 26 L33 36 L24 31 L15 36 L17 26 L9 18 L20 17 Z" fill={T.surfaceLight} />
    </Svg>
  );
});
