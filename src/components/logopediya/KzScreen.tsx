import { petWin } from '../../utils/petRewards';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PopStar } from '../vocab/VocabWidgets';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { KZ_SHEETS, type KzRow, type KzSheet } from '../../data/logopediyaKz';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { LETTER_COLORS, DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { playSfx } from '../../utils/sounds';
import { ymGameWin } from '../../utils/metrikaGame';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, sayWord, StatusLine, taskLayout, WinConfetti } from './LogopediyaShared';

const CIRCLES = 6;
const AUTO_STEP_MS = 950;
const AUTO_ROW_MS = 2100;

const sayFx = (syllable: string) => playVoiceSequence([{ kind: 'syllable', text: syllable }], { gapMs: 0 });

export default function KruzhochkiScreen() {
  const r = useResponsive();
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-kz-lead' }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex]);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const sheet = sheetIndex === null ? null : KZ_SHEETS[sheetIndex];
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
              <BackButton noBack label="К звукам" onPress={() => setSheetIndex(null)} />
            ) : (
              <BackButton label="Назад в меню" />
            )}
          </View>
          <View style={[styles.topZoneCenter, isPhone && { flex: 4 }]}>
            {sheet ? (
              <HeaderProgress toy="logopediya-kruzhochki" done={progress.done} total={progress.total} />
            ) : (
              <ColoredWord wrapWords text="Логопедические кружочки" accessibilityRole="header" style={[styles.title, { fontSize: r.width < 380 ? 15 : r.s(isPhone ? 19 : 25) }]} withShadow />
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
                <Text style={styles.lead}>Закрашивай кружочки и называй слоги — потом картинка и слово.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                {KZ_SHEETS.map((s, i) => (
                  <Pressable
                    key={s.slug}
                    onPress={() => setSheetIndex(i)}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.title}. ${s.note}`}
                    style={({ pressed }) => [styles.sheetCard, { borderColor: LETTER_COLORS[s.sound] ?? APP_THEME.accentBlue, opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Text style={[styles.sheetSound, { color: DEEP_LETTER_COLORS[s.sound] ?? APP_THEME.textPrimary }]}>{s.sound}</Text>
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

function SheetView({ sheet, fitMany, onProgress }: { sheet: KzSheet; fitMany: boolean; onProgress: (done: number, total: number) => void }) {
  const reduceMotion = useReduceMotion();
  const total = sheet.rows.length * CIRCLES;
  const [filled, setFilled] = useState<boolean[][]>(() => sheet.rows.map(() => Array(CIRCLES).fill(false)));
  const [auto, setAuto] = useState(false);
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win'>('');
  const [burst, setBurst] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filledRef = useRef(filled);
  filledRef.current = filled;

  const count = filled.flat().filter(Boolean).length;
  const rowDone = (ri: number) => filled[ri].every(Boolean);
  const finished = count === total;
  const currentRow = filled.findIndex((row) => !row.every(Boolean));
  useEffect(() => {
    onProgress(count, total);
  }, [count, total, onProgress]);
  useEffect(() => {
    if (finished) {
      ymGameWin();
      petWin('logopediya-kruzhochki');
    }
  }, [finished]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const tap = (ri: number, ci: number): boolean => {
    const cur = filledRef.current;
    if (cur[ri][ci]) return false;
    const next = cur.map((row, r2) => (r2 === ri ? row.map((v, c2) => (c2 === ci ? true : v)) : row));
    filledRef.current = next;
    setFilled(next);
    sayFx(sheet.rows[ri].syllable);
    playSfx('pop');
    if (next[ri].every(Boolean)) {
      setBurst((b) => b + 1);
      setTone('ok');
      setStatus(`Строка готова: ${sheet.rows[ri].syllable} — ${sheet.rows[ri].word}!`);
      window.setTimeout(() => sayWord(sheet.rows[ri].word), 700);
      playSfx('star');
    }
    if (next.flat().every(Boolean)) {
      setTone('win');
      setStatus('🎉 Все кружочки закрашены! Ты молодец!');
      setAuto(false);
    }
    return true;
  };

  const stepAuto = () => {
    timer.current = null;
    const cur = filledRef.current;
    let ri = -1;
    let ci = -1;
    for (let r2 = 0; r2 < cur.length && ri < 0; r2 += 1) {
      for (let c2 = 0; c2 < CIRCLES; c2 += 1) {
        if (!cur[r2][c2]) { ri = r2; ci = c2; break; }
      }
    }
    if (ri < 0) { setAuto(false); return; }
    tap(ri, ci);
    if (!filledRef.current.flat().every(Boolean)) {
      const rowFull = filledRef.current[ri].every(Boolean);
      timer.current = setTimeout(stepAuto, rowFull ? AUTO_ROW_MS : AUTO_STEP_MS);
    }
  };

  useEffect(() => {
    if (auto) {
      timer.current = setTimeout(stepAuto, 200);
    } else if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // stepAuto читает актуальное состояние через ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  const reset = () => {
    setAuto(false);
    const empty = sheet.rows.map(() => Array(CIRCLES).fill(false));
    filledRef.current = empty;
    setFilled(empty);
    setStatus('');
    setTone('');
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={finished} />

      <View style={fitMany ? taskLayout.grid : taskLayout.single}>
      {sheet.rows.map((row: KzRow, ri: number) => {
        const done = rowDone(ri);
        if (!fitMany && (done || ri !== currentRow)) return null;
        const deep = DEEP_LETTER_COLORS[sheet.sound] ?? APP_THEME.textPrimary;
        const pastel = LETTER_COLORS[sheet.sound] ?? APP_THEME.surfaceLight;
        return (
          <View key={ri} style={[styles.row, fitMany && taskLayout.half, { borderColor: done ? APP_THEME.accentGreen : pastel }]}>
            <Pressable
              onPress={() => {
                sayWord(row.word);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Послушать слово ${row.word}`}
              style={({ pressed }) => [styles.pic, { opacity: pressed ? 0.8 : 1 }]}
            >
              {row.img !== undefined ? <Image source={row.img} style={styles.picImg} contentFit="contain" transition={150} accessibilityIgnoresInvertColors /> : <Text style={styles.picEmoji}>🖼️</Text>}
              <Text style={styles.picWord}>{row.word.toUpperCase()}</Text>
            </Pressable>
            <View style={styles.circles}>
              {Array.from({ length: CIRCLES }).map((_, ci) => {
                const on = filled[ri][ci];
                return (
                  <Pressable
                    key={ci}
                    onPress={() => {
                      if (auto) setAuto(false);
                      tap(ri, ci);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Кружок ${ci + 1}: слог ${row.syllable}`}
                    accessibilityState={{ selected: on }}
                    style={[
                      styles.circle,
                      { borderColor: deep, backgroundColor: on ? deep : APP_THEME.surface },
                    ]}
                  >
                    <Text style={[styles.circleText, { color: on ? APP_THEME.white : deep }]}>{row.syllable.toUpperCase()}</Text>
                  </Pressable>
                );
              })}
            </View>
            {done ? <PopStar index={0} filled /> : null}
          </View>
        );
      })}
      </View>

      <StatusLine text={status} tone={tone} />

      {finished ? (
        <View style={styles.winCard}>
          <Text style={styles.winText}>🏆 Все кружочки закрашены!</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <FlowButton
          title={auto ? '⏸ Остановить' : '▶ Пройти сам'}
          variant={auto ? 'outline' : 'primary'}
          outlineColor={APP_THEME.accentBlueDark}
          onPress={() => {
            if (!auto && !finished) {
              setStatus('Слушай и смотри: кружочки закрашиваются сами.');
              setTone('');
            }
            setAuto((a) => !a && !finished);
          }}
          reduceMotion={reduceMotion}
        />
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
    gap: 14,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 14,
    ...SIZES.shadowMd,
  },
  sheetSound: { fontSize: 40, fontWeight: '900', width: 56, textAlign: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  sheetNote: { fontSize: 13, color: APP_THEME.textSecondary, marginTop: 2 },
  progressTrack: { width: '100%', height: 10, borderRadius: 5, backgroundColor: APP_THEME.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: APP_THEME.accentGreen },
  progressText: { fontSize: 14, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 10,
    ...SIZES.shadowSm,
  },
  pic: { width: 84, alignItems: 'center' },
  picImg: { width: 72, height: 72 },
  picEmoji: { fontSize: 48 },
  picWord: { fontSize: 12, fontWeight: '800', color: APP_THEME.textPrimary, marginTop: 2 },
  circles: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  circle: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  circleText: { fontSize: 13, fontWeight: '900' },
  star: { fontSize: 26, color: APP_THEME.star },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
