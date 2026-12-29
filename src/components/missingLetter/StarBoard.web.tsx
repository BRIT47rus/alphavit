import React, { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Image } from 'expo-image';
import { View } from 'react-native';
import { pemuchkaFor } from '../../data/pemuchka';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { type StarRound, starLayout } from './starRounds';
import { Arrival, centerOf, controlStyle, type Point, Spark, Speaker, Star } from './StarArt.web';

const c = T.lostStar;
const cat = require('../../../assets/images/mascot-game/cat-peek-right-book-9.webp');

type BoardProps = {
  round: StarRound;
  step: number;
  solved: boolean;
  busy: boolean;
  hint: number;
  wrong: string;
  night: boolean;
  still: boolean;
  picture: RefObject<HTMLButtonElement | null>;
  onPick: (letter: string, from: Point) => void;
  origins: Point[];
  onNext: () => void;
  onHint: () => void;
  onWord: () => void;
  onFact: () => void;
  onRepeat: () => void;
};

function Picture({ game, size }: { game: BoardProps; size: number }) {
  const { picture, round, busy, onNext, onWord, onFact, solved, still } = game;
  const { word, emoji } = round.puzzle;
  const secret = round.mode === 'mystery' && !solved;
  const fact = pemuchkaFor(word);
  const [ready, setReady] = useState(false);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const ignoreClick = useRef(false);
  const radius = size > 200 ? SIZES.radiusPicture : SIZES.radiusXl;
  const tab = Math.max(44, Math.min(60, Math.floor(size * .23)));
  const sway = () => {
    if (still) return;
    picture.current?.animate?.([{ transform: 'none' }, { transform: 'scale(1.045) rotate(-2deg)' },
      { transform: 'none' }], { duration: 390, easing: 'ease-out' });
  };
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 3, borderRadius: radius,
        background: solved ? c.honey : c.lavender, transform: 'rotate(-6deg)', border: '3px solid ' + T.white }}/>
      {solved && <div aria-hidden="true" style={{ position: 'absolute', width: size * .5, height: size * .42, top: '9%', right: '-20%' }}>
        <Image source={cat} contentFit="contain" transition={0} style={{ width: '100%', height: '100%' }}/>
      </div>}
      <button ref={picture} type="button" disabled={busy} aria-label={secret ? 'Послушать секретное слово' : word + ', нажми, чтобы услышать слово'}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          ignoreClick.current = false;
          gesture.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => { gesture.current = null; }}
        onPointerUp={e => {
          const g = gesture.current;
          if (!g || !e.isPrimary) return;
          gesture.current = null;
          const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
          ignoreClick.current = dx > 14 || dy > 14;
          if (dx > 56 && dx > dy) onNext();
        }}
        onClick={e => {
          if (e.detail && ignoreClick.current) return;
          sway();
          onWord();
        }}
        style={{ ...controlStyle, touchAction: 'pan-y', position: 'relative', width: size, height: size, overflow: 'hidden',
          color: c.keys[0].ink,
          background: secret || !ready ? 'linear-gradient(145deg,' + c.sky + ',' + c.lavender + ')' : T.white,
          borderRadius: radius, boxShadow: SIZES.shadowSticker, border: '5px solid ' + T.white }}>
        <div style={{ pointerEvents: 'none', position: 'absolute', inset: 0 }}>
          {(!ready || secret) && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
            <Speaker size={size * .43}/>
          </div>}
          <Image source={emoji} priority="high" onLoad={() => setReady(true)} contentFit="contain" transition={0}
            accessible={false} style={{ width: '100%', height: '100%', opacity: ready && !secret ? 1 : 0 }} />
        </div>
      </button>
      {!secret && <span aria-hidden="true" style={{ ...controlStyle, pointerEvents: 'none', position: 'absolute',
        bottom: -5, right: -5, width: tab, height: tab, color: T.accentBlueDark }}>
        <Speaker size={tab * .6}/>
      </span>}
      {!secret && fact && <button type="button" style={{ ...controlStyle, position: 'absolute', left: -5, bottom: -5,
        fontSize: tab * .52, width: tab, height: tab }} disabled={busy}
        aria-label={'Почемучка: ' + fact.question} onClick={onFact}>🔎</button>}
      <span style={{ position: 'absolute', pointerEvents: 'none', left: '-6%', top: '1%' }}>
        <Spark size={size * .16} color={T.white}/>
      </span>
      <span style={{ position: 'absolute', pointerEvents: 'none', right: '-4%', top: '-6%' }}>
        <Spark size={size * .14} color={c.honey}/>
      </span>
    </div>
  );
}

type KeyProps = {
  letter: string; index: number; size: number; target: RefObject<HTMLButtonElement | null>;
  game: BoardProps; over: (active: boolean) => void;
};
function LetterTile({ letter, index, size, target, game, over }: KeyProps) {
  const { round, step, busy, wrong, hint, onPick, still } = game;
  const button = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null);
  const suppress = useRef(false);
  const color = c.keys[index];
  const lit = letter === round.puzzle.word[round.holes[step]] && hint > 0;
  const wobble = wrong === letter;
  const inside = (x: number, y: number) => {
    const b = target.current?.getBoundingClientRect();
    return !!b && x >= b.left - 19 && x <= b.right + 19 && y >= b.top - 19 && y <= b.bottom + 19;
  };
  const reset = (el: HTMLButtonElement) => {
    drag.current = null;
    el.style.transform = '';
    el.style.zIndex = '';
    over(false);
  };
  useLayoutEffect(() => {
    const node = button.current;
    if (!node?.animate || still || (!lit && !wobble)) return;
    const a = wobble ? node.animate([
      { transform: 'none' }, { transform: 'translateX(5px) rotate(6deg)' },
      { transform: 'translateX(-5px) rotate(-6deg)' }, { transform: 'none' },
    ], { duration: 340 }) : node.animate([
      { transform: 'none' }, { transform: 'translateY(-6px)' }, { transform: 'none' },
    ], { duration: 630, iterations: 2 });
    return () => a.cancel();
  }, [lit, wobble, hint, still]);
  return (
    <button ref={button} type="button" disabled={busy} aria-label={'Буква ' + letter}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        suppress.current = false;
        e.currentTarget.getAnimations?.().forEach(a => a.cancel());
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        if (!still) e.currentTarget.style.transform = 'translateY(3px) scale(.96)';
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || d.pointer !== e.pointerId) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 10) return;
        d.moved = true;
        e.currentTarget.style.zIndex = '10';
        e.currentTarget.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        over(inside(e.clientX, e.clientY));
      }}
      onPointerUp={e => {
        const d = drag.current;
        if (!d || d.pointer !== e.pointerId) return;
        const el = e.currentTarget;
        const from = centerOf(el);
        suppress.current = d.moved;
        reset(el);
        if (!d.moved) return;
        const accepted = inside(e.clientX, e.clientY);
        if (accepted) onPick(letter, from);
        if ((!accepted || letter !== round.puzzle.word[round.holes[step]]) && !still) {
          const home = centerOf(el);
          el.animate?.([{ translate: (from.x - home.x) + 'px ' + (from.y - home.y) + 'px' }, { translate: '0' }],
            { duration: 240, easing: 'ease-out' });
        }
      }}
      onLostPointerCapture={e => { if (drag.current?.pointer === e.pointerId) reset(e.currentTarget); }}
      onClick={e => { if (!e.detail || !suppress.current) onPick(letter, centerOf(e.currentTarget)); }}
      style={{ ...controlStyle, touchAction: 'none', position: 'relative', width: size, height: size,
        borderRadius: size > 84 ? SIZES.radiusXl : SIZES.radiusMd, color: color.ink,
        border: '3px solid ' + T.white, lineHeight: 1, fontSize: Math.floor(size * .64),
        background: 'linear-gradient(165deg,' + color.top + ',' + color.base + ' 84%)',
        boxShadow: SIZES.shadowPuzzleKey(color.edge) + (lit ? ',' + SIZES.shadowHint : '') }}>
      <span style={{ pointerEvents: 'none', position: 'absolute', height: '8%', width: '27%', left: '12%',
        top: '7%', borderRadius: SIZES.radiusRound, background: c.glare, transform: 'rotate(-9deg)' }}/>
      {letter}
      {(lit || wobble) && <span aria-hidden="true" style={{ pointerEvents: 'none', position: 'absolute', top: '-14%', right: '-12%',
        borderRadius: SIZES.radiusRound, background: T.surface, width: size * .4, height: size * .4, display: 'grid',
        placeItems: 'center', fontSize: size * .27, color: T.accentBlueDark }}>
        {lit ? <Star size={size * .38} still={still}/> : '↺'}
      </span>}
    </button>
  );
}

export default function StarBoard(game: BoardProps) {
  const { round, solved, still, busy, step, hint, night, onHint, onNext, onRepeat, origins } = game;
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [over, setOver] = useState(false);
  const active = useRef<HTMLButtonElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const l = starLayout(box.width, box.height, round);
  const ink = night ? T.nightText : T.sky.ink;
  const sleeping = night ? c.deepSlot : c.sky;
  const choices = round.choices[step] ?? [];
  useLayoutEffect(() => {
    if (still || !solved || !word.current?.animate) return;
    const wave = Array.from(word.current.children).map((el, i) => el.animate([
      { transform: 'none' }, { transform: 'translateY(-6px)' }, { transform: 'none' },
    ], { duration: 390, delay: 530 + i * 58 }));
    return () => wave.forEach(a => a.cancel());
  }, [solved, still]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      onLayout={({ nativeEvent: { layout } }) => setBox(b => b.width === layout.width && b.height === layout.height ? b : layout)}>
      {box.width > 0 && box.height > 0 && <div style={{ display: 'flex', flexDirection: l.split ? 'row' : 'column',
        alignItems: 'center', justifyContent: 'center', gap: l.split ? l.gap : l.rowGap }}>
        <Picture key={round.puzzle.word} size={l.picture} game={game}/>
        <div style={{ width: l.column, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: l.rowGap }}>
          <div ref={word} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: l.line, paddingInline: 13, borderRadius: SIZES.radiusRound, background: T.surface,
            boxShadow: SIZES.shadowSticker, font: '900 ' + l.font + 'px/1 Nunito, sans-serif', color: ink }}>
            {[...round.puzzle.word].map((ch, index) => {
              const i = round.holes.indexOf(index);
              const current = i === step;
              const filled = i < step;
              if (i < 0) return <span key={index} style={{ textAlign: 'center', width: l.letter }}>{ch}</span>;
              return <button type="button" key={index} ref={current ? active : undefined}
                aria-label={current ? 'Пропущенная буква' : !filled ? 'Следующая звёздочка' : solved ? 'Повторить букву ' + ch + ' и слово ' + round.puzzle.word : 'Найдена буква ' + ch}
                disabled={busy || (!current && !solved)} onClick={solved ? onRepeat : onHint}
                style={{ ...controlStyle, position: 'relative', width: l.slot, height: l.slot, padding: 0,
                  background: filled ? 'transparent' : current && (hint || over) ? c.starSlot : sleeping,
                  border: filled ? 0 : '2px dashed ' + (current ? c.toasted : c.deepEdge),
                  boxShadow: filled ? 'none' : SIZES.shadowStarSlot, cursor: current || solved ? 'pointer' : 'default' }}>
                {filled ? <Arrival origin={origins[i]} letter={ch} size={l.slot * .91} font={l.font} still={still}/>
                  : current && hint ? <span style={{ color: c.goldInk, fontSize: l.font, lineHeight: 1 }}>{ch}</span>
                  : <Star size={l.slot * (current ? .94 : .8)} asleep={!current} still={still}/>}
              </button>;
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: l.key, gap: l.spacing }}>
            {choices.map((letter, i) => <LetterTile key={step + letter} index={i} size={l.key}
              letter={letter} game={game} target={active} over={setOver}/>)}
            {solved && <React.Fragment>
              <button type="button" disabled={busy} aria-label="Повторить букву и слово" onClick={onRepeat}
                style={{ ...controlStyle, width: 50, height: 50 }}><Speaker size={28}/></button>
              <button type="button" disabled={busy} aria-label="Дальше, следующее задание" onClick={onNext}
                style={{ ...controlStyle, height: 50, paddingInline: 22, fontSize: 21, color: c.keys[2].ink,
                  background: 'linear-gradient(' + c.keys[2].top + ',' + c.keys[2].base + ')',
                  boxShadow: SIZES.shadowPuzzleKey(c.keys[2].edge), opacity: busy ? .65 : 1 }}>
                {busy ? 'Верно!' : 'Далее →'}
              </button>
            </React.Fragment>}
          </div>
        </div>
      </div>}
    </View>
  );
}
