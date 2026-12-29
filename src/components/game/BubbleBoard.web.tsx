import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { APP_THEME as T } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { setThemeMode, useThemeMode } from '../../utils/themeMode';
import { useResponsive } from '../../utils/responsive';
import { playSfx } from '../../utils/sounds';
import { preloadImageAssets } from '../../utils/imagePrefetch';
import { bubbleLayout, isWordStep, surpriseWords, type BubbleMode, type BubbleTurn } from './bubbleRounds';
import { BubbleReward, Pearl } from './BubbleArt.web';

type Props = {
  turn: BubbleTurn;
  target: string;
  options: string[];
  alphabet: string[];
  soundOn: boolean;
  fixedTask: boolean;
  won: boolean;
  wrong: string | null;
  misses: number;
  hints: number;
  hint: boolean;
  reduceMotion: boolean;
  progress: number;
  bonus: number;
  onPick: (letter: string) => void;
  onRepeat: () => void;
  onHint: () => void;
  onMode: (mode: BubbleMode) => void;
};

const modes = [
  { id: 'classic', icon: '🫧', label: 'Найди букву', short: 'Режим' },
  { id: 'little', icon: '🐣', label: 'Для малышей', short: 'Малышам' },
  { id: 'listen', icon: '🎧', label: 'На слух', short: 'На слух' },
  { id: 'word', icon: '🎁', label: 'Слово-сюрприз', short: 'Слово' },
] as const;

const pill = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 0,
  minWidth: 44, minHeight: 44, border: 0, borderRadius: SIZES.radiusRound,
  fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 16, lineHeight: 1.1,
  color: T.textPrimary, background: T.surface, boxShadow: SIZES.shadowSoapControl,
  cursor: 'pointer', touchAction: 'manipulation',
} as const;

function ModeSwitch({ turn, soundOn, alphabet, onMode, won }: Props) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus({ preventScroll: true });
      }
    };
    // В Safari тап по кнопке может сбросить фокус до click. Закрываем
    // меню только при явном переходе наружу или по Escape.
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  return (
    <div ref={root} style={{ position: 'relative', zIndex: 5 }}>
      <button ref={toggle} type="button" aria-label="Режим игры" aria-expanded={open} disabled={won}
        onClick={() => { playSfx('click'); setOpen(!open); }}
        style={{ ...pill, paddingInline: 10, fontSize: 14, color: T.accentBlueDark }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
        </svg>
        {modes.find(item => item.id === turn.mode)?.short}
      </button>
      {open && (
        <div ref={menu} role="group" aria-label="Выбери режим" style={{ position: 'absolute', bottom: 52,
          left: 0, width: 276, padding: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6,
          background: T.surface, borderRadius: SIZES.radiusXl, boxShadow: SIZES.shadowSoapControl }}>
          {modes.map(({ id, label, icon }) => {
            const reason = id === 'listen' && !soundOn ? 'Звук выключен'
              : id === 'word' && !surpriseWords(alphabet).length ? 'Мало букв' : '';
            const selected = id === turn.mode;
            return (
              <button key={id} type="button" disabled={!!reason} aria-pressed={selected}
                onClick={() => {
                  playSfx('click');
                  setOpen(false);
                  toggle.current?.focus({ preventScroll: true });
                  if (!selected) onMode(id);
                }}
                style={{ ...pill, borderRadius: SIZES.radiusMd, minHeight: 63, gap: 3, flexDirection: 'column',
                  fontSize: 14, boxShadow: 'none', color: reason ? T.textMuted : T.textPrimary,
                  background: selected ? T.surfaceLight : T.surface }}>
                <span aria-hidden="true" style={{ fontSize: 22 }}>{selected ? '✓ ' : ''}{icon}</span>
                {label}
                {reason && <small>{reason}</small>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Milestones({ progress, turn, won, reduceMotion }: Props) {
  const word = turn.mode === 'word';
  const filled = word ? turn.step + Number(won) : !won && progress === 3 ? 0 : progress;
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!won || !filled || reduceMotion) return;
    const anim = track.current?.children[filled - 1]?.animate?.([
      { transform: 'scale(.5)' }, { transform: 'scale(1.3) rotate(12deg)' }, { transform: 'none' },
    ], { duration: 480, delay: 340, fill: 'backwards' });
    return () => anim?.cancel();
  }, [won, filled, reduceMotion]);
  return (
    <div ref={track} role="img" aria-label={word ? 'Собрано ' + turn.example.word.slice(0, filled) : 'До радуги ' + (3 - filled)}
      style={{ ...pill, paddingInline: 10, gap: 4, cursor: 'default' }}>
      {[0, 1, 2].map(i => word ? (
        <span key={i} style={{ minWidth: 24, textAlign: 'center', fontSize: 24, color: T.accentBlueDark }}>
          {i < filled ? turn.example.word[i].toUpperCase() : '·'}
        </span>
      ) : (
        <svg key={i} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path fill={i < filled ? T.accentGold : T.slotNumberText}
            d="M12 1.6 15.4 8l7.2 1.2-5.2 5.2 1.2 7.3-6.6-3.4-6.6 3.4 1.2-7.3-5.2-5.2L8.6 8Z"/>
        </svg>
      ))}
    </div>
  );
}

export default function BubbleBoard(props: Props) {
  const { turn, options, target, reduceMotion, onPick, onRepeat, onHint, soundOn,
    won, hint, hints, wrong, misses, fixedTask, bonus, progress } = props;
  const r = useResponsive();
  const night = useThemeMode() === 'night';
  const [box, setBox] = useState({ width: 0, height: 0 });
  const layout = bubbleLayout(box.width, box.height, options.length);
  const [wide, short] = [r.width >= 700, r.height < 500];
  const pad = wide ? 22 : 8;
  const control = wide && !short ? 54 : 44;
  const compact = r.width < 375;
  const hear = turn.mode === 'listen' && !hint && !won && soundOn;
  const chosen = useRef<HTMLButtonElement>(null);
  const ink = night ? T.nightText : T.sky.ink;
  const partial = isWordStep(turn);
  const reward = bonus ? '+' + bonus + ' ⭐' : 'Верно!';

  useEffect(() => {
    // Сюрприз остаётся скрытым, но к моменту ответа рисунок уже в кэше.
    void preloadImageAssets([turn.example.image]);
  }, [turn.example.image]);

  return (
    <View style={{ flex: 1 }}>
      <View style={[SCREEN_STYLES.topBar, { height: control + (short ? 10 : 24), paddingHorizontal: pad,
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 0 }]}>
        <BackButton size={control}/>
        <div style={{ display: 'flex', alignItems: 'center', gap: wide ? 14 : 8 }}>
          <button type="button" style={{ ...pill, width: control, height: control, fontSize: 24 }}
            disabled={won} aria-label="Показать букву" onClick={() => { playSfx('click'); onHint(); }}>💡</button>
          <button type="button" aria-label={won ? reward : 'Повторить задание'} onClick={onRepeat} disabled={won}
            style={{ ...pill, paddingInline: wide ? 16 : 9, height: control, color: ink, fontSize: wide ? 23 : 16,
              minWidth: wide ? 264 : compact ? 136 : 188, cursor: won ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>
            {!won && <svg width={wide ? 26 : 20} height={24} viewBox="0 0 28 28" aria-hidden="true" color={T.accentBlueDark}>
              <path fill="currentColor" d="M2 10h5l6-5q2-1 2 1v16q0 2-2 1l-6-5H2Z"/>
              <path d="M18 10q4 4 0 8m4-12q8 8 0 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none"/>
            </svg>}
            {won ? reward : compact ? 'Найди' : 'Найди букву'}
            <span style={{ display: 'grid', placeItems: 'center', fontSize: wide ? 30 : 24, width: control - 10,
              height: control - 10, borderRadius: SIZES.radiusSm, color: T.accentBlueDark,
              background: night ? T.cloudCard.nightMist : T.cloudCard.mist }}>
              {hear ? '?' : target}
            </span>
          </button>
        </div>
        <MusicButton hideOnPhone size={control}/>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        onLayout={({ nativeEvent: { layout: b } }) => setBox(old => old.width === b.width && old.height === b.height ? old : b)}>
        {box.width > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: layout.gap,
            width: layout.columns * layout.size + (layout.columns - 1) * layout.gap }}>
            {options.map((letter, index) => (
              <Pearl key={letter} buttonRef={letter === target ? chosen : undefined} letter={letter} index={index}
                size={layout.size} lift={layout.lift} night={night} reduceMotion={reduceMotion}
                won={won} picked={won && letter === target} gold={bonus > 0}
                hint={hint && target === letter && !won} hints={hints} wrong={wrong === letter && !won}
                misses={misses} onPick={onPick}/>
            ))}
          </div>
        )}
        {won && (
          <BubbleReward origin={chosen} target={target} turn={turn} width={box.width} height={box.height}
            night={night} reduceMotion={reduceMotion} gold={bonus > 0}
            rainbow={!fixedTask && (turn.mode === 'word' ? !partial : progress === 3)}/>
        )}
      </View>
      <div style={{ position: 'relative', display: 'grid', alignItems: 'center', justifyItems: 'center',
        gridTemplateColumns: '1fr auto 1fr', columnGap: 8, paddingInline: pad, height: short ? 48 : 64 }}>
        <div style={{ justifySelf: 'start' }}>{!fixedTask && <ModeSwitch {...props}/>}</div>
        <div>{!fixedTask && <Milestones {...props}/>}</div>
        <button type="button" aria-label={night ? 'Светлая тема' : 'Ночная тема'}
          onClick={() => { playSfx('click'); setThemeMode(night ? 'light' : 'night'); }}
          style={{ ...pill, fontSize: 23, justifySelf: 'end' }}>{night ? '☀️' : '🌙'}</button>
      </div>
    </View>
  );
}
