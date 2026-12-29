import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { hasPracticeClip, playPracticeClip, stopVoicePlayback } from '../../utils/voice';
import { emptyPractice, makeQuestion, PRACTICE_KEY, PRACTICE_SWITCH, readPractice, recordAnswer, reviewQueue, type Practice } from '../../utils/practice';
import PlayIcon from './PlayIcon';

type Props = {
  stats: Practice;
  level: number;
  word: string;
  chunks: string[];
  easy: boolean;
  syllables: boolean;
  voice: boolean;
  onStats: (stats: Practice) => void;
  onReturn: (help: boolean) => void;
};

export function ListeningStop({ stats, level, word, chunks, easy, syllables, voice, onStats, onReturn }: Props) {
  const { width, height } = useWindowDimensions();
  const wide = height < 425;
  const [question] = useState(() => makeQuestion(stats, word, chunks, level, easy, syllables, hasPracticeClip));
  const { target, tiles } = question;
  const [tried, setTried] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(!voice);
  const [solved, setSolved] = useState(false);
  const lock = useRef(false);
  const answered = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tileWidth = Math.min(108, Math.floor((width - 72) / tiles.length));
  const tileHeight = wide ? 66 : 88;
  const play = () => {
    if (voice) playPracticeClip(target);
    else setRevealed(true);
  };
  useEffect(() => {
    const delay = setTimeout(() => { if (voice && !answered.current) playPracticeClip(target); }, 690);
    return () => {
      clearTimeout(delay);
      if (timer.current) clearTimeout(timer.current);
      stopVoicePlayback();
    };
  }, [target, voice]);

  function choose(unit: string) {
    if (lock.current || tried.includes(unit)) return;
    const right = unit === target;
    if (!answered.current) {
      answered.current = true;
      const next = recordAnswer(stats, target, right && (!revealed || !voice));
      onStats(next);
      void AsyncStorage.setItem(PRACTICE_KEY, JSON.stringify(next)).catch(() => {});
    }
    if (!right) {
      playSfx('wrong');
      setTried(prev => [...prev, unit]);
      setRevealed(true);
      play();
      return;
    }
    lock.current = true;
    setSolved(true);
    playSfx('correct');
    timer.current = setTimeout(() => onReturn(tried.length > 0), 620);
  }

  return <Modal transparent onRequestClose={() => { if (!lock.current) onReturn(false); }}>
    <ScrollView style={styles.overlay} contentContainerStyle={styles.center}>
      <View style={[styles.card, wide && styles.flat]}>
        <View style={styles.heading}>
          <PlayIcon kind={solved ? 'check' : 'listen'} size={34} />
          <Text style={styles.title} accessibilityLiveRegion="polite">
            {solved ? 'Получилось!' : tried.length ? 'Попробуй ещё' : !voice ? 'Найди пару' :
              question.review ? 'Вспомним вместе' : target.length > 1 ? 'Найди слог' : 'Найди букву'}
          </Text>
        </View>
        <Pressable onPress={play} accessibilityRole="button"
          accessibilityLabel={voice ? 'Послушать ещё раз' : 'Образец ' + target}
          style={({ pressed }) => [styles.replay, pressed && styles.pressed]}>
          {voice && <PlayIcon kind="sound" size={34} />}
          <Text style={styles.sample}>{revealed || solved ? target : 'Послушай'}</Text>
        </Pressable>
        <View style={styles.choices}>
          {tiles.map(unit => {
            const hit = solved && unit === target;
            const miss = tried.includes(unit);
            return <Pressable key={unit} disabled={solved || miss} accessibilityRole="button"
              accessibilityLabel={'Ответ на слух ' + unit} onPress={() => choose(unit)}
              style={({ pressed }) => [styles.tile, { width: tileWidth, height: tileHeight },
                miss && styles.miss, hit && styles.success, pressed && styles.pressed]}>
              <Text numberOfLines={1} style={[styles.unit, { fontSize: Math.min(wide ? 32 : 40, tileWidth * 1.15 / unit.length) }]}>{unit}</Text>
            </Pressable>;
          })}
        </View>
        <View style={styles.heading}>
          {!revealed && !solved && <Pressable accessibilityRole="button" accessibilityLabel="Показать образец"
            onPress={() => { setRevealed(true); play(); }} style={styles.exit}>
            <PlayIcon kind="book" size={22} /><Text style={styles.label}>Покажи</Text>
          </Pressable>}
          <Pressable disabled={solved} accessibilityRole="button" accessibilityLabel="Продолжить путь без ответа"
            onPress={() => { if (!lock.current) { lock.current = true; onReturn(false); } }} style={styles.exit}>
            <Text style={styles.label}>К котику</Text><PlayIcon kind="arrow" size={20} />
          </Pressable>
        </View>
      </View>
    </ScrollView>
  </Modal>;
}

export function PracticePanel() {
  const [stats, setStats] = useState(emptyPractice);
  const [enabled, setEnabled] = useState(true);
  const [all, setAll] = useState(false);
  const edited = useRef(false);
  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([PRACTICE_KEY, PRACTICE_SWITCH]).then(rows => {
      if (!active) return;
      setStats(readPractice(rows[0]?.[1] ?? null));
      if (!edited.current) setEnabled(rows[1]?.[1] !== '0');
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const due = reviewQueue(stats);
  const first = Object.values(stats.byUnit).reduce((n, it) => n + it.first, 0);
  return <View style={styles.panel}>
    <Pressable accessibilityRole="switch" accessibilityLabel="Звуки и слоги на пути" accessibilityState={{ checked: enabled }}
      onPress={() => {
        playSfx('click');
        edited.current = true;
        setEnabled(!enabled);
        void AsyncStorage.setItem(PRACTICE_SWITCH, enabled ? '0' : '1').catch(() => {});
      }} style={styles.panelTop}>
      <PlayIcon kind="listen" size={29} />
      <Text style={[styles.label, { flex: 1 }]}>Звуки и слоги на пути</Text>
      <Text style={[styles.change, enabled && styles.success]}>{enabled ? 'Вкл' : 'Выкл'}</Text>
    </Pressable>
    <Text style={styles.note}>{stats.total ? 'Самостоятельно с первой попытки — ' + first + ' из ' + stats.total :
      'Со второго уровня котик предложит одно задание. Без голоса ребёнок подбирает пару по образцу.'}</Text>
    {due.length > 0 && <Text style={styles.note}>Повторим в пути · {due.join(' · ')}</Text>}
    {stats.total > 0 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: all }}
      accessibilityLabel="Результаты по буквам и слогам" onPress={() => setAll(!all)} style={styles.panelTop}>
      <Text style={styles.label}>{all ? 'Свернуть' : 'По буквам и слогам'}</Text><PlayIcon kind={all ? 'close' : 'arrow'} size={18} />
    </Pressable>}
    {all && Object.entries(stats.byUnit).sort((a,b) => b[1].last - a[1].last).map(([unit, row]) =>
      <View key={unit} style={styles.line}>
        <Text style={styles.label}>{unit}</Text>
        <Text style={styles.note}>{row.first} сразу · {row.help} с помощью</Text>
      </View>)}
  </View>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: t.overlayDeep },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 8 },
  card: { width: '100%', maxWidth: 416, padding: 16, alignItems: 'center', gap: 16,
    backgroundColor: t.parchment, borderRadius: SIZES.radiusXl, borderWidth: 3, borderColor: t.honey, ...SIZES.shadowLg },
  flat: { padding: 7, gap: 6 },
  heading: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '900', fontSize: 21, color: t.lagoonEdge },
  replay: { minHeight: 56, minWidth: 165, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: t.shell, paddingHorizontal: 15, borderRadius: SIZES.radiusRound },
  sample: { color: t.lagoonEdge, fontWeight: '900', fontSize: 23 },
  choices: { flexDirection: 'row', gap: 8 },
  tile: { alignItems: 'center', justifyContent: 'center', backgroundColor: t.surface, borderRadius: SIZES.radiusLg,
    borderWidth: 2, borderBottomWidth: 6, borderColor: t.biscuit, ...SIZES.shadowSm },
  miss: { opacity: 0.4, backgroundColor: t.surfaceMuted },
  pressed: { transform: [{ scale: 0.96 }] },
  unit: { fontWeight: '900', color: t.cocoa },
  exit: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', minHeight: 46, paddingHorizontal: 9 },
  label: { fontWeight: '800', color: t.lagoonEdge, fontSize: 15 },
  panel: { padding: 10, marginVertical: 6, borderRadius: SIZES.radiusLg, backgroundColor: t.shell, gap: 4 },
  panelTop: { minHeight: 44, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  note: { color: t.textPrimary, fontSize: 14, lineHeight: 19 },
  change: { color: t.textPrimary, backgroundColor: t.surface, fontWeight: '800', paddingVertical: 7,
    paddingHorizontal: 12, borderRadius: SIZES.radiusRound, borderWidth: 1, borderColor: t.biscuit },
  success: { backgroundColor: t.softMint, borderColor: t.accentGreen },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
});
