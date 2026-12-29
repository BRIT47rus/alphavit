import React, { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useLang } from '../../i18n/language';
import { useTimers } from '../../hooks/useTimers';
import { pemuchkaFor } from '../../data/pemuchka';
import { preloadImageAssets } from '../../utils/imagePrefetch';
import { SIZES } from '../../utils/sharedStyles';
import { CLOUD_LETTER_COLORS, DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { APP_THEME as T } from '../../utils/theme';
import { useThemeMode } from '../../utils/themeMode';
import PemuchkaButton from '../PemuchkaButton';
import { cloudLayout } from './cloudLayout';
import type { DisplayCardHandle, DisplayCardProps } from './DisplayCard';

const SPARKS = [[11, 12], [80, 5], [86, 74], [3, 62]] as const;
const ENTER = 'cubic-bezier(0.23,1,0.32,1)';
const TRAVEL = 'cubic-bezier(0.77,0,0.175,1)';

type ArtProps = {
  source: string | number;
  offset: number;
  diameter: number;
  rim: string;
  reduceMotion: boolean;
};

/** Монтируется заново для каждого рисунка. Старый запрос не меняет новый кадр. */
function CloudPicture({ source, diameter, rim, reduceMotion, offset }: ArtProps) {
  const [ready, setReady] = useState(typeof source === 'string');
  const art = useRef<HTMLDivElement>(null);
  const stars = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!ready || reduceMotion || !art.current?.animate) return;
    const animations = [art.current.animate([
      { transform: 'translateY(6px) scale(.91)', opacity: 0 },
      { transform: 'translateY(-1px) scale(1.035)', opacity: 1, offset: 0.7 },
      { transform: 'none', opacity: 1 },
    ], { duration: 360, easing: ENTER })];
    Array.from(stars.current?.children ?? []).forEach((el, i) => {
      const [x, y] = SPARKS[i];
      animations.push(el.animate([
        { transform: `translate(${(50 - x) * 0.5}px,${(50 - y) * 0.5}px) rotate(-35deg) scale(.9)`, opacity: 0 },
        { transform: 'scale(1.35)', opacity: 1, offset: 0.7 },
        { transform: 'none', opacity: 1 },
      ], { duration: 380 + i * 40, easing: ENTER }));
    });
    return () => animations.forEach(a => a.cancel());
  }, [ready, reduceMotion]);

  return (
    <View pointerEvents="none" style={[styles.cloud, { width: diameter, height: diameter, left: offset,
      borderColor: rim, borderWidth: Math.max(3, Math.round(diameter * 0.04)) }]}>
      {!ready && (
        <span aria-hidden="true" style={{ position: 'absolute', fontSize: diameter * 0.43, color: T.cloudCard.gold }}>✦</span>
      )}
      <div ref={art} style={{ width: '94%', height: '94%', opacity: ready ? 1 : 0,
        display: 'grid', placeItems: 'center', borderRadius: SIZES.radiusRound, overflow: 'hidden',
        maskImage: 'radial-gradient(closest-side, currentColor 91%, transparent 100%)' }}>
        {typeof source === 'string' ? (
          <span style={{ fontSize: diameter * 0.6 }}>{source}</span>
        ) : (
          <Image source={source} style={styles.picture} contentFit="contain" transition={0}
            priority="high" onLoad={() => setReady(true)} />
        )}
      </div>
      <span ref={stars} aria-hidden="true" style={{ position: 'absolute', inset: 0, color: T.cloudCard.gold }}>
        {SPARKS.map(([x, y], i) => (
          <span key={x} style={{ position: 'absolute', left: x + '%', top: y + '%',
            lineHeight: 1, fontSize: Math.max(12, diameter * (i % 2 ? 0.09 : 0.13)) }}>✦</span>
        ))}
      </span>
    </View>
  );
}

function CloudWord({ letter, word, accent, layout, reduceMotion }: {
  letter: string; word: string; accent: string; layout: ReturnType<typeof cloudLayout>; reduceMotion: boolean;
}) {
  const large = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  // Измеряем после раскладки, до показа кадра. Для «Мороженого» и «Вертолёта»
  // важна ширина самих глифов, а не количество символов.
  useLayoutEffect(() => {
    const line = label.current;
    const big = large.current;
    if (!line || !big) return;
    line.style.fontSize = layout.word + 'px';
    const width = line.getBoundingClientRect().width;
    if (width > layout.textWidth) {
      line.style.fontSize = Math.floor(layout.word * layout.textWidth / width) + 'px';
    }
    if (reduceMotion || !big.animate) return;
    const from = big.getBoundingClientRect();
    const animations = Array.from(line.querySelectorAll('b')).map((glyph, i) => {
      const to = glyph.getBoundingClientRect();
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      return glyph.animate([
        { transform: `translate(${x}px,${y}px) scale(2.4)`, opacity: 0 },
        { transform: `translate(${x * 0.6}px,${y * 0.55}px) scale(1.55)`, opacity: 1, offset: 0.48 },
        { transform: 'none', opacity: 1 },
      ], { duration: 430 + i * 35, easing: TRAVEL });
    });
    return () => animations.forEach(a => a.cancel());
  }, [word, letter, layout.word, layout.textWidth, layout.letter, reduceMotion]);

  return (
    <>
      <span ref={large} style={{ color: accent, fontSize: layout.letter, lineHeight: 1,
        transform: letter === 'Ё' || letter === 'Й' ? 'translateY(.055em) scale(.93)' : undefined }}>{letter}</span>
      <span ref={label} aria-live="polite" style={{ width: 'max-content', whiteSpace: 'nowrap', lineHeight: 1.15 }}>
        {Array.from(word.toUpperCase(), (ch, i) => ch === letter
          ? <b key={i} style={{ color: accent, display: 'inline-block', fontWeight: 900 }}>{ch}</b>
          : ch)}
      </span>
    </>
  );
}

const CloudCard = forwardRef<DisplayCardHandle, DisplayCardProps>(function CloudCard(
  { activeLetter, activeColor, deepColor, variants, variantIdx, reduceMotion, onPress, onPrevious, onLayout }, ref,
) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const night = useThemeMode() === 'night';
  const en = useLang() === 'en';
  const { schedule } = useTimers();
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const data = variants[variantIdx];
  const multiple = variants.length > 1;
  const rim = night ? T.cloudCard.nightMist : T.cloudCard.mist;
  const accent = activeLetter && !night ? CLOUD_LETTER_COLORS[activeLetter] ?? deepColor : deepColor;
  const layout = cloudLayout(box.width, box.height);
  const { horizontal, narrow } = layout;

  // Первая картинка уже в стартовом кэше. Остальные нужны только после выбора
  // буквы. При быстром наборе не запрашиваем картинки промежуточных букв.
  useEffect(() => {
    if (!activeLetter || variants.length < 2) return;
    const timer = setTimeout(() => {
      void preloadImageAssets(variants.slice(1).map(v => v.emoji).filter(source => typeof source !== 'string'));
    }, 180);
    return () => clearTimeout(timer);
  }, [activeLetter, variants]);

  useImperativeHandle(ref, () => ({
    cycle(onSwitch, onDone) {
      onSwitch();
      if (reduceMotion) onDone();
      else schedule(onDone, 150);
    },
  }), [reduceMotion, schedule]);

  return (
    <View style={[styles.panel, { borderColor: night ? T.menuNight.rim : T.white }]}
      onLayout={({ nativeEvent: { layout: bounds } }) => {
        setBox(prev => prev.width === bounds.width && prev.height === bounds.height ? prev : bounds);
        onLayout(bounds);
      }}>
      {box.width > 0 && activeLetter && data ? (
        <>
          <button type="button" disabled={!multiple}
            aria-label={multiple ? (en ? 'Another picture' : 'Другая картинка на эту букву') : (en ? 'Picture' : 'Картинка')}
            aria-description={activeLetter + ' — ' + data.word}
            style={{
              width: '100%', height: '100%', display: 'flex', flexDirection: horizontal ? 'row' : 'column',
              justifyContent: 'space-evenly', alignItems: 'center', border: 0, margin: 0, padding: 0,
              fontFamily: 'Nunito, sans-serif', fontWeight: 900, color: night ? T.nightText : T.sky.ink,
              background: 'transparent', cursor: multiple ? 'pointer' : 'default', touchAction: 'pan-y',
            }}
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              swiped.current = false;
              start.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerCancel={() => { start.current = null; }}
            onPointerUp={e => {
              if (!start.current || !e.isPrimary) return;
              const dx = e.clientX - start.current.x;
              const dy = e.clientY - start.current.y;
              start.current = null;
              if (Math.abs(dx) < 32 || Math.abs(dx) <= Math.abs(dy)) return;
              swiped.current = true;
              if (dx > 0) onPrevious?.();
              else onPress();
            }}
            onClick={e => {
              if (!swiped.current || e.detail === 0) onPress();
              swiped.current = false;
            }}
          >
            <CloudPicture key={activeLetter + data.word} diameter={layout.picture} source={data.emoji}
              offset={narrow && pemuchkaFor(data.word) ? Math.min(16, (box.width - layout.picture) / 2 - 5) : 0}
              rim={rim} reduceMotion={reduceMotion} />
            <span style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center',
              alignItems: 'center', width: layout.textWidth, gap: narrow ? 1 : 4 }}>
              <CloudWord letter={activeLetter} word={data.word} layout={layout} accent={accent} reduceMotion={reduceMotion} />
              {multiple && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: narrow ? 3 : 6,
                  background: rim, height: layout.moreHeight, borderRadius: SIZES.radiusRound,
                  paddingInline: narrow ? 7 : 12, fontSize: narrow ? 13 : 15 }}>
                  {variants.map((item, i) => (
                    <span key={item.word} aria-hidden="true" style={{ width: i === variantIdx ? 12 : 5, height: 6,
                      borderRadius: SIZES.radiusRound, backgroundColor: i === variantIdx ? accent : T.textMuted }} />
                  ))}
                  {en ? 'More' : 'Ещё'} →
                </span>
              )}
            </span>
          </button>
          <PemuchkaButton word={data.word} accent={activeColor} cloudCorner={horizontal ? 'right' : 'left'} />
        </>
      ) : (
        <div style={{ fontFamily: 'Nunito, sans-serif', textAlign: 'center', fontWeight: 900,
          fontSize: Math.min(24, Math.max(16, box.width * 0.075)), color: night ? T.nightText : T.sky.ink }}>
          <div aria-hidden="true" style={{ fontSize: '1.9em' }}>
            {Array.from(en ? 'ABC' : 'АБВ', ch => (
              <span key={ch} style={{ color: night ? DEEP_LETTER_COLORS[ch] : CLOUD_LETTER_COLORS[ch] }}>{ch}</span>
            ))}
          </div>
          {en ? 'Pick a letter' : 'Выбери букву'}
        </div>
      )}
    </View>
  );
});

export default CloudCard;

const styles = StyleSheet.create({
  panel: {
    flex: 1, width: '100%', justifyContent: 'center', overflow: 'hidden',
    backgroundColor: T.surface, borderRadius: SIZES.radiusXl, borderWidth: 3, ...SIZES.shadowTile,
  },
  cloud: {
    justifyContent: 'center', alignItems: 'center', backgroundColor: T.white,
    borderRadius: SIZES.radiusRound, ...SIZES.shadowSm,
  },
  picture: { width: '100%', height: '100%' },
});
