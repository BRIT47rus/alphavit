import { Image } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import { Modal } from 'react-native';
import type { WordEntry } from '../../data/bubbles';
import { getBuildWordImage } from '../../data/buildWordImages';
import { getWordAudio } from '../../utils/letterAudio';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { playVoiceSequence, type VoiceSequenceHandle } from '../../utils/voiceSequence';
import { Speaker, starPath } from '../missingLetter/StarArt.web';
import type { OverlayAction } from './OverlayPanel';

const c = T.lostStar;
const panelCss = `
.bu-veil {
  position: absolute; inset: 0; padding: 6px; background: ${c.veiling};
  display: grid; place-items: center; grid-template-rows: minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
}
.bu-panel {
  box-sizing: border-box; width: min(100%, 364px); max-height: 100%;
  background: ${T.surface}; color: ${T.accentBlueDark}; border: 3px solid ${c.sky};
  border-radius: ${SIZES.radiusXl}px; box-shadow: ${SIZES.shadowSticker};
  font: 900 22px/1.15 Nunito, sans-serif; padding: 16px 18px 22px;
  display: flex; flex-direction: column; gap: 14px; overflow-y: auto;
}
.theme-night .bu-panel { border-color: ${c.deepEdge} }
.bu-panel button {
  font: inherit; border: 0; margin: 0; padding: 0; min-width: 44px; min-height: 44px;
  display: grid; place-items: center; cursor: pointer; touch-action: manipulation;
  border-radius: ${SIZES.radiusSm}px; box-shadow: ${SIZES.shadowSoapControl};
}
.bu-panel button:focus-visible { outline: 3px solid ${T.accentBlueDark}; outline-offset: 1px }
.bu-panel button:active { transform: translateY(3px); box-shadow: ${SIZES.shadowStarSlot} !important }
.bu-panel header { display: flex; align-items: center; gap: 10px; flex: none; justify-content: center }
.bu-panel .bu-action {
  min-height: 56px; border-radius: ${SIZES.radiusLg}px;
  grid-template-columns: 35px auto; justify-content: center; gap: 6px;
}
.bu-panel.bu-album { width: min(100%, 482px); padding: 10px 7px; overflow: hidden; gap: 6px }
.bu-album header { padding: 0 4px; justify-content: space-between; font-size: clamp(17px, 5vw, 22px); gap: 4px }
.bu-tally { background: ${c.starSlot}; color: ${c.goldInk}; border-radius: ${SIZES.radiusRound}px; padding: 5px 9px; font-size: 16px }
.bu-caption { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 28px; font-size: 16px }
.bu-pages { overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; padding: 5px 2px 9px; scrollbar-width: thin }
.bu-row { display: grid; grid-template-columns: repeat(6, minmax(44px, 1fr)); gap: 4px; align-items: center }
.bu-row + .bu-row { margin-top: 11px }
.bu-row > * { display: grid; place-items: center; width: 100%; aspect-ratio: 1; border-radius: ${SIZES.radiusSm}px }
.bu-row button { font-size: clamp(24px, 7vw, 34px); background: ${T.white}; color: ${T.sky.ink} }
.bu-row button[aria-pressed=true] { outline: 3px solid ${c.honey}; outline-offset: -3px }
.bu-row span { background: ${T.surfaceLight}; box-shadow: ${SIZES.shadowStarSlot} }
@media (max-width: 350px) {
  .bu-veil, .bu-panel.bu-album { padding-inline: 3px }
  .bu-row { gap: 3px }
}
@media (max-width: 319px) { .bu-row { grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)) } }
@media (max-height: 410px) {
  .bu-panel { padding: 7px 12px 14px; gap: 11px; font-size: 20px }
  .bu-panel .bu-action { min-height: 46px }
  .bu-panel.bu-album { padding: 4px 7px; gap: 2px }
}
@media (prefers-reduced-motion: no-preference) {
  @keyframes bu-open { from { opacity: .45; transform: translateY(8px) scale(.96) } }
  .bu-panel { animation: bu-open .19s ease-out }
  .bu-panel button { transition: transform .13s }
}
`;

function Panel({ children, close, title, album = false }: {
  children: React.ReactNode; close: () => void; title: string; album?: boolean;
}) {
  return <Modal transparent visible onRequestClose={close}>
    <style>{panelCss}</style>
    <div className="bu-veil" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <section className={album ? 'bu-panel bu-album' : 'bu-panel'} aria-label={title}>{children}</section>
    </div>
  </Modal>;
}

export function BubblePause({ title, actions, onCollection }: {
  title: string; actions: OverlayAction[]; onCollection: () => void;
}) {
  const items = [
    { ...actions[0], tint: c.keys[2], icon: 'M8 5Q8 3 11 4L27 14Q30 16 27 18L11 28Q8 29 8 26Z' },
    { label: 'Мои картинки', onPress: onCollection, tint: c.keys[3],
      icon: 'M6 4H26Q30 4 30 8V24Q30 28 26 28H6Q2 28 2 24V8Q2 4 6 4ZM5 24H27L20 12L14 20L10 16ZM13 11a3 3 0 1 0-6 0 3 3 0 0 0 6 0' },
    { ...actions[1], tint: c.keys[0], icon: 'M2 15L14 4Q16 2 18 4L30 15Q31 17 28 17H26V27H19V20H13V27H6V17H4Q1 17 2 15' },
  ];
  return <Panel title={title} close={actions[0].onPress}>
    <header>
      <Image source={require('../../../assets/images/mascot-game/cat-peek-top-sleep-q1.webp')}
        contentFit="contain" transition={0} style={{ width: '26%', aspectRatio: 1 }}/>
      {title}
    </header>
    {items.map(({ label, onPress, tint, icon }) =>
      <button key={label} className="bu-action" type="button" onClick={onPress}
        style={{ background: 'linear-gradient(' + tint.top + ',' + tint.base + ')',
          boxShadow: SIZES.shadowPuzzleKey(tint.edge), color: tint.ink }}>
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
          <path fillRule="evenodd" d={icon}/>
        </svg>
        {label}
      </button>)}
  </Panel>;
}

type AlbumProps = {
  alphabet: readonly string[];
  words: Record<string, WordEntry[]>;
  have: ReadonlySet<string>;
  total: number;
  onClose: () => void;
};

export function BubbleAlbum({ alphabet, words, have, total, onClose }: AlbumProps) {
  const voice = useRef<VoiceSequenceHandle | null>(null);
  const newest = useRef<HTMLButtonElement>(null);
  const [selection, setSelection] = useState<{ key: string; label: string } | null>(null);
  useEffect(() => {
    newest.current?.scrollIntoView?.({ block: 'nearest' });
    return () => voice.current?.cancel();
  }, []);

  // Сохранения содержат ключи обеих локализаций. Учитываем только карточки этого альбома.
  const gifts = [...have].filter(key => words[key[0]]?.some(item => key === key[0] + item.emoji));
  const earned = gifts.length;

  function listen(letter: string, item?: WordEntry) {
    setSelection({ key: letter + (item?.emoji ?? ''), label: item?.word ?? letter });
    voice.current = playVoiceSequence([item && getWordAudio(item.word) != null
      ? { kind: 'word', word: item.word } : { kind: 'letter', letter }]);
  }

  return <Panel title="Мои картинки" close={onClose} album>
    <header>
      Мои картинки
      <div className="bu-tally" aria-label={`Собрано ${earned} из ${total}`}>{earned} / {total}</div>
      <button type="button" aria-label="Закрыть коллекцию" onClick={onClose}
        style={{ background: c.keys[1].top, color: c.keys[1].ink, borderRadius: SIZES.radiusRound }}>
        <svg width="26" height="26" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M6 6l12 12m0-12L6 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
        </svg>
      </button>
    </header>
    <div className="bu-caption" aria-live="polite">
      <Speaker size={21}/>
      {selection ? <strong style={{ fontSize: 20 }}>{selection.label}</strong>
        : earned ? 'Нажми на букву или картинку' : 'Нажми на букву'}
    </div>
    <div className="bu-pages">
      {alphabet.map((letter, i) => {
        const tint = c.keys[i % c.keys.length];
        return <div key={letter} className="bu-row">
          <button type="button" aria-label={'Послушать букву ' + letter}
            aria-pressed={selection?.key === letter} onClick={() => listen(letter)}
            style={{ background: 'linear-gradient(' + tint.top + ',' + tint.base + ')', color: tint.ink }}>
            {letter}
          </button>
          {(words[letter] ?? []).map(item => {
            const key = letter + item.emoji;
            if (!have.has(key)) return <span key={key} aria-hidden="true">
              <svg width="58%" viewBox="0 0 100 100" fill={T.slotNumberText} opacity=".38"><path d={starPath}/></svg>
            </span>;
            const image = getBuildWordImage(item.word);
            return <button key={key} ref={key === gifts[earned - 1] ? newest : undefined}
              type="button" aria-label={'Послушать слово ' + item.word}
              aria-pressed={selection?.key === key} onClick={() => listen(letter, item)}>
              {image ? <Image source={image} contentFit="contain" transition={0}
                style={{ width: '80%', height: '80%' }}/> : item.emoji}
            </button>;
          })}
        </div>;
      })}
    </div>
  </Panel>;
}
