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
import { TM_SHEETS_DATA, type TmItem, type TmSheet } from '../../data/logopediyaTm';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { ymGameWin } from '../../utils/metrikaGame';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, saySyllable, sayWord, StatusLine, taskLayout, WinConfetti } from './LogopediyaShared';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];
const ANSWER_NAME = { T: 'твёрдый', M: 'мягкий' } as const;
const ANSWER_LETTER = { T: 'Т', M: 'М' } as const;

const sayPrompt = (item: TmItem) => (item.kind === 'syllable' ? saySyllable(item.prompt.toLowerCase()) : sayWord(item.prompt.toLowerCase()));
const promptLabel = (item: TmItem) => (item.kind === 'syllable' ? `в слоге «${item.prompt.toLowerCase()}»` : `в слове «${item.prompt.toLowerCase()}»`);

export default function TverdyeMyagkieScreen() {
  const r = useResponsive();
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-tm-lead' }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex]);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const sheet = sheetIndex === null ? null : TM_SHEETS_DATA[sheetIndex];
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
              <HeaderProgress toy="logopediya-tverdye-myagkie" done={progress.done} total={progress.total} />
            ) : (
            <ColoredWord wrapWords
              text="Твёрдый или мягкий?"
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
                <Text style={styles.lead}>Послушай первый согласный звук и выбери: твёрдый (Т) или мягкий (М).</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                {TM_SHEETS_DATA.map((s, i) => (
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

function SheetView({ sheet, fitMany, onProgress }: { sheet: TmSheet; fitMany: boolean; onProgress: (done: number, total: number) => void }) {
  const reduceMotion = useReduceMotion();
  const total = sheet.items.length;
  const [answers, setAnswers] = useState<(('T' | 'M') | null)[]>(() => sheet.items.map(() => null));
  const [wrongCount, setWrongCount] = useState<number[]>(() => sheet.items.map(() => 0));
  const [flash, setFlash] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [status, setStatus] = useState('Нажми на картинку или слог — послушай, потом выбери Т или М.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const solvedCount = answers.filter(Boolean).length;
  const done = solvedCount === total;
  const current = answers.findIndex((a) => !a);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    onProgress(solvedCount, total);
  }, [solvedCount, total, onProgress]);
  useEffect(() => {
    if (done) {
      ymGameWin();
      petWin('logopediya-tverdye-myagkie');
    }
  }, [done]);

  const pick = (index: number, item: TmItem, choice: 'T' | 'M') => {
    if (answers[index]) return;
    sayPrompt(item);
    if (choice === item.answer) {
      const next = answers.map((v, i) => (i === index ? choice : v));
      setAnswers(next);
      setBurst((b) => b + 1);
      setHint(null);
      playSfx('correct');
      if (next.every(Boolean)) {
        setTone('win');
        setStatus('🎉 Все звуки определены! Ты молодец!');
        playVoiceSequence([{ kind: 'action', key: 'molodec', fallback: 'Молодец!' }], { gapMs: 0 });
      } else {
        setTone('ok');
        setStatus(`Верно! ${promptLabel(item)} первый согласный ${ANSWER_NAME[item.answer]}.`);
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
    setStatus(`Подумай ещё: послушай ${item.kind === 'syllable' ? 'слог' : 'слово'} «${item.prompt.toLowerCase()}» и попробуй снова.`);
  };

  const showHint = () => {
    const index = answers.findIndex((a) => !a);
    if (index < 0) return;
    const item = sheet.items[index];
    setHint(index);
    setStatus(`Подсказка: ${promptLabel(item)} первый согласный ${ANSWER_NAME[item.answer]}. Выбери ${ANSWER_LETTER[item.answer]}.`);
    const hintKey = item.answer === 'T' ? 'logopediya-tm-tverdyj' : 'logopediya-tm-myagkij';
    playVoiceSequence([{ kind: 'action', key: hintKey, fallback: ANSWER_NAME[item.answer] }], { gapMs: 0 });
  };

  const reset = () => {
    setAnswers(sheet.items.map(() => null));
    setWrongCount(sheet.items.map(() => 0));
    setFlash(null);
    setHint(null);
    setTone('');
    setStatus('Нажми на картинку или слог — послушай, потом выбери Т или М.');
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
        const pic = item.kind === 'word' ? 76 : 0;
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
                onPress={() => sayPrompt(item)}
                accessibilityRole="button"
                accessibilityLabel={`Послушать ${item.kind === 'syllable' ? 'слог' : 'слово'} ${item.prompt}`}
                style={({ pressed }) => [styles.pic, { opacity: pressed ? 0.8 : 1 }]}
              >
                {item.kind === 'syllable' ? (
                  <Text style={styles.syllable}>{item.prompt}</Text>
                ) : item.img !== undefined ? (
                  <Image source={item.img} style={{ width: pic, height: pic }} contentFit="contain" transition={150} accessibilityIgnoresInvertColors />
                ) : (
                  <Text style={styles.picEmoji}>🖼️</Text>
                )}
                {item.kind === 'word' ? <Text style={styles.picWord}>{item.prompt.toUpperCase()}</Text> : null}
              </Pressable>
              <View style={styles.answerBox}>
                <Text style={styles.answerText}>{answer ? ANSWER_LETTER[answer] : '?'}</Text>
              </View>
              {solved ? <PopStar index={0} filled /> : null}
            </View>
            {!solved ? (
              <View style={styles.choices}>
                {(['T', 'M'] as const).map((c) => {
                  const isHint = hint === i && c === item.answer;
                  const base = c === 'T' ? APP_THEME.accentBlue : APP_THEME.accentOrange;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => pick(i, item, c)}
                      accessibilityRole="button"
                      accessibilityLabel={`${ANSWER_LETTER[c]} — ${ANSWER_NAME[c]}`}
                      style={({ pressed }) => [
                        styles.choice,
                        {
                          backgroundColor: base,
                          borderColor: isHint ? APP_THEME.accentBlueDark : base,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Text style={styles.choiceText}>{ANSWER_LETTER[c]} — {ANSWER_NAME[c]}</Text>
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
          <Text style={styles.winText}>🏆 Все звуки определены!</Text>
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
  pic: { width: 104, alignItems: 'center', minHeight: 84, justifyContent: 'center' },
  picEmoji: { fontSize: 48 },
  picWord: { fontSize: 12, fontWeight: '800', color: APP_THEME.textPrimary, marginTop: 2 },
  syllable: { fontSize: 40, fontWeight: '900', color: APP_THEME.textPrimary },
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
  answerText: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary },
  star: { fontSize: 26, color: APP_THEME.star },
  choices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  choice: { minWidth: 140, minHeight: 52, paddingHorizontal: 14, borderRadius: 14, borderWidth: 3, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  choiceText: { fontSize: 17, fontWeight: '900', color: APP_THEME.textOnAccent },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
