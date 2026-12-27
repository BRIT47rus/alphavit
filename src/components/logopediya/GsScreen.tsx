import { petWin } from '../../utils/petRewards';
import LetterHouse from './LetterHouse';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import FlowButton from '../common/FlowButton';
import MusicButton from '../MusicButton';
import ScreenBackground from '../ScreenBackground';
import { GS_SHEETS, gsKind, type GsSheet } from '../../data/logopediyaGs';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { DEEP_LETTER_COLORS, LETTER_COLORS } from '../../utils/studyColors';
import { playSfx } from '../../utils/sounds';
import { ymGameWin } from '../../utils/metrikaGame';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { Burst, HeaderProgress, LogopediyaBody, Praise, SheetGrid, StatusLine, WinConfetti } from './LogopediyaShared';

const sayLetterName = (letter: string) => playVoiceSequence([{ kind: 'letter', letter }], { gapMs: 0 });
const sayPhrase = (key: string, fallback: string) =>
  playVoiceSequence([{ kind: 'action', key, fallback }], { gapMs: 0 });

export default function GlasnyeSoglasnyeScreen() {
  const r = useResponsive();
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  useEffect(() => {
    if (sheetIndex !== null) return;
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-gs-lead' }], { gapMs: 0 });
    return () => h.cancel();
  }, [sheetIndex]);
  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const sheet = sheetIndex === null ? null : GS_SHEETS[sheetIndex];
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
              <HeaderProgress toy="logopediya-glasnye-soglasnye" done={progress.done} total={progress.total} />
            ) : (
              <ColoredWord wrapWords text="Гласный или согласный?" accessibilityRole="header" style={[styles.title, { fontSize: r.width < 380 ? 15 : r.s(isPhone ? 19 : 25) }]} withShadow />
            )}
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <LogopediyaBody scrollKey={sheet?.slug} r={r} contentStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={[styles.column, { maxWidth: 760 }]}>
            {sheet === null ? (
              <View style={styles.stack}>
                <Text style={styles.lead}>Выбери букву и посели её в нужный домик: гласные — в красный, согласные — в синий.</Text>
                <SheetGrid landscapePhone={landscapePhone} compact={compact}>
                {GS_SHEETS.map((s, i) => (
                  <Pressable
                    key={s.slug}
                    onPress={() => {
                      playSfx('click');
                      setSheetIndex(i);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.title}. ${s.note}`}
                    style={({ pressed }) => [styles.sheetCard, { opacity: pressed ? 0.85 : 1 }]}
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
              <SheetView key={sheet.slug} sheet={sheet} onProgress={onProgress} />
            )}
          </View>
        </LogopediyaBody>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function SheetView({ sheet, onProgress }: { sheet: GsSheet; onProgress: (done: number, total: number) => void }) {
  const reduceMotion = useReduceMotion();
  const r = useResponsive();
  const review = useRef<ReturnType<typeof playVoiceSequence> | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [arrival, setArrival] = useState('');
  useEffect(() => () => {
    review.current?.cancel();
    if (flashTimer.current) clearTimeout(flashTimer.current);
  }, []);
  const [placed, setPlaced] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string>(sheet.letters[0]);
  const [wrongHouse, setWrongHouse] = useState<'vowel' | 'consonant' | ''>('');
  const [hintHouse, setHintHouse] = useState<'vowel' | 'consonant' | ''>('');
  const [burst, setBurst] = useState(0);
  const [status, setStatus] = useState('Выбери букву и нажми на домик.');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const total = sheet.letters.length;
  const count = Object.keys(placed).length;
  const done = count === total;
  const landscapePhone = r.isMobilePhone && r.width > r.height;
  const narrow = r.width < 720 || landscapePhone;
  useEffect(() => {
    onProgress(count, total);
  }, [count, total, onProgress]);
  useEffect(() => {
    if (done) {
      ymGameWin();
      petWin('logopediya-glasnye-soglasnye');
    }
  }, [done]);
  const pending = sheet.letters.filter((l) => !placed[l]);

  const choose = (letter: string) => {
    if (placed[letter]) {
      sayLetterName(letter);
      return;
    }
    setSelected(letter);
    setHintHouse('');
    sayLetterName(letter);
    setStatus(`Буква ${letter}. Куда её поселим?`);
    setTone('');
  };

  const pickHouse = (house: 'vowel' | 'consonant') => {
    if (done) return;
    const letter = placed[selected] || !selected ? pending[0] : selected;
    if (!letter) return;
    const kind = gsKind(letter);
    if (kind === house) {
      const next = { ...placed, [letter]: true };
      setPlaced(next);
      setArrival(letter);
      setBurst((b) => b + 1);
      setSelected('');
      setWrongHouse('');
      setHintHouse('');
      playSfx('correct');
      const left = sheet.letters.filter((l) => !next[l]);
      if (left.length === 0) {
        setTone('win');
        setStatus('Нажми на домик, чтобы послушать его буквы.');
        sayPhrase('logopediya-gs-molodec-vse-bukvy-v-domikah', 'Молодец! Все буквы в домиках!');
      } else {
        setTone('ok');
        setStatus(`${letter} — ${kind === 'vowel' ? 'гласная' : 'согласная'}. Верно! Буква поселилась в ${kind === 'vowel' ? 'красный' : 'синий'} домик.`);
        setSelected(left[0]);
        if (kind === 'vowel') sayPhrase('logopediya-gs-glasnyj', 'Гласный!');
        else sayPhrase('logopediya-gs-soglasnyj', 'Согласный!');
      }
    } else {
      setWrongHouse(house);
      setTone('try');
      playSfx('wrong');
      setStatus(`Подумай ещё: буква ${letter} — ${kind === 'vowel' ? 'гласная' : 'согласная'}. В какой домик её поселим?`);
      sayPhrase('logopediya-gs-podumaj-ewyo', 'Подумай ещё!');
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setWrongHouse(''), 480);
    }
  };

  const hint = () => {
    const letter = selected && !placed[selected] ? selected : pending[0];
    if (!letter) return;
    setSelected(letter);
    const kind = gsKind(letter);
    setHintHouse(kind as 'vowel' | 'consonant');
    setStatus(`Подсказка: буква ${letter} — ${kind === 'vowel' ? 'гласная' : 'согласная'}.`);
    playVoiceSequence(
      [
        { kind: 'action', key: 'bukva' },
        { kind: 'letter', letter },
        { kind: 'action', key: kind === 'vowel' ? 'logopediya-gs-glasnaya' : 'logopediya-gs-soglasnaya' },
      ],
      { gapMs: 120 },
    );
  };

  const reset = () => {
    review.current?.cancel();
    review.current = null;
    setArrival('');
    setPlaced({});
    setSelected(sheet.letters[0]);
    setWrongHouse('');
    setHintHouse('');
    setTone('');
    setStatus('Выбери букву и нажми на домик.');
  };

  const houseChips = (kind: 'vowel' | 'consonant') => sheet.letters.filter((l) => placed[l] && gsKind(l) === kind);
  const houseCard = (kind: 'vowel' | 'consonant') => {
    const isVowel = kind === 'vowel';
    const base = isVowel ? APP_THEME.accentRed : APP_THEME.accentBlue;
    const flash = wrongHouse === kind;
    const hinted = hintHouse === kind;
    const chips = houseChips(kind);
    const houseName = isVowel ? 'Домик гласных' : 'Домик согласных';
    const listen = () => {
      review.current = playVoiceSequence(chips.map(letter => ({ kind: 'letter', letter })), { gapMs: 180 });
    };
    return (
      <Pressable
        onPress={done ? listen : () => pickHouse(kind)}
        accessibilityRole="button"
        accessibilityLabel={done ? houseName + '. Послушать буквы' : houseName}
        style={({ pressed }) => [
          styles.house,
          narrow && { padding: 5, gap: 2, borderWidth: 3 },
          {
            width: narrow ? '48%' : 300,
            borderColor: base,
            backgroundColor: flash ? APP_THEME.surfaceMuted : hinted ? APP_THEME.surfaceLight : APP_THEME.surface,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <LetterHouse vowel={isVowel} size={landscapePhone ? 74 : narrow ? Math.min(140, r.width * 0.3) : 184}
          arrival={chips.includes(arrival) ? arrival : undefined} occupied={chips.length > 0} reduced={reduceMotion} />
        <Text style={[styles.houseTitle, { fontSize: narrow ? 14 : 20, color: DEEP_LETTER_COLORS[isVowel ? 'А' : 'Б'] ?? APP_THEME.textPrimary }]}>
          {done ? '🔊 ' : ''}{isVowel ? 'Гласные' : 'Согласные'}
        </Text>
        <View style={styles.chips}>
          {chips.map((l) => (
            <View key={l} style={[styles.chip, narrow && { width: 24, height: 24 }, { backgroundColor: LETTER_COLORS[l] ?? base }]}>
              <Text style={styles.chipText}>{l}</Text>
            </View>
          ))}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.stack}>
      <Burst trigger={burst} />
      <Praise trigger={burst} text="Молодец!" />
      <WinConfetti done={done} />

      <View style={landscapePhone ? styles.landRow : undefined}>
      <View style={[landscapePhone ? styles.landLetters : styles.letters, narrow && { gap: 6 }]}>
        {sheet.letters.map((l) => {
          const isPlaced = !!placed[l];
          const on = selected === l && !isPlaced;
          const pastel = LETTER_COLORS[l] ?? APP_THEME.surface;
          return (
            <Pressable
              key={l}
              onPress={() => choose(l)}
              accessibilityRole="button"
              accessibilityLabel={isPlaced ? `Буква ${l}: уже в домике` : `Буква ${l}`}
              accessibilityState={{ selected: on, disabled: isPlaced }}
              style={[
                styles.letter,
                narrow && { width: 46, height: 46, borderRadius: SIZES.radiusMd },
                {
                  backgroundColor: isPlaced ? APP_THEME.surfaceMuted : pastel,
                  borderColor: on ? APP_THEME.accentBlueDark : APP_THEME.surface,
                  opacity: isPlaced ? 0.45 : 1,
                },
              ]}
            >
              <Text style={[styles.letterText, { color: APP_THEME.textOnAccent }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.houses, narrow && { gap: 6 }, landscapePhone && styles.landHouses]}>
        {houseCard('vowel')}
        {houseCard('consonant')}
      </View>
      </View>

      <StatusLine text={status} tone={tone} />

      {done ? (
        <View style={styles.winCard}>
          <Text style={styles.winText}>🏆 Все буквы в домиках!</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <FlowButton title="💡 Подсказка" variant="outline" outlineColor={APP_THEME.accentBlueDark} onPress={hint} reduceMotion={reduceMotion} disabled={done} />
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
  sheetCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentBlue, padding: 14, minHeight: 80, ...SIZES.shadowMd },
  sheetNum: { fontSize: 28, fontWeight: '900', color: APP_THEME.textPrimary, width: 36, textAlign: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: APP_THEME.textPrimary },
  sheetNote: { fontSize: 13, color: APP_THEME.textSecondary, marginTop: 2 },
  progressTrack: { width: '100%', height: 10, borderRadius: 5, backgroundColor: APP_THEME.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: APP_THEME.accentGreen },
  progressText: { fontSize: 14, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  landRow: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  landLetters: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  landHouses: { width: '52%' },
  letter: { width: 62, height: 62, borderRadius: 16, borderWidth: 3, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  letterText: { fontSize: 28, fontWeight: '900' },
  houses: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  house: { borderRadius: SIZES.radiusXl, borderWidth: 4, padding: 14, alignItems: 'center', gap: 6, minHeight: 170, ...SIZES.shadowMd },
  houseTitle: { fontSize: 20, fontWeight: '900' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3, minHeight: 26, marginTop: 3 },
  chip: { width: 36, height: 36, borderRadius: SIZES.radiusSm, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 18, fontWeight: '900', color: APP_THEME.textOnAccent },
  winCard: { backgroundColor: APP_THEME.successBg, borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: APP_THEME.accentGreen, padding: 16, alignItems: 'center' },
  winText: { fontSize: 20, fontWeight: '900', color: APP_THEME.greenTextDark, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  note: { fontSize: 13, color: APP_THEME.textMuted, textAlign: 'center' },
});
