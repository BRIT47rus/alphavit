import { petWin } from '../../utils/petRewards';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { MZ_COLOR_NAME, MZ_SHEETS_DATA, type MzColor, type MzSheet } from '../../data/logopediyaMozaika';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { ymGameWin } from '../../utils/metrikaGame';
import { HeaderProgress, LogopediyaBody, SheetGrid, sayLetter, sayWord, StatusLine, WinConfetti } from './LogopediyaShared';

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet];
/** Картинки-превью мозаик из assets/images/words (вместо эмодзи на карточках). */
const MZ_IMAGE: Record<string, number> = {
  elka: require('../../../assets/images/words/ye2.webp'),
  domik: require('../../../assets/images/words/d1.webp'),
  gribok: require('../../../assets/images/words/g1.webp'),
  raketa: require('../../../assets/images/words/r3.webp'),
};
const COLOR_FILL: Record<MzColor, string> = {
  yellow: APP_THEME.accentYellow,
  green: APP_THEME.accentGreen,
  brown: APP_THEME.accentBrown,
  blue: APP_THEME.accentBlue,
  red: APP_THEME.accentRed,
};
const COLS = 15;

type Cell = { letter: string; color: MzColor | null };

const buildGrid = (sheet: MzSheet): Cell[][] =>
  sheet.rows.map((row) =>
    [...row].map((ch) => {
      const hit = sheet.legend.find((l) => l.letter === ch);
      return { letter: ch, color: hit ? hit.color : null };
    }),
  );

export default function VolshebnayaMozaikaScreen() {
  const r = useResponsive();
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-mz-lead' }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex]);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const sheet = sheetIndex === null ? null : MZ_SHEETS_DATA[sheetIndex];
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
              <BackButton noBack label="К картинкам" onPress={() => setSheetIndex(null)} />
            ) : (
              <BackButton label="Назад в меню" />
            )}
          </View>
          <View style={[styles.topZoneCenter, isPhone && { flex: 4 }]}>
            {sheet ? (
              <HeaderProgress toy="logopediya-mozaika" done={progress.done} total={progress.total} />
            ) : (
            <ColoredWord wrapWords
              text="Волшебная мозаика"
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
                <Text style={styles.lead}>Раскрась нужные буквы — и из клеток появится картинка.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                {MZ_SHEETS_DATA.map((s, i) => (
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
                    {MZ_IMAGE[s.slug] ? (
                      <Image source={MZ_IMAGE[s.slug]} style={styles.sheetImage} contentFit="contain" transition={150} accessibilityIgnoresInvertColors />
                    ) : (
                      <Text style={styles.sheetEmoji}>{s.emoji}</Text>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sheetTitle}>{s.short}</Text>
                      <Text style={styles.sheetNote}>{s.note}</Text>
                    </View>
                  </Pressable>
                ))}
                </SheetGrid>
              </View>
            ) : (
              <SheetView key={sheet.slug} sheet={sheet} onProgress={onProgress} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function SheetView({ sheet, onProgress }: { sheet: MzSheet; onProgress: (done: number, total: number) => void }) {
  const reduceMotion = useReduceMotion();
  const r = useResponsive();
  const grid = buildGrid(sheet);
  const paintable = grid.flat().filter((c) => c.color).length;
  const [filled, setFilled] = useState<boolean[][]>(() => grid.map((row) => row.map(() => false)));
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [flash, setFlash] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState('Нажимай клетки с буквами из легенды — они раскрасятся.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownMilestones = useRef<Set<number>>(new Set());

  useEffect(
    () => () => {
      if (hintTimer.current) clearTimeout(hintTimer.current);
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );

  const count = filled.flat().filter(Boolean).length;
  const done = count === paintable;
  useEffect(() => {
    onProgress(count, paintable);
  }, [count, paintable, onProgress]);
  useEffect(() => {
    if (done) {
      ymGameWin();
      petWin('logopediya-mozaika');
    }
  }, [done]);
  const cellSize = Math.max(16, Math.floor((Math.min(r.width, 760) - r.padding * 2 - 8) / COLS));

  const paint = (ri: number, ci: number) => {
    const cell = grid[ri][ci];
    if (!cell.color) {
      setFlash([ri, ci]);
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(null), 450);
      playSfx('wrong');
      setTone('try');
      setStatus(`Это буква ${cell.letter.toUpperCase()} — её не красим. Ищи буквы из легенды.`);
      return;
    }
    if (filled[ri][ci]) return;
    const next = filled.map((row, r2) => row.map((v, c2) => (r2 === ri && c2 === ci ? true : v)));
    setFilled(next);
    setHint(null);
    playSfx('pop');
    const n = next.flat().filter(Boolean).length;
    const letter = cell.letter.toUpperCase();
    setStatus(`Буква ${letter} — ${MZ_COLOR_NAME[cell.color]}! Раскрашено ${n} из ${paintable}.`);
    setTone('ok');
    if (voiceOn) sayLetter(cell.letter);
    [0.25, 0.5, 0.75].forEach((p, idx) => {
      if (!shownMilestones.current.has(idx) && n / paintable >= p) {
        shownMilestones.current.add(idx);
        setStatus(['Четверть картинки уже видна! 🌟', 'Половина! Картинка проступает 👀', 'Почти готово — осталось чуть-чуть! 🚀'][idx]);
        setTone('ok');
      }
    });
    if (n === paintable) {
      setTone('win');
      setStatus(`🎉 Картинка открылась! Это ${sheet.word}!`);
      window.setTimeout(() => sayWord(sheet.word), 900);
    }
  };

  const showHint = () => {
    if (done) return;
    let target: [number, number] | null = null;
    grid.forEach((row, ri) => row.forEach((c, ci) => {
      if (!target && c.color && !filled[ri][ci]) target = [ri, ci];
    }));
    if (!target) return;
    const [ti, tj] = target as [number, number];
    const cell = grid[ti][tj];
    setHint([ti, tj]);
    setStatus(`Подсказка: найди букву ${cell.letter.toUpperCase()} и раскрась её (${MZ_COLOR_NAME[cell.color as MzColor]}).`);
    setTone('');
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(null), 2800);
  };

  const reveal = () => {
    setFilled(grid.map((row) => row.map((c) => !!c.color)));
    setHint(null);
    setTone('win');
    setStatus(`🎉 Картинка открылась! Это ${sheet.word}!`);
    window.setTimeout(() => sayWord(sheet.word), 500);
  };

  const reset = () => {
    setFilled(grid.map((row) => row.map(() => false)));
    setHint(null);
    shownMilestones.current = new Set();
    setTone('');
    setStatus('Нажимай клетки с буквами из легенды — они раскрасятся.');
  };

  const legend = sheet.legend;

  return (
    <View style={styles.stack}>
      <WinConfetti done={done} />

      <View style={styles.legend}>
        {legend.map((l) => (
          <View key={l.letter} style={styles.legendItem}>
            <View style={[styles.legendSwatch, { backgroundColor: COLOR_FILL[l.color] }]} />
            <Text style={styles.legendText}>{l.letter.toUpperCase()} — {MZ_COLOR_NAME[l.color]}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.board, { width: cellSize * COLS + 8 }]}>
        {grid.map((row, ri) => (
          <View key={ri} style={styles.gridRow}>
            {row.map((c, ci) => {
              const on = filled[ri][ci];
              const isHint = hint !== null && hint[0] === ri && hint[1] === ci;
              const isWrong = flash !== null && flash[0] === ri && flash[1] === ci;
              const bg = on && c.color ? COLOR_FILL[c.color] : APP_THEME.surface;
              return (
                <Pressable
                  key={ci}
                  onPress={() => paint(ri, ci)}
                  hitSlop={3}
                  accessibilityRole="button"
                  accessibilityLabel={c.color ? `Клетка ${c.letter.toUpperCase()}` : `Фон, буква ${c.letter.toUpperCase()}`}
                  accessibilityState={{ selected: on }}
                  style={[
                    styles.cell,
                    {
                      width: cellSize,
                      height: cellSize,
                      backgroundColor: isWrong ? APP_THEME.surfaceMuted : bg,
                      borderColor: isHint ? APP_THEME.accentBlueDark : APP_THEME.surfaceMuted,
                      borderWidth: isHint ? 2 : 0.5,
                    },
                  ]}
                >
                  <Text style={[styles.cellText, { fontSize: Math.max(9, Math.round(cellSize * 0.5)), color: on ? APP_THEME.textPrimary : APP_THEME.textMuted }]}>
                    {c.letter.toUpperCase()}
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
          <View style={styles.winRow}>
            {MZ_IMAGE[sheet.slug] ? (
              <Image source={MZ_IMAGE[sheet.slug]} style={styles.winImage} contentFit="contain" transition={150} accessibilityIgnoresInvertColors />
            ) : (
              <Text style={styles.winText}>{sheet.emoji}</Text>
            )}
            <Text style={styles.winText}>{sheet.word.toUpperCase()}</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        <FlowButton title="💡 Подсказка" variant="outline" outlineColor={APP_THEME.accentBlueDark} onPress={showHint} reduceMotion={reduceMotion} disabled={done} />
        <FlowButton title="👀 Показать картинку" variant="outline" outlineColor={APP_THEME.accentViolet} onPress={reveal} reduceMotion={reduceMotion} disabled={done} />
        <FlowButton title={voiceOn ? '🔈 Буквы вслух: вкл' : '🔇 Буквы вслух: выкл'} variant="outline" outlineColor={APP_THEME.accentGreen} onPress={() => setVoiceOn((v) => !v)} reduceMotion={reduceMotion} />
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
  stack: { width: '100%', gap: 12, alignItems: 'center' },
  lead: { fontSize: 15, lineHeight: 21, color: APP_THEME.textSecondary, textAlign: 'center' },
  sheetCard: {
    width: '100%',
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
  sheetEmoji: { fontSize: 40, width: 56, textAlign: 'center' },
  sheetImage: { width: 56, height: 56 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  sheetNote: { fontSize: 13, color: APP_THEME.textSecondary, marginTop: 2 },
  progressTrack: { width: '100%', height: 10, borderRadius: 5, backgroundColor: APP_THEME.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: APP_THEME.accentGreen },
  progressText: { fontSize: 14, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 18, height: 18, borderRadius: 4 },
  legendText: { fontSize: 14, fontWeight: '700', color: APP_THEME.textPrimary },
  board: { alignSelf: 'center', padding: 4, borderRadius: SIZES.radiusMd, backgroundColor: APP_THEME.surfaceLight, ...SIZES.shadowSm },
  gridRow: { flexDirection: 'row' },
  cell: { alignItems: 'center', justifyContent: 'center' },
  cellText: { fontWeight: '800' },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  winImage: { width: 44, height: 44 },
  winText: { fontSize: 22, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
