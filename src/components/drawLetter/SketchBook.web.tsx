import React, { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { View } from 'react-native';
import type { LetterVariant } from '../../data/alphabet';
import type { DrawLetter } from '../../data/drawLetterData';
import { APP_THEME as T } from '../../utils/theme';
import { SCREEN_STYLES, SIZES as S } from '../../utils/sharedStyles';
import { createSketch, type sketchLayout } from '../../utils/drawSketch';
import { useThemeMode } from '../../utils/themeMode';
import { getRuTranslation } from '../../utils/ruWordAudio';
import { preloadImageAssets } from '../../utils/imagePrefetch';
import { playSfx } from '../../utils/sounds';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { Speaker, Star } from '../missingLetter/StarArt.web';
import { Bulb, Word } from '../spotIt/AlbumArt.web';
import { TracePaper } from './TracePaper.web';
import { Binding, Meter, Pencil, pencils, StarSpray, UndoIcon } from './SketchArt.web';
import { sketchStyles } from './sketchStyles.web';

type Props = {
  letter: DrawLetter;
  variant: LetterVariant;
  layout: ReturnType<typeof sketchLayout>;
  height: number;
  width: number;
  still: boolean;
  english: boolean;
  completed: boolean;
  doneMs: number;
  onComplete: () => void;
  onRepeat: () => void;
  onReplay: () => void;
  onNext: () => void;
};

const c = T.lostStar;

function Surprise({ variant, layout, english, doneMs, still, onReplay, onNext }: Props) {
  const { size } = layout;
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), doneMs);
    return () => clearTimeout(timer);
  }, [doneMs]);
  const image = Math.floor(size * (english ? .36 : .42));
  const label = Math.min(size * .109, size * .72 / (.9 * variant.word.length + .6));
  const translation = english && getRuTranslation(variant.word)?.ru;
  const badge = Math.min(64, size * .13);
  return (
    <div className="dl-result">
      <div className="dl-praise" style={{ fontSize:Math.min(43, size * .082) }}>
        <Star size={Math.min(62, size * .107)} still={still}/> Молодец!
      </div>
      <button onClick={onReplay} aria-label={'Послушать слово ' + variant.word}
        className="dl-picture" style={{ gap:size * .014 }}>
        <span style={{ position:'relative', display:'flex', alignItems:'center', justifyContent:'center',
          width:image, height:image, background:T.white, borderRadius:S.radiusPicture }}>
          {typeof variant.emoji === 'string'
            ? <span style={{ fontSize:image * .76 }}>{variant.emoji}</span>
            : <>
                {!loaded && <span style={{ position:'absolute' }}><Star size={image * .75} still={still}/></span>}
                <Image source={variant.emoji} contentFit="contain" draggable={false} transition={0}
                  onLoad={() => setLoaded(true)} style={{ width:image, height:image, borderRadius:S.radiusXl }} />
              </>}
          <span className="dl-listen" style={{ width:badge, height:badge }}><Speaker size={badge * .62}/></span>
          {!still && <StarSpray size={size} win/>}
        </span>
        <span style={{ display:'flex', alignItems:'center', flexDirection:'column', background:T.white,
          borderRadius:S.radiusMd, padding:'1px 5px' }}>
          <Word word={variant.word} size={label}/>
          {translation && <span style={{ fontSize:Math.min(size * .055, size * .75 / translation.length) }}>{translation}</span>}
        </span>
      </button>
      <button className="dl-next" disabled={!ready} onClick={onNext} aria-label="Далее, новая буква"
        style={{ fontSize:Math.min(31, size * .073), minHeight:Math.max(44, badge), visibility:ready ? 'visible' : 'hidden' }}>
        Далее
        <svg aria-hidden="true" width="1.25em" height="1.25em" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
      </button>
    </div>
  );
}

export function SketchBook(props: Props) {
  const { layout, width, height, still, letter, completed, onRepeat, onComplete } = props;
  const { size, horizontal, compact, rail, gap, tools, meter, header, contentWidth } = layout;
  const night = useThemeMode() === 'night';
  const sketch = useMemo(() => createSketch(letter.strokes), [letter]);
  const [color, setColor] = useState(0);
  const [hint, setHint] = useState(0);
  const [percent, setPercent] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const picture = props.variant.emoji;
  useEffect(() => {
    if (typeof picture !== 'string') void preloadImageAssets([picture]);
  }, [picture]);
  const progress = (p: number) => setPercent(Math.round(p * 100));

  const finish = () => {
    setHint(0);
    setCanUndo(sketch.lines.length > 0);
    if (sketch.done) onComplete();
  };
  const undo = () => {
    if (completed || sketch.drawing) return;
    playSfx('click');
    sketch.undo();
    progress(sketch.progress);
    finish();
  };
  const showGuide = () => {
    if (sketch.drawing) return;
    playSfx('click');
    setHint(n => n + 1);
    onRepeat();
  };

  const control = compact ? 44 : 54;
  const back = <BackButton size={control}/>;
  const music = !compact && <MusicButton size={control} hideOnPhone/>;
  const help = <button className="dl-control" style={{ width:control, height:control }}
    aria-label="Показать, как обвести букву" onClick={showGuide} disabled={completed}><Bulb/></button>;
  const erase = <button className="dl-control" style={{ width:control, height:control }}
    aria-label="Отменить последний штрих" disabled={!canUndo || completed} onClick={undo}><UndoIcon/></button>;
  const meterView = <Meter percent={completed ? 100 : percent} height={meter}
    width={horizontal ? rail : Math.min(size * .84, 346)}/>;
  const task = (
    <button className="dl-control dl-task" disabled={completed} onClick={onRepeat}
      aria-label={'Повторить задание. Нарисуй букву ' + letter.letter}
      style={{ fontSize:compact ? 17 : 22, height:horizontal ? 'auto' : header }}>
      {(!horizontal || !compact) && <span>{!compact && !horizontal ? 'Нарисуй букву' : 'Нарисуй'}</span>}
      <span className="dl-letter" style={{ height:control, width:control, fontSize:control * .76 }}>
        {letter.letter}
      </span>
      <Speaker size={compact ? 21 : 26}/>
    </button>
  );
  const pencilStep = Math.min(compact ? 53 : 78, Math.floor(((horizontal ? height : width) - 12 -
    (horizontal ? 0 : control)) / pencils.length));
  const palette = (
    <div className="dl-palette" role="group" aria-label="Карандаши"
      style={{ flexDirection:horizontal ? 'column' : 'row', visibility:completed ? 'hidden' : 'visible' }}>
      {pencils.map(({ label }, i) => (
        <button key={i} className="dl-pencil" aria-pressed={i === color} aria-label={label + ' карандаш'}
          onClick={() => { if (!sketch.drawing) { setColor(i); playSfx('click'); } }}
          style={{ width:horizontal ? tools : pencilStep, height:horizontal ? pencilStep : tools }}>
          <span><Pencil index={i} selected={i === color} size={tools * .87}/></span>
        </button>
      ))}
      {!horizontal && erase}
    </div>
  );
  return (
    <div className={'dl-book' + (horizontal ? ' dl-wide' : '') + (still ? '' : ' dl-motion')}
      style={{ width:contentWidth, flexDirection:horizontal ? 'row' : 'column', gap, alignSelf:'center', flex:1 }}>
      <style>{sketchStyles}</style>
      <View style={[SCREEN_STYLES.topBar, {
        width:horizontal ? rail : Math.min(width - 18, Math.max(size, 300)), height:horizontal ? 'auto' : header,
        justifyContent:horizontal ? 'center' : 'space-between', flexDirection:horizontal ? 'column' : 'row',
        gap:horizontal ? Math.min(height * .056, 32) : 5, paddingHorizontal:0,
      }]}>
        <div className="dl-row">{back}{horizontal && music}</div>
        {task}
        {horizontal && meterView}
        <div className="dl-row">{help}{horizontal ? erase : music}</div>
      </View>
      {!horizontal && meterView}
      <div className={'dl-sheet' + (completed ? ' dl-finished' : '')} style={{
        width:size, height:size, marginTop:8, borderRadius:compact ? S.radiusXl : S.radiusPicture,
        backgroundColor:night ? T.cloudCard.nightMist : T.white,
        backgroundSize:size / 20 + 'px ' + size / 20 + 'px',
        borderColor:night ? c.deepEdge : T.white,
      }}>
        <Binding size={size}/>
        <TracePaper sketch={sketch} letter={letter} size={size} color={color} hint={hint} night={night}
          still={still} finished={completed} onProgress={progress} onEnd={finish}/>
        {completed && <Surprise {...props}/>}
      </div>
      <div className="dl-row" style={{ width:horizontal ? rail : 'auto', marginTop:horizontal ? 0 : 4 }}>{palette}</div>
    </div>
  );
}
