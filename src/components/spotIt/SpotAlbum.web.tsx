import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import type { SpotObject, SpotRound } from '../../data/spotItData';
import { APP_THEME as T } from '../../utils/theme';
import { SCREEN_STYLES, SIZES as S } from '../../utils/sharedStyles';
import { spotAlbumLayout } from '../../utils/spotItLayout';
import { useThemeMode } from '../../utils/themeMode';
import { getRuTranslation } from '../../utils/ruWordAudio';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { Spark, Speaker, Star } from '../missingLetter/StarArt.web';
import { Bulb, Fireworks, Lens, Paw, Picture, Tick, Word, row } from './AlbumArt.web';
import { SpotLens } from './SpotLens.web';
import { albumStyles } from './albumStyles.web';

type Props = {
  width: number;
  height: number;
  round: SpotRound;
  found: Set<string>;
  wrong: string | null;
  hint: string | null;
  detail: SpotObject | null;
  inspect: boolean;
  still: boolean;
  praise: string | undefined;
  english: boolean;
  easy: boolean;
  revealed: Set<string>;
  onRepeat: () => void;
  onHint: () => void;
  onLens: () => void;
  onEasy: () => void;
  onNext: () => void;
  onClose: () => void;
  onRead: (item: SpotObject) => void;
  onBrowse: (item: SpotObject) => void;
  onSelect: (item: SpotObject) => boolean | void;
};

type Grid = ReturnType<typeof spotAlbumLayout>;
const colors = [T.lostStar.keys[0], T.lostStar.keys[1], T.lostStar.keys[2], T.lostStar.keys[3],
  { top:T.lostStar.sun, base:T.lostStar.honey, edge:T.lostStar.toasted },
  { top:T.vocab.grades[3].sky, base:T.vocab.grades[3].base, edge:T.vocab.grades[3].edge }];

function Card({ item, grid, index, state, cards, onPick }: {
  item: SpotObject; grid: Grid; index: number; state: Props; cards: Map<string, HTMLButtonElement>;
  onPick: (item: SpotObject) => void;
}) {
  const bind = useCallback((node: HTMLButtonElement | null) => {
    if (node) cards.set(item.id, node);
    else cards.delete(item.id);
  }, [cards, item.id]);
  const { w, h } = grid;
  const { found, wrong, hint, english, easy, revealed, inspect, round, still } = state;
  const solved = found.size >= round.targetCount;
  const correct = found.has(item.id);
  const miss = wrong === item.id && !inspect;
  const guide = hint === item.id && !inspect && !correct;
  const visible = english ? easy || revealed.has(item.id) || solved : correct || miss;
  const size = Math.min(w, h);
  const radius = size < 92 ? S.radiusLg : size < 166 ? S.radiusXl : S.radiusPicture;
  const border = Math.max(4, Math.min(9, Math.round(size * .044)));
  const labelH = visible ? Math.max(20, Math.min(50, h * (english ? .32 : .24))) : 0;
  const labelSize = Math.min(labelH * .65, (w - 2 * border - 14) / (.88 * item.word.length + .5));
  const artSize = Math.floor(Math.min(w - border * 2 - 5, h - border * 2 - labelH - 5, size * .85));
  const tint = correct ? T.lostStar.keys[2] : guide ? colors[4] : colors[index % colors.length];
  const face = {
    '--border': border + 'px', '--light': tint.top, '--rim': tint.base, '--edge': tint.edge,
    '--delay': index * 36 + 'ms', '--paper': tint.top,
  };
  const accent = correct ? 'sp-found' : miss ? 'sp-miss' : guide ? 'sp-guide' : '';
  const seal = Math.round(Math.max(24, Math.min(size * .25, 50)));
  const label = item.word + ', на букву ' + item.letter;
  return (
    <button ref={bind} className={'sp-card ' + accent} aria-label={inspect ? 'Рассмотреть ' + item.word :
      correct ? 'Найдено. ' + label : label}
      disabled={!inspect && (english ? correct && !solved : solved)}
      onClick={() => onPick(item)}
      style={{ ...face, width:w, height:h, borderRadius:radius, cursor:inspect ? 'zoom-in' : undefined,
        boxShadow:guide ? S.shadowHint : undefined, zIndex:guide || correct ? 1 : 0 }}>
      <span className="sp-paper" style={{ borderRadius:size < 105 ? S.radiusMd : size < 166 ? S.radiusLg : S.radiusXl,
        flexDirection:'column', background:correct
          ? 'radial-gradient(' + T.white + ' 30%,' + T.vocab.grades[1].sky + ')' : undefined }}>
        <Picture item={item} size={artSize} />
        {visible && <span className="sp-label" style={{ ...row, flexDirection:'column', height:labelH,
          background:T.white, borderRadius:S.radiusSm, padding:'0 3px' }}>
          {english ? <>
            <span style={{ fontSize:Math.min(labelH * .49, (w - 20) / (item.word.length * .8)), color:T.sky.ink }}>
              {item.word}
            </span>
            <span style={{ fontSize:Math.min(labelH * .39, (w - 20) / 8), color:T.sky.caption }}>
              {getRuTranslation(item.word)?.ru}
            </span>
          </> : labelSize < 11.5 ? <span style={{ ...row, color:T.sky.caption, gap:3 }}>
            <Word word={item.letter} size={14}/><Speaker size={14}/>
          </span> : <Word word={item.word} size={labelSize}/>}
        </span>}
        {!visible && size > 90 && <span style={{ position:'absolute', left:'5%', top:'5%', opacity:.72 }}>
          <Spark color={tint.base} size={size * .105}/>
        </span>}
      </span>
      <span style={{ position:'absolute', top:'-4%', right:'-4%', ...row }}>
        {correct ? <Tick size={seal * 1.15}/> : guide ? <Star size={seal * 1.18} still={still}/> :
          inspect ? <Lens size={seal}/> : null}
      </span>
      {correct && !still && <Fireworks radius={size * .69}/>}
    </button>
  );
}

/** Летит миниатюра в шапке, а сама кнопка и её зона касания остаются на месте. */
function Sticker({ item, size, still, cards }: {
  item: SpotObject; size: number; still: boolean; cards: Map<string, HTMLButtonElement>;
}) {
  const sticker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = sticker.current;
    const source = cards.get(item.id)?.getBoundingClientRect();
    if (still || !source || !node?.animate) return;
    const dest = node.getBoundingClientRect();
    const x = source.left + source.width / 2 - dest.left - dest.width / 2;
    const y = source.top + source.height / 2 - dest.top - dest.height / 2;
    const fly = node.animate([
      { transform:'translate(' + x + 'px,' + y + 'px) scale(1.65) rotate(-8deg)' },
      { transform:'translate(' + (x * .45 + Math.sign(x || 1) * 28) + 'px,' + y * .32 + 'px) scale(1.4) rotate(9deg)' },
      { transform:'scale(.86)', offset:.84 },
      { transform:'none' },
    ], { duration:570, easing:'cubic-bezier(.27,.64,.41,1)' });
    return () => fly.cancel();
  }, [cards, item.id, still]);
  return (
    <span ref={sticker} style={{ ...row, width:size, height:size, borderRadius:S.radiusRound, background:T.white,
      border:'3px solid ' + T.vocab.grades[1].edge, boxSizing:'border-box', boxShadow:S.shadowSoapControl }}>
      <Picture size={size * .77} item={item}/>
    </span>
  );
}

export function SpotAlbum(props: Props) {
  const { width, height, round, found, detail, inspect, still, english, easy, praise } = props;
  const grid = spotAlbumLayout(round.allObjects.length, width, height);
  const { tight, stacked, header, lengths, gap } = grid;
  const night = useThemeMode() === 'night';
  const cards = useRef(new Map<string, HTMLButtonElement>()).current;
  const items = Array.from(found, id => round.allObjects.find(item => item.id === id));
  const complete = found.size === round.targetCount;
  const compact = tight || width < (english ? 960 : 890);
  const showMusic = width >= 820 && !tight;
  const buttonSize = compact ? 44 : 52;
  const slot = compact ? 28 : width < 1000 ? 34 : 43;
  const letter = compact ? 46 : 64;
  const showText = stacked || width >= 550;
  const smallLabel = width < 1060 || compact;
  const headline = compact && width < 690 ? 'Найди на' : 'Найди на букву';
  const [preview, setPreview] = useState<SpotObject | null>(null);
  const pick = (item: SpotObject) => {
    if (!english && !inspect && found.has(item.id)) {
      setPreview(item);
      props.onRead(item);
    } else if (props.onSelect(item) && !english) {
      setPreview(item);
    }
  };
  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(() => setPreview(null), 1750);
    return () => clearTimeout(timer);
  }, [preview]);
  const word = !english && !inspect && !props.hint
    ? (props.wrong ? round.allObjects.find(item => item.id === props.wrong) : preview) : undefined;
  const taskWidth = compact ? (showText ? (width >= 690 ? 216 : 174) : 102) : 334;
  const wordSize = word ? Math.min(compact ? 21 : 32, (taskWidth - 14) / (word.word.length * .9 + .55)) : 0;
  const showWord = word && (grid.w < 150 || compact);
  const task = (
    <div style={{ ...row, position:'relative', width:taskWidth }}>
      <button className="sp-task" aria-label={inspect ? 'Выключить лупу и повторить задание' :
        'Повторить задание. Найди картинку на букву ' + round.targetLetter}
        onClick={() => { setPreview(null); props.onRepeat(); }} disabled={complete && !english}
        style={{ width:'100%', height:letter + 4, gap:compact ? 6 : 12, fontSize:compact ? 15 : 23,
          color:night ? T.sky.starlight : T.cloudCard.consonants[0] }}>
        {inspect ? <><Lens size={30}/>{showText && 'Выбери картинку'}</> : <>
          {showText && <span>{headline}</span>}
          <span className="sp-target" style={{ width:letter, height:letter, fontSize:letter * .77,
            borderRadius:compact ? S.radiusMd : S.radiusLg }}>
            {round.targetLetter}
          </span>
          <Speaker size={compact ? 21 : 29}/>
        </>}
      </button>
      {(praise || showWord) && (
        <div key={word?.id || praise} className="sp-label" style={{ ...row, pointerEvents:'none', position:'absolute',
          inset:0, zIndex:3, gap:4, flexDirection:praise && showWord ? 'column' : 'row',
          borderRadius:S.radiusRound, background:praise ? 'linear-gradient(' + T.lostStar.sun + ',' + T.lostStar.honey + ')' : T.white,
          boxShadow:praise ? S.shadowPuzzleKey(T.lostStar.toasted) : S.shadowSoapControl,
          color:T.lostStar.keys[0].ink, fontSize:compact ? (showWord ? 14 : 17) : 26 }}>
          {praise && <span style={{ ...row, gap:5 }}>
            <Star size={showWord ? 17 : letter * .67} still={still}/>
            {praise.replace(' 🔥', '').replace(' ⭐', '')}
          </span>}
          {showWord && <Word word={word.word} size={praise ? Math.min(wordSize, 15) : wordSize}/>}
          {praise && !still && <Fireworks radius={compact ? 118 : 195} win/>}
        </div>
      )}
    </div>
  );
  const progress = (
    <div style={{ ...row, background:T.surface, borderRadius:S.radiusRound, gap:compact ? 5 : 8,
      minHeight:compact ? 38 : 57, padding:compact ? '1px 9px' : '2px 15px', boxShadow:S.shadowSoapControl }}>
      {Array.from({ length:round.targetCount }, (_, i) => {
        const item = items[i];
        return item ? <Sticker key={item.id} item={item} size={slot} cards={cards} still={still}/> :
          <span key={i} style={{ ...row, width:slot, height:slot, boxSizing:'border-box', borderRadius:S.radiusRound,
            border:'2px dashed ' + T.lostStar.skyEdge, background:T.sky.empty }}>
            <Paw size={slot * .62}/>
          </span>;
      })}
      <span style={{ fontSize:compact ? 16 : 21, paddingLeft:2, whiteSpace:'nowrap' }}>
        {found.size}/{round.targetCount}
      </span>
    </div>
  );
  const lens = (
    <button aria-pressed={english ? easy : inspect}
      aria-label={english ? 'Лёгкий режим' : inspect ? 'Выключить лупу' : 'Рассмотреть картинку под лупой'}
      onClick={english ? props.onEasy : props.onLens} disabled={complete && !english}
      style={{ height:buttonSize, padding:smallLabel ? 0 : '0 15px', minWidth:buttonSize,
        background:(english ? easy : inspect) ? T.lostStar.sun : T.surface,
        color:(english ? easy : inspect) ? T.sky.ink : T.accentBlueDark }}>
      {english ? <span style={{ fontSize:26 }}>🧸</span> : <Lens size={buttonSize * .65}/>}
      {!smallLabel && (english ? 'Слова' : 'Лупа')}
    </button>
  );
  const help = english && complete ? (
    <button onClick={props.onNext} aria-label="Next, next task"
      style={{ height:buttonSize, padding:'0 10px', background:T.lostStar.sun, color:T.sky.ink }}>Next →</button>
  ) : (
    <button onClick={props.onHint} aria-label="Подсказка" disabled={complete}
      style={{ width:buttonSize, height:buttonSize }}>
      <span className={found.size === 0 && !props.hint ? 'sp-idea' : ''} style={row}><Bulb/></span>
    </button>
  );
  // На маленьком экране у задания и альбома отдельные строки.
  const pad = compact ? 9 : 22;
  const controls = (
    <div style={{ ...row, width:'100%', padding:'0 ' + pad + 'px', boxSizing:'border-box',
      gap:compact ? 7 : 16, justifyContent:'space-between' }}>
      <BackButton size={buttonSize}/>
      <div style={{ ...row, gap:compact ? 9 : 19 }}>
        {task}{!stacked && progress}
      </div>
      <div className="sp-actions">{!stacked && help}{lens}{showMusic && <MusicButton size={buttonSize} hideOnPhone/>}</div>
    </div>
  );
  let start = 0;
  return (
    <div className={still ? 'sp-album' : 'sp-album sp-animate'}>
      <style>{albumStyles}</style>
      <View style={[SCREEN_STYLES.topBar, { height:header, flexDirection:'column', justifyContent:'center', zIndex:4, gap:9 }]}>
        {controls}
        {stacked && <div style={{ ...row, gap:10 }}>{progress}{help}</div>}
      </View>
      <div style={{ ...row, position:'relative', minHeight:0, flex:1, flexDirection:'column',
        paddingBottom:gap * .6, gap }}>
        {lengths.map((length, i) => {
          const first = start;
          start += length;
          return (
            <div key={i} style={{ ...row, gap }}>
              {round.allObjects.slice(first, start).map((item, col) => (
                <Card key={item.id} item={item} state={props} index={first + col} grid={grid} cards={cards} onPick={pick}/>
              ))}
            </div>
          );
        })}
      </div>
      {detail && <SpotLens item={detail} items={round.allObjects} width={width} height={height}
        onBrowse={props.onBrowse} onRead={props.onRead} onClose={props.onClose}/>}
    </div>
  );
}
