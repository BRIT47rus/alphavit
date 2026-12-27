import { petWin } from '../../utils/petRewards';
import React, { useEffect, useRef, useState } from 'react';
import { ymGameWin } from '../../utils/metrikaGame';
import { StyleSheet, Text, TextInput, Keyboard, type ScrollView, View, Pressable, SafeAreaView } from 'react-native';
import { Vault } from './Vault';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { PAROL_FIRST_SHEETS, PAROL_SYLLABLE_SHEETS, type ParolWord } from '../../data/logopediyaParol';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { LETTER_COLORS, DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { playSfx } from '../../utils/sounds';
import { Burst, HeaderProgress, LogopediyaBody, SheetGrid, sayWord, WordPicture, StatusLine } from './LogopediyaShared';
import { playVoiceSequence } from '../../utils/voiceSequence';

export type ParolKind = 'first' | 'syllables';

type Sheet = { slug: string; title: string; short: string; note: string; items: unknown[] };

const norm = (s: string) => s.toUpperCase().replace(/Ё/g, 'Е').replace(/[^А-ЯЁ]/g, '');

const PALETTE = [APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose, APP_THEME.accentCyan];

function itemPictures(kind: ParolKind, item: unknown): ParolWord[] {
  if (kind === 'first') return (item as { clues: ParolWord[] }).clues;
  const it = item as { a: ParolWord; b: ParolWord };
  return [it.a, it.b];
}

function lastSyllable(word: ParolWord): string {
  const parts = word.syl ?? [];
  return parts[parts.length - 1]?.toUpperCase() ?? '';
}

function hintFor(kind: ParolKind, item: unknown): string {
  if (kind === 'first') {
    return (item as { clues: ParolWord[] }).clues.map((c) => c.w.toUpperCase()).join(', ');
  }
  const it = item as { a: ParolWord; b: ParolWord };
  return `Последние слоги: ${lastSyllable(it.a)} + ${lastSyllable(it.b)}`;
}

export default function ParolScreen({ kind }: { kind: ParolKind }) {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const sheets = (kind === 'first' ? PAROL_FIRST_SHEETS : PAROL_SYLLABLE_SHEETS) as Sheet[];
  const scrollRef = useRef<ScrollView>(null);
  const showVault = () => {
    Keyboard.dismiss();
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const leadKey = kind === 'first' ? 'logopediya-parol-first-lead' : 'logopediya-parol-syllables-lead';
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: leadKey }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex, leadKey]);
  const sheet = sheetIndex === null ? null : sheets[sheetIndex];
  const title = kind === 'first' ? 'Пароль из первых букв' : 'Пароль из слогов';
  const compact = r.width < 720;
  const isPhone = r.isMobilePhone || r.isSmall;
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
              <BackButton noBack label="К выпускам" onPress={() => setSheetIndex(null)} />
            ) : (
              <BackButton label="Назад в меню" />
            )}
          </View>
          <View style={[styles.topZoneCenter, isPhone && { flex: 4 }]}>
            {sheet ? (
              <HeaderProgress toy={kind === 'first' ? 'logopediya-parol-bukv' : 'logopediya-parol-slogi'} done={progress.done} total={progress.total} />
            ) : (
              <ColoredWord wrapWords text={title} accessibilityRole="header" style={[styles.title, { fontSize: r.width < 380 ? 15 : r.s(isPhone ? 19 : 25) }]} withShadow />
            )}
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <LogopediyaBody scrollRef={scrollRef} r={r} contentStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={[styles.column, { maxWidth: 760 }]}>
            {sheet === null ? (
              <SheetList
                sheets={sheets}
                onPick={(i) => {
                  setProgress({ done: 0, total: sheets[i].items.length });
                  showVault();
                  setSheetIndex(i);
                }}
                compact={compact}
                landscapePhone={landscapePhone}
                kind={kind}
              />
            ) : (
              <SheetView
                key={sheet.slug}
                kind={kind}
                sheet={sheet}
                reduceMotion={reduceMotion}
                compact={compact}
                fitMany={!compact && !landscapePhone}
                actionsOnTop={landscapePhone}
                showVault={showVault}
                onProgress={(done, total) => setProgress({ done, total })}
              />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function SheetList({
  sheets,
  onPick,
  compact,
  landscapePhone,
  kind,
}: {
  sheets: Sheet[];
  onPick: (i: number) => void;
  compact: boolean;
  landscapePhone: boolean;
  kind: ParolKind;
}) {
  return (
    <View style={styles.stack}>
      <Text style={styles.lead}>
        {kind === 'first'
          ? 'Назови картинки, возьми первую букву каждого слова и собери новое слово.'
          : 'Собери слово из последних слогов двух картинок.'}
      </Text>
      <SheetGrid landscapePhone={landscapePhone} compact={compact}>
        {sheets.map((s, i) => (
          <Pressable
            key={s.slug}
            onPress={() => {
              playSfx('click');
              onPick(i);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${s.title}. ${s.note}`}
            style={({ pressed }) => [styles.sheetCard, { borderColor: PALETTE[i % PALETTE.length], opacity: pressed ? 0.85 : 1 }]}
          >
            <Text style={styles.sheetNum}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>{s.short}</Text>
              <Text style={styles.sheetNote}>{s.note}</Text>
              <Text style={styles.sheetMeta}>Заданий — {s.items.length}</Text>
            </View>
          </Pressable>
        ))}
      </SheetGrid>
    </View>
  );
}

function SheetView({
  kind,
  sheet,
  reduceMotion,
  compact,
  fitMany,
  actionsOnTop,
  showVault,
  onProgress,
}: {
  kind: ParolKind;
  sheet: Sheet;
  reduceMotion: boolean;
  compact: boolean;
  fitMany: boolean;
  actionsOnTop: boolean;
  showVault: () => void;
  onProgress: (done: number, total: number) => void;
}) {
  const [values, setValues] = useState<string[]>(() => sheet.items.map(() => ''));
  const [solved, setSolved] = useState<boolean[]>(() => sheet.items.map(() => false));
  const [hints, setHints] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState<boolean[]>(() => sheet.items.map(() => false));
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [burst, setBurst] = useState(0);
  const solvedCount = solved.filter(Boolean).length;
  const total = sheet.items.length;
  const done = solvedCount === total;
  useEffect(() => {
    if (done && !revealed) {
      ymGameWin();
      petWin(kind === 'first' ? 'logopediya-parol-bukv' : 'logopediya-parol-slogi');
    }
  }, [done, kind, revealed]);
  const activeIndex = solved.findIndex((v) => !v);
  const showWords = kind === 'syllables';

  const applySolved = (next: boolean[]) => {
    setSolved(next);
    onProgress(next.filter(Boolean).length, total);
  };

  const check = () => {
    if (revealed || done) return;
    const nextSolved = [...solved];
    const nextWrong = sheet.items.map(() => false);
    sheet.items.forEach((item, i) => {
      if (solved[i]) return;
      const answer = (item as { answer: string }).answer;
      if (!norm(values[i])) return;
      if (norm(values[i]) === norm(answer)) {
        nextSolved[i] = true;
      } else {
        nextWrong[i] = true;
      }
    });
    applySolved(nextSolved);
    setWrong(nextWrong);
    const newRight = nextSolved.filter(Boolean).length;
    if (newRight > solvedCount) showVault();
    if (newRight === total) {
      setTone('win');
      setStatus('Ура! Все пароли разгаданы! Ты настоящий шифровальщик!');
      playSfx('win');
      playVoiceSequence([{ kind: 'action', key: 'molodec', fallback: 'Молодец!' }], { gapMs: 0 });
      return;
    }
    if (nextSolved.some((v, i) => v && !solved[i])) {
      setBurst((b) => b + 1);
      setTone('ok');
      setStatus(fitMany ? 'Верно! Пароль открыт. Продолжай.' : 'Верно! Следующая карточка уже ждёт.');
      playSfx('correct');
      return;
    }
    if (nextWrong.some(Boolean)) {
      setTone('try');
      setStatus('Пока не совпало. Посмотри на картинки ещё раз или открой подсказку.');
      playSfx('wrong');
    } else {
      setTone('');
      setStatus('Впиши ответ в клеточки и нажми «Проверить».');
    }
  };

  const reveal = () => {
    showVault();
    setRevealed(true);
    // Keep unsolved tasks separate from the answer key. A preview is not a win.
    setWrong(sheet.items.map(() => false));
    setValues(sheet.items.map((item) => (item as { answer: string }).answer));
    setTone('');
    setStatus('Ответы на этом листе. Попробуй решить сам на следующем.');
  };

  const reset = () => {
    showVault();
    setValues(sheet.items.map(() => ''));
    applySolved(sheet.items.map(() => false));
    setWrong(sheet.items.map(() => false));
    setHints(false);
    setRevealed(false);
    setStatus('');
    setTone('');
  };

  const visible = sheet.items
    .map((item, i) => ({ item, i }))
    .filter(({ i }) => fitMany || revealed || i === activeIndex);

  const actions = (
    <View style={[styles.actions, actionsOnTop && styles.actionsTop]}>
      {!revealed && !done && <FlowButton title="✓ Проверить" onPress={check} reduceMotion={reduceMotion} />}
      {!revealed && !done && <FlowButton
        title={hints ? 'Скрыть подсказку' : '💡 Подсказка'}
        variant="outline"
        outlineColor={APP_THEME.accentBlueDark}
        onPress={() => setHints((h) => !h)}
        reduceMotion={reduceMotion}
      />}
      <FlowButton
        title={revealed || done ? 'Сыграть заново' : '👀 Показать ответы'}
        variant="outline"
        outlineColor={APP_THEME.accentViolet}
        onPress={revealed || done ? reset : reveal}
        reduceMotion={reduceMotion}
      />
    </View>
  );

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <View style={styles.safeRow}>
        <Vault key={solvedCount} open={solvedCount > 0 && !revealed} reduced={reduceMotion} size={done ? 136 : 84} />
        <View style={{ flex: 1 }}>
          <Text style={styles.safeTitle}>{revealed ? 'Ответы для проверки' : done ? 'Сейф открыт!' :
            solvedCount ? 'Ещё один секрет открыт!' : 'Открой сейф'}</Text>
          <View style={styles.lights}>
            {solved.map((v, i) => <View key={i} style={[styles.lamp, v && {
              borderColor: APP_THEME.greenTextDark, backgroundColor: APP_THEME.accentGreen,
            }]} />)}
          </View>
        </View>
      </View>
      {actionsOnTop || revealed ? actions : null}

      <View style={fitMany ? styles.puzzleGrid : styles.puzzleSingle}>
        {visible.map(({ item, i }) => {
          const pics = itemPictures(kind, item);
          const isSolved = solved[i];
          const color = PALETTE[i % PALETTE.length];
          return (
            <View
              key={i}
              style={[styles.puzzle, fitMany && styles.puzzleHalf, { borderColor: isSolved ? APP_THEME.accentGreen : color }]}
            >
              <View style={styles.puzzleTop}>
                <Text style={styles.puzzleNum}>{i + 1}</Text>
                <View style={styles.picRow}>
                  {pics.map((p, pi) => (
                    <View key={pi} style={styles.picItem}>
                      <WordPicture word={p.w} size={compact ? 64 : 84} onPress={() => sayWord(p.w)} art={{ emoji: p.emoji, img: p.img }} />
                      {showWords ? (
                        <Text style={styles.picWord} numberOfLines={1}>{p.w}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
              {hints ? <Text style={styles.hintText}>{hintFor(kind, item)}</Text> : null}
              <TextInput
                value={values[i]}
                onChangeText={(t) => {
                  if (solved[i]) return;
                  setValues((prev) => prev.map((v, k) => (k === i ? t.slice(0, 12) : v)));
                  setWrong((prev) => prev.map((v, k) => (k === i ? false : v)));
                }}
                editable={!isSolved && !revealed}
                returnKeyType="done"
                onSubmitEditing={check}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="Пароль"
                placeholderTextColor={APP_THEME.textMuted}
                accessibilityLabel={`Ответ к заданию ${i + 1}`}
                style={[
                  styles.input,
                  { borderColor: wrong[i] ? APP_THEME.danger : isSolved ? APP_THEME.accentGreen : APP_THEME.borderWarm },
                  isSolved && { backgroundColor: LETTER_COLORS[(item as { answer: string }).answer[0]] ?? APP_THEME.successBg, color: APP_THEME.textOnAccent },
                  { color: isSolved ? APP_THEME.textOnAccent : DEEP_LETTER_COLORS[(item as { answer: string }).answer[0]] ?? APP_THEME.textPrimary },
                ]}
              />
            </View>
          );
        })}
      </View>

      {!!status && <StatusLine text={status} tone={tone} />}

      {done ? (
        <View style={styles.winCard}>
          <Text style={styles.winText}>🏆 Все пароли разгаданы!</Text>
        </View>
      ) : null}

      {actionsOnTop || revealed ? null : actions}
      {!actionsOnTop && sheet.items.length ? <Text style={styles.note}>{sheet.note}</Text> : null}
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
    width: '100%',
    ...SIZES.shadowMd,
  },
  sheetNum: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary, width: 36, textAlign: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  sheetNote: { fontSize: 13, color: APP_THEME.textSecondary, marginTop: 2 },
  sheetMeta: { fontSize: 12, color: APP_THEME.textMuted, marginTop: 4, fontWeight: '600' },
  puzzleGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  puzzleSingle: { width: '100%', gap: 12 },
  puzzleHalf: { width: '48%' },
  puzzle: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    padding: 12,
    gap: 10,
    ...SIZES.shadowSm,
  },
  safeRow: { width: '100%', maxWidth: 470, alignSelf: 'center', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8, paddingRight: 10, borderRadius: SIZES.radiusLg, backgroundColor: APP_THEME.glassSolid },
  safeTitle: { fontSize: 17, fontWeight: '900', color: APP_THEME.textPrimary, textAlign: 'center' },
  lights: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginTop: 6 },
  lamp: { width: 15, height: 15, borderRadius: SIZES.radiusRound, borderWidth: 2,
    borderColor: APP_THEME.borderWarm, backgroundColor: APP_THEME.surfaceMuted },
  puzzleTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  puzzleNum: { fontSize: 20, fontWeight: '900', color: APP_THEME.textSecondary, width: 26, textAlign: 'center' },
  picRow: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  picItem: { alignItems: 'center', width: 96 },
  picWord: { fontSize: 13, fontWeight: '700', color: APP_THEME.textPrimary, marginTop: 2 },
  hintText: { fontSize: 14, fontWeight: '700', color: APP_THEME.accentBlueDark, textAlign: 'center' },
  input: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: SIZES.radiusMd,
    paddingHorizontal: 14,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
    backgroundColor: APP_THEME.surfaceLight,
  },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 4 },
  actionsTop: { marginTop: 0 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
