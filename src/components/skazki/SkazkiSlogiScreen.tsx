import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { SKAZKI_SLOGI, type SkazkaPart, type SkazkaTale } from '../../data/skazkiSlogi';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { ymGameWin } from '../../utils/metrikaGame';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, StatusLine, WinConfetti } from '../logopediya/LogopediyaShared';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];
const VOWELS = 'аеёиоуыэюя';
const BEAM_R = 110;

export default function SkazkiSlogiScreen() {
  const r = useResponsive();
  const [index, setIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const tale = index === null ? null : SKAZKI_SLOGI[index];
  const compact = r.width < 720;
  const landscapePhone = r.isMobilePhone && r.width > r.height;
  const isPhone = r.isMobilePhone || r.isSmall;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);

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
          <View style={styles.topZoneCenter}>
            {tale ? (
              <HeaderProgress done={progress.done} total={progress.total} />
            ) : (
              <ColoredWord text="Сказки по слогам" accessibilityRole="header" style={[styles.title, { fontSize: r.s(isPhone ? 19 : 25) }]} withShadow />
            )}
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <LogopediyaBody r={r} contentStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={[styles.column, { maxWidth: 760 }]}>
            {tale === null ? (
              <View style={styles.stack}>
                <Text style={styles.lead}>Знакомые сказки: слова разбиты на слоги, гласные выделены цветом. Читай сам или слушай по строчкам.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                  {SKAZKI_SLOGI.map((t, i) => (
                    <Pressable
                      key={t.slug}
                      onPress={() => {
                        playSfx('click');
                        setIndex(i);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.title}. ${t.description}`}
                      style={({ pressed }) => [styles.taleCard, { borderColor: PALETTE[i % PALETTE.length], opacity: pressed ? 0.85 : 1 }]}
                    >
                      <Image source={t.img} style={styles.cover} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
                      <Text style={styles.taleTitle}>{t.title}</Text>
                      <Text style={styles.taleNote} numberOfLines={2}>{t.description}</Text>
                    </Pressable>
                  ))}
                </SheetGrid>
              </View>
            ) : (
              <TaleView key={tale.slug} tale={tale} onProgress={onProgress} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

/** Слог: гласные окрашены (как на витрине), согласные - обычным цветом текста. */
function SyllableWord({ part, vowel, text }: { part: SkazkaPart; vowel: string; text: string }) {
  const syl = part.syl ?? [];
  const plain = part.t.replace(/-/g, '');
  if (syl.length <= 1 || plain.length !== syl.join('').length) {
    return <Text style={{ color: text }}>{part.t}</Text>;
  }
  let offset = 0;
  return (
    <Text>
      {syl.map((s, i) => {
        const piece = plain.slice(offset, offset + s.length);
        offset += s.length;
        return (
          <Text key={i}>
            {[...piece].map((ch, k) => (
              <Text key={k} style={{ color: VOWELS.includes(ch.toLowerCase()) ? vowel : text, fontWeight: VOWELS.includes(ch.toLowerCase()) ? '700' : '400' }}>{ch}</Text>
            ))}
            {i < syl.length - 1 ? <Text style={{ color: APP_THEME.textMuted }}>-</Text> : null}
          </Text>
        );
      })}
    </Text>
  );
}

function plainOf(sentence: SkazkaPart[]): string {
  return sentence.map((p) => p.t).join('').trim();
}

/** Ключ записи строки на витрине: skazka-<slug>-NN, NN - номер предложения в сказке (с 1). */
const lineKey = (slug: string, n: number) => `skazka-${slug}-${String(n).padStart(2, '0')}`;

function TaleView({ tale, onProgress }: { tale: SkazkaTale; onProgress: (done: number, total: number) => void }) {
  const reduceMotion = useReduceMotion();
  const sentences = tale.paragraphs.flatMap((p, pi) => p.map((s, si) => ({ key: `${pi}-${si}`, parts: s })));
  const total = sentences.length;
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const [flash, setFlash] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [beam, setBeam] = useState<{ x: number; y: number } | null>(null);
  const [burst, setBurst] = useState(0);
  const [status, setStatus] = useState('Нажми на строчку — её прочитают по слогам. Включи фонарик: станет ночью, светит луч.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const cardRef = useRef<View>(null);
  const cardOrigin = useRef({ x: 0, y: 0 });
  const done = read.size === total;
  const vowel = flash ? APP_THEME.nightVowel : APP_THEME.siteVowel;
  const text = flash ? APP_THEME.nightText : APP_THEME.textPrimary;

  useEffect(() => {
    onProgress(read.size, total);
  }, [read.size, total, onProgress]);
  useEffect(() => {
    if (done) ymGameWin();
  }, [done]);

  const speak = (i: number, parts: SkazkaPart[]) => {
    playVoiceSequence([{ kind: 'action', key: lineKey(tale.slug, i + 1), fallback: plainOf(parts) }], { gapMs: 0 });
  };

  const tap = (i: number, key: string, parts: SkazkaPart[]) => {
    setActive(key);
    setRead((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      setBurst((b) => b + 1);
      return next;
    });
    speak(i, parts);
    setTone('ok');
    setStatus(`Прочитано ${Math.min(total, read.size + (read.has(key) ? 0 : 1))} из ${total}.${done ? '' : ' Читай дальше!'}`);
  };

  const readAll = () => {
    playVoiceSequence(
      sentences.map((s, i) => ({ kind: 'action' as const, key: lineKey(tale.slug, i + 1), fallback: plainOf(s.parts) })),
      { gapMs: 250 },
    );
    setStatus('Читаю всю сказку вслух.');
    setTone('');
  };

  const reset = () => {
    setRead(new Set());
    setActive(null);
    setTone('');
    setStatus('Нажми на строчку — её прочитают по слогам.');
  };

  const toggleFlash = () => {
    setFlash((f) => {
      if (f) setBeam(null);
      return !f;
    });
    setStatus(flash ? 'Фонарик выключен.' : 'Фонарик включён: ночь и луч. Води пальцем по тексту.');
    setTone('');
  };

  /* Луч: позиция пальца относительно карточки; строка под лучом подсвечивается. */
  const moveBeam = (pageX: number, pageY: number) => {
    setBeam({ x: pageX - cardOrigin.current.x, y: pageY - cardOrigin.current.y });
  };
  const measureCard = () => {
    cardRef.current?.measureInWindow((x, y) => {
      cardOrigin.current = { x, y };
    });
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={done} />

      <View style={styles.actions}>
        <FlowButton title={flash ? '🌙 Ночь: вкл' : '🔦 Фонарик'} variant={flash ? 'primary' : 'outline'} outlineColor={APP_THEME.accentBlueDark} onPress={toggleFlash} reduceMotion={reduceMotion} />
        <FlowButton title="▶ Прочесть всё" variant="outline" outlineColor={APP_THEME.accentViolet} onPress={readAll} reduceMotion={reduceMotion} />
        <FlowButton title="↺ Заново" variant="outline" outlineColor={APP_THEME.accentGreen} onPress={reset} reduceMotion={reduceMotion} />
      </View>

      <View
        ref={cardRef}
        onLayout={measureCard}
        onStartShouldSetResponder={() => flash}
        onMoveShouldSetResponder={() => flash}
        onResponderGrant={(e) => moveBeam(e.nativeEvent.pageX, e.nativeEvent.pageY)}
        onResponderMove={(e) => moveBeam(e.nativeEvent.pageX, e.nativeEvent.pageY)}
        onResponderRelease={() => setBeam(null)}
        style={[styles.card, flash && styles.cardNight]}
      >
        {flash && beam ? (
          <View pointerEvents="none" style={[styles.beam, { left: beam.x - BEAM_R, top: beam.y - BEAM_R }]} />
        ) : null}
        {tale.paragraphs.map((paragraph, pi) => (
          <View key={pi} style={styles.paragraph}>
            {paragraph.map((parts, si) => {
              const key = `${pi}-${si}`;
              const n = sentences.findIndex((s) => s.key === key);
              const isRead = read.has(key);
              const isActive = active === key;
              const dim = flash && beam !== null && !isActive;
              return (
                <View
                  key={key}
                  style={[
                    styles.sentence,
                    isRead && (flash ? styles.sentenceReadNight : styles.sentenceRead),
                    isActive && styles.sentenceActive,
                    { opacity: dim ? 0.35 : 1 },
                  ]}
                >
                  <Pressable
                    onPress={() => tap(n, key, parts)}
                    onLongPress={() => speak(n, parts)}
                    delayLongPress={350}
                    accessibilityRole="button"
                    accessibilityLabel={`Строчка: ${plainOf(parts)}`}
                    style={styles.sentenceText}
                  >
                    <Text style={[styles.sentenceFont, { color: text }]}>
                      {parts.map((p, k) => (p.syl ? <SyllableWord key={k} part={p} vowel={vowel} text={text} /> : <Text key={k} style={{ color: text }}>{p.t}</Text>))}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setActive(key);
                      speak(n, parts);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Послушать строчку"
                    style={({ pressed }) => [styles.play, { opacity: pressed ? 0.7 : 1 }]}
                  >
                    <Text style={styles.playText}>▶</Text>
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
  title: { fontWeight: 'bold', color: APP_THEME.surface, textAlign: 'center' },
  content: { paddingTop: SIZES.paddingSm, paddingBottom: SIZES.paddingXl, alignItems: 'center' },
  column: { width: '100%', alignItems: 'center' },
  stack: { width: '100%', gap: 12 },
  lead: { fontSize: 15, lineHeight: 21, color: APP_THEME.textSecondary, textAlign: 'center' },
  taleCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 10,
    gap: 6,
    width: '100%',
    ...SIZES.shadowMd,
  },
  cover: { width: '100%', height: 120, borderRadius: SIZES.radiusMd },
  taleTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  taleNote: { fontSize: 13, color: APP_THEME.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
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
  /* Луч: круг без заливки, вокруг - тёмная тень на всю карточку (как .flash-dim на витрине) */
  beam: {
    position: 'absolute',
    width: BEAM_R * 2,
    height: BEAM_R * 2,
    borderRadius: BEAM_R,
    backgroundColor: 'transparent',
    boxShadow: `0 0 0 9999px ${APP_THEME.nightBg}d6`,
    zIndex: 4,
  } as object,
  paragraph: { gap: 6 },
  sentence: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, paddingHorizontal: 6, borderRadius: SIZES.radiusSm },
  sentenceRead: { backgroundColor: APP_THEME.successBg },
  sentenceReadNight: { backgroundColor: APP_THEME.nightBgMid },
  sentenceActive: { borderWidth: 2, borderColor: APP_THEME.accentBlueDark },
  sentenceText: { flex: 1 },
  sentenceFont: { fontSize: 19, lineHeight: 28 },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: APP_THEME.surfaceMuted },
  playText: { fontSize: 14, color: APP_THEME.accentBlueDark, fontWeight: '900' },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
