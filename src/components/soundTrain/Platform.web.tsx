import React, { useEffect, useRef, useState } from 'react';
import { type ParovozikRound, type ParovozikPos, PAROVOZIK_POS_NAMES } from '../../data/parovozik';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';
import { useThemeMode } from '../../utils/themeMode';
import { CargoPicture, Engine, Wagon } from '../SoundTrain';
import { Spark, Speaker, Star } from '../missingLetter/StarArt.web';
import { Hand, TicketButton, Tracks, TrainIntro, row, stops, ink } from './TrainArt.web';

type Props = {
  width: number; height: number; still: boolean; round?: ParovozikRound;
  selected: boolean; solved: boolean; misses: number; hint: ParovozikPos | null; last: boolean; first: boolean;
  onListen: () => void; onStart: () => void; onToggle: () => void;
  onInspect: (pos: ParovozikPos) => void; onDrop: (pos: ParovozikPos) => void;
  onWord: () => void; onSound: () => void; onNext: () => void;
};

const css = `
.pt-screen { font: 900 18px/1.2 Nunito,sans-serif; position:relative; flex:1; min-height:0;
  box-sizing:border-box; user-select:none; -webkit-user-select:none; }
.pt-btn { font: inherit; margin:0; border:none; padding:0; color:inherit; border-radius:${S.radiusRound}px;
  background:none; cursor:pointer; touch-action:manipulation; min-height:44px; min-width:44px;
  -webkit-tap-highlight-color:transparent; -webkit-touch-callout:none; }
.pt-btn:focus-visible {outline:3px solid ${T.cloudCard.gold}; outline-offset:3px}
.pt-btn:enabled:active {translate:0 2px}
.pt-btn > * {pointer-events:none}
.pt-btn:disabled {cursor:default}
.pt-move .pt-btn {transition:translate .16s,box-shadow .16s}
@media (hover:hover) { .pt-move .pt-btn:enabled:not(:active):hover {translate:0 -3px} }
@keyframes pt-example {
  0%,15%,100% { transform:translate(0,0) scale(1); opacity:1 }
  26% { transform:translate(-12%,-10%) scale(1.05) }
  52% { transform:translate(-144%,-68%) scale(.87) }
  68%,78% { transform:translate(-214%,-152%) scale(.72); opacity:1 }
  85% { transform:translate(-214%,-152%) scale(.45);opacity:0 }
  86% { transform:translate(0,0) scale(.8);opacity:0 }
}
@keyframes pt-drag {
  0%,12% {transform:translate(0,0) rotate(-17deg);opacity:0}
  24%,36% {transform:translate(-12%,-9%) rotate(-17deg);opacity:1}
  75% {transform:translate(-30%,-160%) rotate(-12deg);opacity:1}
  88%,100% {transform:translate(-30%,-177%) rotate(-12deg);opacity:0}
}
@keyframes pt-pop {0% {transform:scale(.7);opacity:.2} 70%{transform:scale(1.045)}100%{transform:scale(1);opacity:1}}
@keyframes pt-train {0%{transform:translateX(19%);opacity:.25} 100%{transform:translateX(0);opacity:1}}
@keyframes pt-help {50%{transform:translateY(-5%) scale(1.06)}}
@keyframes pt-bump {0%,100%{transform:translateY(0)} 50% {transform:translateY(-7%)}}
@keyframes pt-no {25%{transform:translateX(-5%)}75%{transform:translateX(5%)}}
@keyframes pt-spark {0%{transform:translate(0,0) scale(.35);opacity:0} 25%{opacity:1} 100%{transform:translate(var(--dx),var(--dy)) rotate(42deg) scale(1);opacity:0}}
`;

export function Journey({ count, total, solved }: { count: number; total: number; solved: boolean }) {
  return (
    <div style={{ ...row, flexDirection:'column', gap: 4, padding: '4px 12px 6px', background: T.surface,
      borderRadius: S.radiusLg, color:T.accentBlueDark, font:'900 clamp(14px, 2.5vw, 18px)/1.1 Nunito, sans-serif',
      boxShadow:S.shadowSoapControl }}>
      <span>Груз {count + 1} из {total}</span>
      <div aria-hidden="true" style={{ ...row, gap:3 }}>
        {Array.from({ length: total }, (_,i) => (
          <span key={i} style={{ width:'clamp(6px, 1.65vw, 12px)', height:7, borderRadius:S.radiusSm,
            background: i < count || (i === count && solved) ? T.vocab.grades[1].edge : i === count ? T.cloudCard.gold : T.sky.keyShade }}/>
        ))}
      </div>
    </div>
  );
}

function Celebration({ width }: {width: number}) {
  return (
    <div aria-hidden="true" style={{ position:'absolute', left:'50%', top:'38%', pointerEvents:'none' }}>
      {Array.from({ length: 10 }, (_,i) => {
        const angle=i*Math.PI/5, d=width*(.63 + (i % 2)*.23);
        const offset = { '--dx': Math.cos(angle) * d + 'px', '--dy': Math.sin(angle) * d + 'px' };
        return <div key={i} style={{ position:'absolute', opacity:0, ...offset,
          animation:`pt-spark .82s ${i*25}ms ease-out both` }}>
          <Spark size={Math.max(14,width*.15)} color={[T.lostStar.honey, T.white, T.soap.colors[1].hue][i%3]}/>
        </div>;
      })}
    </div>
  );
}

export function Station({ width, height, still, ...game }: Props) {
  const night = useThemeMode() === 'night';
  const colors = {
    '--pt-start': night ? T.sky.starlight : ink[1],
    '--pt-mid': night ? T.lostStar.lavender : ink[2],
    '--pt-end': night ? T.soap.colors[2].ice : ink[3],
    '--pt-ink': night ? T.sky.starlight : T.vocab.blue,
  };
  return (
    <div className={still ? '' : 'pt-move'} style={{display:'flex',flex:1,minHeight:0,flexDirection:'column', ...colors}}>
      <style>{css}</style>
      {game.round ? <Board key={game.round.word} {...game} width={width} height={height} round={game.round} still={still}/>
        : <TrainIntro width={width} height={height} still={still} onStart={game.onStart} onListen={game.onListen}/>}
    </div>
  );
}

type Drag = { id: number; x: number; y: number; moved: boolean };
function Board({ width, height, still, round, solved, selected, first, hint, misses, last,
  onDrop, onToggle, onInspect, onNext, onSound, onWord }: Props & {round: ParovozikRound}) {
  const short = width >= 480 && height < 356;
  const small = width < 440 || short;
  const unit = Math.floor(Math.min((width-8)/4.2, 218, Math.max(70, (height - (short ? 105 : 172)) * (short ? .86 : .5))));
  const size = Math.floor(Math.min(width*.41, short ? 126 : 181,
    Math.max(74, height - unit*.95 - (short ? 24 : 155))));
  const wagons = useRef<Partial<Record<ParovozikPos, HTMLButtonElement>>>({});
  const cargo = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag | null>(null);
  const flight = useRef<Animation | null>(null);
  const [dragging, setDragging] = useState(false);
  const [over, setOver] = useState<ParovozikPos | null>(null);
  const [tried, setTried] = useState<ParovozikPos | null>(null);
  const [showHand, setShowHand] = useState(first);
  const [landing, setLanding] = useState(false);
  const showGuide = !solved && !landing && !dragging && !selected;
  useEffect(() => {
    if (!showGuide || showHand) return;
    const timer=setTimeout(()=>setShowHand(true), 6200);
    return ()=>clearTimeout(timer);
  },[showGuide,showHand]);
  useEffect(() => () => flight.current?.cancel(), []);
  function targetAt(x: number,y: number) {
    for (const pos of stops) {
      const box = wagons.current[pos]?.getBoundingClientRect();
      if (box && x >= box.left - (pos === 1 ? 12 : 0) && x <= box.right + (pos === 3 ? 12 : 0)
          && y >= box.top - 10 && y <= box.bottom + 16) return pos;
    }
    return null;
  }
  function release() {
    drag.current = null;
    setDragging(false);
    setOver(null);
    if(cargo.current) cargo.current.style.transform = '';
  }
  function deliver(pos: ParovozikPos) {
    if (landing || solved || flight.current) return;
    const node = cargo.current;
    const target = wagons.current[pos]?.getBoundingClientRect();
    const from = node?.style.transform || 'none';
    release();
    if (pos !== round.pos) {
      setTried(pos);
      setShowHand(false);
      if (!still && node?.animate && from !== 'none') node.animate([{transform:from},{transform:'none'}],{duration:280,easing:'ease-out'});
      onDrop(pos);
      return;
    }
    if (!node || !target || still || !node.animate) { onDrop(pos); return; }
    const home = node.getBoundingClientRect();
    const dx = target.left + target.width/2 - home.left - home.width/2;
    const dy = target.top + target.height*.42 - home.top - home.height/2;
    setLanding(true);
    const move = node.animate([{transform:from}, {
      transform:`translate(${dx}px,${dy}px) scale(${unit*.43/size})`,
    }], {duration:from === 'none' ? 380 : 210, easing:'cubic-bezier(.15,.64,.34,1)',fill:'forwards'});
    flight.current = move;
    move.onfinish = () => { flight.current=null; setLanding(false); onDrop(pos); };
  }
  const action = dragging
    ? over ? 'Отпусти картинку!' : 'Поднеси к вагону'
    : selected ? 'Теперь нажми на вагон' : hint ? 'Попробуй ещё раз' : 'Перетащи картинку в вагон';
  const soundStyle = { ...row, background:T.surface, color:T.accentBlueDark, boxShadow:S.shadowSoapControl,
    gap:6, fontSize:small ? 16 : 19, minHeight:short ? 44 : 52, padding:'4px 14px' } as const;
  const controls = (
    <div style={{ ...row, gap:short ? 7 : 12, flexDirection: short ? 'column' : 'row' }}>
      <button className="pt-btn" onClick={onSound} aria-label={`Звук ${round.sound}, послушать`}
        style={{ ...soundStyle, paddingLeft:6, color:'var(--pt-mid)' }}>
        <span style={{ ...row, width:short ? 36 : 44, height:short ? 36 : 44, borderRadius:S.radiusMd,
          background:T.soap.colors[3].ice, color:ink[2], fontSize:short ? 24 : 30 }}>{round.sound}</span>
        <Speaker size={21}/>Звук
      </button>
      <button className="pt-btn" onClick={onWord} aria-label="Послушать слово" style={soundStyle}><Speaker/>Слово</button>
    </div>
  );
  return (
    <div className="pt-screen" style={{...row, flexDirection:'column', justifyContent:'space-evenly', gap:short ? 3 : 8, paddingBottom:short ? 7 : 12}}>
      <div style={{animation:still || !first ? undefined : 'pt-train .65s ease-out'}}>
        <Tracks width={unit}>
          <Engine width={unit*1.12} steam={solved && !still}/>
          {stops.map(pos=>{
            const filled = solved && pos===round.pos;
            const guide = !solved && pos === hint;
            return (
              <button key={pos} className="pt-btn" ref={el=>{ if(el) wagons.current[pos]=el; }}
                disabled={landing || (solved && !filled)}
                aria-label={filled ? `Повторить звук ${round.sound} и слово ${round.word}` : `Вагон ${PAROVOZIK_POS_NAMES[pos]}`}
                onClick={()=>selected ? deliver(pos) : onInspect(pos)}
                style={{pointerEvents:'auto', position:'relative', borderRadius:S.radiusLg, zIndex:filled || over===pos ? 2 : 1,
                  boxShadow:over===pos || guide ? S.shadowHint : undefined,
                  transform:over===pos && !still ? 'translateY(-5%)' : undefined }}>
                <div key={`${misses}-${filled}`} style={{animation:still ? undefined : filled ? 'pt-bump .45s ease-out' :
                  guide ? 'pt-help 1s ease-in-out 3' : tried===pos ? 'pt-no .24s ease-in-out' : undefined}}>
                  <Wagon pos={pos} width={unit} accent={ink[pos]} hint={guide} target={over===pos}
                    reduceMotion={still} filled={filled ? round : undefined}/>
                </div>
                {filled && !still && <Celebration width={unit}/>}
                {filled && <div style={{position:'absolute',top:'-4%',right:'2%'}}><Star size={unit*.24} still={still}/></div>}
              </button>
            );
          })}
        </Tracks>
      </div>
      <div style={{...row, gap:short ? 15 : 10, flexDirection:short ? 'row' : 'column', minHeight:short ? Math.max(size,95) : 0 }}>
        {solved ? <>
          <button key="answer" className="pt-btn" onClick={onWord} aria-label={`Послушать слово ${round.word}`}
            style={{ ...row, flexDirection:'column', background:T.surface, padding:'7px 16px', gap:4, boxShadow:S.shadowSticker,
              fontSize:Math.min(short ? 29 : 46,(width-(short?220:55)) / (round.word.length*.88)), color:'var(--pt-start)',
              borderRadius:S.radiusXl, animation:still ? undefined : 'pt-pop .34s ease-out' }}>
            <span style={{...row,gap:2}}>
              {Array.from(round.word).map((letter,i)=><span key={i} style={letter===round.sound ? {
                background:T.lostStar.sun,color:ink[round.pos],padding:'0 5px',borderRadius:S.radiusSm,
                borderBottom:'4px solid '+T.lostStar.honey } : undefined}>{letter}</span>)}
            </span>
            <span style={{...row,gap:6,fontSize:small?15:18,color:'var(--pt-end)'}}><Speaker size={19}/>{round.sound} {PAROVOZIK_POS_NAMES[round.pos]}</span>
          </button>
          <TicketButton title={last ? 'Финиш' : 'Дальше'} label={last ? 'Завершить проход' : 'Дальше, следующий груз'} onPress={onNext} small={small}/>
        </> : <>
          <button key="cargo" ref={cargo} className="pt-btn" aria-label={`Груз: ${round.word.toLowerCase()}. Перетащи в вагон или нажми и выбери вагон`}
            aria-pressed={selected} onClick={e=>{ if(!e.detail && !landing) onToggle(); }}
            onPointerDown={e=>{
              if (!e.isPrimary || e.button!==0 || landing || drag.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
            }}
            onPointerMove={e=>{
              const d=drag.current;
              if(!d || d.id!==e.pointerId) return;
              const dx=e.clientX-d.x,dy=e.clientY-d.y;
              if(!d.moved && Math.hypot(dx,dy)<7) return;
              d.moved=true;
              setDragging(true);
              setOver(targetAt(e.clientX,e.clientY));
              e.currentTarget.style.transform=`translate(${dx}px,${dy}px) scale(${Math.min(.78,unit*.7/size)})`;
            }}
            onPointerUp={e=>{
              const d=drag.current;
              if (!d || d.id!==e.pointerId) return;
              const pos=targetAt(e.clientX,e.clientY);
              if(pos && d.moved) deliver(pos);
              else {release(); if(!d.moved) onToggle();}
            }}
            onLostPointerCapture={e=>{ if(drag.current?.id===e.pointerId)release(); }}
            onPointerCancel={release}
            style={{ ...row, width:size, height:size, position:'relative', zIndex:4,
              flexShrink:0, touchAction:'none', cursor:dragging ? 'grabbing' : 'grab', opacity:dragging ? .8 : 1,
              background:`linear-gradient(${T.white},${T.sky.empty})`, borderRadius: size>120?S.radiusPicture:S.radiusXl,
              border:'4px solid '+T.white, boxShadow:selected?S.shadowHint:S.shadowPuzzleKey(T.lostStar.skyEdge) }}>
            <CargoPicture round={round} size={size*.84}/>
            {showGuide && showHand && <div aria-hidden="true" style={{position:'absolute', right:'-9%',bottom:'-6%',transform:'rotate(-17deg)',
              animation:still?undefined:'pt-drag 3.1s ease-in-out infinite'}}>
              <Hand size={Math.max(39,size*.42)}/>
            </div>}
          </button>
          <div style={{...row,flexDirection:'column',gap:7}}>
            <div style={{...row, textAlign:'center', gap:6, background:T.surface, padding:short?'5px 9px':'7px 15px',
              color:hint?'var(--pt-mid)':'var(--pt-start)', fontSize:short?15:small?16:19, borderRadius:S.radiusRound,
              boxShadow:S.shadowSoapControl, maxWidth:short?Math.min(width*.38,200):'none'}}>
              <span aria-hidden="true" style={{fontSize:21,lineHeight:1}}>↑</span>{action}
            </div>
            {!short && controls}
          </div>
          {short && controls}
        </>}
      </div>
    </div>
  );
}
