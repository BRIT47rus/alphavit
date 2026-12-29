import { hasGameAction } from '../../utils/audioEngine';
import { recordJourneyWin } from '../../utils/journey';
import { playRoundMusic } from '../../utils/musicPlayer';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BLANK, DRAFT_KEY, EPISODES, EXPEDITION_KEY, MODES, WORLDS, readProgress, voyageLevel,
  type Draft, type Mode, type Voyage } from '../../data/expedition';
import { advance, begin, boardFor, draftIssue, readDraft, recover, type Turn } from '../../utils/expedition';
import { APP_THEME as t } from '../../utils/theme';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { ymGameStart, ymGameWin, ymReachGoal } from '../../utils/metrikaGame';
import { loadVoiceEnabled } from '../../utils/storage';
import { playSfx } from '../../utils/sounds';
import { playHintVoice, playLetterVoice, stopVoicePlayback } from '../../utils/voice';
import { useReduceMotion } from '../../utils/motion';
import BackButton from '../BackButton';
import GradientBackground from '../GradientBackground';
import PlayIcon from '../maze/PlayIcon';
import AdventureSprite from '../maze/AdventureSprite';
import GridBoard from './GridBoard';
import { Emblem, PALETTES, Sky } from './Scapes';
import Journal, { Action } from './Journal';
import Companion from './Critters';
import { DuoPanel, ExtraIcon, MemoryPanel, TreasurePanel } from './ExtraGames';

type Props = {
  initialEpisode?: number;
  onExit: () => void;
  onDefeat?: (continueGame: (withShield?: boolean) => void, restart: () => void, leave: () => void) => void;
};
type Screen = 'pick' | 'edit' | 'game' | 'won' | 'lost';
const tools = ['Стена', 'Котик', 'Звезда'] as const;

export default function Expedition({ onExit, onDefeat, initialEpisode }: Props) {
  const size = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const w = size.width - safe.left - safe.right;
  const h = size.height - safe.top - safe.bottom;
  const wide = w > h && w >= 520;
  const still = useReduceMotion();
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(() => readProgress(null));
  const [draft, setDraft] = useState<Draft>(BLANK);
  const [tool, setTool] = useState(0);
  const [saved, setSaved] = useState('');
  const [screen, setScreen] = useState<Screen>('pick');
  const [mode, setMode] = useState<Mode>('story');
  const [id, setId] = useState(1);
  const [route, setRoute] = useState(false);
  const [extra, setExtra] = useState(false);
  const [voyage, setVoyage] = useState<Voyage>({ origin: 1, lap: 1 });
  const lock = useRef(false);
  const handoff = useRef({ cell: -1, until: 0 });
  const voice = useRef(true);
  const [turn, update] = useState<Turn>(() => begin(boardFor(1, 'story')));
  const current = useRef(turn);
  const editing = screen === 'edit';
  const b = useMemo(() => boardFor(id, mode, draft, voyage.lap), [id, mode, draft, voyage.lap]);
  const s = editing ? begin(b) : turn;
  const { world } = b;
  const meta = WORLDS[world]!;
  const part = EPISODES[id - 1]!.part;
  const [paper, light, dark, tone] = PALETTES[world]!;
  const hide = mode === 'hide';
  const rescue = mode === 'rescue';
  const treasure = mode === 'treasure';
  const memory = mode === 'memory';
  const duo = mode === 'duo';
  const endless = mode === 'endless';
  const letters = !hide && !rescue && !treasure && !memory;
  const rail = Math.min(290, Math.max(184, w * 0.345));
  const below = editing ? 172 : 170;
  const cell = Math.max(44, Math.floor(Math.min(96,
    (w - (wide ? rail + 40 : 28)) / b.width, (h - (wide ? 80 : below + 71)) / b.height)));
  const invalid = draftIssue(draft);

  useEffect(() => {
    let active = true;
    void Promise.all([
      AsyncStorage.getItem(EXPEDITION_KEY).catch(() => null),
      AsyncStorage.getItem(DRAFT_KEY).catch(() => null), loadVoiceEnabled(),
    ]).then(([data, map, sound]) => {
      if (!active) return;
      const loaded = readProgress(data);
      setProgress(loaded);
      setId(EPISODES.find(p => !loaded.won.includes(p.id))?.id ?? 1);
      setDraft(readDraft(map));
      voice.current = sound;
      setReady(true);
    });
    return () => { active = false; stopVoicePlayback(); };
  }, []);

  const setTurn = (next: Turn) => {
    current.current = next;
    update(next);
  };
  const select = (n: number) => {
    setId(n);
    playSfx('click');
    ymReachGoal('expedition_world', { world: Math.ceil(n / 6), level: n });
  };
  const back = () => {
    stopVoicePlayback();
    lock.current = true;
    if (screen === 'pick' || initialEpisode !== undefined) onExit();
    else if (!editing && mode === 'custom') { setScreen('edit'); setSaved(''); }
    else setScreen('pick');
  };
  function start(nextMode: Mode, level = id, silent = false, trip = voyage) {
    if (nextMode === 'custom' && invalid) { playSfx('bonk'); setSaved(invalid); return; }
    const board = boardFor(level, nextMode, draft, trip.lap);
    setTurn(begin(board));
    setId(level);
    setMode(nextMode);
    setRoute(nextMode === 'memory');
    if (nextMode === 'endless') setVoyage(trip);
    setScreen('game');
    lock.current = false;
    handoff.current = { cell: -1, until: 0 };
    if (!silent) void playRoundMusic((['winter', 'castle', 'forest', 'run', 'space'] as const)[board.world]!, level);
    ymGameStart({ mode: nextMode, level, world: board.world + 1 });
    ymReachGoal('expedition_start', { mode: nextMode, level, world: board.world + 1 });
    if (silent) return;
    playSfx('click');
    if (voice.current && !['hide', 'rescue', 'treasure', 'memory'].includes(nextMode)) playHintVoice(board.word[0]!);
  }
  // Переход с карты открывает сам уровень только после чтения настроек.
  // Обычный вход через «Миры» остаётся на экране выбора.
  const opened = useRef<number | null>(null);
  useEffect(() => {
    if (!ready || !initialEpisode || opened.current === initialEpisode) return;
    opened.current = initialEpisode;
    start('story', initialEpisode, !hasGameAction());
  });

  function choose(m: Mode) {
    ymReachGoal('expedition_mode', { mode: m, level: id, world: world + 1 });
    if (m === 'endless') {
      const next = progress.voyage ?? { origin: id, lap: 1 };
      start(m, voyageLevel(next), false, next);
    } else if (m === 'custom') {
      setMode(m);
      setTool(0);
      setSaved('');
      setRoute(false);
      setScreen('edit');
      playSfx('click');
    } else start(m);
  }
  function advanceRound() {
    if (mode === 'custom') { back(); return; }
    if (endless) {
      const next = { origin: voyage.origin, lap: voyage.lap + 1 };
      start(mode, voyageLevel(next), false, next);
      return;
    }
    start(mode, id === 30 ? 1 : id + 1);
  }
  function win() {
    lock.current = true;
    stopVoicePlayback();
    setScreen('won');
    playSfx('magic');
    if (mode === 'story') void recordJourneyWin(id + 30);
    ymGameWin({ mode, level: id, world: world + 1 });
    ymReachGoal('expedition_win', { mode, level: id, world: world + 1 });
    const data = mode === 'story' ? { ...progress, won: [...new Set([...progress.won, id])] }
      : { ...progress, badges: [...new Set([...progress.badges, mode + '-' + id])] };
    if (endless) data.voyage = { origin: voyage.origin, lap: voyage.lap + 1 };
    setProgress(data);
    void AsyncStorage.setItem(EXPEDITION_KEY, JSON.stringify(data)).catch(() => {});
  }
  function resume(withShield = false) {
    if (current.current.lives > 0) return;
    setTurn({ ...recover(b, current.current), lives: withShield ? 4 : 3 });
    setScreen('game');
    lock.current = false;
  }
  function play(to: number) {
    if (lock.current || screen !== 'game' || (memory && route)) return;
    // Быстрый второй тап по букве не должен сдвинуть котика друга.
    if (duo && handoff.current.cell === to && Date.now() < handoff.current.until) return;
    const prev = current.current;
    const next = advance(b, prev, to);
    if (next === prev) return;
    if (duo && prev.pair?.player !== next.pair?.player) handoff.current = { cell: to, until: Date.now() + 300 };
    setTurn(next);
    if (next.won) { win(); return; }
    if (!next.lives) {
      lock.current = true;
      stopVoicePlayback();
      playSfx('bonk');
      setScreen('lost');
      ymReachGoal('expedition_defeat', { mode, level: id, world: world + 1 });
      onDefeat?.(resume, () => start(mode), back);
      return;
    }
    if (next.lives < prev.lives || next.turn === prev.turn) playSfx('bonk');
    else if (next.count > prev.count) {
      playSfx('correct');
      if (voice.current && letters) playLetterVoice(b.word[prev.count]!);
    } else if (next.pair?.arrived && !prev.pair?.arrived) playSfx('star');
    else if (next.prizeGone && !prev.prizeGone) playSfx('bonus');
    else playSfx('step');
  }
  function place(to: number) {
    setSaved('');
    if ((tool !== 1 && to === draft.start) || (tool !== 2 && to === draft.end)) {
      setSaved('Сначала перемести котика или звезду');
      playSfx('bonk');
      return;
    }
    const walls = draft.walls.filter(i => i !== to);
    if (tool === 0 && !draft.walls.includes(to)) walls.push(to);
    setDraft({ walls, start: tool === 1 ? to : draft.start, end: tool === 2 ? to : draft.end });
    playSfx('click');
  }
  const save = () => {
    if (invalid) { setSaved(invalid); playSfx('bonk'); return; }
    playSfx('bonus');
    setSaved('Карта сохранена');
    void AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft)).catch(() => setSaved('Не удалось сохранить карту'));
    ymReachGoal('expedition_map_saved', { world: world + 1 });
  };
  const hint = s.count === b.goals.length ? 'К звезде!' : hide ? 'Спрячься в трёх кустах' :
    rescue ? 'Найди трёх котят' : treasure ? 'Ищи три клада под знаками «?»' :
    memory ? 'Повтори путь по клеткам' : duo ? 'Собери букву и передай ход' : 'Нажимай на ' + b.word[s.count];
  const title = screen === 'pick' ? 'Новые миры' : mode === 'story' ? meta.short + ' · ' + part :
    endless ? 'Остров ' + voyage.lap : treasure ? 'Сокровища' : memory ? 'На память' : MODES[mode];
  const desk = <View style={[styles.paper, { width: wide ? rail : Math.min(w - 18, 455) }]}>
    {editing ? <>
      <View style={styles.row}>
        {tools.map((label, i) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label}
          accessibilityState={{ selected: tool === i }} onPress={() => { setTool(i); setSaved(''); playSfx('click'); }}
          style={[styles.palette, tool === i && styles.highlight]}>
          {i === 0 ? <Emblem kind="rock" world={world} size={29} /> : i === 1 ?
            <AdventureSprite kind="cat" size={29} reduceMotion /> : <PlayIcon kind="star" size={27} />}
          <Text style={styles.cap}>{label}</Text>
        </Pressable>)}
      </View>
      <Text style={styles.desc} accessibilityLiveRegion="polite">{saved || invalid || (tool ? 'Выбери новую клетку' : 'Нажми, чтобы поставить или убрать стену')}</Text>
      <View style={styles.row}>
        <Action name="Очистить карту" icon="repeat" label="" onPress={() => { setDraft(BLANK); setSaved(''); setTool(0); playSfx('click'); }} />
        <Action wide name="Сохранить карту" label="Сохранить" icon="book" onPress={save} />
      </View>
      <Action gold icon="play" name="Проверить и играть" onPress={() => start('custom')} />
    </> : <>
      {memory ? <MemoryPanel b={b} s={s} preview={route} /> : treasure ? <TreasurePanel s={s} /> :
        duo ? <DuoPanel b={b} s={s} /> : <View style={styles.row}>
        {Array.from({ length: Math.max(3, s.lives) }, (_, n) =>
          <PlayIcon key={n} size={23} kind={n < s.lives ? 'heart' : 'empty'} />)}
        {s.shield > 0 && <Text style={styles.desc}>Щит {s.shield}</Text>}
      </View>}
      {letters ? <Pressable accessibilityRole="button" accessibilityLabel="Повторить нужную букву" style={styles.word}
        onPress={() => {
          if (voice.current && b.word[s.count]) playHintVoice(b.word[s.count]!);
          else playSfx('click');
        }}>
        {Array.from(b.word, (ch, n) => <Text key={n} style={[styles.letter, { width: Math.min(36, ((wide ? rail : w) - 48) / b.word.length),
          backgroundColor: n < s.count ? t.softMint : n === s.count ? t.honey : t.surface }]}>{ch}</Text>)}
      </Pressable> : (hide || rescue) && <View style={styles.row}>
        {b.goals.map((g, i) => <View key={g} style={[styles.badge, i < s.count && styles.done]}>
          {i < s.count ? <PlayIcon kind="check" size={26} /> : hide ?
            <Emblem kind="hide" world={world} size={30} /> : <AdventureSprite kind="cat" coat="pearl" reduceMotion size={30} />}
        </View>)}
      </View>}
      <Text style={styles.desc} numberOfLines={2} accessibilityLiveRegion="polite">
        {memory && route ? 'По стрелкам к звезде' :
          treasure && s.count === b.goals.length ? hint : s.note || hint}
      </Text>
      <View style={styles.row}>
        {memory ? <Action wide gold={route} icon={route ? 'play' : 'spark'}
          name={route ? 'Запомнил путь' : 'Показать путь ещё раз'} label={route ? 'Запомнил' : 'Покажи'}
          onPress={() => {
            setRoute(!route);
            setTurn({ ...current.current, note: '' });
            playSfx('click');
          }} /> : <Action wide name="Подсказка пути" label={treasure ? 'Найти' : 'Путь'} selected={route} icon="spark" onPress={() => {
          setRoute(!route); playSfx('click');
          if (letters && voice.current && b.word[s.count]) playHintVoice(b.word[s.count]!);
        }} />}
        <Action name="Начать уровень заново" icon="repeat" label="" onPress={() => start(mode)} />
      </View>
    </>}
  </View>;
  const playScreen = screen === 'game' || editing;
  const end = screen === 'won';
  return <GradientBackground animated={false} colors={[light, paper, tone]}>
    <Sky world={world} />
    <SafeAreaView style={SCREEN_STYLES.safeArea}>
      <View style={[SCREEN_STYLES.topBar, styles.bar]}>
        <BackButton size={44} noBack onPress={back} />
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <View style={styles.total}><PlayIcon kind="star" size={20} /><Text style={styles.desc}>{progress.won.length}/30</Text></View>
      </View>
      {!ready ? <View style={styles.center}><Emblem world={world} size={76} /></View> : screen === 'pick' ?
        <Journal id={id} width={w} height={h} progress={progress} choose={select} start={choose}
          extra={extra} flip={() => { setExtra(!extra); playSfx('click'); }} /> :
        playScreen ?
          <ScrollView contentContainerStyle={[styles.wrap, wide && styles.wide]} showsVerticalScrollIndicator={false}>
            <GridBoard b={b} s={s} cell={cell} editing={editing} showPath={!editing && route} onTap={editing ? place : play} />
            {desk}
          </ScrollView> :
          <ScrollView contentContainerStyle={styles.wrap}>
            <View style={[styles.paper, { width: Math.min(w - 22, 380) }]}>
              <View style={styles.row}>
                <AdventureSprite kind="cat" coat={duo ? 'ginger' : undefined} size={wide ? 62 : 92}
                  state={end ? 'happy' : 'sad'} reduceMotion={still} />
                {duo ? <AdventureSprite kind="cat" size={wide ? 62 : 92} coat="smoke" state="happy" reduceMotion={still} /> :
                  treasure || memory || endless ? <ExtraIcon kind={treasure ? 'treasure' : memory ? 'memory' : 'endless'} size={wide ? 55 : 72} /> :
                    <Companion world={world} size={wide ? 56 : 82} happy={end} reduceMotion={still} />}
              </View>
              <Text style={[styles.heading, { color: dark }]}>{!end ? 'Отдохнём?' : hide ? 'Котик спрятался!' :
                rescue ? 'Котята дома!' : treasure ? 'Все клады найдены!' : memory ? 'Путь пройден!' :
                duo ? 'Вместе собрали «' + b.word + '»!' : mode === 'story' && part === 6 ? meta.prize : b.word + '!'}</Text>
              {end && endless && <Text style={styles.desc}>Пройдено островов · {voyage.lap}</Text>}
              {end && mode === 'story' && part === 6 && <Text style={styles.desc}>{progress.won.length === 30 ? 'Все пять миров пройдены!' : 'Глава завершена'}</Text>}
              {end ? <Action gold name={mode === 'custom' ? 'Вернуться в конструктор' : 'Следующий уровень'} icon="arrow"
                label={endless ? 'Остров ' + (voyage.lap + 1) : undefined} onPress={advanceRound} /> :
                !onDefeat && <Action gold name="Продолжить игру" onPress={() => resume()} />}
              <View style={styles.row}>
                <Action name="Повторить уровень" icon="repeat" label="" onPress={() => start(mode)} />
                <Action wide name={initialEpisode ? 'Назад к карте' : 'К выбору мира'} icon="home"
                  onPress={() => { if (initialEpisode) onExit(); else setScreen('pick'); playSfx('click'); }} />
              </View>
            </View>
          </ScrollView>}
    </SafeAreaView>
  </GradientBackground>;
}

const styles = StyleSheet.create({
  bar: { height: 52, paddingHorizontal: 7, gap: 5, justifyContent: 'space-between', backgroundColor: t.frosted },
  title: { flex: 1, color: t.lagoonEdge, textAlign: 'center', fontWeight: '900', fontSize: 18 },
  total: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  wrap: { flexGrow: 1, paddingVertical: 5, alignItems: 'center', justifyContent: 'center', gap: 8 },
  wide: { flexDirection: 'row', gap: 12 },
  paper: { backgroundColor: t.parchment, borderRadius: SIZES.radiusLg, padding: 8, gap: 6, ...SIZES.shadowMd },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  word: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  letter: { color: t.cocoa, fontWeight: '900', textAlign: 'center', fontSize: 20, lineHeight: 34, borderRadius: SIZES.radiusSm },
  desc: { textAlign: 'center', fontSize: 13, lineHeight: 17, color: t.lagoonEdge, fontWeight: '800' },
  heading: { fontWeight: '900', textAlign: 'center', fontSize: 22 },
  cap: { fontWeight: '800', color: t.lagoonEdge, fontSize: 11 },
  palette: { flex: 1, alignItems: 'center', borderRadius: SIZES.radiusSm, backgroundColor: t.shell, minHeight: 48, justifyContent: 'center' },
  highlight: { backgroundColor: t.honey },
  badge: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound, backgroundColor: t.biscuit },
  done: { backgroundColor: t.softMint },
});
