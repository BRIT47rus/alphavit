import React, { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { ALPHABET, VOWELS } from '../../data/alphabet';
import { GAMES } from '../../data/menuGames';
import { APP_THEME as T } from '../../utils/theme';
import { SCREEN_STYLES, SIZES as S } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { TRAINER_ROUND_STARS, type TrainerStep, type TrainerSession, type TrainerRoundResult } from '../../utils/trainer';
import { trainerExamples, trainerPlan } from '../../utils/trainerPlan';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import ColoredWord from '../ColoredWord';
import { Star, Spark, Speaker } from '../missingLetter/StarArt.web';
import { StarSpray } from '../drawLetter/SketchArt.web';
import { deckStyles } from './deckStyles.web';

type Props = {
  width: number; height: number; focused: boolean; loaded: boolean; busy: boolean; still: boolean;
  round: TrainerSession | null; letter: string | null; mastered: string[]; result: TrainerRoundResult | null;
  unlocked: boolean; onStart: (plan: TrainerStep[]) => void; onWatch: () => void; onPay: () => void;
  onSpeak: (letter: string, word: string) => void; onPick: () => void; onChoose: (letter: string) => void;
};
const c = T.lostStar;
const games: Record<TrainerStep, [string, string]> = {
  wake: ['wake-letter', 'Разбуди букву'], game: ['game', 'Найди букву'],
  bubbles: ['bubbles', 'Поймай шарики'], missing: ['missing-letter', 'Буква потерялась'],
  draw: ['draw-letter', 'Нарисуй букву'], coloring: ['coloring', 'Раскрась картинку'],
  spot: ['spot-it', 'Найди и покажи'], listen: ['game', 'Узнай на слух'],
};

function Arrow({ shuffle = false }: { shuffle?: boolean }) {
  return <svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true">
    {shuffle ? <path d="M3 7h3c8 0 8 16 17 16h4m-5-5 5 5-5 5M3 23h3q3 0 5-4m7-9q2-3 5-3h4m-5-5 5 5-5 5"
      fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round"/>
      : <path d="M6 5q0-4 4-2l16 10q3 2 0 4L10 27q-4 2-4-2Z" fill="currentColor"/>}
  </svg>;
}

function LetterGrid({ letter, mastered, onChoose, width, height }: Props) {
  const cols = width < 365 ? 6 : width < 482 ? 7 : width < 560 ? 8 : width < 604 ? 9 : 11;
  const gap = width < 380 ? 5 : width < 700 ? 8 : 13;
  const cell = Math.max(44, Math.floor(Math.min(76, (width - 22 + gap) / cols - gap,
    (height - (height < 500 ? 68 : 100)) / Math.ceil(ALPHABET.length / cols) - gap)));
  return <div className="td-grid" style={{ gridTemplateColumns:'repeat(' + cols + ', ' + cell + 'px)', gap }}>
    {ALPHABET.map(ch => {
      const learned = mastered.includes(ch);
      const paint = c.keys[VOWELS.includes(ch) ? 1 : 'ЬЪ'.includes(ch) ? 3 : 0];
      return <button key={ch} onClick={() => onChoose(ch)} aria-pressed={ch === letter}
        aria-label={'Буква ' + ch + (learned ? ', выучена' : '')} className="td-button td-tile"
        style={{ height:cell, fontSize:cell * .61, color:paint.ink,
          borderRadius:cell < 55 ? S.radiusSm : S.radiusLg,
          background:'linear-gradient(' + paint.top + ',' + paint.base + ')', boxShadow:S.shadowPuzzleKey(paint.edge) }}>
        {ch}{learned && <span><Star still size={cell * .34}/></span>}
      </button>;
    })}
  </div>;
}

function LetterCard({ letter, onSpeak, horizontal, still }: Pick<Props, 'onSpeak' | 'still'> & {
  letter: string; horizontal: boolean;
}) {
  const [sample, setSample] = useState(0);
  const [chime, setChime] = useState(0);
  const examples = trainerExamples(letter);
  const { word, emoji } = examples[sample];
  const ink = c.keys[VOWELS.includes(letter) ? 1 : 'ЬЪ'.includes(letter) ? 3 : 0];
  const speak = (i: number) => {
    setChime(prev => prev + 1);
    setSample(i);
    onSpeak(letter, examples[i].word);
  };
  return <div className={'td-card' + (horizontal ? ' td-horizontal' : '')}>
    <span className="td-twinkle"><Spark size={24} color={c.honey}/></span>
    <button className="td-letter" style={{ color:ink.ink }} onClick={() => speak(sample)}
      aria-label={'Послушать. Буква ' + letter + ', ' + word}>
      <span className="td-glyph" key={chime}>{letter}</span>
      <span className="td-speaker" style={{ background:ink.top }}><Speaker size={22}/></span>
    </button>
    <button className="td-picture" onClick={() => speak((sample + 1) % examples.length)}
      aria-label={'Другая картинка с буквой ' + letter + '. Сейчас ' + word}>
      <span className="td-art" key={word}>
        {typeof emoji === 'string' ? emoji : <Image source={emoji} style={{ width:'100%', height:'100%' }}
          contentFit="contain" transition={0} draggable={false}/>}
      </span>
      <span className="td-word" style={{ fontSize:'min(30px,' + Math.min(horizontal ? 6.7 : 10,
        (horizontal ? 58 : 104) / word.length) + 'cqw,20cqh)' }}>
        {[...word.toUpperCase()].map((ch,i) => ch === letter ?
          <span key={i} style={{ color:ink.ink, backgroundColor:ink.top }}>{ch}</span> : ch)}
      </span>
    </button>
    {!!chime && !still && <span className="td-spray" key={chime}><StarSpray size={260}/></span>}
  </div>;
}

function Training({ config, pick }: { config: Props; pick: () => void }) {
  const { letter, unlocked, round, busy, onStart, onWatch, onPay, still, onSpeak, result, height, width } = config;
  const [plan, setPlan] = useState(() => trainerPlan(letter!));
  const steps = round?.steps ?? plan;
  const index = round?.index ?? 0;
  const compact = width < 760 || height < 550;
  const landscape = width >= 540 && (width >= height || width >= 760);
  const short = landscape && height < 478;
  const play = (first: TrainerStep) => {
    if (!unlocked || busy || round?.running) return;
    onStart(round ? steps : [first, ...steps.filter(step => step !== first)]);
  };
  const action = <div className="td-actions">
    {unlocked ? <>
      <button className="td-button td-play" disabled={busy || round?.running} onClick={() => play(steps[index])}>
        <Arrow/>{round ? 'Продолжить' : 'Играть'}
      </button>
      {!round && <button className="td-button td-mix" aria-label="Перемешать задания" disabled={busy}
        onClick={() => { playSfx('pop'); setPlan(trainerPlan(letter!, steps)); }}><Arrow shuffle/></button>}
    </> : <>
      <button className="td-button td-play" disabled={busy} onClick={onWatch} aria-label="Открыть раунд за видео">
        <Arrow/>Видео
      </button>
      <button className="td-button td-pay" disabled={busy} onClick={onPay}
        aria-label={'Открыть раунд за ' + TRAINER_ROUND_STARS + ' звёзд'}>
        <Star size={compact ? 22 : 30} still/>{TRAINER_ROUND_STARS}
      </button>
    </>}
  </div>;
  return <div className={'td-track' + (landscape ? ' td-wide' : ' td-stack') + (short ? ' td-short' : '')}>
    <div className="td-left">
      <LetterCard letter={letter!} still={still} horizontal={!landscape || short} onSpeak={onSpeak}/>
      {!round ? <button className="td-button td-choose" onClick={pick} disabled={busy}>
        <span aria-hidden="true" className="td-abc">АБВ</span>Выбрать букву
      </button> : <div className="td-progress" role="status">Задание {index + 1} из {steps.length}</div>}
      {short && action}
    </div>
    <div className="td-right">
      <div className="td-list">
        {steps.map((step, n) => {
          const [id, label] = games[step];
          const logo = GAMES.find(game => game.id === id)?.logo;
          const done = n < index;
          const active = round && n === index;
          const paint = c.keys[done ? 2 : [3,0,2,1,0][n]];
          return <button key={step} onClick={() => play(step)}
            disabled={busy || !unlocked || !!round && (!active || round.running)}
            aria-label={label + (done ? ', готово' : '')} aria-current={active ? 'step' : undefined}
            className="td-step" style={{ borderColor:paint.top, boxShadow:S.shadowPuzzleKey(paint.edge) }}>
            <span className="td-icon" style={{ backgroundColor:paint.top }}>
              {step === 'listen' ? '🎧' : <Image source={logo} contentFit="cover" transition={0}
                draggable={false} style={{ width:'100%', height:'100%' }}/>}
            </span>
            <span>{label}</span>
            <span className="td-index" style={{ backgroundColor:paint.top, color:paint.ink }}>
              {done ? <Star still size={compact ? 24 : 34}/> : n + 1}
            </span>
          </button>;
        })}
      </div>
      {!short && action}
    </div>
    {result?.passed && !still && <span className="td-prize"><StarSpray size={390} win/></span>}
  </div>;
}

export function TrainerDeck(props: Props) {
  const [picking, setPicking] = useState(false);
  const { loaded, busy, letter, round, result, mastered, width, height, still, focused, unlocked } = props;
  const small = width < 740 || height < 530;
  const size = small ? 44 : 52;
  const choose = (next: string) => {
    setPicking(false);
    props.onChoose(next);
  };
  const pick = () => {
    if (busy || round) return;
    setPicking(true);
    props.onPick();
  };
  return <div className={'td-deck' + (small ? ' td-small' : '') + (focused && !still ? ' td-motion' : '')}
    style={{ height, width, maxHeight:'100%' }}>
    <style>{deckStyles}</style>
    <View style={[SCREEN_STYLES.topBar, { height:small ? 56 : 82, width:'100%', justifyContent:'space-between',
      paddingHorizontal:small ? 10 : 24, flexShrink:0 }]}>
      <BackButton size={size} noBack={picking} onPress={picking ? () => setPicking(false) : undefined}/>
      <div className="td-title">
        <ColoredWord text={picking ? 'Выбери букву' : 'Тренажёр'} accessibilityRole="header"
          style={{ fontSize:width < 380 ? 18 : small ? 21 : 30 }}/>
      </div>
      <div className="td-tools">
        <div className="td-total" aria-label={'Выучено ' + mastered.length + ' из ' + ALPHABET.length}>
          <Star size={small ? 23 : 35} still={still || !focused}/>{mastered.length}/{ALPHABET.length}
        </div>
        {!small && <MusicButton size={size} hideOnPhone/>}
      </div>
    </View>
    <div className="td-main">
      {!loaded ? <Star size={55} still/> : picking ? <LetterGrid {...props} onChoose={choose}/> :
        !letter ? <div className="td-end"><Star size={96} still={still}/>Весь алфавит выучен!
          <button className="td-button td-play" onClick={pick}>Повторить букву</button></div> :
          <>
            {(result || !unlocked) && <div className="td-message" role="status">
              {result && <strong>{result.passed ? 'Буква ' + result.letter + ' выучена!' : 'Ещё потренируем ' + result.letter + '!'}</strong>}
              {!unlocked && <span>Открой раунд за видео или звёзды</span>}
            </div>}
            <Training key={letter} config={props} pick={pick}/>
          </>}
    </div>
  </div>;
}
