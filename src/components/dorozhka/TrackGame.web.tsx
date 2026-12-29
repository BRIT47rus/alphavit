import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { controlStyle, Speaker, Star } from '../missingLetter/StarArt.web';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { useThemeMode, setThemeMode } from '../../utils/themeMode';
import { useResponsive } from '../../utils/responsive';
import { getSyllableDuration } from '../../utils/syllableAudio';
import { isSoundEnabled, playSfx, playSyllableSound, stopSyllableSound } from '../../utils/sounds';
import { dismissPetGift } from '../../utils/petRewards';
import { DOROZHKA_GROUPS, dorozhkaNextConsonant } from '../../data/dorozhka';
import Track, { Pair, racerWin, tile, trackMotion } from './Track.web';
import { useDrive } from './useDrive.web';
import { sustainedSyllables } from './sustain';
import { warmVoiceAssets } from '../../utils/audioEngine';

type Game = {
  consonant: string; vowels: string[]; syllables: string[]; merged: string[];
  onFinish: (vowel: string) => void; onPick: (letter: string, restart?: boolean) => void;
  done: boolean; still: boolean;
};

const row = { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10 } as const;
const action = { ...controlStyle, paddingInline: 15 };

function Panel({ title, children, close }: { title: string; children: React.ReactNode; close: () => void }) {
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = panel.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
    return () => dialog.close();
  }, []);
  return <dialog ref={panel} aria-label={title} className="bk-garage"
    onCancel={e => { e.preventDefault(); close(); }}
    style={{ background: T.surface, color: T.textPrimary, width: 'min(94vw, 504px)', maxWidth: '96vw', maxHeight: '96dvh',
      boxSizing: 'border-box', margin: 'auto', borderRadius: SIZES.radiusXl, boxShadow: SIZES.shadowSticker,
      border: '3px solid ' + T.soap.glint, font: '900 18px Nunito, sans-serif', textAlign: 'center', padding: 12 }}>
    <div style={{ ...row, position: 'relative', height: 44, fontSize: 'clamp(17px, 5.2vw, 21px)', paddingRight: 36 }}>
      {title}
      <button type="button" aria-label="Закрыть" onClick={close} style={{ ...controlStyle, position: 'absolute', right: 0 }}>✕</button>
    </div>
    {children}
  </dialog>;
}

function Letters({ consonant, choose, close }: { consonant: string; choose: (letter: string) => void; close: () => void }) {
  return <Panel title="Выбери букву" close={close}>
    {DOROZHKA_GROUPS.map(({ title, letters }, i) => <div key={title} className="bk-letters">
      <div style={{ fontSize: 16 }}>{title}</div>
      <div style={{ ...row, gap: 9, flexWrap: 'wrap' }}>
        {letters.map(letter => <button key={letter} type="button" aria-label={'Буква ' + letter}
          aria-pressed={consonant === letter} onClick={() => choose(letter)}
          style={{ ...controlStyle, ...tile([0,2,3][i]), width: 46, height: 46, fontSize: 25,
            borderRadius: SIZES.radiusMd, ...(consonant === letter ? { boxShadow: SIZES.shadowHint } : {}) }}>
          {letter}
        </button>)}
      </div>
    </div>)}
  </Panel>;
}

function useListen() {
  const [speaking, setSpeaking] = useState('');
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const version = useRef(0);
  const quiet = useCallback(() => {
    version.current++;
    if (pending.current) clearTimeout(pending.current);
    stopSyllableSound();
    setSpeaking('');
  }, []);

  useFocusEffect(useCallback(() => {
    const hide = () => { if (document.hidden) quiet(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      quiet();
    };
  }, [quiet]));

  function listen(list: string[]) {
    quiet();
    const id = version.current;
    async function read(index: number) {
      const current = list[index];
      setSpeaking(current ?? '');
      if (!current) return;
      const played = await playSyllableSound(current);
      if (id !== version.current) return;
      if (!played && isSoundEnabled()) { setSpeaking(''); return; }
      pending.current = setTimeout(() => void read(index + 1), getSyllableDuration(current) + 100);
    }
    void read(0);
  }

  return { listen, quiet, speaking };
}

export default function TrackGame({ consonant, vowels, syllables, merged, onFinish, onPick, done, still }: Game) {
  const r = useResponsive();
  const night = useThemeMode() === 'night';
  const compact = r.height <= 480;
  const control = r.width >= 700 && !compact ? 52 : 44;
  const [box, setBox] = useState({ width: r.width, height: r.height - 180 });
  const [picker, setPicker] = useState(false);
  const [review, setReview] = useState(false);
  const [slow, setSlow] = useState(false);
  const { listen, quiet, speaking } = useListen();
  const { busy, bind, cancel } = useDrive(still, slow, quiet, onFinish);
  const next = dorozhkaNextConsonant(consonant);
  const complete = merged.length === syllables.length;
  // Греем лишь текущие дорожки (до четырёх записей), без звука.
  useFocusEffect(useCallback(() => {
    const sources = vowels.flatMap(v => {
      const take = sustainedSyllables[consonant + v];
      return take ? [take.source] : [];
    });
    if (sources.length) void warmVoiceAssets('syllable', sources);
  }, [consonant, vowels]));
  const width = Math.round(Math.min(1020, box.width - (box.width < 420 ? 22 : 52)));
  const gap = Math.max(7, Math.min(28, Math.floor(box.height / (vowels.length * 5))));
  const height = Math.round(Math.max(44, Math.min(116, width * .226, box.height / vowels.length - gap)));
  const marks = r.width >= 440 || syllables.length <= 4;
  const small = r.width < 355;
  const choose = (letter: string) => {
    quiet();
    setPicker(false);
    setReview(false);
    onPick(letter, done);
  };
  const open = () => {
    quiet();
    dismissPetGift('dorozhka');
    setPicker(true);
  };
  useEffect(() => {
    if (done) dismissPetGift('dorozhka');
  }, [done]);

  const listenButton = (list: string[]) => <button type="button" disabled={busy}
    aria-label={speaking ? 'Остановить повтор' : 'Послушать все слоги'} onClick={() => speaking ? quiet() : listen(list)}
    style={{ ...action, height: control, paddingInline: r.width < 360 ? 10 : 16 }}>
    {speaking ? <>◼ Стоп</> : <><Speaker size={22}/> Слушать</>}
  </button>;

  return <View style={{ flex: 1, minHeight: 0 }}>
    <style>{trackMotion + `
      .bk-garage::backdrop { background: ${T.lostStar.veiling} }
      .bk-letters { display:grid; gap:8px; margin:12px auto 16px }
      @media(max-height:460px) and (min-width:500px) {
        .bk-letters { grid-template-columns:90px 1fr; align-items:center; gap:0; margin:12px 0 }
        .bk-letters > div { justify-content:flex-start !important }
      }
    `}</style>
    <View style={[SCREEN_STYLES.topBar, { height: control + (compact ? 8 : 20), paddingHorizontal: r.width > 700 ? 22 : 10 }]}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <BackButton size={control} onPress={() => { cancel(); quiet(); }}/>
      </View>
      <div aria-live="polite" style={{ ...action, height: control, cursor: 'default', gap: small ? 6 : 9,
        paddingInline: small ? 10 : 15, fontSize: small ? 16 : control * .4 }}>
        <span>Слоги с {consonant}</span>
        <span aria-label={merged.length + ' из ' + syllables.length} style={{ ...row, gap: 2 }}>
          {marks ? syllables.map((s, i) => <Star key={s} size={small ? 19 : control * .52} asleep={i >= merged.length} still/>) : merged.length + ' / ' + syllables.length}
        </span>
      </div>
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
        {r.width >= 650 && <MusicButton hideOnPhone size={control}/>}
        <button type="button" aria-label={night ? 'Светлая тема' : 'Ночная тема'}
          onClick={() => { playSfx('click'); setThemeMode(night ? 'light' : 'night'); }}
          style={{ ...controlStyle, width: control, height: control, fontSize: control * .52 }}>{night ? '☀️' : '🌙'}</button>
      </View>
    </View>
    <View style={{ flex: 1, minHeight: 0, justifyContent: 'center', alignItems: 'center', gap }}
      onLayout={({ nativeEvent: { layout } }) => setBox(b => b.width === layout.width && b.height === layout.height ? b : layout)}>
      {vowels.map((v, i) => {
        const s = consonant + v;
        const solved = merged.includes(s);
        return <Track key={s + (solved ? '-done' : '')} syllable={s} index={i} solved={solved}
          width={width} height={height} guide={i === 0 && !busy && !merged.length && !picker}
          still={still} night={night} speaking={speaking === s} busy={busy} bind={bind} replay={() => listen([s])}/>;
      })}
    </View>
    <div style={{ ...row, flexShrink: 0, paddingBlock: compact ? '5px 9px' : '10px 15px', gap: r.width < 360 ? 8 : 14 }}>
      <button type="button" onClick={open} aria-haspopup="dialog" disabled={busy || (complete && !done)}
        style={{ ...action, height: control, paddingInline: r.width < 360 ? 10 : 16 }}>
        <span aria-hidden="true" style={{ display: 'flex', gap: 2 }}>
          {['А','Б','В'].map((l,i) => <span key={l} style={{ color: T.lostStar.keys[i].edge, transform: 'rotate(' + (i-1)*12 + 'deg)' }}>{l}</span>)}
        </span>Буквы
      </button>
      {done ? <button type="button" aria-label="Далее" onClick={() => choose(next)}
        style={{ ...controlStyle, ...tile(2), fontSize: 25 }}>→</button>
        : !still && <button type="button" disabled={busy} aria-pressed={slow} aria-label="Медленная поездка по нажатию"
        onClick={() => { playSfx('click'); setSlow(v => !v); }}
        style={{ ...action, height: control, paddingInline: r.width >= 520 ? 15 : 0, minWidth: control }}>
        <span style={{ fontSize: 24 }}>{slow ? '🐢' : '🐇'}</span>{r.width >= 520 && (slow ? 'Медленно' : 'Быстро')}
      </button>}
      {listenButton(vowels.map(v => consonant + v))}
    </div>
    {picker ? <Letters consonant={consonant} choose={choose} close={() => setPicker(false)} />
      : done && !review && <Panel title="Все слоги собраны!" close={() => { quiet(); setReview(true); }}>
        {!compact && <div style={{ ...row, margin: '4px 0 12px' }}>
          <Star size={44} still={still}/><Image source={racerWin} style={{ width: 104, height: 94 }}/><Star size={44} still={still}/>
        </div>}
        <div style={{ ...row, flexWrap: 'wrap', margin: '12px 0 18px' }}>
          {syllables.map(s => <button key={s} type="button" aria-label={'Послушать слог ' + s} onClick={() => listen([s])}
            style={{ ...controlStyle, width: 56, background: T.white, fontSize: 24, borderRadius: SIZES.radiusMd,
              boxShadow: speaking === s ? SIZES.shadowHint : SIZES.shadowSoapControl }}><Pair syllable={s}/></button>)}
        </div>
        <div style={{ ...row, flexWrap: 'wrap' }}>
          {listenButton(syllables)}
          <button type="button" style={action} onClick={() => choose(consonant)}>↻ Ещё раз</button>
        </div>
        <div style={{ ...row, flexWrap: 'wrap', margin: '12px auto 8px' }}>
          <button type="button" style={action} onClick={open}>Буквы</button>
          <button type="button" style={{ ...action, ...tile(2), fontSize: 19 }} onClick={() => choose(next)}>Далее · {next} →</button>
        </div>
      </Panel>}
  </View>;
}
