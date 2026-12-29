import React, { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Image } from 'expo-image';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { isWordStep, type BubbleTurn } from './bubbleRounds';
import RainbowRun from './RainbowRun.web';

const soap = T.soap;
const ease = 'cubic-bezier(.2,.8,.25,1)';
const circle = SIZES.radiusRound;

function film(color: typeof soap.gold) {
  const { hue, ice, edge } = color;
  return [
    `radial-gradient(ellipse at 29% 15%,${soap.glint} 0 3%,transparent 10%)`,
    `radial-gradient(ellipse at 47% 42%,${soap.frost} 0%,${soap.film} 39%,transparent 69%)`,
    `radial-gradient(ellipse at 53% 55%,${ice} 0%,${ice} 46%,transparent 66%)`,
    `conic-gradient(from 25deg,${hue},${soap.skySheen} 15%,${edge} 27%,${soap.peach} 38%,${hue} 53%,${soap.lilac} 67%,${hue} 85%,${soap.peach})`,
  ].join(',');
}

type Origin = RefObject<HTMLButtonElement | null>;

type PearlProps = {
  buttonRef?: Origin;
  letter: string;
  index: number;
  size: number;
  lift: number;
  night: boolean;
  reduceMotion: boolean;
  won: boolean;
  picked: boolean;
  gold: boolean;
  wrong: boolean;
  misses: number;
  hint: boolean;
  hints: number;
  onPick: (letter: string) => void;
};

export function Pearl({ buttonRef, letter, index, size, lift, night, reduceMotion, won,
  picked, gold, wrong, misses, hint, hints, onPick }: PearlProps) {
  const shell = useRef<HTMLSpanElement>(null);
  const glint = useRef<SVGPathElement>(null);
  const entering = useRef(true);
  const color = picked && gold ? soap.gold : soap.colors[index];
  const feedback = wrong ? misses : hint ? hints : 0;
  useLayoutEffect(() => {
    // Блик оживает внутри плёнки, а буква и зона касания стоят на месте.
    if (won || reduceMotion) return;
    const flash = glint.current?.animate?.([
      { opacity: .68, transform: 'scale(.72)' }, { opacity: 1, transform: 'scale(1.12)', offset: .23 },
      { opacity: .68, transform: 'scale(.72)', offset: .47 }, { opacity: .68, transform: 'scale(.72)' },
    ], { duration: 3600, delay: index * 840, iterations: Infinity, easing: 'ease-in-out' });
    return () => flash?.cancel();
  }, [index, reduceMotion, won]);
  useLayoutEffect(() => {
    const node = shell.current;
    const enter = entering.current;
    entering.current = won;
    if (reduceMotion || !node?.animate) return;
    let anim: Animation;
    if (picked) {
      anim = node.animate([
        { transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.09)', opacity: 1, offset: .6 },
        { transform: 'scale(1.16)', opacity: 0 },
      ], { duration: gold ? 390 : 230, easing: ease });
    } else if (won) {
      anim = node.animate([{ opacity: 1 }, { opacity: .11 }], { duration: 230 });
    } else if (wrong) {
      anim = node.animate([
        { transform: 'none' }, { transform: 'scale(1.06,.81)' },
        { transform: 'scale(.91,1.08)' }, { transform: 'scale(1.03,.96)' }, { transform: 'none' },
      ], { duration: 500, easing: ease });
    } else if (hint) {
      anim = node.animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }],
        { duration: 680, iterations: 2 });
    } else {
      if (!enter) return;
      anim = node.animate([{ transform: 'scale(.86)', opacity: .5 }, { transform: 'none', opacity: 1 }],
        { duration: 340, delay: index * 45, easing: ease, fill: 'backwards' });
    }
    return () => anim.cancel();
  }, [picked, gold, won, wrong, feedback, hint, reduceMotion, index]);

  return (
    <button ref={buttonRef} type="button" aria-label={'Буква ' + letter} disabled={won} aria-pressed={picked}
      onClick={() => onPick(letter)}
      style={{ position: 'relative', top: lift * (index % 2 ? -1 : 1), padding: 0, border: 0, width: size, height: size,
        cursor: won ? 'default' : 'pointer', touchAction: 'manipulation', borderRadius: circle,
        color: color.letter, font: '900 ' + Math.floor(size * .59) + 'px/1 Nunito, sans-serif', background: 'transparent' }}>
      <span ref={shell} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
        borderRadius: circle, background: film(color), opacity: won ? picked ? 0 : .11 : 1,
        boxShadow: SIZES.shadowSoap(color.hue, night) + (hint ? ',' + SIZES.shadowHint : '') }}>
        <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke={T.white} strokeLinecap="round"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(' + [0, 9, -9, 4][index] + 'deg)' }}>
          <path d="M11 45A40 40 0 0 1 36 13" strokeWidth="5.6"/>
          <ellipse cx="46" cy="10" rx="3.1" ry="2.5" fill={T.white}/>
          <path d="M91 46Q94 76 63 89" strokeWidth="3.4" opacity=".86"/>
          <path d="M13 68Q22 90 47 93" strokeWidth="2.1" opacity=".67"/>
          <path ref={glint} style={{ transformOrigin: '76px 24px' }}
            d="M76 15Q77 23 84 24Q77 25 76 33Q75 25 68 24Q75 23 76 15" fill={T.white} stroke="none"/>
        </svg>
        <span style={{ position: 'relative' }}>{letter}</span>
        {(hint || wrong) && <span aria-hidden="true" style={{ position: 'absolute', top: '-4%', right: '-3%',
          color: wrong ? T.accentBlueDark : soap.star, background: T.surface, width: '27%', aspectRatio: '1',
          borderRadius: circle, fontSize: size * .2, display: 'grid', placeItems: 'center' }}>{wrong ? '↺' : '✦'}</span>}
        {!won && <span aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none',
          top: index % 2 ? '90%' : '0%', left: index % 2 ? '83%' : '1%',
          background: film(color), border: '1px solid ' + soap.peach, borderRadius: circle,
          width: '12%', aspectRatio: '1', opacity: .75 }}/>}
      </span>
    </button>
  );
}

type RewardProps = {
  origin: Origin;
  turn: BubbleTurn;
  target: string;
  width: number;
  height: number;
  night: boolean;
  reduceMotion: boolean;
  gold: boolean;
  rainbow: boolean;
};

function center(node: HTMLElement) {
  const b = node.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, size: b.width };
}

export function BubbleReward({ origin, turn, target, width, height, night, reduceMotion, gold, rainbow }: RewardProps) {
  const layer = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const specks = useRef<HTMLDivElement>(null);
  const [pictureReady, setPictureReady] = useState(false);
  const pearl = gold ? soap.gold : soap.colors[0];
  const partial = isWordStep(turn);
  const label = partial ? turn.example.word.slice(0, turn.step + 1).padEnd(3, '·') : turn.example.word;
  const horizontal = height < 240 && width > height * 1.6;
  const arch = rainbow ? Math.min(136, height * (horizontal ? .48 : .29), width * .32) : 0;
  const picture = Math.max(50, Math.min(262, width * (horizontal ? .31 : .66),
    horizontal ? height - 12 : (height - arch) * .68));
  const wordWidth = horizontal && !partial ? width - picture - 66 : width - 58;
  const font = Math.floor(partial
    ? Math.min(84, wordWidth / 3.25, height * .5)
    : Math.min(52, wordWidth / (label.length * .84), height * (horizontal ? .28 : .18)));
  const accent = night ? T.nightVowel : T.cloudCard.vowels[0];
  const delay = gold ? 210 : 60;

  useLayoutEffect(() => {
    const start = origin.current;
    const line = word.current;
    const box = layer.current;
    if (!start || !box || !line?.animate || reduceMotion) return;
    const from = center(start);
    const bounds = box.getBoundingClientRect();
    const animations: Animation[] = [];
    if (art.current) {
      const to = center(art.current);
      animations.push(art.current.animate([
        { transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(.14)`, opacity: 0 },
        { transform: 'scale(1.07)', opacity: 1, offset: .78 }, { transform: 'none', opacity: 1 },
      ], { duration: 580, easing: ease, delay, fill: 'backwards' }));
      if (turn.mode === 'word') {
        animations.push(art.current.animate([
          { transform: 'none' }, { transform: 'scale(1.07,.91) translateY(3%)', offset: .2 },
          { transform: 'translateY(-7%) rotate(-5deg)', offset: .54 }, { transform: 'none' },
        ], { delay: delay + 580, duration: 560, easing: 'ease-in-out' }));
      }
    }
    for (const char of line.querySelectorAll('b')) {
      const to = center(char);
      const x = from.x - to.x, y = from.y - to.y;
      const scale = parseFloat(getComputedStyle(start).fontSize) / parseFloat(getComputedStyle(char).fontSize);
      animations.push(char.animate([
        { transform: `translate(${x}px,${y}px) scale(${scale})`, color: getComputedStyle(start).color },
        { transform: `translate(${x * .52}px,${y * .54 - 22}px) scale(1.6)`, offset: .55 },
        { transform: 'none', color: accent },
      ], { duration: 640, easing: 'cubic-bezier(.55,.05,.22,1)', delay, fill: 'backwards' }));
    }
    Array.from(specks.current?.children ?? []).forEach((el, i, all) => {
      const angle = Math.PI * 2 * i / all.length;
      const distance = from.size * (.56 + (i % 3) * .12);
      const x = from.x - bounds.left, y = from.y - bounds.top;
      const dx = Math.sin(angle) * distance, dy = Math.cos(angle) * distance;
      animations.push(el.animate([
        { transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${x + dx * .8}px,${y + dy * .8}px)`, opacity: 1, offset: .54 },
        { transform: `translate(${x + dx}px,${y + dy + (night ? -30 : 18)}px) scale(.45)`, opacity: 0 },
      ], { duration: (night ? 810 : 570) + (i % 4) * 70, delay, easing: 'ease-out' }));
    });
    return () => animations.forEach(a => a.cancel());
  }, [origin, reduceMotion, delay, accent, turn.mode, night]);

  return (
    <div ref={layer} style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center',
      flexDirection: horizontal ? 'row' : 'column', gap: horizontal ? 14 : 8, pointerEvents: 'none', overflow: 'hidden' }}>
      {rainbow && !horizontal && <RainbowRun height={arch} reduceMotion={reduceMotion}/>}
      {!partial && <div ref={art} style={{ position: 'relative', borderRadius: circle, boxSizing: 'border-box', width: picture, height: picture,
        background: pictureReady ? T.white : film(pearl), border: '5px solid ' + (gold ? T.accentGold : T.cloudCard.mist),
        overflow: 'hidden', boxShadow: SIZES.shadowSoapControl }}>
        {!pictureReady && <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'grid',
          placeItems: 'center', font: '900 ' + picture * .55 + 'px/1 Nunito, sans-serif', color: pearl.letter }}>
          {target}
        </span>}
        <Image source={turn.example.image} accessibilityLabel={label} contentFit="contain" transition={0}
          onLoad={() => setPictureReady(true)}
          style={{ width: '100%', height: '100%', opacity: pictureReady ? 1 : 0 }} priority="high"/>
      </div>}
      <div style={{ display: 'grid', justifyItems: 'center', gap: 5 }}>
        {rainbow && horizontal && <RainbowRun height={arch} reduceMotion={reduceMotion}/>}
        <div ref={word} aria-label={label} style={{ borderRadius: SIZES.radiusXl, background: T.surface,
          padding: '7px 16px', color: night ? T.nightText : T.sky.ink, font: '900 ' + font + 'px/1.1 Nunito, sans-serif',
          boxShadow: SIZES.shadowSoapControl, whiteSpace: 'nowrap', letterSpacing: partial ? '.14em' : 'normal' }}>
          {Array.from(label.toUpperCase(), (ch, i) => ch === target
            ? <b key={i} style={{ display: 'inline-block', fontWeight: 900, color: accent }}>{ch}</b> : ch)}
        </div>
      </div>
      {!reduceMotion && <div ref={specks} aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 15 }, (_, i) => {
          const firefly = night && i % 3 !== 0;
          const star = !firefly && (gold || i % 3 === 0);
          const diameter = firefly ? 5 + i % 4 : 10 + i % 6;
          return <span key={i} style={{ position: 'absolute', left: 0, top: 0, opacity: 0,
            background: firefly ? T.white : star ? undefined : film(soap.colors[i % 4]),
            boxShadow: firefly ? SIZES.shadowFirefly : undefined, color: i % 2 ? soap.star : soap.peach,
            borderRadius: circle, width: diameter, height: diameter, fontSize: 17 + i % 8 }}>
            {star ? '✦' : ''}
          </span>;
        })}
      </div>}
    </div>
  );
}
