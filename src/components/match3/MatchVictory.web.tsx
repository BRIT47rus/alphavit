import { Image } from 'expo-image';
import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { getBuildWordImage } from '../../data/buildWordImages';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { Spark, Speaker, Star } from '../missingLetter/StarArt.web';

type Props = {
  tiles: readonly { letter: string; word: string; emoji: string; image: number | string | null }[];
  letters: boolean;
  still: boolean;
  onListen: (index: number) => void;
  onNext: () => void;
  onExit: () => void;
};

const c = T.lostStar;
const winStyles = `
.m3-prize {
  position:absolute; inset:0; z-index:100; display:grid; place-items:center;
  grid-template: minmax(0,1fr) / minmax(0,1fr); padding:10px; background:${c.veiling};
}
.m3-prize section {
  display:flex; flex-direction:column; align-items:center; gap:14px;
  box-sizing:border-box; max-height:100%; width:min(100%,560px); overflow:auto; overscroll-behavior:contain;
  padding:18px 16px 24px; font:900 18px/1.2 Nunito,sans-serif; color:${T.accentBlueDark};
  background:${T.surface}; border:3px solid ${c.sky}; border-radius:${SIZES.radiusXl}px;
  box-shadow:${SIZES.shadowSticker};
}
.theme-night .m3-prize section {border-color:${c.deepEdge}}
.m3-prize header, .m3-prize footer, .m3-prize output, .m3-prize button {
  display:flex; flex:none; justify-content:center; align-items:center; gap:8px;
}
.m3-prize header {flex-direction:column; gap:2px}
.m3-prize h2 {margin:0; font:inherit; font-size:clamp(23px,5vw,32px); text-align:center}
.m3-prize .m3-medal {
  position:relative; display:grid; place-items:center; width:114px; height:114px;
  background:repeating-conic-gradient(${c.honey} 0deg 8deg,transparent 8deg 20deg);
  border-radius:${SIZES.radiusRound}px;
}
.m3-medal > svg {width:83%; height:83%}
.m3-medal > span {position:absolute; display:grid}
.m3-prize button {
  position:relative; font:inherit; color:${T.sky.ink}; padding:0; border:0;
  min-width:44px; min-height:44px; cursor:pointer; touch-action:manipulation;
  border-radius:${SIZES.radiusMd}px; background:${c.sky}; box-shadow:${SIZES.shadowPuzzleKey(c.skyEdge)};
}
.m3-prize button:focus-visible {outline:3px solid ${T.accentBlueDark}; outline-offset:3px}
.m3-prize button:active {transform:translateY(3px); box-shadow:${SIZES.shadowStarSlot} !important}
.m3-treasure {display:grid; width:100%; grid-template-columns:repeat(6,minmax(44px,1fr)); gap:10px}
.m3-treasure button {aspect-ratio:1; font-size:clamp(26px,7vw,42px); line-height:1}
.m3-treasure button[aria-pressed=true] {outline:3px solid ${c.toasted}; outline-offset:-2px}
.m3-treasure button > span {
  display:grid; place-items:center; position:absolute; right:-3px; bottom:-3px;
  width:43%; height:43%; border-radius:${SIZES.radiusRound}px; font-size:18px;
  background:${T.white}; box-shadow:${SIZES.shadowSoapControl}; pointer-events:none;
}
.m3-prize output {margin-top:4px; color:${T.textPrimary}; font-size:clamp(15px,4.8vw,19px)}
.m3-prize footer {gap:16px}
.m3-prize footer button {width:54px; height:54px}
.m3-prize footer .m3-again {
  font-size:23px; color:${c.keys[2].ink}; width:auto; padding-inline:22px;
  background:linear-gradient(${c.keys[2].top},${c.keys[2].base});
  box-shadow:${SIZES.shadowPuzzleKey(c.keys[2].edge)};
}
@media(max-width:470px) {
  .m3-prize section {max-width:340px; padding:12px 10px 20px; gap:13px}
  .m3-treasure {grid-template-columns:repeat(3,minmax(44px,1fr)); max-width:237px; row-gap:13px}
  .m3-treasure button {font-size:36px}
  .m3-prize .m3-medal {width:76px; height:76px}
}
@media(max-height:470px) {
  .m3-prize section {padding:10px 12px 18px; gap:10px}
  .m3-prize header {flex-direction:row; gap:20px}
  .m3-prize h2 {font-size:23px}
  .m3-prize .m3-medal {width:56px; height:56px}
  .m3-treasure {max-width:418px}
  .m3-prize footer button {height:46px}
}
@media(prefers-reduced-motion:no-preference) {
  @keyframes m3-medal-in {0% {transform:scale(.55) rotate(-16deg)} 66% {transform:scale(1.07) rotate(6deg)}}
  @keyframes m3-medal-spark {0%,100% {transform:scale(.68)} 50% {transform:scale(1.12) rotate(12deg)}}
  .m3-prize[data-animate=true] .m3-medal {animation:m3-medal-in .52s ease-out}
  .m3-prize[data-animate=true] .m3-medal > span {animation:m3-medal-spark 1.1s ease-in-out 3}
}
`;

export default function MatchVictory({ tiles, letters, still, onListen, onNext, onExit }: Props) {
  const next = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const title = useId();
  useLayoutEffect(() => {
    const button = next.current;
    if (!button) return;
    const previous = button.ownerDocument.activeElement;
    button.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return <div className="m3-prize" data-animate={!still}>
    <style>{winStyles}</style>
    <section role="dialog" aria-modal="true" aria-labelledby={title} onKeyDown={e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onExit();
      }
      if (e.key !== 'Tab') return;
      const first = e.currentTarget.querySelector('button');
      if (e.shiftKey && e.target === first) {
        e.preventDefault();
        next.current?.focus();
      } else if (!e.shiftKey && e.target === next.current) {
        e.preventDefault();
        first?.focus();
      }
    }}>
      <header>
        <div className="m3-medal" aria-hidden="true">
          <Star size={90} still={still}/>
          {[[-16, 26], [100, 57], [-7, 70], [92, 4]].map(([x, y], i) =>
            <span key={i} style={{ left: x + '%', top: y + '%', animationDelay: i * .18 + 's' }}>
              <Spark size={i % 2 ? 16 : 12} color={i % 2 ? c.toasted : c.keys[3].base}/>
            </span>)}
        </div>
        <h2 id={title}>{letters ? 'Все буквы собраны!' : 'Все картинки собраны!'}</h2>
      </header>
      <div className="m3-treasure">
        {tiles.map((tile, i) => {
          const color = c.keys[i % c.keys.length];
          const image = tile.image ?? getBuildWordImage(tile.word);
          const picture = image != null ? <Image source={image} contentFit="contain" transition={0}
            style={{ width: '84%', height: '84%' }}/> : tile.emoji;
          return <button key={i} type="button" aria-pressed={i === selected}
            aria-label={'Послушать. Буква ' + tile.letter + ', ' + tile.word}
            onClick={() => { setSelected(i); onListen(i); }}
            style={{ color: color.ink, background: 'linear-gradient(' + color.top + ',' + color.base + ')',
              boxShadow: SIZES.shadowPuzzleKey(color.edge) }}>
            {letters ? <>{tile.letter}<span aria-hidden="true">{picture}</span></> : picture}
          </button>;
        })}
      </div>
      <output>
        <Speaker size={22}/>
        {selected === null ? 'Нажми и послушай' : tiles[selected].letter + ' — ' + tiles[selected].word}
      </output>
      <footer>
        <button type="button" aria-label="Выйти из игры" onClick={onExit}>
          <svg width="28" height="28" aria-hidden="true" viewBox="0 0 32 32" fill="currentColor">
            <path d="M2 15L14 4Q16 2 18 4L30 15Q31 17 28 17H26V27H19V20H13V27H6V17H4Q1 17 2 15"/>
          </svg>
        </button>
        <button className="m3-again" type="button" ref={next} onClick={onNext}>
          Ещё раз
          <svg width="26" height="26" aria-hidden="true" viewBox="0 0 28 28" fill="currentColor">
            <path d="M6 5Q6 2 9 4L23 12Q26 14 23 16L9 24Q6 26 6 23Z"/>
          </svg>
        </button>
      </footer>
    </section>
  </div>;
}
