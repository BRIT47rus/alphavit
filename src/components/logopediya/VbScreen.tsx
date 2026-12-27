import { petWin } from '../../utils/petRewards';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { VB_SHEETS_DATA, type VbItem, type VbSheet } from '../../data/logopediyaVb';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { DEEP_LETTER_COLORS, LETTER_COLORS } from '../../utils/studyColors';
import { playSfx } from '../../utils/sounds';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, sayWord, taskLayout, WinConfetti, WordPicture, StatusLine } from './LogopediyaShared';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { ymGameWin } from '../../utils/metrikaGame';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];
const TRAY_LETTERS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ'.split('');

const norm = (s: string) => s.trim().toUpperCase();

function acceptedFor(item: VbItem): { add: string; word: string; emoji: string }[] {
  return [{ add: item.add, word: item.answer, emoji: item.resultEmoji }, ...item.alts];
}

export default function VolshebnayaBukvaScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-vb-lead' }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex]);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const sheet = sheetIndex === null ? null : VB_SHEETS_DATA[sheetIndex];
  const compact = r.width < 720;
  const landscapePhone = r.isMobilePhone && r.width > r.height;
  const isPhone = r.isMobilePhone || r.isSmall;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  return (
    <ScreenBackground preset="study">
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: r.padding }]}>
          <View style={styles.topZone}>
            {sheet ? (
              <BackButton noBack label="К выпускам" onPress={() => setSheetIndex(null)} />
            ) : (
              <BackButton label="Назад в меню" />
            )}
          </View>
          <View style={[styles.topZoneCenter, isPhone && { flex: 4 }]}>
            {sheet ? (
              <HeaderProgress toy="logopediya-volshebnaya-bukva" done={progress.done} total={progress.total} />
            ) : (
              <ColoredWord wrapWords
                text="Волшебная буква"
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
                <Text style={styles.lead}>Добавь одну букву в начале слова — и получится новое. Рот + К = КРОТ.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                {VB_SHEETS_DATA.map((s, i) => (
                  <Pressable
                    key={s.slug}
                    onPress={() => {
                      playSfx('click');
                      setSheetIndex(i);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.title}. ${s.note}`}
                    style={({ pressed }) => [
                      styles.sheetCard,
                      { borderColor: PALETTE[i % PALETTE.length], opacity: pressed ? 0.85 : 1, width: '100%' },
                    ]}
                  >
                    <Text style={styles.sheetNum}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sheetTitle}>{s.short}</Text>
                      <Text style={styles.sheetNote}>{s.note}</Text>
                      <Text style={styles.sheetMeta}>{s.items.length} заданий</Text>
                    </View>
                  </Pressable>
                ))}
                </SheetGrid>
              </View>
            ) : (
              <SheetView key={sheet.slug} sheet={sheet} reduceMotion={reduceMotion} compact={compact} fitMany={!compact && !landscapePhone} onProgress={onProgress} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function SheetView({
  sheet,
  reduceMotion,
  compact,
  fitMany,
  onProgress,
}: {
  sheet: VbSheet;
  reduceMotion: boolean;
  compact: boolean;
  fitMany: boolean;
  onProgress: (done: number, total: number) => void;
}) {
  const total = sheet.items.length;
  const [values, setValues] = useState<string[]>(() => sheet.items.map(() => ''));
  const [solved, setSolved] = useState<boolean[]>(() => sheet.items.map(() => false));
  const [wrong, setWrong] = useState<boolean[]>(() => sheet.items.map(() => false));
  const [results, setResults] = useState<(string | null)[]>(() => sheet.items.map(() => null));
  const [active, setActive] = useState(0);
  const [hints, setHints] = useState(false);
  const [status, setStatus] = useState('Выбери строку и впиши букву — или нажми букву снизу.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [burst, setBurst] = useState(0);
  const solvedCount = solved.filter(Boolean).length;
  const done = solvedCount === total;
  const current = solved[active] ? nextOpen(active) : active;
  useEffect(() => {
    onProgress(solvedCount, total);
  }, [solvedCount, total, onProgress]);
  useEffect(() => {
    if (done) {
      ymGameWin();
      petWin('logopediya-volshebnaya-bukva');
    }
  }, [done]);

  function nextOpen(from: number): number {
    for (let k = 1; k <= total; k += 1) {
      const idx = (from + k) % total;
      if (!solved[idx]) return idx;
    }
    return from;
  };

  const check = (index: number, letter: string) => {
    if (solved[index] || !letter) return;
    const item = sheet.items[index];
    const value = norm(letter);
    const match = acceptedFor(item).find((a) => norm(a.add) === value);
    if (match) {
      const nextSolved = solved.map((v, i) => (i === index ? true : v));
      setSolved(nextSolved);
      setBurst((b) => b + 1);
      setResults((prev) => prev.map((v, i) => (i === index ? `${match.add} + ${item.w} = ${match.word} ${match.emoji}` : v)));
      setValues((prev) => prev.map((v, i) => (i === index ? match.add : v)));
      setWrong((prev) => prev.map((v, i) => (i === index ? false : v)));
      playSfx('correct');
      const count = nextSolved.filter(Boolean).length;
      if (count === total) {
        setTone('win');
        setStatus('🎉 Волшебство получилось! Все слова превращены!');
        playVoiceSequence([{ kind: 'action', key: 'molodec', fallback: 'Молодец!' }], { gapMs: 0 });
      } else {
        setTone('ok');
        setStatus(`Верно! Осталось: ${total - count}. Следующее слово уже ждёт.`);
        setActive(nextOpen(index));
      }
      return;
    }
    setWrong((prev) => prev.map((v, i) => (i === index ? true : v)));
    setValues((prev) => prev.map((v, i) => (i === index ? letter : v)));
    playSfx('wrong');
    setTone('try');
    setStatus('Пока не подходит. Попробуй другую букву или нажми «Подсказка».');
  };

  const pickTray = (letter: string) => {
    if (done) return;
    const index = solved[active] ? nextOpen(active) : active;
    setActive(index);
    setValues((prev) => prev.map((v, i) => (i === index ? letter : v)));
    check(index, letter);
  };

  const reveal = () => {
    setSolved(sheet.items.map(() => true));
    setValues(sheet.items.map((it) => it.add));
    setResults(sheet.items.map((it) => `${it.add} + ${it.w} = ${it.answer} ${it.resultEmoji}`));
    setWrong(sheet.items.map(() => false));
    setTone('');
    setStatus('Ответы показаны. Проговорите, какая буква добавилась и что значит новое слово.');
  };

  const reset = () => {
    setValues(sheet.items.map(() => ''));
    setSolved(sheet.items.map(() => false));
    setWrong(sheet.items.map(() => false));
    setResults(sheet.items.map(() => null));
    setActive(0);
    setHints(false);
    setTone('');
    setStatus('Выбери строку и впиши букву — или нажми букву снизу.');
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={done} />

      <View style={fitMany ? taskLayout.grid : taskLayout.single}>
      {sheet.items.map((item, i) => {
        const isSolved = solved[i];
        if (!fitMany && (isSolved || i !== current)) return null;
        const color = PALETTE[i % PALETTE.length];
        const deep = DEEP_LETTER_COLORS[item.add] ?? APP_THEME.textPrimary;
        return (
          <Pressable
            key={i}
            onPress={() => !isSolved && setActive(i)}
            accessibilityRole="button"
            accessibilityLabel={`Задание ${i + 1}: ${item.w}`}
            style={[
              styles.row,
              fitMany && taskLayout.half,
              { borderColor: isSolved ? APP_THEME.accentGreen : i === active ? APP_THEME.accentBlueDark : color },
            ]}
          >
            <View style={styles.rowTop}>
              <Text style={styles.rowNum}>{i + 1}</Text>
              <WordPicture word={item.w} size={compact ? 60 : 80} onPress={() => sayWord(item.w)} art={{ emoji: item.emoji, img: item.img }} />
              <View style={styles.rowWordBox}>
                <Text style={styles.rowWordLabel}>Основа</Text>
                <Text style={styles.rowWord}>{item.w.toUpperCase()}</Text>
              </View>
              <TextInput
                value={values[i]}
                editable={false}
                maxLength={1}
                accessibilityLabel={`Буква для слова ${item.w}`}
                style={[
                  styles.letterBox,
                  {
                    borderColor: wrong[i] ? APP_THEME.danger : isSolved ? APP_THEME.accentGreen : APP_THEME.borderWarm,
                    backgroundColor: isSolved ? LETTER_COLORS[item.add] ?? APP_THEME.successBg : APP_THEME.surfaceLight,
                    color: isSolved ? APP_THEME.textOnAccent : deep,
                  },
                ]}
              />
            </View>
            {hints && !isSolved ? <Text style={styles.hint}>Подсказка: {item.resultEmoji}</Text> : null}
            {results[i] ? <Text style={styles.result}>{results[i]}</Text> : null}
          </Pressable>
        );
      })}
      </View>

      <View style={styles.trayBox}>
        <Text style={styles.trayLabel}>Буквы</Text>
        <View style={styles.tray}>
          {TRAY_LETTERS.map((l) => (
            <Pressable
              key={l}
              onPress={() => {
                playSfx('click');
                pickTray(l);
              }}
              disabled={done}
              accessibilityRole="button"
              accessibilityLabel={`Буква ${l}`}
              style={({ pressed }) => [styles.trayBtn, { opacity: done ? 0.4 : pressed ? 0.7 : 1, backgroundColor: LETTER_COLORS[l] ?? APP_THEME.surface }]}
            >
              <Text style={[styles.trayText, { color: APP_THEME.textOnAccent }]}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <StatusLine text={status} tone={tone} />

      {done ? (
        <View style={styles.winCard}>
          <Text style={styles.winText}>🏆 Все слова превращены!</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <FlowButton
          title={hints ? 'Скрыть подсказку' : '💡 Подсказка'}
          variant="outline"
          outlineColor={APP_THEME.accentBlueDark}
          onPress={() => setHints((h) => !h)}
          reduceMotion={reduceMotion}
        />
        <FlowButton
          title={solvedCount ? '👀 Показать ответы' : '👀 Показать ответы'}
          variant="outline"
          outlineColor={APP_THEME.accentViolet}
          onPress={reveal}
          reduceMotion={reduceMotion}
        />
        <FlowButton title="↺ Заново" onPress={reset} reduceMotion={reduceMotion} />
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
    minHeight: 84,
    ...SIZES.shadowMd,
  },
  sheetNum: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary, width: 36, textAlign: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  sheetNote: { fontSize: 13, color: APP_THEME.textSecondary, marginTop: 2 },
  sheetMeta: { fontSize: 12, color: APP_THEME.textMuted, marginTop: 4, fontWeight: '600' },
  progressTrack: { width: '100%', height: 10, borderRadius: 5, backgroundColor: APP_THEME.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: APP_THEME.accentGreen },
  progressText: { fontSize: 14, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  row: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 12,
    gap: 8,
    ...SIZES.shadowSm,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowNum: { fontSize: 20, fontWeight: '900', color: APP_THEME.textSecondary, width: 24, textAlign: 'center' },
  rowWordBox: { flex: 1 },
  rowWordLabel: { fontSize: 12, color: APP_THEME.textMuted, fontWeight: '700' },
  rowWord: { fontSize: 22, fontWeight: '900', color: APP_THEME.textPrimary, letterSpacing: 2 },
  letterBox: {
    width: 56,
    height: 56,
    borderWidth: 3,
    borderRadius: SIZES.radiusMd,
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '900',
  },
  hint: { fontSize: 14, color: APP_THEME.accentBlueDark, fontWeight: '700', textAlign: 'center' },
  result: { fontSize: 16, color: APP_THEME.greenTextDark, fontWeight: '800', textAlign: 'center' },
  trayBox: { backgroundColor: APP_THEME.surfaceLight, borderRadius: SIZES.radiusLg, padding: 10, gap: 8 },
  trayLabel: { fontSize: 13, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  tray: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  trayBtn: { width: 40, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  trayText: { fontSize: 18, fontWeight: '900' },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
