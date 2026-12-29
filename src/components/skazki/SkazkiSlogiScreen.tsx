import { petWin } from '../../utils/petRewards';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, SafeAreaView, StyleSheet, Text, View, type ScrollView, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Asset } from 'expo-asset';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import ReadingLight from './ReadingLight';
import { SKAZKI_SLOGI, type SkazkaPart, type SkazkaTale } from '../../data/skazkiSlogi';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { cancelVoiceSequence, playVoiceSequence } from '../../utils/voiceSequence';
import { getActionAudio } from '../../utils/actionAudio';
import { ymGameWin } from '../../utils/metrikaGame';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, StatusLine, WinConfetti } from '../logopediya/LogopediyaShared';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];
const VOWELS = 'аеёиоуыэюя';
/** Радиус луча фонарика: как --flash-r на сайте (clamp(72px, 13vw, 116px)). */
const beamRadiusFor = (width: number) => Math.max(72, Math.min(116, Math.round(width * 0.13)));
const WEB = Platform.OS === 'web';
const sylIdOf = (wordKey: string, i: number) => `skz-${wordKey}-${i}`;
const sentenceKeyOfSylId = (id: string | null): string | null => {
  if (!id) return null;
  const m = /^skz-(\d+)-(\d+)-(\d+)-(\d+)$/.exec(id);
  return m ? `${m[1]}-${m[2]}` : null;
};
type KaraokeSyllable = { id: string; weight: number };
/** Слоги строки в порядке чтения и их вес (число букв) - как startSyls в karaoke.js. */
function karaokeSyllablesFor(key: string, parts: SkazkaPart[]): KaraokeSyllable[] {
  const out: KaraokeSyllable[] = [];
  const weightOf = (s: string) => Math.max(1, s.replace(/[\s\u0301\-]/g, '').length);
  parts.forEach((part, k) => {
    const wordKey = `${key}-${k}`;
    const syl = part.syl ?? [];
    // Пробелы, знаки и прочие части без слогов не подсвечиваются (как .fsyl на сайте).
    if (!syl.length) return;
    const plain = part.t.replace(/-/g, '');
    if (syl.length <= 1 || plain.length !== syl.join('').length) {
      out.push({ id: sylIdOf(wordKey, 0), weight: weightOf(part.t) });
      return;
    }
    let offset = 0;
    syl.forEach((s, i) => {
      const piece = plain.slice(offset, offset + s.length);
      offset += s.length;
      out.push({ id: sylIdOf(wordKey, i), weight: weightOf(piece || s) });
    });
  });
  return out;
}

type Bookmark = { read: Set<string>; line: number; total: number };

export default function SkazkiSlogiScreen() {
  const r = useResponsive();
  const scrollRef = useRef<ScrollView>(null);
  // Keep the family's place when switching books in the current library session.
  const [shelf, setShelf] = useState<Record<string, Bookmark>>({});
  const reduced = useReduceMotion();
  const [index, setIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const tale = index === null ? null : SKAZKI_SLOGI[index];
  const compact = r.width < 720;
  const landscapePhone = r.isMobilePhone && r.width > r.height;
  const isPhone = r.isMobilePhone || r.isSmall;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const onProgress = useCallback((slug: string, mark: Bookmark) => {
    setShelf(prev => ({ ...prev, [slug]: mark }));
    setProgress({ done: mark.read.size, total: mark.total });
  }, []);

  return (
    <ScreenBackground preset="study">
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: r.padding }]}>
          <View style={styles.topZone}>
            {tale ? (
              <BackButton noBack label="К сказкам" onPress={() => setIndex(null)} />
            ) : (
              <BackButton label="Назад в меню" />
            )}
          </View>
          <View style={[styles.topZoneCenter, isPhone && { flex: 4 }]}>
            {tale ? (
              <HeaderProgress toy="skazki-po-slogam" verb="Прочитано" done={progress.done} total={progress.total} />
            ) : (
              <ColoredWord wrapWords text="Сказки по слогам" accessibilityRole="header" style={[styles.title, { fontSize: r.width < 380 ? 15 : r.s(isPhone ? 19 : 25) }]} withShadow />
            )}
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <LogopediyaBody scrollKey={tale?.slug} scrollRef={WEB && tale ? scrollRef : undefined} r={r} contentStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={[styles.column, { maxWidth: 760 }]}>
            {tale === null ? (
              <View style={styles.stack}>
                <Text style={styles.lead}>Знакомые сказки: слова разбиты на слоги, гласные выделены цветом. Читай сам или слушай по строчкам.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                  {SKAZKI_SLOGI.map((t, i) => {
                    const mark = shelf[t.slug];
                    const color = PALETTE[i % PALETTE.length];
                    const complete = mark && mark.read.size === mark.total;
                    const label = complete ? '★ Прочитано' : mark?.line ? 'Закладка · ' + (mark.line + 1) : '';
                    return (
                      <Pressable key={t.slug} onPress={() => {
                        playSfx('click');
                        setIndex(i);
                      }} accessibilityRole="button"
                        accessibilityLabel={t.title + '. ' + t.description + (label ? '. ' + label : '')}
                        style={({ pressed }) => [styles.bookSlot, pressed && !reduced && { transform: [{ translateY: -4 }] }]}>
                        {({ pressed }) => <>
                          <View style={[styles.pageEdges, { borderColor: color }]}>
                            <View style={[styles.taleCard, { borderColor: color },
                              pressed && !reduced && { transform: [{ perspective: 700 }, { rotateY: '-9deg' }] }]}>
                              <Image source={t.img} style={styles.cover} contentFit="cover"
                                transition={reduced ? 0 : 150} accessibilityIgnoresInvertColors />
                              <LinearGradient style={[styles.spine, { backgroundColor: color }]}
                                colors={[APP_THEME.overlaySoft, APP_THEME.glassLight, APP_THEME.glassFaint, APP_THEME.overlayLight]}
                                locations={[0, .32, .64, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                                <Text style={styles.spineStar}>✦</Text>
                                <Text style={styles.spineStar}>✦</Text>
                              </LinearGradient>
                              <View style={styles.bookLabel}>
                                <Text style={styles.taleTitle}>{t.title}</Text>
                                <Text style={styles.taleNote} numberOfLines={2}>{t.description}</Text>
                              </View>
                              {!!label && <Text style={styles.bookmark}>{label}</Text>}
                            </View>
                          </View>
                          <Image source={require('../../../assets/images/playsets/shelf.webp')}
                            style={{ width: '100%', height: 24, marginTop: -4 }} contentFit="fill" />
                        </>}
                      </Pressable>
                    );
                  })}
                </SheetGrid>
              </View>
            ) : (
              <TaleView key={tale.slug} tale={tale} saved={shelf[tale.slug]} onProgress={onProgress} scrollRef={scrollRef} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

/** Слог: гласные окрашены (как на витрине), согласные - обычным цветом текста. */
const SyllableWord = React.memo(function SyllableWord({
  part,
  vowel,
  text,
  wordKey,
  litSyl,
  playingSyl,
}: {
  part: SkazkaPart;
  vowel: string;
  text: string;
  wordKey: string;
  litSyl: string | null;
  playingSyl: string | null;
}) {
  const syl = part.syl ?? [];
  if (WEB && !syl.length) return <Text style={{ color: text }}>{part.t}</Text>;
  const plain = part.t.replace(/-/g, '');
  if (syl.length <= 1 || plain.length !== syl.join('').length) {
    const id = sylIdOf(wordKey, 0);
    const lit = litSyl === id;
    const singing = playingSyl === id;
    const mark = lit || singing;
    return (
      <Text
        nativeID={id}
        style={[
          { color: mark ? APP_THEME.flashOnWarm : text },
          lit && styles.flashSylLit,
          singing && styles.karaokeSyl,
        ]}
      >
        {part.t}
      </Text>
    );
  }
  let offset = 0;
  return (
    <Text>
      {syl.map((s, i) => {
        const piece = plain.slice(offset, offset + s.length);
        offset += s.length;
        const id = sylIdOf(wordKey, i);
        const lit = litSyl === id;
        const singing = playingSyl === id;
        const mark = lit || singing;
        return (
          <Text
            key={i}
            nativeID={id}
            style={[lit && styles.flashSylLit, singing && styles.karaokeSyl]}
          >
            {[...piece].map((ch, k) => {
              const isVowel = VOWELS.includes(ch.toLowerCase());
              return (
                <Text
                  key={k}
                  style={{
                    color: mark
                      ? isVowel
                        ? APP_THEME.flashVowel
                        : APP_THEME.flashOnWarm
                      : isVowel
                        ? vowel
                        : text,
                    fontWeight: isVowel ? '700' : '400',
                  }}
                >
                  {ch}
                </Text>
              );
            })}
            {i < syl.length - 1 ? (
              <Text style={{ color: mark ? APP_THEME.flashOnWarm : APP_THEME.textMuted }}>-</Text>
            ) : null}
          </Text>
        );
      })}
    </Text>
  );
});

function plainOf(sentence: SkazkaPart[]): string {
  return sentence.map((p) => p.t).join('').trim();
}

/** Ключ записи строки на витрине: skazka-<slug>-NN, NN - номер предложения в сказке (с 1). */
const lineKey = (slug: string, n: number) => `skazka-${slug}-${String(n).padStart(2, '0')}`;

function TaleView({ tale, saved, onProgress, scrollRef }: {
  scrollRef: React.RefObject<ScrollView | null>;
  tale: SkazkaTale;
  saved?: Bookmark;
  onProgress: (slug: string, mark: Bookmark) => void;
}) {
  const reduceMotion = useReduceMotion();
  const { width, height, isMobilePhone } = useResponsive();
  const narrow = WEB && width < 600;
  const sentences = React.useMemo(() =>
    tale.paragraphs.flatMap((p, pi) => p.map((s, si) => ({ key: `${pi}-${si}`, parts: s }))), [tale]);
  const total = sentences.length;
  const [read, setRead] = useState<Set<string>>(() => new Set(saved?.read));
  const [line, setLine] = useState(saved?.line ?? 0);
  const completed = useRef(!!saved && saved.read.size === saved.total);
  const [flash, setFlash] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [beam, setBeam] = useState<{ x: number; y: number } | null>(null);
  const [litSyl, setLitSyl] = useState<string | null>(null);
  const litSentence = sentenceKeyOfSylId(litSyl);
  const [cardSize, setCardSize] = useState({ w: 0, h: 0 });
  const [burst, setBurst] = useState(0);
  const [status, setStatus] = useState('Нажми на строчку — её прочитают по слогам. Включи фонарик: станет ночью, светит луч.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [playingSyl, setPlayingSyl] = useState<string | null>(null);
  const [autoAll, setAutoAll] = useState(false);
  const cardRef = useRef<View>(null);
  const cardOrigin = useRef({ x: 0, y: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const playTokenRef = useRef(0);
  const autoAllRef = useRef(false);
  const currentSylsRef = useRef<KaraokeSyllable[]>([]);
  const done = read.size === total;
  const vowel = flash ? APP_THEME.nightVowel : APP_THEME.siteVowel;
  const text = flash ? APP_THEME.nightText : APP_THEME.textPrimary;
  const beamR = beamRadiusFor(cardSize.w || 360);

  useEffect(() => {
    onProgress(tale.slug, { read, total, line });
  }, [tale.slug, read, total, line, onProgress]);
  useEffect(() => {
    if (done && !completed.current) {
      completed.current = true;
      ymGameWin();
      petWin('skazki-po-slogam', 'read');
    }
  }, [done]);

  const stopPlayback = useCallback(() => {
    playTokenRef.current += 1;
    cancelVoiceSequence();
    if (
      rafRef.current !== null &&
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.cancelAnimationFrame === 'function'
    ) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = null;
    const a = audioRef.current;
    if (a) {
      try {
        a.onended = null;
        a.onerror = null;
        a.ontimeupdate = null;
        a.pause();
        a.currentTime = 0;
      } catch {
        // аудио уже остановлено
      }
    }
    autoAllRef.current = false;
    setAutoAll(false);
    setPlayingKey(null);
    setPlayingSyl(null);
    currentSylsRef.current = [];
  }, []);

  // Текущий слог по времени записи - как paintSyllable в karaoke.js сайта.
  const paintKaraokeSyllable = useCallback(() => {
    const a = audioRef.current;
    if (!a || !currentSylsRef.current.length) return;
    const dur = a.duration;
    if (!Number.isFinite(dur) || dur <= 0) return;
    const p = Math.min(0.999, Math.max(0, a.currentTime / dur));
    const syls = currentSylsRef.current;
    const totalWeight = syls.reduce((sum, s) => sum + s.weight, 0);
    if (!totalWeight) return;
    const target = p * totalWeight;
    let acc = 0;
    let pick = syls.length - 1;
    for (let i = 0; i < syls.length; i += 1) {
      acc += syls[i].weight;
      if (target < acc) {
        pick = i;
        break;
      }
    }
    const id = syls[pick]?.id ?? null;
    setPlayingSyl((prev) => (prev === id ? prev : id));
  }, []);

  useEffect(() => () => stopPlayback(), [stopPlayback]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onVisibility = () => {
      if (document.hidden) stopPlayback();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [stopPlayback]);

  /** Озвучить строку (или всю сказку подряд). Только записи, без TTS-фолбэка. */
  function playSentenceAt(index: number, auto: boolean, follow = false): void {
    const item = sentences[index];
    if (!item) {
      stopPlayback();
      return;
    }
    setLine(auto ? index : (index + 1) % sentences.length);
    // Одиночное прослушивание выключает режим «Прочесть всё».
    if (!auto) {
      autoAllRef.current = false;
      setAutoAll(false);
    }
    const key = lineKey(tale.slug, index + 1);

    // На вебе - обычный HTMLAudio (как karaoke.js на сайте): даёт currentTime /
    // duration для подсветки слога. На native - существующий движок записей.
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof window.Audio === 'undefined') {
      if (auto) {
        autoAllRef.current = true;
        setAutoAll(true);
      }
      setPlayingKey(item.key);
      setPlayingSyl(null);
      const steps = auto
        ? sentences.slice(index).map((_, i) => ({ kind: 'action' as const, key: lineKey(tale.slug, index + i + 1) }))
        : [{ kind: 'action' as const, key }];
      playVoiceSequence(steps, { gapMs: auto ? 250 : 0 });
      return;
    }

    const actionSource = getActionAudio(key) as unknown as number | string | null;
    let uri = '';
    if (typeof actionSource === 'string') {
      uri = actionSource;
    } else if (actionSource !== null) {
      try {
        uri = Asset.fromModule(actionSource).uri;
      } catch {
        uri = '';
      }
    }
    // Записи нет - молчим (никакого синтеза речи), переходим к следующей.
    if (!uri) {
      if (auto && index + 1 < sentences.length) playSentenceAt(index + 1, true, true);
      else stopPlayback();
      return;
    }

    let a = audioRef.current;
    if (!a) {
      a = new window.Audio();
      a.preload = 'auto';
      audioRef.current = a;
    }
    playTokenRef.current += 1;
    const my = playTokenRef.current;
    if (rafRef.current !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      a.pause();
      a.currentTime = 0;
    } catch {
      // ок
    }
    setPlayingKey(item.key);
    setPlayingSyl(null);
    currentSylsRef.current = karaokeSyllablesFor(item.key, item.parts);

    if (follow && typeof document !== 'undefined') {
      const node = document.getElementById(`skz-sent-${item.key}`);
      const scroller = scrollRef.current as unknown as HTMLElement | null;
      if (node && scroller) {
        // scrollIntoView на телефоне сдвигает и внешний экран вместе с кнопкой «Назад».
        const row = node.getBoundingClientRect();
        const viewport = scroller.getBoundingClientRect();
        const offset = row.top + row.height / 2 - (viewport.top + (viewport.height + 60) / 2);
        scrollRef.current?.scrollTo({ y: Math.max(0, scroller.scrollTop + offset), animated: !reduceMotion });
      }
    }

    let finished = false;
    const goNext = () => {
      if (finished || playTokenRef.current !== my) return;
      finished = true;
      a.ontimeupdate = null;
      if (rafRef.current !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setPlayingSyl(null);
      if (autoAllRef.current && index + 1 < sentences.length) {
        const nextTimer = window.setTimeout(() => {
          if (playTokenRef.current !== my || !autoAllRef.current) return;
          playSentenceAt(index + 1, true, true);
        }, 180);
        void nextTimer;
      } else {
        const wasAuto = autoAllRef.current;
        autoAllRef.current = false;
        setAutoAll(false);
        setPlayingKey(null);
        currentSylsRef.current = [];
        if (wasAuto) {
          setLine(0);
          setStatus('Сказка прочитана вслух.');
        }
      }
    };

    a.onended = goNext;
    a.onerror = goNext;
    // Резервная подсветка на timeupdate (как на сайте): работает, даже если
    // браузер притормаживает requestAnimationFrame.
    a.ontimeupdate = () => {
      if (playTokenRef.current === my && !finished) paintKaraokeSyllable();
    };

    const tick = () => {
      if (playTokenRef.current !== my || finished) return;
      paintKaraokeSyllable();
      // Не проверяем paused: сразу после play() плеер ещё может быть paused
      // до старта загрузки, а кадры нужны на всём протяжении записи.
      if (typeof window.requestAnimationFrame === 'function') {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    a.src = uri;
    try {
      const pr = a.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(() => {
          if (playTokenRef.current === my) goNext();
        });
      }
    } catch {
      goNext();
      return;
    }
    if (typeof window.requestAnimationFrame === 'function') {
      rafRef.current = window.requestAnimationFrame(tick);
    }
  }

  const tap = (i: number, key: string) => {
    setActive(key);
    if (!read.has(key)) {
      setRead(new Set(read).add(key));
      setBurst((b) => b + 1);
    }
    const count = read.size + (read.has(key) ? 0 : 1);
    setTone(count === total ? 'win' : 'ok');
    setStatus(`Прочитано ${count} из ${total}.${count === total ? '' : ' Читай дальше!'}`);
    playSentenceAt(i, false, false);
  };

  const readAll = (from = 0) => {
    if (autoAllRef.current) {
      stopPlayback();
      setStatus('Чтение остановлено.');
      setTone('');
      return;
    }
    autoAllRef.current = true;
    setAutoAll(true);
    setTone('');
    setStatus('Читаю всю сказку вслух.');
    playSentenceAt(from, true, true);
  };

  const reset = () => {
    stopPlayback();
    if (WEB) scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
    completed.current = false;
    setLine(0);
    setRead(new Set());
    setActive(null);
    setTone('');
    setStatus('Нажми на строчку — её прочитают по слогам.');
  };

  const toggleFlash = () => {
    const next = !flash;
    setFlash(next);
    setLitSyl(null);
    if (next && !WEB) {
      const w = cardSize.w || 360;
      const h = cardSize.h || 320;
      setBeam({ x: Math.round(w / 2), y: Math.round(Math.min(h * 0.42, 190)) });
    } else {
      setBeam(null);
    }
    setStatus(next ? 'Фонарик включён: ночь и луч. Води пальцем или курсором по тексту.' : 'Фонарик выключен.');
    setTone('');
  };

  /* Нативный фолбэк. На вебе лучом управляет ReadingLight. */
  const moveBeam = (pageX: number, pageY: number) => {
    setBeam({ x: pageX - cardOrigin.current.x, y: pageY - cardOrigin.current.y });
  };
  const measureCard = () => {
    cardRef.current?.measureInWindow((x, y) => {
      cardOrigin.current = { x, y };
    });
  };
  const handleCardLayout = (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== cardSize.w || height !== cardSize.h) setCardSize({ w: width, h: height });
    measureCard();
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={done} />

      {WEB ? (
        <View style={[styles.actions, styles.webActions]}>
          <FlowButton title={flash ? '🔦 Выкл.' : '🔦 Фонарик'}
            accessibilityLabel={flash ? 'Выключить фонарик' : 'Включить фонарик'}
            variant={flash ? 'primary' : 'outline'} onPress={toggleFlash} reduceMotion={reduceMotion}
            pillStyle={styles.tool} textStyle={styles.toolText} />
          <FlowButton title={autoAll ? '⏹ Стоп' : line > 0 && !done ? '▶ Дальше' : narrow ? '▶ Читать' : '▶ Прочесть всё'}
            accessibilityLabel={autoAll ? 'Остановить чтение' : line > 0 && !done ? 'Читать со строки ' + (line + 1) : 'Прочесть всё'}
            variant={autoAll ? 'primary' : 'outline'} onPress={() => readAll(done ? 0 : line)} reduceMotion={reduceMotion}
            pillStyle={styles.tool} textStyle={styles.toolText} />
          <FlowButton title={narrow ? '↺' : '↺ Заново'} accessibilityLabel="Начать сказку заново"
            variant="outline" onPress={reset} reduceMotion={reduceMotion}
            pillStyle={styles.tool} textStyle={narrow ? styles.resetIcon : styles.toolText} />
          {flash && isMobilePhone && height > width && (
            <Text style={styles.flashHint}>Веди по словам · Листай справа ↕</Text>
          )}
        </View>
      ) : <View style={styles.actions}>
        <FlowButton title={flash ? '🌙 Ночь: вкл' : '🔦 Фонарик'} variant={flash ? 'primary' : 'outline'} outlineColor={APP_THEME.accentBlueDark} onPress={toggleFlash} reduceMotion={reduceMotion} />
        {line > 0 && !done && !autoAll && <FlowButton title={'🔖 Со строки ' + (line + 1)}
          onPress={() => readAll(line)} reduceMotion={reduceMotion} />}
        <FlowButton title={autoAll ? '⏹ Остановить' : '▶ Прочесть всё'} variant="outline" outlineColor={APP_THEME.accentViolet} onPress={() => readAll(0)} reduceMotion={reduceMotion} />
        <FlowButton title="↺ Заново" variant="outline" outlineColor={APP_THEME.accentGreen} onPress={reset} reduceMotion={reduceMotion} />
      </View>}

      <View
        ref={cardRef}
        onLayout={handleCardLayout}
        onStartShouldSetResponder={() => Platform.OS !== 'web' && flash}
        onMoveShouldSetResponder={() => Platform.OS !== 'web' && flash}
        onResponderGrant={(e) => moveBeam(e.nativeEvent.pageX, e.nativeEvent.pageY)}
        onResponderMove={(e) => moveBeam(e.nativeEvent.pageX, e.nativeEvent.pageY)}
        onResponderRelease={() => setBeam(null)}
        style={[styles.card, narrow && { padding: 6 }, flash && styles.cardNight]}
      >
        {WEB && flash && <ReadingLight card={cardRef} scrollRef={scrollRef} onHighlight={setLitSyl} playingSyl={playingSyl} />}
        {flash && beam ? (
          <View pointerEvents="none" style={styles.beamLayer}>
            <Svg
              width={cardSize.w || 360}
              height={cardSize.h || 320}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Defs>
                <RadialGradient
                  id={`skzFlashDim-${tale.slug}`}
                  gradientUnits="userSpaceOnUse"
                  cx={beam.x}
                  cy={beam.y}
                  r={beamR}
                >
                  <Stop offset="0%" stopColor={APP_THEME.flashWarm} stopOpacity={0.16} />
                  <Stop offset="42%" stopColor={APP_THEME.flashWarm} stopOpacity={0.07} />
                  <Stop offset="100%" stopColor={APP_THEME.flashDim} stopOpacity={0.88} />
                </RadialGradient>
                <RadialGradient
                  id={`skzFlashGlow-${tale.slug}`}
                  gradientUnits="userSpaceOnUse"
                  cx={beam.x}
                  cy={beam.y}
                  r={beamR * 1.55}
                >
                  <Stop offset="0%" stopColor={APP_THEME.flashWarm} stopOpacity={0.26} />
                  <Stop offset="45%" stopColor={APP_THEME.flashWarmDeep} stopOpacity={0.11} />
                  <Stop offset="100%" stopColor={APP_THEME.flashWarmDeep} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#skzFlashDim-${tale.slug})`} />
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#skzFlashGlow-${tale.slug})`} />
            </Svg>
          </View>
        ) : null}
        {tale.paragraphs.map((paragraph, pi) => (
          <View key={pi} style={styles.paragraph}>
            {paragraph.map((parts, si) => {
              const key = `${pi}-${si}`;
              const n = sentences.findIndex((s) => s.key === key);
              const isRead = read.has(key);
              const isActive = active === key;
              const isPlaying = playingKey === key;
              return (
                <View
                  key={key}
                  nativeID={`skz-sent-${key}`}
                  style={[
                    styles.sentence,
                    isRead && (flash ? styles.sentenceReadNight : styles.sentenceRead),
                    flash && litSentence === key && styles.sentenceFlashLit,
                    isPlaying && styles.sentenceKaraoke,
                    isActive && styles.sentenceActive,
                  ]}
                >
                  <Pressable
                    onPress={() => tap(n, key)}
                    onLongPress={WEB && flash ? undefined : () => playSentenceAt(n, false, false)}
                    delayLongPress={350}
                    accessibilityRole="button"
                    accessibilityLabel={`Строчка: ${plainOf(parts)}`}
                    style={[styles.sentenceText, WEB && styles.webText, WEB && flash && { touchAction: 'none' }]}
                  >
                    <Text style={[styles.sentenceFont, { color: text }]}>
                      {parts.map((p, k) => (
                        <SyllableWord
                          key={k}
                          part={p}
                          vowel={vowel}
                          text={text}
                          wordKey={`${key}-${k}`}
                          litSyl={litSentence === key ? litSyl : null}
                          playingSyl={isPlaying ? playingSyl : null}
                        />
                      ))}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setActive(key);
                      if (isPlaying) {
                        stopPlayback();
                      } else {
                        playSentenceAt(n, false, false);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={isPlaying ? 'Остановить строчку' : 'Послушать строчку'}
                    style={({ pressed }) => [styles.play, WEB && styles.webPlay, { opacity: pressed ? 0.7 : 1 }]}
                  >
                    <Text style={styles.playText}>{isPlaying ? '⏹' : WEB && isRead ? '✓' : '▶'}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <StatusLine text={status} tone={tone} />
      {done ? (
        <View style={styles.winCard}>
          <Text style={styles.winText}>🏆 Сказка прочитана: {tale.title}!</Text>
        </View>
      ) : null}
      <Text style={styles.note}>{tale.description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar, flexDirection: 'row', alignItems: 'center' },
  topZone: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topZoneCenter: { flex: 2, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  title: { fontWeight: 'bold', color: APP_THEME.white, textAlign: 'center' },
  content: { paddingTop: SIZES.paddingSm, paddingBottom: SIZES.paddingXl, alignItems: 'center' },
  column: { width: '100%', alignItems: 'center' },
  stack: { width: '100%', gap: 12 },
  lead: { fontSize: 15, lineHeight: 21, color: APP_THEME.textSecondary, textAlign: 'center' },
  bookSlot: { width: '100%', alignItems: 'center', paddingTop: 4 },
  pageEdges: { width: '92%', backgroundColor: APP_THEME.machinePaper, paddingBottom: 5, paddingRight: 4,
    borderRadius: SIZES.radiusMd, borderWidth: 2, ...SIZES.shadowLg },
  taleCard: { width: '100%', backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusSm,
    borderWidth: 3, paddingLeft: 21, overflow: 'hidden', ...SIZES.shadowSm },
  cover: { width: '100%', height: 125 },
  spine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 21, justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 13 },
  spineStar: { color: APP_THEME.white, fontSize: 15 },
  bookLabel: { gap: 3, paddingHorizontal: 10, paddingVertical: 8 },
  bookmark: { position: 'absolute', top: 0, right: 12, borderBottomLeftRadius: SIZES.radiusSm,
    borderBottomRightRadius: SIZES.radiusSm, padding: 8, backgroundColor: APP_THEME.accentGold,
    color: APP_THEME.textOnAccent, fontSize: 13, fontWeight: '800' },
  taleTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  taleNote: { fontSize: 13, color: APP_THEME.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  webActions: {
    position: 'sticky', top: 0, zIndex: 6, gap: 6, paddingVertical: 4,
    backgroundColor: APP_THEME.glassSolid, borderRadius: SIZES.radiusLg,
    ...SIZES.shadowSm,
  } as ViewStyle,
  tool: { minHeight: 44, minWidth: 44, paddingHorizontal: 10, paddingVertical: 5 },
  toolText: { fontSize: 15 },
  resetIcon: { fontSize: 22 },
  flashHint: { width: '100%', color: APP_THEME.nightTextSecondary, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  webText: { minHeight: 44, justifyContent: 'center' },
  webPlay: { width: 44, height: 44, borderRadius: SIZES.radiusRound, zIndex: 5 },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    padding: 16,
    gap: 12,
    width: '100%',
    overflow: 'hidden',
    ...SIZES.shadowSm,
  },
  cardNight: { backgroundColor: APP_THEME.nightCard, borderColor: APP_THEME.nightBgMid },
  /* Луч фонарика: SVG-оверлей с радиальным градиентом (как .flash-dim на сайте):
     тёплое пятно и свечение в центре, тёмная ночь по краям карточки. */
  beamLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 4 },
  flashSylLit: {
    backgroundColor: APP_THEME.flashHighlight,
    color: APP_THEME.flashOnWarm,
    borderRadius: 6,
    textShadowColor: APP_THEME.flashWarmDeep,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  paragraph: { gap: 6 },
  sentence: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, paddingHorizontal: 6, borderRadius: SIZES.radiusSm },
  sentenceRead: { backgroundColor: APP_THEME.successBg },
  sentenceReadNight: { backgroundColor: APP_THEME.nightBgMid },
  sentenceFlashLit: { backgroundColor: APP_THEME.flashStripe },
  sentenceKaraoke: { backgroundColor: APP_THEME.karaokeStripe },
  karaokeSyl: {
    backgroundColor: APP_THEME.accentYellow,
    color: APP_THEME.flashOnWarm,
    borderRadius: 6,
    textShadowColor: APP_THEME.flashWarmDeep,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  sentenceActive: { borderWidth: 2, borderColor: APP_THEME.accentBlueDark },
  sentenceText: { flex: 1 },
  sentenceFont: { fontSize: 19, lineHeight: 28 },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: APP_THEME.surfaceMuted },
  playText: { fontSize: 14, color: APP_THEME.accentBlueDark, fontWeight: '900' },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
