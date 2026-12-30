import React, { memo, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { APP_THEME, FIGURE_COLORS as c } from '../../utils/theme';
import type { CatSkinId } from '../../data/catSkins';
import { useCatCoat, type KittenCoatId as CatCoatId } from '../../utils/catCoat';
import type { Landscape } from '../../data/gameArt';
import { PuppyHat, PuppyPatch, puppyFur } from './PuppyArt';
import { HeldBone, RaisedPaw, YawningMouth } from './PetGestures';
import { POSE_MS, PUPPY_MOTION, type PetCue } from './petMotion';
import CastFrames from './CastFrames';

export type CharacterKind = 'cat' | 'dog' | 'ghost';
export type CharacterState = 'idle' | 'walk' | 'run' | 'happy' | 'sad' |
  'frozen' | 'rest' | 'chase' | 'float' | 'fade' | 'jump' | 'startled' | 'sniff';

type Props = {
  kind: CharacterKind;
  /** Только спасённый щенок. У патрульных свои имена и приметы. */
  companion?: boolean;
  state?: CharacterState;
  cue?: PetCue;
  size: number;
  reduceMotion?: boolean;
  facing?: number;
  skin?: CatSkinId;
  coat?: CatCoatId;
  /** Направление взгляда до отражения спрайта, по осям от -1 до +1. */
  lookX?: number;
  lookY?: number;
  /** Испуг не останавливает шаги или прыжок. */
  scared?: boolean;
  delighted?: boolean;
  sneaking?: boolean;
  alert?: boolean;
  night?: boolean;
  landing?: boolean;
  world?: Landscape;
};

const WHITE = APP_THEME.surface;
const BOX = '0 0 100 100';
const star = 'M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z';
const coats = {
  ginger: { fur: c.cat, stripe: c.stripe },
  pearl: { fur: c.pearl, stripe: c.pearlStripe },
  smoke: { fur: c.smoke, stripe: c.smokeStripe },
  calico: { fur: c.cream, stripe: c.stripe },
  cocoa: { fur: c.cocoa, stripe: c.cocoaStripe },
  fold: { fur: [c.pearl[0], c.smoke[0], c.smoke[1]], stripe: c.smokeStripe },
  lynx: { fur: [c.cream[2], c.dog[1], c.ear[1]], stripe: c.cocoaStripe },
  mint: { fur: [APP_THEME.softMint, APP_THEME.accentEmerald, c.teal], stripe: APP_THEME.boardMaterials.forest[2] },
  lilac: { fur: [APP_THEME.boardMaterials.castle[5], APP_THEME.boardMaterials.castle[4], c.plum], stripe: c.plum },
  sunset: { fur: [c.gold[0], APP_THEME.accentRose, APP_THEME.accentTangerine], stripe: c.ribbon },
} as const;

function Forehead({ coat }: { coat: CatCoatId }) {
  if (coat === 'mint') return <Path d="M50 28 Q33 27 35 15 Q50 16 50 28 Q50 12 65 14 Q63 27 50 28"
    fill={APP_THEME.boardMaterials.forest[5]} stroke={c.teal} strokeWidth={2} />;
  if (coat === 'lilac') return <Path d={star} fill={APP_THEME.brightGold}
    stroke={c.plum} strokeWidth={1} transform="translate(50 21) scale(1.45)" />;
  if (coat === 'sunset') return <Path d="M50 16 C42 6 31 18 50 29 C69 18 58 6 50 16Z"
    fill={c.gold[1]} stroke={c.ribbon} strokeWidth={2} />;
  return null;
}

// SVG в браузере делят пространство имён. Даже у двух котят в гардеробе
// должны быть разные идентификаторы подсветки.
function usePaint() {
  const id = 'toy' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return {
    id,
    fill: (name = '') => `url(#${id}${name})`,
  };
}

function Shade({ id, tones }: { id: string; tones: readonly [string, string, string] }) {
  return (
    <RadialGradient id={id} cx="35%" cy="23%" r="79%">
      <Stop offset="0" stopColor={tones[0]} />
      <Stop offset="0.54" stopColor={tones[1]} />
      <Stop offset="1" stopColor={tones[2]} />
    </RadialGradient>
  );
}

function Eyes({ kind, state, blink, lookX = 0, lookY = 0, night = false, watching = false }: {
  kind: CharacterKind; state: CharacterState; blink: boolean; lookX?: number; lookY?: number;
  night?: boolean; watching?: boolean;
}) {
  const happy = state === 'happy';
  const asleep = state === 'rest' || state === 'fade' || blink;
  const sad = state === 'sad';
  const alert = state === 'startled' || state === 'frozen';
  const dx = 2.8 * Math.min(1, Math.max(-1, lookX));
  const dy = 2.5 * Math.min(1, Math.max(-1, lookY));
  const iris = night ? kind === 'dog' ? APP_THEME.brightGold : c.cold[1]
    : kind === 'dog' ? c.honey : kind === 'cat' ? c.iris : c.grape;
  return (
    <G>
      {[33, 67].map(x => (
        <G key={x} transform={`translate(${x} 41)`}>
          {happy || asleep ? (
            <Path d={happy ? 'M-7 1 Q0 -11 7 1' : 'M-7 0 Q0 8 7 0'}
              stroke={c.ink} strokeWidth={3.8} strokeLinecap="round" fill="none" />
          ) : (
            <G transform={alert ? 'scale(1.2)' : kind === 'cat' ? 'scale(1.08)' : undefined}>
              <Ellipse cy={1.6} rx={11.6} ry={12.5} fill={c.ink} opacity={0.14} />
              <Ellipse rx={11} ry={12.5} fill={WHITE} />
              <G transform={`translate(${dx} ${dy}) scale(${alert ? 0.79 : watching ? 0.9 : night ? 1.07 : 1})`}>
                <Ellipse rx={8.6} ry={10} fill={c.ink} />
                <Path d="M-7.6 1 Q0 7 7.6 1 C7 12 -7 12 -7.6 1" fill={iris} />
                <Path d="M-5 5 Q0 9 5 5" stroke={WHITE} opacity={0.52} strokeWidth={1.1} fill="none" strokeLinecap="round" />
                <Circle cx={-3.1} cy={-4} r={3.4} fill={WHITE} />
                <Circle cx={3.7} cy={0.9} r={1.5} fill={WHITE} />
                {night && <Path d="M3 -9 L4 -6 L7 -5 L4 -4 L3 -1 L2 -4 L-1 -5 L2 -6Z" fill={iris} />}
                {sad && <Ellipse cy={6} rx={5} ry={2.8} fill={c.ghost[1]} />}
              </G>
            </G>
          )}
        </G>
      ))}
      {(sad || state === 'chase') && (
        <Path d={sad ? 'M25 29 Q36 28 39 24 M61 24 Q64 28 75 29' : 'M25 25 L39 30 M61 30 L75 25'}
          fill="none" stroke={c.ink} strokeWidth={3.2} strokeLinecap="round" />
      )}
      {alert && (
        <Path d="M26 24 Q30 18 37 22 M63 22 Q70 18 74 24" fill="none" stroke={c.ink}
          strokeWidth={3} strokeLinecap="round" />
      )}
    </G>
  );
}

function Bow({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(-8)`}>
      <Path d="M0 0 Q-16 -16 -14 0 Q-13 12 0 2 Q12 12 14 0 Q16 -16 0 0"
        fill={c.ribbon} stroke={c.mouth} strokeWidth={2} />
      <Path d="M-12 -4 L-6 -1 M7 -2 L11 -4" stroke={c.rose} strokeWidth={3} strokeLinecap="round" />
      <Circle r={5} fill={c.rose} stroke={c.mouth} strokeWidth={1.4} />
    </G>
  );
}

function Hat({ skin, gold }: { skin: CatSkinId; gold: string }) {
  switch (skin) {
    case 'sailor':
      return (
        <G transform="rotate(8 50 14)">
          <Path d="M32 17 Q18 -1 51 2 Q81 2 68 17 L66 24 H34Z" fill={WHITE} stroke={c.blue} strokeWidth={2} />
          <Path d="M32 16 Q50 13 68 16 L66 23 Q50 20 34 23Z" fill={c.blue} />
          <Path d="M50 8 V16 M45 12 H55 M44 14 Q50 21 56 14" stroke={c.honey} strokeWidth={2.2}
            fill="none" strokeLinecap="round" />
          <Circle cx={50} cy={6} r={3} fill={c.ribbon} />
        </G>
      );
    case 'pilot':
      return (
        <G>
          <Path d="M12 20 Q47 12 88 20" fill="none" stroke={c.outline} strokeWidth={9} />
          {[36, 64].map(x => (
            <G transform={`translate(${x} 17)`} key={x}>
              <Ellipse rx={12} ry={11} fill={gold} stroke={c.outline} strokeWidth={2.5} />
              <Ellipse rx={9} ry={8} fill={c.blue} />
              <Path d="M-7 3 Q3 -1 7 -5 Q6 11 -7 3" fill={APP_THEME.accentCyan} />
              <Path d="M-5 0 Q-3 -5 1 -5" fill="none" stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
            </G>
          ))}
        </G>
      );
    case 'gardener':
      return (
        <G transform="rotate(-6 50 18)">
          <Path d="M29 19 C31 -3 69 -3 71 19" fill={gold} />
          <Path d="M30 14 Q50 10 70 14" fill="none" stroke={c.teal} strokeWidth={6} />
          <Ellipse cx={50} cy={20} rx={40} ry={6} fill={gold} stroke={APP_THEME.toffee} strokeWidth={1.8} />
          {[0, 72, 144, 216, 288].map(a => (
            <Circle key={a} cx={69} cy={8} r={5} fill={WHITE} transform={`rotate(${a} 69 14)`} />
          ))}
          <Circle cx={69} cy={14} r={5} fill={APP_THEME.accentOrange} />
        </G>
      );
    case 'crown':
      return (
        <G stroke={c.outline} strokeWidth={1.8} strokeLinejoin="round">
          <Path d="M33 8 L42 14 L50 2 L58 14 L67 8 L63 23 Q50 20 37 23 Z" fill={gold} />
          <Path d="M50 11 L54 16 L50 20 L46 16 Z" fill={c.ribbon} strokeWidth={1} />
        </G>
      );
    case 'wizard':
      return (
        <G stroke={c.ink} strokeWidth={1.6} strokeLinejoin="round">
          <Path d="M33 22 Q41 -3 68 3 Q59 10 66 22 Z" fill={c.plum} />
          <Path d="M24 24 Q48 11 76 24 Q51 28 24 24 Z" fill={c.grape} />
          <Path d={star} fill={gold} transform="translate(49 13) scale(.8)" stroke="none" />
        </G>
      );
    case 'pirate':
      return (
        <G>
          <Path d="M20 24 L76 43" stroke={c.ink} strokeWidth={3.5} />
          <Circle cx={67} cy={41} r={12} fill={c.ink} />
          <Path d="M14 30 Q52 -6 86 31 Q54 19 14 30 Z M15 25 L3 14 L3 29 Z"
            fill={c.ribbon} stroke={c.outline} strokeWidth={2} />
          <Path d={star} transform="translate(67 41) scale(.85)" fill={gold} />
        </G>
      );
    case 'astro':
      return (
        <G>
          <Ellipse cx={50} cy={39} rx={47} ry={37} fill={c.ghost[1]} fillOpacity={0.23} />
          <Path d="M5 43 Q22 86 83 63 Q45 91 7 55Z" fill={c.blue} />
          <Path d="M12 32 Q17 17 34 13" fill="none" stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
          <Path d="M5 38 V50 M95 38 V50" stroke={APP_THEME.accentCyan} strokeWidth={8} strokeLinecap="round" />
        </G>
      );
    case 'tophat':
      return (
        <G transform="rotate(-8 50 14)">
          <Path d="M35 3 H65 L62 22 H38Z" fill={c.ink} />
          <Path d="M38 15 H62" stroke={c.ribbon} strokeWidth={5} />
          <Path d="M29 22 H71" stroke={c.ink} strokeWidth={6} strokeLinecap="round" />
        </G>
      );
    case 'bow': return <Bow x={29} y={20} />;
    default: return null;
  }
}

// Свет падает сверху слева. Пятна на шерсти остаются неподвижны при
// моргании и переводе взгляда, отдельных обновлений на каждом кадре нет.
const FurLight = memo(function FurLight({ cat }: { cat: boolean }) {
  return <G>
    <Path d={cat
      ? 'M15 61 Q47 73 85 51 L90 54 L82 58 L86 60 Q68 72 49 71 Q30 71 15 61'
      : 'M18 57 Q59 78 87 43 C88 65 67 72 43 70 Q23 67 18 57'}
      fill={c.cocoa[2]} opacity={0.13} />
    <Path d={cat ? 'M21 32 Q27 21 41 19 L34 23 L39 22 Q30 25 21 32' : 'M24 28 Q32 17 45 18 L38 22 L43 22 Q28 26 24 28'}
      fill={WHITE} opacity={0.5} />
  </G>;
});

const CatEars = memo(function CatEars({ fold, fluffy, tucked, blink, watching, lookX, fur, patch }: {
  fold: boolean; fluffy: boolean; tucked: boolean; blink: boolean; watching: boolean; lookX: number; fur: string;
  patch?: string;
}) {
  if (fold) return <G transform={watching ? 'translate(0 -3)' : undefined}>
    <Path d="M6 22 Q12 34 31 16 Q21 40 10 39Z M94 22 Q88 34 69 16 Q79 40 90 39Z" fill={c.ink} opacity={0.26} />
    <Path d="M34 14 Q18 6 6 20 Q0 26 9 36 Q20 31 34 14 M66 14 Q82 6 94 20 Q100 26 91 36 Q80 31 66 14" fill={fur} />
    <Path d="M7 25 Q10 15 24 15 M78 15 Q89 16 92 25" stroke={WHITE} strokeWidth={3} opacity={0.68} strokeLinecap="round" fill="none" />
    <Path d="M10 33 L19 26 L14 33 M90 33 L81 26 L86 33" fill={c.rose} />
  </G>;
  if (tucked) return <Path d="M15 31 Q5 25 9 20 Q17 17 27 21 L15 31 M85 31 Q95 25 91 20 Q83 17 73 21 L85 31"
    fill={c.rose} />;
  return <>
    {[-1, 1].map(side => {
      const twitch = blink && side === (lookX || 1) ? 18 : watching ? -8 : 0;
      return <G key={side} transform={`translate(50 0) scale(${side} 1) translate(-50 0) rotate(${twitch} 77 25)`}>
        {fluffy && <Path d="M76 13 L87 0 L86 7 L92 2 L88 17Z" fill={c.ear[2]} />}
        <Path d="M65 15 Q77 3 83 4 C88 4 90 15 87 33 L79 28 L69 25Z"
          fill={patch ? side === -1 ? patch : c.smoke[2] : fur} />
        <Path d="M82 29 Q85 18 82 10 Q78 10 69 19 Q76 22 82 29" fill={c.rose} />
        <Path d="M82 11 Q77 14 75 17 L82 25 Q80 18 82 11" fill={c.ribbon} opacity={0.38} />
        <Path d="M84 28 L85 21 L81 24 L78 18 L77 23 L70 20 L76 26" fill={c.cream[0]} opacity={0.73} />
        <Path d="M79 8 Q84 4 85 15 Q82 9 79 8" fill={WHITE} opacity={0.64} />
      </G>;
    })}
  </>;
});

function Head({ cat, skin, coat, state, cue, blink, lookX, lookY, world, sneaking, watching, night }: {
  cat: boolean; skin: CatSkinId; coat: CatCoatId; state: CharacterState; blink: boolean;
  cue?: PetCue;
  lookX: number; lookY: number; world: Landscape; sneaking: boolean; watching: boolean; night: boolean;
}) {
  const { id, fill } = usePaint();
  const cold = state === 'frozen';
  const tongue = (!cat && state !== 'sniff') || state === 'happy' || state === 'run' || cue === 'wash';
  const earsUp = state === 'chase' || state === 'sniff' || cue === 'fetch' || cue === 'treat';
  const startled = state === 'startled';
  const patchy = cat && coat === 'calico' && !cold;
  const fold = cat && coat === 'fold';
  const fluffy = cat && coat === 'lynx';
  const face = fold
    ? 'M8 41 C8 1 92 1 92 41 C99 84 1 84 8 41Z'
    : cat && startled
    ? 'M14 34 Q0 25 6 16 Q18 12 33 18 Q43 13 52 15 Q59 12 67 18 Q82 12 94 16 Q100 25 86 34 Q94 44 91 53 L94 56 L87 58 L88 62 Q71 73 50 71 Q29 73 12 62 L13 58 L6 56 L9 53 Q6 44 14 34Z'
    : cat
    ? 'M13 33 Q17 19 35 15 L44 13 Q43 10 40 9 Q48 8 52 12 Q55 8 60 9 L57 13 L65 15 Q83 19 87 33 Q94 44 91 53 L94 56 L87 58 L88 62 Q71 73 50 71 Q29 73 12 62 L13 58 L6 56 L9 53 Q6 44 13 33Z'
    : 'M13 43 C13 19 31 12 43 12 Q43 8 39 6 Q48 6 53 13 L52 8 Q60 10 62 14 Q87 17 87 43 C91 62 71 71 50 71 C29 71 9 62 13 43Z';
  return (
    <Svg width="100%" height="100%" viewBox={BOX}>
      <Defs>
        <Shade id={id + 'fur'} tones={cold ? c.cold : cat ? coats[coat].fur : puppyFur[world].fur} />
        <Shade id={id + 'bib'} tones={c.cream} />
        {!cat && <Shade id={id + 'ear'} tones={cold ? c.cold : puppyFur[world].ear} />}
        {patchy && <Shade id={id + 'patch'} tones={c.cat} />}
        {skin !== 'none' && <Shade id={id + 'gold'} tones={c.gold} />}
      </Defs>
      <Path d={face} fill={fill('fur')} />
      <FurLight cat={cat} />
      {night && <Path d="M20 24 Q30 12 41 16 Q31 17 20 24 M66 16 Q79 17 84 26 Q75 18 66 16"
        fill={c.ghost[1]} opacity={0.85} />}
      {cat ? (
        <G>
          {patchy && (
            <G>
              <Path d={startled
                ? 'M14 34 Q0 25 6 16 Q18 12 33 18 Q49 30 39 42 Q21 52 13 45Z'
                : 'M13 33 Q17 19 35 15 Q49 24 39 42 Q19 53 10 42Z'}
                fill={fill('patch')} />
              <Path d={startled
                ? 'M67 18 Q82 12 94 16 Q100 25 86 34 Q73 43 61 34 Q54 25 67 18'
                : 'M65 15 Q83 19 87 33 Q74 43 61 34 Q53 24 65 15'}
                fill={c.smoke[2]} />
            </G>
          )}
          <CatEars fold={fold} fluffy={fluffy} tucked={startled} blink={blink} watching={watching} lookX={lookX}
            fur={fill('fur')} patch={patchy ? fill('patch') : undefined} />
          {fluffy && <G>
            <Path d="M15 37 L3 32 L9 47 L1 46 L12 56 L4 60 L22 66 L28 72 L28 56 L25 49
              M85 37 L97 32 L91 47 L99 46 L88 56 L96 60 L78 66 L72 72 L72 56 L75 49" fill={fill('fur')} />
            <Path d="M13 46 L24 51 L20 59 L31 65 L28 70 L16 60 L8 58 L15 55
              M87 46 L76 51 L80 59 L69 65 L72 70 L84 60 L92 58 L85 55" fill={c.cream[1]} />
          </G>}
          {!patchy && <Path d={startled
            ? 'M44 15 Q51 35 55 15Z M11 38 Q30 44 9 45 M89 38 Q70 44 91 45'
            : 'M46 13 Q51 36 54 13 Q50 16 46 13 M35 15 Q45 34 41 14Z M65 15 Q55 34 59 14Z M11 38 Q30 44 9 45 M89 38 Q70 44 91 45'}
            fill={cold ? c.blue : coats[coat].stripe} opacity={0.85} />}
          {!cold && !startled && <Forehead coat={coat} />}
        </G>
      ) : (
        <G>
          <Path d="M42 13 Q53 24 43 48 H57 Q49 24 62 14 Q57 12 55 11 L56 16 Q51 10 44 8 L46 14Z" fill={c.cream[1]} />
          {!cold && <PuppyPatch world={world} />}
          <Path d="M13 38 Q18 18 30 17 Q20 32 19 47 L14 52 M87 38 Q82 18 70 17 Q80 32 81 47 L86 52"
            fill={c.ink} opacity={0.19} />
          <Path d={earsUp
            ? 'M28 17 Q14 8 2 25 Q1 42 13 39 Q17 23 28 17Z M72 17 Q86 8 98 25 Q99 42 87 39 Q83 23 72 17Z'
            : 'M28 17 C16 7 -6 39 5 55 Q14 67 18 43 Q21 26 28 17Z M72 17 C84 7 106 39 95 55 Q86 67 82 43 Q79 26 72 17Z'}
            fill={fill('ear')} />
          <Path d={earsUp
            ? 'M6 28 Q8 20 18 18 M86 19 L92 23'
            : 'M6 39 Q9 26 17 21 M86 22 Q91 26 93 34'}
            stroke={WHITE} opacity={0.43} strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      )}
      <Path d={cat
        ? 'M24 56 C24 50 40 53 44 45 Q50 39 56 45 C60 53 76 50 76 56 C76 74 24 74 24 56'
        : 'M20 56 C20 47 37 53 43 44 Q50 35 57 44 C63 53 80 47 80 56 Q75 71 50 70 Q25 71 20 56'}
        fill={fill('bib')} />
      <Path d="M31 55 L31.5 55 M34 59 L34.5 59 M37 55 L37.5 55 M69 55 L68.5 55 M66 59 L65.5 59 M63 55 L62.5 55"
        fill="none" stroke={c.outline} strokeWidth={2.1} strokeLinecap="round" opacity={0.45} />
      <Path d="M17 51 L24 52 M83 51 L76 52" stroke={c.rose} strokeWidth={cat ? 8 : 5} strokeLinecap="round" opacity={0.78} />
      {cat && (
        <Path d="M5 48 Q13 48 20 51 M4 58 Q11 55 20 56 M95 48 Q87 48 80 51 M96 58 Q89 55 80 56"
          fill="none" stroke={c.outline} strokeWidth={2} strokeLinecap="round" />
      )}
      <Eyes kind={cat ? 'cat' : 'dog'} state={state} blink={blink || cue === 'wash' || cue === 'yawn' || cue === 'scratch'} lookX={lookX} lookY={lookY}
        night={night} watching={watching} />
      {sneaking && <Path d="M24 28 Q30 24 40 28 M60 28 Q70 24 76 28"
        fill="none" stroke={c.ink} strokeWidth={2.9} strokeLinecap="round" />}
      {cue === 'yawn' ? null : state === 'sad' || cold || startled ? (
        <Ellipse cx={50} cy={59} rx={3.7} ry={4.5} fill={c.mouth} />
      ) : (
        <G>
          {tongue && state !== 'rest' && (
            <G>
              <Path d="M43 54 Q50 51 57 54 Q56 67 50 67 Q44 67 43 54Z" fill={c.ribbon} />
              <Path d="M44 59 Q47 57 49 58 L50 63 L51 58 Q54 57 56 59 Q54 66 50 66 Q46 66 44 59" fill={c.rose} />
            </G>
          )}
          <Path d="M50 49 V53 Q44 59 40 53 M50 53 Q56 59 60 53" fill="none" stroke={c.mouth} strokeWidth={2.3} strokeLinecap="round" />
        </G>
      )}
      <G transform={cat ? 'translate(50 48)' : state === 'sniff' && cue !== 'scratch' ? 'translate(50 49) scale(2.2)' : 'translate(50 47) scale(1.6)'}>
        <Path d="M-5 -2 C-5 -5 5 -5 5 -2 Q5 1 0 3 Q-5 1 -5 -2Z" fill={cat ? c.ribbon : c.ink} />
        <Path d="M-4 0 Q0 2 4 0 L0 3Z" fill={cat ? c.mouth : c.smoke[1]} opacity={0.6} />
        <Ellipse cx={-1} cy={-1.6} rx={2.3} ry={0.9} fill={WHITE} opacity={0.6} />
      </G>
      {cat && <Hat skin={skin} gold={fill('gold')} />}
      {!cat && <PuppyHat world={world} />}
      {startled && (
        <G>
          <Path d="M92 29 Q77 14 93 5 Q92 15 98 19 Q100 27 92 29Z" fill={APP_THEME.accentCyan} stroke={WHITE} strokeWidth={2} />
          <Circle cx={92} cy={23} r={2.4} fill={WHITE} />
        </G>
      )}
    </Svg>
  );
}

function Ghost({ state }: { state: CharacterState }) {
  const { id, fill } = usePaint();
  return (
    <Svg width="100%" height="100%" viewBox={BOX}>
      <Defs><Shade id={id} tones={c.ghost} /></Defs>
      <Path d="M12 47 C12 -3 88 -3 88 47 L92 73 C94 93 76 74 68 82 Q52 99 37 83 C26 70 6 94 8 74Z"
        fill={fill()} stroke={c.plum} strokeWidth={3} />
      <Path d="M23 32 Q27 21 41 18" stroke={WHITE} strokeWidth={6} strokeLinecap="round" fill="none" />
      <Eyes kind="ghost" state={state} blink={false} />
      <Path d="M19 54 L25 55 M81 54 L75 55" stroke={c.rose} strokeWidth={6} strokeLinecap="round" />
      <Path d={state === 'fade' ? 'M44 59 Q50 52 56 59' : 'M41 54 Q50 71 59 54 Q50 57 41 54'}
        stroke={c.plum} strokeWidth={2.5} strokeLinecap="round" fill={state === 'fade' ? 'none' : c.plum} />
      <Circle cx={14} cy={63} r={8} fill={fill()} stroke={c.plum} strokeWidth={2} />
      <Circle cx={86} cy={63} r={8} fill={fill()} stroke={c.plum} strokeWidth={2} />
      <Path d={star} fill={WHITE} transform="translate(71 25) scale(.8)" />
    </Svg>
  );
}

const Body = memo(function Body({ cat, skin, coat, cold, world }: {
  cat: boolean; skin: CatSkinId; coat: CatCoatId; cold: boolean; world: Landscape;
}) {
  const { id, fill } = usePaint();
  return (
    <Svg width="100%" height="100%" viewBox={BOX}>
      <Defs>
        <Shade id={id + 'fur'} tones={cold ? c.cold : cat ? coats[coat].fur : puppyFur[world].fur} />
        <Shade id={id + 'bell'} tones={c.gold} />
      </Defs>
      <Ellipse cx={50} cy={72} rx={24} ry={19} fill={fill('fur')} />
      <Path d="M36 72 L40 69 Q50 72 60 69 L64 72 L62 75 L65 76 Q64 90 50 90 Q36 90 35 76 L38 75Z" fill={c.cream[1]} />
      {cat && coat === 'lynx' && <Path d="M30 66 L24 79 L34 77 L39 88 L44 83 L51 91 L58 82 L66 86 L65 76 L76 79 L69 66"
        fill={c.cream[1]} />}
      <Path d="M27 67 Q50 81 73 67 L70 74 Q50 86 30 74Z" fill={c.ink} opacity={0.15} />
      <Path d="M30 66 Q50 78 70 66" fill="none" stroke={cat ? c.ribbon : puppyFur[world].collar} strokeWidth={9} strokeLinecap="round" />
      <Path d="M32 68 Q35 71 42 71" fill="none" stroke={WHITE} strokeWidth={2.4} opacity={0.6} strokeLinecap="round" />
      {skin === 'sailor' ? (
        <G>
          <Path d="M27 67 L50 84 L73 67 L67 62 L50 71 L33 62Z" fill={c.blue} />
          <Path d="M32 67 L50 79 L68 67" stroke={WHITE} strokeWidth={2} fill="none" />
          <Path d="M47 74 L53 74 L57 87 L50 84 L42 87Z" fill={c.ribbon} />
        </G>
      ) : skin === 'gardener' ? (
        <G>
          <Path d="M31 70 H69 V85 H31Z" fill={c.teal} />
          <Path d="M43 75 H57 V81 Q50 88 43 81Z" fill={c.iris} />
          <Circle cx={38} cy={74} r={2.5} fill={c.honey} />
          <Circle cx={62} cy={74} r={2.5} fill={c.honey} />
        </G>
      ) : skin === 'tophat' ? <Bow x={50} y={75} /> : skin === 'scarf' || skin === 'pilot' ? (
        <G>
          <Path d={skin === 'pilot' ? 'M35 72 Q27 80 7 65' : 'M35 72 Q24 85 12 77'} stroke={c.ribbon} strokeWidth={10} fill="none" />
          {skin === 'scarf' && <Path d="M17 76 L15 85 M25 75 L26 86 M43 71 V76 M56 71 V76" stroke={APP_THEME.accentGold} strokeWidth={3.5} />}
        </G>
      ) : (
        <G>
          <Circle cx={51} cy={79} r={7} fill={c.ink} opacity={0.2} />
          <Circle cx={50} cy={77} r={7} fill={fill('bell')} />
          <Path d="M44 76 Q50 79 56 76 M50 81 V83" stroke={APP_THEME.toffee} fill="none" strokeWidth={1.7} strokeLinecap="round" />
          <Circle cx={50} cy={80} r={1.65} fill={c.cocoaStripe} />
          <Circle cx={48} cy={75} r={1.5} fill={WHITE} />
        </G>
      )}
      {skin === 'wizard' && (
        <G>
          <Path d="M66 88 L79 69" stroke={c.plum} strokeWidth={4} />
          <Path d={star} fill={fill('bell')} stroke={c.plum} transform="translate(79 69) scale(1.6)" />
        </G>
      )}
    </Svg>
  );
});

const Paw = memo(function Paw({ x, cat }: { x: number; cat: boolean }) {
  const { id, fill } = usePaint();
  return (
    <Svg width="100%" height="100%" viewBox={BOX}>
      <Defs><Shade id={id} tones={c.cream} /></Defs>
      <G transform={`translate(${x} 87)`}>
        <Path d="M-11 0 Q-11 -7 -5 -7 Q0 -11 5 -7 Q11 -7 11 0 Q11 9 5 8 Q0 11 -5 8 Q-11 9 -11 0" fill={fill()} />
        <Path d="M-9 4 Q0 9 10 3 Q7 9 4 8 Q-1 11 -5 8 Q-9 8 -9 4" fill={c.cocoa[0]} opacity={0.58} />
        <Path d="M-3 7 V4 M3 7 V4" stroke={cat ? APP_THEME.toffee : c.outline} strokeWidth={1.6} strokeLinecap="round" opacity={0.65} />
      </G>
    </Svg>
  );
});

const Tail = memo(function Tail({ cat, cold, coat, world, puffed }: {
  cat: boolean; cold: boolean; coat: CatCoatId; world: Landscape; puffed: boolean;
}) {
  const fur = coats[coat === 'calico' ? 'smoke' : coat];
  const { id, fill } = usePaint();
  return (
    <Svg width="100%" height="100%" viewBox="58 48 42 46">
      <Defs><Shade id={id} tones={cold ? c.cold : cat ? fur.fur : puppyFur[world].fur} /></Defs>
      <G strokeLinecap="round" fill="none">
        <Path d={cat && (coat === 'lynx' || puffed)
          ? 'M59 74 L69 66 L69 71 L78 60 L78 67 Q80 46 94 51 L99 66 L95 64 L98 77 L92 74 Q89 94 58 86Z'
          : cat
          ? 'M60 72 C72 74 79 76 80 66 C81 56 83 50 91 50 Q101 52 96 62 C91 70 96 76 88 82 Q77 91 60 84Z'
          : 'M60 72 Q80 79 85 64 Q90 54 97 60 Q99 74 89 81 Q76 89 60 82Z'} fill={fill()} />
        {cat && <Path d="M87 79 L80 72 M92 68 L82 65" stroke={cold ? c.blue : fur.stripe} strokeWidth={3.8} />}
        <Path d={cat ? 'M81 61 Q83 49 91 50 Q101 52 96 62 L91 60 L89 62 L86 59Z'
          : 'M82 69 Q90 53 97 60 Q99 66 94 72 L91 68 L86 71 L86 68Z'} fill={c.cream[1]} />
        <Path d="M69 76 Q76 78 79 74" stroke={WHITE} strokeWidth={2.4} opacity={0.48} />
      </G>
    </Svg>
  );
});

// Один цикл на всю фигурку. SVG-слои остаются статичными между сменами
// выражения мордочки, даже когда родитель двигает героя каждый кадр.
function AdventureSprite({
  kind, state = 'idle', size, reduceMotion = false, facing = 1, skin = 'none',
  coat: explicitCoat, lookX = 0, lookY = 0, scared = false, world = 'meadow', sneaking = false,
  night = false, alert = false, landing = false, delighted = false, cue: requestedCue, companion = false,
}: Props) {
  const cycle = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);
  const ghost = kind === 'ghost';
  const cat = kind === 'cat';
  const savedCoat = useCatCoat(cat && !explicitCoat);
  const coat = explicitCoat ?? savedCoat;
  const [unavailable, setUnavailable] = useState(false);
  const fallback = useCallback(() => setUnavailable(true), []);
  const actor = unavailable ? null
    : cat && coat === 'ginger' && skin === 'none' ? 'Bukwosha'
    : kind === 'dog' && companion ? 'Bublik' : null;
  const cold = state === 'frozen';
  const startled = state === 'startled' || (cat && scared && (state === 'walk' || state === 'run' || state === 'idle'));
  const run = state === 'run' || state === 'chase' || (state === 'walk' && startled);
  const steps = run || state === 'walk';
  const still = cold || reduceMotion;
  const cue = still && requestedCue !== 'treat' ? undefined : requestedCue;
  const sniff = state === 'sniff' && cue !== 'scratch';
  const grooming = cue === 'wash';
  const stretching = cue === 'stretch';
  const notice = cue === 'notice';
  const yawning = cue === 'yawn';
  const scratching = cue === 'scratch';
  const treating = cue === 'treat';
  const fetching = cue === 'fetch';
  const poseMs = cue && cue !== 'fetch' && cue !== 'treat' ? POSE_MS[cue] : 0;
  const puppy = PUPPY_MOTION[world];
  const rest = state === 'rest';
  const jumping = state === 'jump';
  const happy = state === 'happy';
  const watching = (alert || sneaking) && !startled && !rest && !happy && !cold && !jumping;
  const costume = cat ? skin : 'none';
  const canBlink = !actor && !ghost && !still && !startled && !cue && (state === 'idle' || state === 'walk');
  // В атласе движение уже записано. Второй цикл нужен только там, где
  // поверх него появляются подсказки, след от шага или сердечко.
  const animateOverlay = !actor || happy || delighted || watching || (cat && steps) || sniff;
  const half = poseMs || (run ? 160 : steps ? sneaking ? 335 : cat ? 245 : puppy.stepMs
    : sniff ? puppy.sniffMs : treating ? 260 : happy ? 380 : startled ? 210 : watching ? 480 : ghost ? 950 : 1350);

  useEffect(() => {
    cycle.setValue(0);
    if (still || jumping || !animateOverlay) return;
    if (poseMs) {
      const pose = Animated.timing(cycle, {
        toValue: 1, duration: poseMs, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
      });
      pose.start();
      return () => pose.stop();
    }
    const tween = (toValue: number) => Animated.timing(cycle, {
      toValue, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    });
    const loop = Animated.loop(Animated.sequence([tween(1), tween(0)]));
    loop.start();
    return () => loop.stop();
  }, [cycle, still, jumping, half, poseMs, animateOverlay]);

  useEffect(() => {
    if (!canBlink) return;
    let timer: ReturnType<typeof setTimeout>;
    function closeEyes() {
      setBlink(true);
      timer = setTimeout(openEyes, 110);
    }
    function openEyes() {
      setBlink(false);
      timer = setTimeout(closeEyes, 2600 + Math.random() * 1400);
    }
    timer = setTimeout(closeEyes, 2400);
    return () => {
      clearTimeout(timer);
      setBlink(false);
    };
  }, [canBlink]);

  const scalar = (a: number, b: number) => cycle.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const tilt = (angle: number) => cycle.interpolate({ inputRange: [0, 1], outputRange: [`${-angle}deg`, `${angle}deg`] });
  const shift = (inputRange: number[], values: number[]) =>
    cycle.interpolate({ inputRange, outputRange: values.map(v => v * size / 100) });
  const turn = (inputRange: number[], values: number[]) =>
    cycle.interpolate({ inputRange, outputRange: values.map(v => `${v}deg`) });
  const lift = size * (treating ? 0.043 : happy ? 0.13 : ghost ? 0.075 : run ? 0.048
    : rest || sniff || sneaking ? 0.01 : !cat && steps ? puppy.bounce : 0.024);
  const step = size * (run ? 0.115 : sneaking ? 0.042 : 0.073);
  const stride = size * (run ? 0.093 : sneaking ? 0.073 : 0.046);
  const bodyY = jumping ? 0 : rest ? size * 0.09 : sneaking ? size * 0.06 : 0;
  const bodyScale = rest ? 0.81 : jumping ? (landing ? 0.94 : 1.06) : sneaking ? 0.86 : 1;
  // Две опоры за цикл. В момент смены лап тело опускается, при
  // отталкивании приподнимается. Используем общий ритм без новых таймеров.
  const bounce = actor ? (sneaking ? bodyY : 0)
    : still || jumping ? bodyY
    : stretching ? shift([0, .28, .74, 1], [0, -3, -3, 0])
    : yawning ? shift([0, 0.22, 0.58, 0.88, 1], [0, 2, -4, 1, 0])
    : scratching ? shift([0, 0.2, 0.8, 1], [0, 4, 4, 0])
    : grooming ? shift([0, 0.2, 0.75, 1], [0, 3, 1, 0])
    : notice ? shift([0, 0.19, 0.4, 0.76, 1], [6, 8, -4, 3, 6])
    : steps
    ? cycle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [bodyY - lift, bodyY, bodyY - lift] })
    : happy
    ? cycle.interpolate({ inputRange: [0, 0.18, 0.75, 1], outputRange: [0, size * 0.024, -lift, -lift * 0.92] })
    : scalar(bodyY, bodyY - lift);
  // Плечо движется к поднятой лапке. Взгляд на букву возвращается
  // после жеста, поэтому умывание не ломается при смене цели.
  const headX = grooming ? shift([0, 0.2, 0.44, 0.7, 1], [0, -4, -2, -4, 0])
    : scratching ? shift([0, 0.2, 0.8, 1], [0, -4, -4, 0])
    : sniff && !still ? shift([0, 0.45, 1], [lookX, 5 * lookX, 3 * lookX])
    : size * lookX * 0.027;
  const headY = yawning ? shift([0, 0.18, 0.5, 0.74, 0.9, 1], [0, 3, -6, -6, 2, 0])
    : stretching ? shift([0, .32, .62, .82, 1], [0, 14, 17, -1, 0])
    : grooming ? shift([0, 0.18, 0.34, 0.55, 0.77, 1], [0, 4, 0, 3, 0, 0])
    : scratching ? shift([0, 0.2, 0.8, 1], [0, 5, 4, 0])
    : notice ? shift([0, 0.27, 0.54, 1], [6.5, -4, -2, 6.5])
    : sniff && !still ? scalar(size * 0.02, size * puppy.dip)
    : treating && !still ? scalar(0, size * 0.032)
    : rest ? size * 0.085 : sneaking ? size * 0.065 : size * lookY * 0.023;
  const headTilt = rest ? '7deg' : still || jumping ? '0deg'
    : grooming ? turn([0, 0.17, 0.33, 0.48, 0.58, 0.72, 0.81, 1], [0, -6, -12, -3, -12, -4, -11, 0])
    : yawning ? turn([0, 0.23, 0.63, 1], [0, -4, 7, 0])
    : scratching ? turn([0, 0.15, 0.26, 0.39, 0.51, 0.64, 0.76, 1], [0, -12, -5, -12, -5, -12, -5, 0])
    : watching && cat ? `${lookX * 6}deg` : tilt(happy ? 4 : !cat && (steps || sniff) ? puppy.lean : 1.5);
  const tailTilt = still ? '0deg' : jumping ? (landing ? '-31deg' : '14deg')
    : stretching ? turn([0, .3, .53, .69, 1], [0, -37, -28, -35, 0])
    : notice ? turn([0, 0.23, 0.55, 1], [5, 25, 32, 10])
    : cat && startled ? turn([0, 0.64, 1], [7, 28, 21])
    : cat && watching ? turn([0, 0.64, 0.85, 1], [10, 28, 12, 24])
    : cat && !rest && !steps && !happy ? turn([0, 0.55, 0.84, 1], [-21, 6, 21, 16])
    : !cat && (fetching || treating) ? turn([0, 0.33, 0.66, 1], [-26, 23, -18, 27])
    : tilt(rest ? 4 : run || happy ? 24 : cat ? 18 : puppy.wag);
  return (
    <View style={{ pointerEvents: 'none', width: size, height: size, transform: [{ scaleX: facing }] }}>
      {!jumping && (
        <Svg width="100%" height="100%" viewBox={BOX}>
          <Ellipse cx={50} cy={91} rx={36} ry={8} fill={c.ink} opacity={0.14} />
          <Ellipse cx={50} cy={92} rx={27} ry={5} fill={c.ink} opacity={ghost ? 0.07 : 0.25} />
        </Svg>
      )}
      {steps && cat && !still && !sneaking && (
        <Animated.View style={[styles.layer, {
          opacity: scalar(run ? 0.92 : 0.6, 0),
          transform: [{ translateX: scalar(0, -size * 0.19) }, { translateY: scalar(0, -size * 0.14) }],
        }]}>
          <Svg width="100%" height="100%" viewBox={BOX}>
            <Path d="M12 92 Q1 92 8 82 Q12 76 16 81 Q20 67 29 79 Q36 78 34 88 Q32 96 12 92"
              fill={c.cream[0]} stroke={c.cream[2]} strokeWidth={2} />
            {run && <Circle cx={10} cy={70} r={5} fill={WHITE} />}
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[styles.layer, {
        opacity: state === 'fade' ? (still ? 0.42 : scalar(0.35, 0.61)) : 1,
        transform: actor ? [
          { translateX: lookX * size * 0.021 },
          { translateY: bounce },
          { rotate: `${lookX * (watching ? 6 : 3)}deg` },
          { scaleY: sneaking ? 0.92 : landing ? 0.94 : 1 - lookY * 0.025 },
        ] : [
          { translateX: notice ? shift([0, 0.4, 0.74, 1], [0, -lookX * 6, -lookX * 4, 0]) : 0 },
          { translateY: bounce },
          { rotate: still ? '0deg' : jumping ? (landing ? '6deg' : '-7deg') : tilt(happy ? 5 : steps ? 3 : 1) },
          { scaleY: still || jumping ? bodyScale : happy ? scalar(0.94, 1.04) : scalar(bodyScale, bodyScale + (rest ? 0.045 : 0.015)) },
        ],
      }]}>
        {ghost ? <Ghost state={state} /> : (
          <>
            {actor ? (
              <CastFrames actor={actor} size={size} still={still} state={state} cue={cue}
                scared={scared} watching={watching} delighted={delighted} landing={landing} onError={fallback} />
            ) : <>
            <Animated.View style={[styles.tail, { transform: [
              { translateX: -size * 0.12 }, { translateY: size * 0.06 },
              { rotate: tailTilt },
              { scale: cat && startled ? 1.06 : 1 },
              { translateX: size * 0.12 }, { translateY: -size * 0.06 },
            ] }]}>
              <Tail cat={cat} cold={cold} coat={coat} world={world} puffed={cat && (notice || startled)} />
            </Animated.View>
            <Body cat={cat} skin={costume} cold={cold} coat={coat} world={world} />
            {!treating && [37, 63].map((x, i) => grooming && i === 0 ? null : (
              <Animated.View key={x} style={[styles.layer, notice ? {
                transform: [{ translateY: i === (lookX < 0 ? 0 : 1)
                  ? shift([0, 0.32, 0.68, 1], [0, -16, -12, 0]) : 0 }],
              } : stretching ? {
                transform: [
                  { translateX: shift([0, .26, .64, .89, 1], [0, i ? 6 : -6, i ? 8 : -8, 0, 0]) },
                  { translateY: shift([0, .24, .67, 1], [0, 7, 8, 0]) },
                  { scaleY: scalar(1, 1.05) },
                ],
              } : yawning ? {
                transform: [
                  { translateX: shift([0, 0.38, 0.73, 1], [0, i ? 10 : -10, i ? 11 : -11, 0]) },
                  { translateY: shift([0, 0.42, 0.8, 1], [0, 6, 3, 0]) },
                ],
              } : jumping || happy ? {
                transform: [{ translateX: (i ? 1 : -1) * size * (jumping ? landing ? 0.07 : 0.12 : 0.065) },
                  { translateY: jumping ? size * (landing ? 0.025 : -0.1) : still ? 0 : scalar(0, -step * 1.6) }],
              } : !still && steps && {
                transform: [{ translateY: cycle.interpolate({ inputRange: [0, 0.5, 1],
                  outputRange: i ? [-step, 0, 0] : [0, 0, -step] }) },
                  { translateX: i ? scalar(stride, -stride) : scalar(-stride, stride) }],
              }]}>
                <Paw x={x} cat={cat} />
              </Animated.View>
            ))}
            <Animated.View style={[styles.layer, { transform: [
              { translateX: headX }, { translateY: headY }, { rotate: headTilt },
            ] }]}>
              <Head cat={cat} skin={costume} coat={coat} state={startled ? 'startled' : delighted ? 'happy' : state} cue={cue}
                blink={stretching || (canBlink && blink)}
                lookX={lookX} lookY={lookY} world={world} sneaking={sneaking} watching={watching} night={night} />
              {yawning && <YawningMouth progress={cycle} size={size} />}
            </Animated.View>
            {(grooming || scratching) && <RaisedPaw progress={cycle} size={size} cat={cat}
              fur={cat ? coats[coat].fur[1] : puppyFur[world].fur[1]} />}
            {treating && <HeldBone progress={cycle} size={size} still={still} />}
            </>}
            {watching && cat && (
              <Animated.View style={[styles.layer, !still && { opacity: scalar(0.55, 1) }]}>
                <Svg width="100%" height="100%" viewBox={BOX}>
                  <Path d="M92 13 L96 5 M94 20 L99 17 M7 12 L3 6" stroke={night ? c.cold[1] : APP_THEME.toffee}
                    strokeWidth={4} strokeLinecap="round" />
                </Svg>
              </Animated.View>
            )}
            {rest && !cat && (
              <Animated.View style={[styles.layer, !still && { opacity: scalar(0.55, 1), transform: [{ translateY: scalar(0, -size * 0.035) }] }]}>
                <Svg width="100%" height="100%" viewBox={BOX}>
                  <Circle cx={38} cy={69} r={8} fill={c.cold[1]} stroke={WHITE} strokeWidth={1.7} opacity={0.88} />
                  <Path d="M33 69 Q33 65 37 65" stroke={WHITE} strokeLinecap="round" strokeWidth={2.7} fill="none" />
                </Svg>
              </Animated.View>
            )}
            {sniff && (
              <Animated.View style={[styles.layer, !still && {
                opacity: cycle.interpolate({ inputRange: [0, 0.48, 1], outputRange: [0.18, 1, 0.54] }),
                transform: [{ translateY: shift([0, 1], [6, 1]) }, { scaleX: scalar(1.16, 0.62) }],
              }]}>
                <Svg width="100%" height="100%" viewBox={BOX}>
                  <Path d="M22 67 Q27 73 36 66 M78 67 Q73 73 64 66 M17 74 Q25 81 34 74 M83 74 Q75 81 66 74"
                    stroke={night || world === 'space' ? c.cold[1] : c.teal} fill="none" strokeLinecap="round" strokeWidth={3.5} />
                </Svg>
              </Animated.View>
            )}
            {(happy || (actor && delighted)) && (
              <Animated.View style={[styles.layer, !still && { transform: [{ translateY: scalar(0, -size * 0.07) }] }]}>
                <Svg width="100%" height="100%" viewBox={BOX}>
                  <Path d="M87 8 C78 -2 69 11 87 22 C105 11 96 -2 87 8Z" fill={c.ribbon} stroke={WHITE} strokeWidth={2} />
                  <Path d={star} fill={APP_THEME.honey} transform="translate(9 12)" />
                  <Path d={star} fill={APP_THEME.brightGold} transform="translate(6 25) scale(.6)" />
                </Svg>
              </Animated.View>
            )}
            {costume !== 'none' && !cue && !startled && !rest && !happy && (
              <Animated.View style={[styles.layer, !still && { opacity: scalar(0.45, 1), transform: [{ rotate: tilt(6) }] }]}>
                <Svg width="100%" height="100%" viewBox={BOX}>
                  <Path d={star} transform="translate(7 70)" fill={APP_THEME.accentGold} />
                  <Path d={star} transform="translate(93 23) scale(.75)" fill={WHITE} />
                </Svg>
              </Animated.View>
            )}
          </>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: StyleSheet.absoluteFill,
  tail: { position: 'absolute', top: '48%', left: '58%', width: '42%', height: '46%' },
});

export default memo(AdventureSprite);
