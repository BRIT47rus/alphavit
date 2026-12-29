import React, { useRef } from 'react';
import { Image } from 'expo-image';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { Spark, Speaker, Star } from '../missingLetter/StarArt.web';
import type { useDrive } from './useDrive.web';

export const racerWin = require('../../../assets/images/playsets/racer-win.webp');
const racer = require('../../../assets/images/playsets/racer.webp');
const c = T.lostStar;
const stripes = T.soap.stripes;
const gradient = stripes.map((color, i) => color + ' ' + i * 100 / 6 + '% ' + (i + 1) * 100 / 6 + '%').join(',');
const center = { display: 'flex', alignItems: 'center', justifyContent: 'center' } as const;

export const trackMotion = `
.bk-road [data-at] { position: absolute; display: flex; transform: translate(-50%,-50%); top:50%; }
.bk-road [data-taken] { opacity:0 }
.bk-road[data-motion] [data-taken] { animation: bk-pickup .44s ease-out }
.bk-road[data-motion][data-driving] .bk-puff { animation: bk-drive .42s ease-in-out infinite alternate }
.bk-road[data-motion] .bk-merged { animation: bk-merge .48s cubic-bezier(.15,.83,.36,1.35) }
.bk-road[data-motion] .bk-spark { animation: bk-spark .72s ease-out both }
.bk-road[data-motion] .bk-guide { animation: bk-glide 4s ease-in-out 2 both }
.bk-road:focus-visible { outline: 3px solid ${T.sky.ink}; outline-offset: 4px }
@keyframes bk-pickup {
  0% { opacity:1 } 36% { opacity:1; transform:translate(-50%,-114%) scale(1.32) rotate(12deg) }
  100% { opacity:0; transform:translate(-50%,-143%) scale(.6) rotate(-12deg) }
}
@keyframes bk-drive { to { transform:translateY(-3%) rotate(-2deg) } }
@keyframes bk-merge { from { transform:scale(.38); opacity:.2 } }
@keyframes bk-spark {
  from { transform:rotate(var(--angle)) translateY(0); opacity:1 }
  to { transform:rotate(var(--angle)) translateY(var(--spread)) scale(.5); opacity:0 }
}
@keyframes bk-glide {
  0%,35%,82%,100% { transform:translateX(0); opacity:0 }
  42% { transform:translateX(0); opacity:1 }
  70% { transform:translateX(225%); opacity:1 }
  81% { transform:translateX(250%); opacity:0 }
}`;

export function tile(index: number) {
  const color = c.keys[index];
  return {
    ...center, borderRadius: SIZES.radiusLg, color: color.ink,
    background: T.sky.keyFace + ',linear-gradient(' + color.top + ',' + color.base + ')',
    border: '2px solid ' + T.white, boxShadow: SIZES.shadowPuzzleKey(color.edge),
  };
}

function Letter({ letter, size, index }: { letter: string; size: number; index: number }) {
  return <span style={{ ...tile(index), width: size, height: size, position: 'relative', boxSizing: 'border-box',
    fontSize: Math.round(size * .66), borderRadius: size < 60 ? SIZES.radiusMd : SIZES.radiusXl }}>
    {letter}
  </span>;
}

export function Pair({ syllable }: { syllable: string }) {
  return <span style={{ color: c.keys[0].ink }}>{syllable[0]}<span style={{ color: c.keys[1].ink }}>{syllable[1]}</span></span>;
}

type Props = {
  syllable: string; index: number; solved: boolean; guide: boolean; still: boolean; night: boolean;
  speaking: boolean; busy: boolean; width: number; height: number; replay: () => void;
  bind: ReturnType<typeof useDrive>['bind'];
};

export default function Track({ syllable, index, solved, still, night, guide, speaking, busy, width, height, replay, bind }: Props) {
  // При уменьшенном движении кнопка повтора появляется уже в pointerup.
  // Замыкающий click того же касания не должен заново запускать слог.
  const replayPressed = useRef(false);
  const key = Math.min(height, Math.round(width * .18), 92);
  const car = Math.round(Math.min(width * .245, height * 1.28, 148));
  const lane = Math.round(Math.min(height * .85, car * .84));
  const space = width - 2 * key;
  const travel = space - car;
  const stripe = Math.max(4, Math.round(lane * .105));
  const starSize = Math.round(Math.min(lane * .66, travel * .196, 46));
  const points = travel < 168 ? [.39, .74] : [.28, .53, .78];
  const paint = c.keys[[0, 2, 3, 1][index]];
  const position = solved ? travel + 'px' : 'calc(var(--ride,0) * ' + travel + 'px)';
  const font = Math.round(Math.min(lane * .64, travel * .213, 53));
  const narrow = travel < 210;
  return <button type="button" className="bk-road" data-motion={still ? undefined : ''}
    aria-label={solved ? 'Послушать слог ' + syllable : 'Веди котёнка от ' + syllable[0] + ' к ' + syllable[1]}
    {...(solved ? {
      onPointerDown: () => { replayPressed.current = !busy; },
      onPointerCancel: () => { replayPressed.current = false; },
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!busy && (e.detail === 0 || replayPressed.current)) replay();
        replayPressed.current = false;
      },
    } : bind(syllable, key, car))}
    style={{ ...center, position: 'relative', justifyContent: 'space-between', flexShrink: 0,
      width, height, fontFamily: 'Nunito, sans-serif', fontWeight: 900, padding: 0, border: 0,
      touchAction: 'none', userSelect: 'none', cursor: solved ? 'pointer' : busy ? 'grabbing' : 'grab',
      borderRadius: SIZES.radiusXl, background: 'transparent', lineHeight: 1 }}>
    <span aria-hidden="true" style={{ position: 'absolute', left: key / 2, right: key / 2, height: lane,
      background: night ? 'linear-gradient(' + c.deepEdge + ',' + c.deepSlot + ')'
        : 'linear-gradient(' + paint.top + ',' + paint.base + ')',
      borderBlock: (lane < 50 ? 3 : 4) + 'px solid ' + T.white, borderRadius: SIZES.radiusMd,
      boxSizing: 'border-box', overflow: 'hidden', boxShadow: speaking ? SIZES.shadowHint : SIZES.shadowSticker }}>
      <span style={{ position: 'absolute', inset: 0, background: T.sky.keyFace }} />
      <span style={{ position: 'absolute', left: 0, right: 0, top: '47%', height: '7%', borderRadius: SIZES.radiusRound,
        background: 'repeating-linear-gradient(90deg,' + T.soap.glint + ' 0 3%, transparent 3% 5%)' }} />
      <span style={{ position: 'absolute', left: key / 2, width: 'calc(' + position + ' + ' + car / 2 + 'px)',
        top: '19%', height: '62%', background: 'linear-gradient(' + gradient + ')', opacity: .94 }}/>
      <span style={{ position: 'absolute', top: 0, bottom: 0, right: key / 2 + stripe, width: stripe * 3,
        background: 'conic-gradient(' + T.white + ' 25%,' + T.sky.ink + ' 25% 50%,' + T.white + ' 50% 75%,' + T.sky.ink + ' 75%)',
        backgroundSize: stripe * 2 + 'px ' + stripe * 2 + 'px', opacity: .82 }} />
    </span>
    <Letter letter={syllable[0]} size={key} index={0} />
    {!solved && points.map(at => <span key={at} data-at={at} aria-hidden="true"
      style={{ left: key + car / 2 + at * travel, pointerEvents: 'none' }}>
      <Star size={starSize} still/>
    </span>)}
    <span aria-hidden="true" style={{ position: 'absolute', left: key, width: car, pointerEvents: 'none',
      transform: 'translateX(' + position + ')' }}>
      <span className="bk-puff" style={{ display: 'block' }}>
        <Image source={solved ? racerWin : racer} style={{ width: car, height: car * .9 }} contentFit="contain" />
      </span>
    </span>
    <Letter letter={syllable[1]} size={key} index={1} />
    {guide && !still && <span className="bk-guide" aria-hidden="true" style={{ position: 'absolute',
      left: key + car * .5, top: '59%', fontSize: Math.min(key * .55, travel * .22), pointerEvents: 'none' }}>👆</span>}
    {solved && <span style={{ ...center, position: 'absolute', left: key, width: narrow ? travel : space, pointerEvents: 'none' }}>
      <span className="bk-merged" style={{ ...center, height: Math.max(38, lane * .93), gap: 5, paddingInline: font * .4,
        background: T.white, borderRadius: SIZES.radiusRound, fontSize: font, color: T.sky.caption,
        boxShadow: speaking ? SIZES.shadowHint : SIZES.shadowSoapControl }}>
        <Pair syllable={syllable}/><Speaker size={Math.round(font * .68)}/>
      </span>
      {!still && stripes.map((color,i) => <span key={color} className="bk-spark" aria-hidden="true"
        style={{ position: 'absolute', ...{ '--angle': 60 * i + 'deg', '--spread': -lane * 1.18 + 'px' } }}>
        <Spark size={starSize * .7} color={color} />
      </span>)}
    </span>}
  </button>;
}
