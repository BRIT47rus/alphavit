import { petWin } from '../../utils/petRewards';
import React, { useCallback, useEffect, useState } from 'react';
import { PopStar } from '../vocab/VocabWidgets';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { PZ_SHEETS_DATA, type PzItem, type PzSheet } from '../../data/logopediyaPz';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { DEEP_LETTER_COLORS, LETTER_COLORS } from '../../utils/studyColors';
import { playSfx } from '../../utils/sounds';
import { ymGameWin } from '../../utils/metrikaGame';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, sayWord, StatusLine, taskLayout, WinConfetti } from './LogopediyaShared';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];

const sayLetterThenWord = (letter: string, word: string) =>
  playVoiceSequence(
    [
      { kind: 'letter', letter },
      { kind: 'word', word },
    ],
    { gapMs: 200 },
  );

export default function PervyjZvukScreen() {
  const r = useResponsive();
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-pz-lead' }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex]);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const sheet = sheetIndex === null ? null : PZ_SHEETS_DATA[sheetIndex];
  const isPhone = r.isMobilePhone || r.isSmall;
  const compact = r.width < 720;
  const landscapePhone = r.isMobilePhone && r.width > r.height;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  return (
    <ScreenBackground preset="study">
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: r.padding }]}>
          <View style={styles.topZone}>
            {sheet ? (
              <BackButton noBack label="К листам" onPress={() => setSheetIndex(null)} />
            ) : (
              <BackButton label="Назад в меню" />
            )}
          </View>
          <View style={[styles.topZoneCenter, isPhone && { flex: 4 }]}>
            {sheet ? (
              <HeaderProgress toy="logopediya-pervyj-zvuk" done={progress.done} total={progress.total} />
            ) : (
            <ColoredWord wrapWords
              text="Определи первый звук"
              accessibilityRole="header"
              style={[styles.title, { fontSize: r.width < 380 ? 15 : r.s(isPhone ? 19 : 25) }]}
              withShadow
            />
            )}
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <LogopediyaBody r={r} contentStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={[styles.column, { maxWidth: 760 }]}>
            {sheet === null ? (
              <View style={styles.stack}>
                <Text style={styles.lead}>Назови картинку и выбери первую букву слова.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                {PZ_SHEETS_DATA.map((s, i) => (
                  <Pressable
                    key={s.slug}
                    onPress={() => {
                      playSfx('click');
                      setSheetIndex(i);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.title}. ${s.note}`}
                    style={({ pressed }) => [styles.sheetCard, { borderColor: PALETTE[i % PALETTE.length], opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Text style={styles.sheetNum}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sheetTitle}>{s.short}</Text>
                      <Text style={styles.sheetNote}>{s.note}</Text>
                    </View>
                  </Pressable>
                ))}
                </SheetGrid>
              </View>
            ) : (
              <SheetView key={sheet.slug} sheet={sheet} fitMany={!compact && !landscapePhone} onProgress={onProgress} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function SheetView({ sheet, fitMany, onProgress }: { sheet: PzSheet; fitMany: boolean; onProgress: (done: number, total: number) => void }) {
  const reduceMotion = useReduceMotion();
  const total = sheet.items.length;
  const [answers, setAnswers] = useState<(string | null)[]>(() => sheet.items.map(() => null));
  const [wrongCount, setWrongCount] = useState<number[]>(() => sheet.items.map(() => 0));
  const [flash, setFlash] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);
  const [status, setStatus] = useState('Нажми на картинку — послушай слово, потом выбери первую букву.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const solvedCount = answers.filter(Boolean).length;
  const done = solvedCount === total;
  const current = answers.findIndex((a) => !a);
  useEffect(() => {
    onProgress(solvedCount, total);
  }, [solvedCount, total, onProgress]);
  useEffect(() => {
    if (done) {
      ymGameWin();
      petWin('logopediya-pervyj-zvuk');
    }
  }, [done]);

  const pick = (index: number, item: PzItem, letter: string) => {
    if (answers[index]) return;
    sayLetterThenWord(letter, item.word.toLowerCase());
    if (letter === item.letter) {
      const next = answers.map((v, i) => (i === index ? letter : v));
      setAnswers(next);
      setBurst((b) => b + 1);
      setHint(null);
      playSfx('correct');
      if (next.every(Boolean)) {
        setTone('win');
        setStatus('🎉 Все первые звуки найдены! Ты молодец!');
        playVoiceSequence([{ kind: 'action', key: 'molodec', fallback: 'Молодец!' }], { gapMs: 0 });
      } else {
        setTone('ok');
        setStatus(`Верно! Слово «${item.word.toLowerCase()}» начинается на ${item.letter}.`);
      }
      return;
    }
    const wrong = wrongCount.map((v, i) => (i === index ? v + 1 : v));
    setWrongCount(wrong);
    setFlash(index);
    window.setTimeout(() => setFlash(null), 480);
    playSfx('wrong');
    setTone('try');
    if (wrong[index] >= 2) setHint(index);
    setStatus(`Подумай ещё: послушай слово «${item.word.toLowerCase()}» и выбери первую букву.`);
  };

  const showHint = () => {
    const index = answers.findIndex((a) => !a);
    if (index < 0) return;
    const item = sheet.items[index];
    setHint(index);
    setStatus(`Подсказка: слово «${item.word.toLowerCase()}» начинается на ${item.letter}.`);
    playVoiceSequence(
      [
        { kind: 'word', word: item.word.toLowerCase() },
        { kind: 'action', key: 'logopediya-pz-nachinaetsya-na' },
        { kind: 'letter', letter: item.letter },
      ],
      { gapMs: 120 },
    );
  };

  const reset = () => {
    setAnswers(sheet.items.map(() => null));
    setWrongCount(sheet.items.map(() => 0));
    setFlash(null);
    setHint(null);
    setTone('');
    setStatus('Нажми на картинку — послушай слово, потом выбери первую букву.');
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={done} />

      <View style={fitMany ? taskLayout.grid : taskLayout.single}>
      {sheet.items.map((item, i) => {
        const answer = answers[i];
        const solved = !!answer;
        if (!fitMany && (solved || i !== current)) return null;
        const color = PALETTE[i % PALETTE.length];
        const shaking = flash === i;
        return (
          <View
            key={i}
            style={[
              styles.card,
              fitMany && taskLayout.half,
              {
                borderColor: solved ? APP_THEME.accentGreen : color,
                backgroundColor: shaking ? APP_THEME.surfaceMuted : APP_THEME.surface,
              },
            ]}
          >
            <View style={styles.cardTop}>
              <Pressable
                onPress={() => sayWord(item.word.toLowerCase())}
                accessibilityRole="button"
                accessibilityLabel={`Послушать слово ${item.word}`}
                style={({ pressed }) => [styles.pic, { opacity: pressed ? 0.8 : 1 }]}
              >
                {item.img !== undefined ? (
                  <Image source={item.img} style={styles.picImg} contentFit="contain" transition={150} accessibilityIgnoresInvertColors />
                ) : (
                  <Text style={styles.picEmoji}>🖼️</Text>
                )}
                <Text style={styles.picWord}>{item.word.toUpperCase()}</Text>
              </Pressable>
              <View style={styles.answerBox}>
                <Text style={[styles.answerText, { color: solved ? DEEP_LETTER_COLORS[item.letter] ?? APP_THEME.textPrimary : APP_THEME.textMuted }]}>
                  {answer ?? '?'}
                </Text>
              </View>
              {solved ? <PopStar index={0} filled /> : null}
            </View>
            {!solved ? (
              <View style={styles.options}>
                {item.options.map((l) => {
                  const isHint = hint === i && l === item.letter;
                  return (
                    <Pressable
                      key={l}
                      onPress={() => pick(i, item, l)}
                      accessibilityRole="button"
                      accessibilityLabel={`Буква ${l} для слова ${item.word}`}
                      style={({ pressed }) => [
                        styles.option,
                        {
                          backgroundColor: LETTER_COLORS[l] ?? APP_THEME.surface,
                          borderColor: isHint ? APP_THEME.accentBlueDark : APP_THEME.surface,
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.optionText, { color: APP_THEME.textOnAccent }]}>{l}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
      </View>

      <StatusLine text={status} tone={tone} />

      {done ? (
        <View style={styles.winCard}>
          <Text style={styles.winText}>🏆 Все первые звуки найдены!</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <FlowButton title="💡 Подсказка" variant="outline" outlineColor={APP_THEME.accentBlueDark} onPress={showHint} reduceMotion={reduceMotion} disabled={done} />
        <FlowButton title="↺ Заново" variant="outline" outlineColor={APP_THEME.accentViolet} onPress={reset} reduceMotion={reduceMotion} />
      </View>
      <Text style={styles.note}>{sheet.note}</Text>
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
  sheetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 14,
    minHeight: 80,
    ...SIZES.shadowMd,
  },
  sheetNum: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary, width: 36, textAlign: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  sheetNote: { fontSize: 13, color: APP_THEME.textSecondary, marginTop: 2 },
  progressTrack: { width: '100%', height: 10, borderRadius: 5, backgroundColor: APP_THEME.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: APP_THEME.accentGreen },
  progressText: { fontSize: 14, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 12,
    gap: 10,
    ...SIZES.shadowSm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pic: { width: 96, alignItems: 'center' },
  picImg: { width: 76, height: 76 },
  picEmoji: { fontSize: 48 },
  picWord: { fontSize: 12, fontWeight: '800', color: APP_THEME.textPrimary, marginTop: 2 },
  answerBox: {
    width: 56,
    height: 56,
    borderRadius: SIZES.radiusMd,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerText: { fontSize: 28, fontWeight: '900' },
  star: { fontSize: 26, color: APP_THEME.star },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  option: { width: 58, height: 52, borderRadius: 14, borderWidth: 3, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  optionText: { fontSize: 24, fontWeight: '900' },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
