import React, { useCallback, useEffect, useState } from 'react';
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
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, StatusLine, WinConfetti, sayText } from '../logopediya/LogopediyaShared';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];
const VOWELS = 'аеёиоуыэюя';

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
                <Text style={styles.lead}>Знакомые сказки: слова разбиты на слоги, гласные выделены цветом. Читай сам или слушай по слогам.</Text>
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
              <TaleView key={tale.slug} tale={tale} onProgress={onProgress} landscapePhone={landscapePhone} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function SyllableWord({ part }: { part: SkazkaPart }) {
  const syl = part.syl ?? [];
  const plain = part.t.replace(/-/g, '');
  if (syl.length <= 1 || plain.length !== syl.join('').length) {
    return <Text>{part.t}</Text>;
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
              <Text key={k} style={VOWELS.includes(ch.toLowerCase()) ? styles.vowel : undefined}>{ch}</Text>
            ))}
            {i < syl.length - 1 ? <Text style={styles.dash}>-</Text> : null}
          </Text>
        );
      })}
    </Text>
  );
}

function plainOf(sentence: SkazkaPart[]): string {
  return sentence.map((p) => p.t).join('').trim();
}

function TaleView({
  tale,
  onProgress,
  landscapePhone,
}: {
  tale: SkazkaTale;
  onProgress: (done: number, total: number) => void;
  landscapePhone: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const sentences = tale.paragraphs.flatMap((p, pi) => p.map((s, si) => ({ key: `${pi}-${si}`, parts: s })));
  const total = sentences.length;
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const [flash, setFlash] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [status, setStatus] = useState('Нажми на предложение — его прочитают по слогам. Включи фонарик, чтобы светило только одно.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const done = read.size === total;

  useEffect(() => {
    onProgress(read.size, total);
  }, [read.size, total, onProgress]);
  useEffect(() => {
    if (done) ymGameWin();
  }, [done]);

  const tap = (key: string, parts: SkazkaPart[]) => {
    setActive(key);
    setRead((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      setBurst((b) => b + 1);
      return next;
    });
    const words = parts.filter((p) => p.syl && p.syl.length > 0);
    if (flash) {
      playVoiceSequence(
        words.flatMap((w) => (w.syl ?? []).map((s) => ({ kind: 'syllable' as const, text: s }))),
        { gapMs: 180 },
      );
    } else {
      sayText(plainOf(parts));
    }
    setTone('ok');
    setStatus(`Прочитано ${read.has(key) ? read.size : read.size + 1} из ${total}. ${done ? '' : 'Читай дальше!'}`);
  };

  const hold = (parts: SkazkaPart[]) => {
    const words = parts.filter((p) => p.syl && p.syl.length > 0);
    playVoiceSequence(
      words.flatMap((w) => (w.syl ?? []).map((s) => ({ kind: 'syllable' as const, text: s }))),
      { gapMs: 180 },
    );
  };

  const readAll = () => {
    playVoiceSequence(
      sentences.map((s) => ({ kind: 'tts' as const, text: plainOf(s.parts) })),
      { gapMs: 250 },
    );
    setStatus('Читаю всю сказку вслух.');
    setTone('');
  };

  const reset = () => {
    setRead(new Set());
    setActive(null);
    setTone('');
    setStatus('Нажми на предложение — его прочитают по слогам.');
  };

  const toggleFlash = () => {
    setFlash((f) => !f);
    setStatus(flash ? 'Фонарик выключен.' : 'Фонарик включён: светит только выбранное предложение.');
    setTone('');
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={done} />

      <View style={[styles.actions, landscapePhone && styles.actionsTop]}>
        <FlowButton title={flash ? '🔦 Фонарик: вкл' : '🔦 Фонарик'} variant={flash ? 'primary' : 'outline'} outlineColor={APP_THEME.accentBlueDark} onPress={toggleFlash} reduceMotion={reduceMotion} />
        <FlowButton title="▶ Прочесть всё" variant="outline" outlineColor={APP_THEME.accentViolet} onPress={readAll} reduceMotion={reduceMotion} />
        <FlowButton title="↺ Заново" variant="outline" outlineColor={APP_THEME.accentGreen} onPress={reset} reduceMotion={reduceMotion} />
      </View>

      <View style={styles.card}>
        {tale.paragraphs.map((paragraph, pi) => (
          <View key={pi} style={styles.paragraph}>
            {paragraph.map((parts, si) => {
              const key = `${pi}-${si}`;
              const isRead = read.has(key);
              const dim = flash && active !== null && active !== key;
              return (
                <Pressable
                  key={key}
                  onPress={() => tap(key, parts)}
                  onLongPress={() => hold(parts)}
                  delayLongPress={350}
                  accessibilityRole="button"
                  accessibilityLabel={`Предложение: ${plainOf(parts)}`}
                  style={({ pressed }) => [
                    styles.sentence,
                    isRead && styles.sentenceRead,
                    active === key && styles.sentenceActive,
                    { opacity: dim ? 0.3 : pressed ? 0.8 : 1 },
                  ]}
                >
                  <Text style={styles.sentenceText}>
                    {parts.map((p, k) => (p.syl ? <SyllableWord key={k} part={p} /> : <Text key={k}>{p.t}</Text>))}
                  </Text>
                </Pressable>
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
  actionsTop: { marginTop: 0 },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    padding: 16,
    gap: 12,
    width: '100%',
    ...SIZES.shadowSm,
  },
  paragraph: { gap: 6 },
  sentence: { paddingVertical: 4, paddingHorizontal: 6, borderRadius: SIZES.radiusSm },
  sentenceRead: { backgroundColor: APP_THEME.successBg },
  sentenceActive: { borderWidth: 2, borderColor: APP_THEME.accentBlueDark },
  sentenceText: { fontSize: 19, lineHeight: 28, color: APP_THEME.textPrimary },
  vowel: { color: APP_THEME.accentBlueDark, fontWeight: '900' },
  dash: { color: APP_THEME.textMuted },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
