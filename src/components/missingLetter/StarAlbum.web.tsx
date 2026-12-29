import React, { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Image } from 'expo-image';
import BackButton from '../BackButton';
import type { Puzzle } from '../../data/missingLetterPuzzles';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { centerOf, controlStyle, Speaker, Star, starPath } from './StarArt.web';
import { ALBUM_SIZE, type Mode } from './starRounds';

const c = T.lostStar;
const modes = [
  { id: 'classic', icon: '🌟', title: 'Одна звезда', detail: 'Найди букву', short: 'Режим' },
  { id: 'little', icon: '🐣', title: 'Для малышей', detail: 'Выбери из двух', short: 'Малышам' },
  { id: 'pair', icon: '✨', title: 'Две звёздочки', detail: 'Заполни по очереди', short: 'Две буквы' },
  { id: 'mystery', icon: '🎧', title: 'Секретная картинка', detail: 'Послушай слово', short: 'Секрет' },
] as const;

export type Panel = 'mode' | 'album' | 'finish';
type Props = {
  album: Puzzle[];
  mode: Mode;
  still: boolean;
  sound: boolean;
  page: Panel | null;
  busy: boolean;
  open: (page: Panel) => void;
  close: () => void;
  select: (mode: Mode) => void;
  listen: (p: Puzzle) => void;
  picture: RefObject<HTMLButtonElement | null>;
  width: number;
  height: number;
};

function Collection({ page, album, listen, width, height, still }: Props) {
  const [picked, setPicked] = useState<Puzzle | null>(null);
  const size = Math.floor(Math.max(44, Math.min(93, (width - 72) / 5, (height - 147) / 2)));
  return <>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
      <Star size={34} still={still}/>
      {page === 'finish' ? 'Ура! 10 слов!' : 'Мои наклейки'}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 5 }}>
      {Array.from({ length: ALBUM_SIZE }, (_, i) => {
        const p = album[i];
        return p ? <button type="button" key={p.word} aria-label={'Послушать слово ' + p.word}
          onClick={() => { setPicked(p); listen(p); }}
          style={{ ...controlStyle, overflow: 'hidden', boxShadow: 'none', width: size, height: size,
            background: T.white, borderRadius: SIZES.radiusSm, border: '3px solid ' + (p === picked ? c.honey : c.sky) }}>
          <Image source={p.emoji} contentFit="contain" transition={0} style={{ width: '100%', height: '100%' }}/>
        </button> : <span aria-hidden="true" key={i} style={{ display: 'grid', placeItems: 'center', width: size,
          height: size, background: T.surfaceLight, borderRadius: SIZES.radiusSm }}>
          <svg width="50%" height="50%" viewBox="0 0 100 100"><path d={starPath} fill={T.slotNumberText} opacity=".42"/></svg>
        </span>;
      })}
    </div>
    <div aria-live="polite" style={{ fontSize: picked ? 18 : 14, color: T.accentBlueDark, minHeight: 23, display: 'flex',
      alignItems: 'center', gap: 6 }}>
      {picked ? <><Speaker size={21}/>{picked.word}</> : album.length ? 'Нажми на наклейку' : 'Собери слово для первой наклейки'}
    </div>
  </>;
}

function Menu(props: Props) {
  const { mode, select, sound, close, page, height, width } = props;
  const panel = useRef<HTMLDivElement>(null);
  const compact = height < 360;
  useEffect(() => {
    const active = document.activeElement;
    const node = panel.current;
    const initial = node?.querySelector<HTMLButtonElement>('[aria-pressed=true]') ?? node?.querySelector<HTMLButtonElement>('button:not([disabled])');
    initial?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key !== 'Tab' || !node) return;
      const buttons = node.querySelectorAll<HTMLElement>('button:not(:disabled),[role=button]');
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (active instanceof HTMLElement) active.focus({ preventScroll: true });
    };
  }, [close]);
  return <div onClick={e => { if (e.target === e.currentTarget && page !== 'finish') close(); }}
    style={{ display: 'grid', placeItems: 'center', position: 'absolute', inset: 0, background: c.veiling, zIndex: 30 }}>
    <div ref={panel} role="dialog" aria-modal="true" aria-label={page === 'mode' ? 'Выбери режим' : 'Мои наклейки'}
      style={{ display: 'flex', alignItems: 'center', flexDirection: 'column', boxSizing: 'border-box',
        maxHeight: '97%', maxWidth: '98%', overflowY: 'auto', padding: compact ? 9 : 14, gap: compact ? 6 : 12,
        background: T.surface, borderRadius: SIZES.radiusXl, boxShadow: SIZES.shadowSticker,
        color: T.textPrimary, font: '900 21px/1.12 Nunito, sans-serif' }}>
      {page === 'mode' ? <>
        <span>Выбери режим</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8, width: Math.min(412,width - 46) }}>
          {modes.map(({ id, title, icon, detail }, i) => {
            const disabled = id === 'mystery' && !sound;
            const key = c.keys[i];
            return <button key={id} type="button" aria-label={title} aria-pressed={mode === id} disabled={disabled}
              onClick={() => select(id)}
              style={{ ...controlStyle, gap: 3, padding: 5, fontSize: width < 380 ? 14 : 16, lineHeight: 1.07,
                borderRadius: SIZES.radiusMd, flexDirection: 'column', border: '3px solid ' + (mode === id ? key.edge : 'transparent'),
                color: disabled ? T.textMuted : key.ink, background: disabled ? T.surfaceMuted : key.top, boxShadow: 'none' }}>
              <span aria-hidden="true" style={{ fontSize: compact ? 23 : 32 }}>{mode === id ? '✓ ' : ''}{icon}</span>
              {title}
              <span style={{ fontSize: 12, fontWeight: 800 }}>{disabled ? 'Звук выключен' : detail}</span>
            </button>;
          })}
        </div>
      </> : <Collection {...props}/>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        {page === 'finish' && <BackButton size={44} label="Выйти из игры"/>}
        <button type="button" onClick={close} aria-label={page === 'finish' ? 'Продолжить игру' : 'Закрыть'}
          style={{ ...controlStyle, background: c.keys[2].top, color: c.keys[2].ink, paddingInline: 22 }}>
          {page === 'finish' ? 'Ещё 10 слов →' : 'Закрыть'}
        </button>
      </div>
    </div>
  </div>;
}

export default function StarAlbum(props: Props) {
  const { width, height, album, mode, page, busy, open, picture, still } = props;
  const rail = useRef<HTMLButtonElement>(null);
  const size = Math.max(13, Math.min(34, Math.floor((width - (width < 400 ? 188 : 250)) / ALBUM_SIZE)));
  useLayoutEffect(() => {
    const from = picture.current;
    const to = rail.current?.children[album.length];
    if (!album.length || still || !from || !(to instanceof HTMLElement) || !to.animate) return;
    const start = centerOf(from), end = centerOf(to);
    const dx = start.x - end.x, dy = start.y - end.y;
    const flight = to.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(2.4)', opacity: 0 },
      { transform: 'translate(' + dx * .8 + 'px,' + (dy * .72 - 44) + 'px) scale(2.7) rotate(12deg)', opacity: 1, offset: .24 },
      { transform: 'scale(1.35) rotate(-8deg)', offset: .8 }, { transform: 'none' },
    ], { delay: 610, duration: 840, easing: 'ease-in-out', fill: 'backwards' });
    return () => flight.cancel();
  }, [album, still, picture]);

  return <>
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: width < 400 ? 8 : 20,
      height: height < 440 ? 56 : 68, flexShrink: 0 }}>
      <button type="button" aria-label="Режим игры" aria-haspopup="dialog" onClick={() => open('mode')} disabled={busy}
        style={{ ...controlStyle, fontSize: width < 400 ? 14 : 16, paddingInline: 10, whiteSpace: 'nowrap' }}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
        </svg>
        {modes.find(item => item.id === mode)?.short}
      </button>
      <button ref={rail} type="button" aria-label={'Мои наклейки, собрано ' + album.length + ' из 10'}
        aria-haspopup="dialog" disabled={busy} onClick={() => open('album')}
        style={{ ...controlStyle, paddingInline: 8, height: Math.max(44, size + 16), gap: width < 400 ? 1 : 4 }}>
        <span aria-hidden="true" style={{ fontSize: width < 400 ? 17 : 23, marginRight: 3 }}>📖</span>
        {Array.from({ length: ALBUM_SIZE }, (_, i) => {
          const p = album[i];
          return <span aria-hidden="true" key={i} style={{ position: 'relative', display: 'grid', placeItems: 'center',
            width: size, height: size, zIndex: p ? 4 : 0 }}>
            {p ? <Image source={p.emoji} contentFit="contain" transition={0} style={{ width: size, height: size,
              borderRadius: SIZES.radiusRound, borderWidth: 1, borderColor: c.honey, backgroundColor: T.white }}/>
              : <svg width={size} height={size} viewBox="0 0 100 100">
                <path d={starPath} fill={i === album.length ? c.honey : T.slotNumberText} opacity={i === album.length ? 1 : .45}/>
              </svg>}
          </span>;
        })}
      </button>
    </div>
    {page && <Menu {...props}/>}
  </>;
}
