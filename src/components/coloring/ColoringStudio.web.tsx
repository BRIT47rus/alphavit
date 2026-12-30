import React, { useCallback, useRef, useState } from 'react';
import { SafeAreaView, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { ColoringPage } from '../../data/coloringData';
import { useResponsive } from '../../utils/responsive';
import { useReduceMotion } from '../../utils/motion';
import { SCREEN_STYLES } from '../../utils/sharedStyles';
import { COLORING_PALETTE } from '../../utils/theme';
import { type PaintTool } from '../../utils/coloringDrafts.web';
import { coloringLayout } from '../../utils/coloringLayout';
import { trainerFinishStep } from '../../utils/trainer';
import { petWin, petArtwork } from '../../utils/petRewards';
import { ymReachGoal } from '../../utils/metrikaGame';
import { playVoiceSequence, cancelVoiceSequence } from '../../utils/voiceSequence';
import { playSfx, refreshSoundSettings, stopLetterSound, stopWordSound, stopActionSound } from '../../utils/sounds';
import { Speech } from '../../utils/speech';
import { showKidAlert } from '../../utils/kidAlert';
import { RSY_SIDE_ID } from '../../utils/rsyConfig';
import SideAdBanners from '../ads/SideAdBanners';
import ScreenBackground from '../ScreenBackground';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { Speaker, Star } from '../missingLetter/StarArt.web';
import { Word } from '../spotIt/AlbumArt.web';
import { PaintBoard } from './PaintBoard.web';
import { type PaintLayer } from './PaintLayer.web';
import { brushSizes, Pots, ToolIcon, toolNames } from './PaintTools.web';
import { studioStyles } from './studioStyles.web';

export function ColoringStudio({ page, trainer }: { page: ColoringPage; trainer: boolean }) {
  const router = useRouter();
  const { width, height } = useResponsive();
  const still = useReduceMotion();
  const { wide, small, gap, button, controls, size, contentWidth, paletteShort } = coloringLayout(width, height);
  const layer = useRef<PaintLayer | null>(null);
  const [tool, setTool] = useState<PaintTool>('bucket');
  const [colorIndex, setColor] = useState(0);
  const [brush, setBrush] = useState(1);
  const [flags, setFlags] = useState({ undo:false, redo:false });
  const [finished, setFinished] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const alreadyFinished = useRef(false);
  const leaving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const color = COLORING_PALETTE[colorIndex].color;
  const thickness = brushSizes[brush].width * (tool === 'eraser' ? 1.6 : 1);

  const repeat = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    playVoiceSequence([{ kind:'letter', letter:page.letter }, { kind:'word', word:page.title }]);
  }, [page]);
  useFocusEffect(useCallback(() => {
    leaving.current = false;
    refreshSoundSettings();
    ymReachGoal('open_coloring', { id:page.letter });
    timer.current = setTimeout(repeat, 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      cancelVoiceSequence();
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      stopActionSound();
    };
  }, [page, repeat]));

  function leave(advance = false) {
    if (leaving.current) return;
    leaving.current = true;
    layer.current?.end();
    layer.current?.save();
    // Рамку можно открыть несколько раз. Шаг засчитывает только «Далее».
    if (trainer && finished && advance) trainerFinishStep();
    if (router.canGoBack()) router.back();
    else router.replace(trainer ? '/trainer' : '/coloring');
  }
  function update() {
    if (!layer.current) return;
    setFlags(layer.current.flags);
    if (!layer.current.save()) setTemporary(true);
    alreadyFinished.current = false;
  }
  function history(op: 'undo' | 'redo' | 'clear') {
    playSfx('click');
    const apply = () => {
      layer.current?.history(op);
      update();
    };
    if (op === 'clear') {
      showKidAlert('Стереть всё?', 'Раскраска станет чистой, как раньше', [
        { text:'Стереть', onPress:apply }, { text:'Оставить', cancel:true },
      ]);
    } else apply();
  }
  function finish() {
    if (!layer.current || !flags.undo || finished) return;
    layer.current.end();
    layer.current.save();
    setFinished(true);
    if (alreadyFinished.current) return;
    alreadyFinished.current = true;
    if (timer.current) clearTimeout(timer.current);
    playSfx('win');
    playVoiceSequence([{ kind:'action', key:'molodec' }]);
    ymReachGoal('finish_coloring', { id:page.id });
    petWin('coloring');
    petArtwork(layer.current.picture());
  }
  function download() {
    if (!layer.current) return;
    playSfx('click');
    try {
      const link = document.createElement('a');
      link.download = 'bukwosha-raskraska-' + page.id + '.png';
      link.href = layer.current.picture().toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      showKidAlert('Не получилось', 'Рисунок не сохранился. Попробуй ещё раз.', [{ text:'Хорошо' }]);
    }
  }

  const btn = { width:button, height:button };
  const icon = button * .7;
  const back = <BackButton size={button} noBack onPress={() => leave()}/>;
  const titleWidth = wide ? (finished ? paletteShort : controls)
    : Math.min(width - 2 * gap - button - (small ? 106 : 208), 310);
  const title = (
    <button className="cp-key cp-title" aria-label={'Послушать. ' + page.letter + ' — ' + page.title}
      onClick={repeat} style={{ width:titleWidth, height:button }}>
      <Word word={page.title} size={Math.min(button * .46, (titleWidth - 36) / (page.title.length * .77 + .55))}/>
      <Speaker size={small ? 19 : 23}/>
    </button>
  );
  const done = <button className="cp-key cp-gold" onClick={finish} disabled={!flags.undo}
    style={{ height:button, padding:small ? '0 10px' : '0 18px', fontSize:small ? 16 : 21 }}>
    Готово <ToolIcon name="done" size={small ? 17 : 22}/>
  </button>;
  const music = !small && <MusicButton size={button} hideOnPhone/>;
  const steps = (['undo', 'redo'] as const).map(op => (
    <button key={op} className="cp-key" style={btn} aria-label={op === 'undo' ? 'Отменить действие' : 'Вернуть действие'}
      disabled={!flags[op]} onClick={() => history(op)}><ToolIcon name={op} size={icon * .91}/></button>
  ));
  const tools = (['bucket', 'brush', 'rainbow'] as const).map(t => (
    <button key={t} className="cp-key" style={btn} aria-pressed={tool === t} aria-label={toolNames[t]}
      onClick={() => { playSfx('click'); setTool(t); }}><ToolIcon name={t} color={color} size={icon}/></button>
  ));
  const guide = tool === 'bucket' ? (
    <div className="cp-hint" style={{ minHeight:button, fontSize:small ? 15 : 19 }}>
      <span className="cp-hand"><ToolIcon name="tap" size={icon} color={color}/></span>
      <span>Нажми на картинку</span>
    </div>
  ) : (
    <div className="cp-row" role="group" aria-label="Толщина линии">
      {brushSizes.map(({ label }, i) => <button key={i} style={btn} className="cp-key"
        aria-label={label} aria-pressed={brush === i} onClick={() => { setBrush(i); playSfx('click'); }}>
        <span className="cp-tip" style={{ background:tool === 'rainbow' ? undefined : color,
          width:button * (.17 + i * .17), height:button * (.17 + i * .17) }}/>
      </button>)}
    </div>
  );
  const palette = <Pots wide={wide} button={button} colorIndex={colorIndex} tool={tool}
    empty={!flags.undo} pick={i => {
      playSfx('pop');
      setColor(i);
      if (tool !== 'bucket') setTool('brush');
    }} eraser={() => { playSfx('pop'); setTool('eraser'); }} clear={() => history('clear')}/>;
  const victory = (
    <div className="cp-reward" style={{ gap, fontSize:small ? 16 : 20 }}>
      <div className="cp-praise" role="status"><Star size={icon} still={still}/> Молодец!</div>
      <button className={trainer ? 'cp-key' : 'cp-key cp-gold'} onClick={download} aria-label="Скачать рисунок PNG">
        <ToolIcon name="save" size={24}/> Скачать
      </button>
      <button className="cp-key" onClick={() => { playSfx('click'); setFinished(false); }}>
        <ToolIcon name="brush" size={25} color={color}/> Рисовать
      </button>
      {trainer ? (
        <button className="cp-key cp-gold" onClick={() => leave(true)}>Далее <span aria-hidden="true">▶</span></button>
      ) : (
        <button className="cp-key" onClick={() => leave()}><ToolIcon name="gallery" size={24}/> В альбом</button>
      )}
    </div>
  );
  return (
    <div style={{ display:'flex', flex:1, flexDirection:'column', minHeight:0, overflow:'clip' }}>
      <ScreenBackground preset="coloringCanvas" style={{ overflow:'visible' }}>
        <SafeAreaView style={SCREEN_STYLES.safeArea}>
          <div className={'cp-studio' + (wide ? ' cp-wide' : '') + (still ? '' : ' cp-motion')}
            style={{ width:contentWidth, gap, fontSize:small ? 16 : 21 }}>
            <style>{studioStyles}</style>
            <View style={[SCREEN_STYLES.topBar, { width:wide ? controls : width - gap * 2,
              maxWidth:wide ? controls : Math.max(contentWidth, 540), height:wide ? 'auto' : button,
              flexDirection:wide ? 'column' : 'row', justifyContent:wide ? 'center' : 'space-between',
              gap:wide ? Math.min((height - button * 5) / 5, 28) : 4 }]}>
              {wide ? finished ? <>{trainer && back}{victory}</> : <>
                <div className="cp-row">{back}{steps}</div>
                {title}
                <div className="cp-row">{tools}</div>
                {guide}
                <div className="cp-row">{done}{music}</div>
              </> : <>{back}{title}{!finished && done}{music}</>}
            </View>
            <PaintBoard page={page} layer={layer} color={colorIndex} tool={tool} thickness={thickness}
              size={size} finished={finished} still={still} onChange={update}/>
            {wide ? (finished ? <div style={{ width:paletteShort }}>{title}</div> : palette)
              : finished ? victory : <>
                {guide}
                <div className="cp-row" style={{ gap:small ? 9 : 14 }}>{tools}{steps}</div>
                {palette}
              </>}
            {temporary && <span className="cp-warning" role="status">Работа хранится до закрытия страницы</span>}
          </div>
          <SideAdBanners side="left" contentWidth={contentWidth} blockId={RSY_SIDE_ID}/>
          <SideAdBanners side="right" contentWidth={contentWidth} blockId={RSY_SIDE_ID}/>
        </SafeAreaView>
      </ScreenBackground>
    </div>
  );
}
