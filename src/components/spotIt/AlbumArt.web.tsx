import React from 'react';
import { Image } from 'expo-image';
import type { SpotObject } from '../../data/spotItData';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { Spark } from '../missingLetter/StarArt.web';

export const row = { display: 'flex', justifyContent: 'center', alignItems: 'center' } as const;

export function Picture({ item, size }: { item: SpotObject; size: number }) {
  return (
    <span aria-hidden="true" style={{
      ...row, width: size, height: size, pointerEvents: 'none', flexShrink: 0,
      borderRadius: size > 130 ? SIZES.radiusPicture : SIZES.radiusMd, overflow: 'hidden',
      mixBlendMode: 'multiply',
    }}>
      {item.image != null
        ? <Image source={item.image} contentFit="contain" draggable={false} transition={0}
            style={{ width: size, height: size }} />
        : <span style={{ fontSize: Math.floor(size * .72) }}>{item.emoji}</span>}
    </span>
  );
}

export function Word({ word, size }: { word: string; size: number }) {
  return (
    <span style={{ ...row, fontSize: size, lineHeight: 1.16, fontWeight: 900, whiteSpace: 'nowrap', color: T.sky.ink }}>
      <span style={{ color: T.cloudCard.vowels[0], background: T.lostStar.sun, borderRadius: SIZES.radiusSm,
        padding: '0 .11em', marginRight: '.045em', fontSize: '1.12em' }}>{word[0]}</span>
      {word.slice(1)}
    </span>
  );
}

export function Paw({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 42 42" fill={T.sky.question}>
      <ellipse cx="15" cy="10" rx="4" ry="6" transform="rotate(-12 15 10)"/>
      <ellipse cx="27" cy="10" rx="4" ry="6" transform="rotate(12 27 10)"/>
      <ellipse cx="6" cy="19" rx="4" ry="5.6" transform="rotate(-22 6 19)"/>
      <ellipse cx="36" cy="19" rx="4" ry="5.6" transform="rotate(22 36 19)"/>
      <path d="M21 18c5 0 8 5 12 10 5 8-2 12-8 9q-4-2-8 0C11 40 4 36 9 28c4-5 7-10 12-10"/>
    </svg>
  );
}

export function Lens({ size = 32 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" strokeLinecap="round">
      <path d="M28 28L42 42" stroke={T.lostStar.keys[3].ink} strokeWidth="10"/>
      <path d="M30 30L42 42" stroke={T.lostStar.keys[3].base} strokeWidth="6"/>
      <circle cx="19" cy="19" r="16.5" fill={T.soap.gold.hue} stroke={T.lostStar.goldInk} strokeWidth="1.8"/>
      <circle cx="19" cy="19" r="12" fill={T.soap.colors[0].ice} stroke={T.sky.caption} strokeWidth="2"/>
      <path d="M11 19q1-7 8-8" stroke={T.white} fill="none" strokeWidth="3.6"/>
      <path d="M26 20q0 5-6 6" stroke={T.soap.colors[0].hue} fill="none" strokeWidth="2.5"/>
    </svg>
  );
}

export function Bulb() {
  const rim = T.lostStar.goldInk;
  return (
    <svg aria-hidden="true" width="32" height="34" viewBox="0 0 44 48" fill="none"
      stroke={rim} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 1v4M3 21h4m30 0h4M7 6l4 4m26-4-4 4" stroke={T.lostStar.toasted} strokeWidth="3.5"/>
      <path d="M16 35c0-6-6-7-6-15a12 12 0 0 1 24 0c0 8-6 9-6 15Z" fill={T.lostStar.honey}/>
      <path d="M22 34V24m-4-4 4 4 4-4"/>
      <path d="M15 19q1-5 6-6" stroke={T.white} strokeWidth="3"/>
      <path d="M16 35h12v5q-6 10-12 0Z" fill={T.soap.colors[0].ice} stroke={T.sky.caption}/>
      <path d="M17 39h10" stroke={T.sky.caption}/>
    </svg>
  );
}

export function Tick({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48">
      <circle cx="24" cy="24" r="22" fill={T.vocab.grades[1].ink} stroke={T.white} strokeWidth="3"/>
      <path d="m13 24 7 7 15-16" stroke={T.white} fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

/** Локальные искры: рисунок и соседние карточки всё время остаются видны. */
export function Fireworks({ radius, win = false }: { radius: number; win?: boolean }) {
  const count = win ? 24 : 10;
  return (
    <span aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none', left: '50%', top: '50%', zIndex: 5 }}>
      {Array.from({ length: count }, (_, i) => {
        const angle = 2 * Math.PI * i / count;
        const d = radius * (.86 + (i % 3) * .17);
        const delta = { '--spot-x': Math.cos(angle) * d + 'px', '--spot-y': Math.sin(angle) * d + 'px' };
        const color = i % 3 === 0 ? T.soap.star : T.soap.stripes[i % T.soap.stripes.length];
        return (
          <span key={i} style={{ ...delta, ...row, position: 'absolute', opacity: 0,
            animation: 'spot-spark .82s ease-out ' + (i % 6) * 47 + 'ms both' }}>
            <Spark size={Math.max(12, Math.min(34, radius * .2))} color={color} />
          </span>
        );
      })}
    </span>
  );
}
