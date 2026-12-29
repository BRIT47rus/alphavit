import { BadgeIcon, BadgeLabel, StarMeter } from '../BadgeIcon';
import { ymReachGoal } from '../../utils/metrikaGame';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, ImageBackground, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { BAY_STARS, readBayStars, atlasLayout, GEM_KEY, readGems, GEMS, CROSSINGS } from '../../data/islands';
import { LEVELS, stageLevels, STAGES, stageDoneCount, stageTheme, type LevelInfo } from '../../data/levels';
import { EXPEDITION_KEY, EPISODES, WORLDS, readProgress } from '../../data/expedition';
import { loadJourney } from '../../utils/journey';
import { readJourney } from '../../utils/journeyPlan';
import { loadMazeParams, mazeRouteParams } from '../../utils/storage';
import { PALETTES } from '../expedition/Scapes';
import { LANDSCAPES } from '../../data/gameArt';
import { LETTER_INK, LETTER_TINT } from '../../data/letterColors';
import type { CatSkinId } from '../../data/catSkins';
import { playSfx } from '../../utils/sounds';
import { playMission, stopVoicePlayback } from '../../utils/voice';
import { useReduceMotion } from '../../utils/motion';
import AdventureSprite from '../maze/AdventureSprite';
import WordPicture from '../album/WordPicture';
import { Gem, Island, Water } from './IslandArt';
import Crossing from './Crossing';
import { FarIsland, JourneyBook, JourneyTabs, type Region } from './JourneyBook';

const BAY = STAGES.length;
const names = ['Поляна', 'Лес', 'Конфеты', 'Космос', 'Замок', 'Тайная бухта'] as const;
const route = names.map((_, i) => i);

type Props = {
  initial: number;
  previous?: number;
  completed: ReadonlySet<string>;
  voice: boolean;
  skin: CatSkinId;
  onClose: () => void;
  onPlay: (level: LevelInfo, secret?: boolean) => void;
};

type MapProps = Pick<Props, 'skin' | 'previous' | 'completed'> & {
  selected: number;
  onSelect: (index: number) => void;
  gems: readonly number[];
  reduced: boolean;
  expeditions?: readonly number[];
  stampCount: number;
};

function Archipelago({ previous, completed, skin, selected, onSelect, gems, reduced, expeditions, stampCount }: MapProps) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const scene = useMemo(() => {
    // В низком окне третья строка не помещается даже на узком телефоне.
    const expanded = height < 151 && width > height && width < 530;
    const layout = atlasLayout(expanded ? 530 : width, height);
    if (!expanded) return layout;
    const scale = width / 530;
    return { ...layout, w: layout.w * scale, islands: layout.islands.map(p => ({ ...p, x: p.x * scale })) };
  }, [width, height]);
  const { w, h, islands } = scene;
  const marker = useRef(new Animated.Value(previous ?? selected)).current;
  const [walking, setWalking] = useState(false);
  const last = useRef(previous ?? selected);
  const small = h < 115;
  const drawing = Math.min(290, w * 0.88, (h - (small ? 21 : 29)) / 0.63);
  const catSize = Math.max(34, Math.min(78, drawing * 0.42));

  // Промежуточные точки интерполяции совпадают с центрами мостов.
  useEffect(() => {
    const hops = Math.abs(selected - last.current);
    last.current = selected;
    if (reduced || !hops) {
      marker.setValue(selected);
      setWalking(false);
      return;
    }
    const walk = Animated.timing(marker, {
      toValue: selected, duration: Math.min(1400, 340 * hops + 80),
      easing: Easing.inOut(Easing.quad), useNativeDriver: true,
    });
    setWalking(true);
    walk.start(({ finished }) => { if (finished) setWalking(false); });
    return () => walk.stop();
  }, [marker, reduced, selected]);

  const transform = useMemo(() => [
    { translateX: marker.interpolate({ inputRange: route, outputRange: islands.map(p => p.x - catSize * 0.5 - drawing * 0.29) }) },
    { translateY: marker.interpolate({ inputRange: route, outputRange: islands.map(p => p.y - catSize * 0.64 - 6) }) },
  ], [catSize, drawing, islands, marker]);

  return (
    <View style={s.sea} onLayout={e => {
      const box = e.nativeEvent.layout;
      if (width !== box.width || height !== box.height) setSize({ width: box.width, height: box.height });
    }}>
      {w > 0 && h >= 44 && <>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><Water {...scene} /></View>
        {islands.map(({ x, y }, i) => {
          const bay = i === BAY;
          const count = expeditions ? bay ? stampCount : expeditions.filter(n => n > i * 6 && n <= i * 6 + 6).length :
            bay ? gems.length : stageDoneCount(completed, i);
          const total = bay ? (expeditions ? 10 : GEMS.length) : 6;
          const name = expeditions ? bay ? 'Марки' : WORLDS[i]!.short : names[i];
          const active = selected === i;
          return (
            <Pressable key={i} accessibilityRole="button"
              accessibilityLabel={`Остров ${name}, ${count} из ${total}`}
              accessibilityState={{ selected: active }} onPress={() => onSelect(i)}
              style={({ pressed }) => [s.island, {
                width: w, height: h, left: x - w / 2, top: y - h / 2,
              }, pressed && s.press]}>
              <View pointerEvents="none">
                {expeditions ? <FarIsland index={i} width={drawing} /> :
                  <Island index={i} width={drawing} lit={gems.length === GEMS.length}
                    cloud={!active && !bay && !count} />}
              </View>
              <View style={[s.badge, small && s.tinyBadge, active && s.gold, !active && bay && s.secretBadge]}>
                <Text numberOfLines={1} style={[s.name, small && s.tinyName, active && s.brown]}>
                  {name} {count === total ? '✓' : count + '/' + total}
                </Text>
              </View>
            </Pressable>
          );
        })}
        <Animated.View pointerEvents="none" style={[s.absolute, { transform }]}>
          <AdventureSprite kind="cat" skin={skin} size={catSize} reduceMotion={reduced} state={walking ? 'run' : 'idle'} />
        </Animated.View>
      </>}
    </View>
  );
}

export default function TravelAtlas({ initial, previous, completed, voice, skin, onClose, onPlay }: Props) {
  const { width, height } = useWindowDimensions();
  const low = height < 435;
  const narrow = width < 500;
  const reduce = useReduceMotion();
  const router = useRouter();
  const [selected, setSelected] = useState(initial);
  const [region, setRegion] = useState<Region>('classic');
  const [chapter, setChapter] = useState<number | null>(null);
  const [won, setWon] = useState<number[]>([]);
  const [book, setBook] = useState(() => readJourney(null));
  const [away, setAway] = useState(false);
  const [accessError, setAccessError] = useState(false);
  const leaving = useRef(false);
  const open = useRef(true);
  const [game, setGame] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const [gems, setGems] = useState<number[]>([]);
  const earned = useRef<number[]>([]);
  const [explore, setExplore] = useState(initial === BAY);
  const [stars, setStars] = useState<number[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    open.current = true;
    leaving.current = false;
    setAway(false);
    setAccessError(false);
    let clock: ReturnType<typeof setTimeout>;
    const refresh = () => {
      void Promise.all([loadJourney(), AsyncStorage.getItem(EXPEDITION_KEY)]).then(([journal, raw]) => {
        if (!active) return;
        setBook(journal);
        setWon(readProgress(raw).won);
      }).catch(() => { if (active) setAccessError(true); });
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      clock = setTimeout(refresh, midnight.getTime() - now.getTime() + 90);
    };
    refresh();
    return () => {
      active = false;
      open.current = false;
      clearTimeout(clock);
    };
  }, []));

  const go = async (id: number) => {
    if (leaving.current) return;
    leaving.current = true;
    stopVoicePlayback();
    playSfx('click');
    ymReachGoal('map_launch', { level: id, region });
    try {
      const launch = id <= 30 ? mazeRouteParams(await loadMazeParams()) : null;
      if (!open.current) return;
      // Маршрут сохраняет экран меню и его вкладку, но старое модальное
      // окно не должно перехватить управление поверх нового лабиринта.
      setAway(true);
      if (launch) router.push({ pathname: '/maze', params: { ...launch, slug: LEVELS[id - 1]!.slug } });
      else router.push({ pathname: '/expedition', params: { episode: String(id - 30) } });
    } catch {
      leaving.current = false;
      setAway(false);
      setAccessError(true);
    }
  };
  const chooseRegion = (next: Region) => {
    if (region === next) return;
    playSfx('click');
    setRegion(next);
    ymReachGoal('map_region', { region: next });
  };
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(BAY_STARS).then(raw => { if (alive) setStars(readBayStars(raw)); }).catch(() => {});
    void AsyncStorage.getItem(GEM_KEY).then(raw => {
      if (!alive) return;
      earned.current = readGems(raw);
      setGems(earned.current);
    }).catch(() => { if (alive) setSaveError(true); }).finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; stopVoicePlayback(); };
  }, []);
  const select = useCallback((index: number) => {
    playSfx('click');
    ymReachGoal('map_stage', { stage: index });
    setSelected(index);
  }, []);
  const close = () => {
    playSfx('click');
    if (game !== null) {
      stopVoicePlayback();
      setGame(null);
    } else onClose();
  };
  const play = (i: number) => {
    playSfx('click');
    ymReachGoal('crossing_start', { stage: i });
    setGame(i);
    setVersion(v => v + 1);
    if (voice) playMission(CROSSINGS[i]!.slug);
  };
  const reward = () => {
    if (game == null || !loaded || earned.current.includes(game)) return;
    ymReachGoal('crossing_gem', { stage: game });
    const updated = [...earned.current, game];
    earned.current = updated;
    setGems(updated);
    void AsyncStorage.setItem(GEM_KEY, JSON.stringify(updated)).catch(() => setSaveError(true));
  };
  const bay = selected === BAY;
  const secrets = bay && explore && gems.length > 0;
  const levels = bay ? CROSSINGS : stageLevels(selected);
  const target = levels.find(level => !completed.has(level.slug));
  const diameter = Math.min(low ? 50 : 72, Math.floor((width - 20) / levels.length) - 4);
  const scene = bay ? 'winter' : selected === 0 ? 'meadow' : stageTheme(selected);
  const total = LEVELS.filter(l => completed.has(l.slug)).length + won.length;
  const extra = region === 'extra';
  const world = chapter ?? EPISODES.find(p => !won.includes(p.id))?.world ?? 0;
  const episodes = EPISODES.filter(e => e.world === world);
  const next = episodes.find(e => !won.includes(e.id));
  const compact = game === null && low && width >= 520;
  const title = game === null ? (compact ? '' : 'Карта  ') + total + '/60' : 'Переправа';
  const allFound = gems.length === GEMS.length;
  const stampCount = book.stamps.filter(n => n > 0).length;
  const tabs = <JourneyTabs tight={compact} current={region} onChoose={chooseRegion} />;
  if (away) return null;
  return (
    <Modal visible animationType={reduce ? 'none' : 'fade'} onRequestClose={close}>
      <SafeAreaView style={s.safe}>
        <View style={[s.top, low && s.short]}>
          <Pressable accessibilityRole="button" accessibilityLabel={game === null ? 'Закрыть карту миров' : 'Назад к карте'}
            onPress={close} style={({ pressed }) => [s.back, pressed && s.press]}>
            <Svg width={28} height={28} viewBox="0 0 30 30">
              <Path d="M25 15H5M15 5 5 15 15 25" stroke={t.lagoon} fill="none" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
          {compact && <View style={{ flex: 1 }}>{tabs}</View>}
          <Text style={[s.title, narrow && { fontSize: 18 }, compact && { fontSize: 14, marginRight: 5 }]}
            accessibilityRole="header" accessibilityLabel={game === null ? 'Карта миров, пройдено ' + total + ' из 60' : title}>{title}</Text>
          <Pressable onPress={() => { setRegion('classic'); select(BAY); }} disabled={game !== null}
            accessibilityRole="button" accessibilityLabel={`Тайная бухта, самоцветов ${gems.length} из пяти`}
            style={({ pressed }) => [s.gemCount, pressed && s.press]}>
            <Gem stage={game ?? (bay ? 1 : selected)} size={27} />
            <Text style={s.count}>{gems.length}/5</Text>
          </Pressable>
        </View>
        {game === null && !compact && tabs}
        {game === null ? region === 'tasks' ? <JourneyBook book={book} onPlay={go} /> : <>
          <Archipelago key={region} previous={extra ? undefined : previous} selected={extra ? world : selected}
            completed={completed} onSelect={i => {
              if (!extra) select(i);
              else if (i === BAY) chooseRegion('tasks');
              else { playSfx('click'); setChapter(i); ymReachGoal('map_stage', { stage: i + 5 }); }
            }} gems={gems} skin={skin} reduced={reduce} expeditions={extra ? won : undefined} stampCount={stampCount} />
          {extra ? <View style={[s.strip, low && s.slim, { backgroundColor: PALETTES[world]![0] }]}>
            <View style={s.row}>
              <Text numberOfLines={1} style={[s.worldName, narrow && { fontSize: 14 }]}>{WORLDS[world]!.title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={'Играть, ' + (next ?? episodes[0]!).word}
                onPress={() => go((next ?? episodes[0]!).id + 30)} style={({ pressed }) => [s.branch, s.gold, pressed && s.press]}>
                <BadgeLabel symbol="▶" size={16} style={[s.count, s.brown]}>Играть</BadgeLabel>
              </Pressable>
            </View>
            <View style={s.stops}>
              <View style={s.rope} pointerEvents="none" />
              {episodes.map(e => {
                const done = won.includes(e.id);
                const size = Math.min(low ? 44 : 60, Math.floor((width - 20) / 6) - 5);
                return <Pressable key={e.id} accessibilityRole="button"
                  accessibilityLabel={`Уровень ${30 + e.id}, ${e.word}${done ? ', пройден' : ''}`}
                  onPress={() => go(30 + e.id)} style={({ pressed }) => [s.stop, pressed && s.press]}>
                  <View style={[s.medal, { width: size, height: size }, e === next && s.current, done && s.complete]}>
                    <Text style={[s.count, { fontSize: size * 0.42 }]}>{e.id + 30}</Text>
                    {done && <Text style={s.check}>✓</Text>}
                  </View>
                  {(!low || width >= 520) && <Text numberOfLines={1}
                    style={[s.label, narrow && { fontSize: 10, paddingHorizontal: 1 }]}>{e.word}</Text>}
                </Pressable>;
              })}
            </View>
          </View> : <ImageBackground style={[s.strip, low && s.slim]} imageStyle={s.scenery} resizeMode="cover" source={LANDSCAPES[scene]}>
            <View style={s.row}>
              <Text numberOfLines={1} style={[s.worldName, narrow && { fontSize: 14 }]}>
                {secrets ? 'Выбери камень' : bay ? (allFound ? 'Маяк зажжён!' : 'Собери 5 самоцветов') : STAGES[selected]!.name}
              </Text>
              {bay && gems.length > 0 && <Pressable accessibilityRole="button"
                accessibilityLabel={secrets ? 'Вернуться к переправам' : 'Открыть секретные лабиринты'}
                onPress={() => { playSfx('click'); setExplore(v => !v); }}
                style={({ pressed }) => [s.branch, !secrets && s.gold, pressed && s.press]}>
                <Text style={s.count}>{secrets ? '‹ Переправы' : 'Лабиринты'}</Text>
                {!secrets && <BadgeIcon symbol="▶" size={15} />}
              </Pressable>}
              {!bay && <Pressable onPress={() => play(selected)} disabled={!loaded}
                accessibilityLabel={`Секретная переправа. ${GEMS[selected]}`} accessibilityRole="button"
                style={({ pressed }) => [s.branch, pressed && s.press]}>
                <Gem size={24} stage={selected} />
                <Text style={s.count}>{gems.includes(selected) ? '✓ Секрет' : 'Секрет'}</Text>
              </Pressable>}
            </View>
            <View style={s.stops}>
              <View style={s.rope} pointerEvents="none" />
              {levels.map((level, i) => {
                const open = secrets && gems.includes(i);
                const done = secrets ? !!stars[i] : bay ? gems.includes(i) : completed.has(level.slug);
                const next = !bay && target === level;
                return (
                  <Pressable key={level.slug} disabled={bay && !loaded}
                    accessibilityLabel={open ? `Секретный лабиринт ${GEMS[i]}, ${level.word}, звёзд ${stars[i] ?? 0}` : bay ? `Переправа ${GEMS[i]}, слово ${level.word}` : `Уровень ${level.number}, ${level.word}`}
                    accessibilityRole="button"
                    onPress={() => open ? onPlay(level, true) : bay ? play(i) : onPlay(level)}
                    style={({ pressed }) => [s.stop, pressed && s.press]}>
                    <View style={[s.medal, { width: diameter, height: diameter }, next && s.current, done && s.complete]}>
                      {bay ? <Gem size={diameter * 0.7} stage={i} dim={!gems.includes(i)} /> : <WordPicture slug={level.slug} size={diameter * 0.78} />}
                      {!bay && <View style={[s.tag, { backgroundColor: LETTER_TINT[level.letter] }]}>
                        <Text style={[s.initial, { color: LETTER_INK[level.letter] }]}>{level.letter}</Text>
                      </View>}
                      {done && <Text style={s.check}>✓</Text>}
                    </View>
                    {!low && (!narrow || bay) && (secrets && done
                      ? <StarMeter value={Math.min(4, stars[i]!)} size={narrow ? 11 : 14} />
                      : <Text numberOfLines={1} style={[s.label, narrow && { fontSize: 11 }]}>
                        {secrets ? (open ? level.word : 'Мост') : bay ? GEMS[i] : level.word}
                      </Text>)}
                  </Pressable>
                );
              })}
            </View>
          </ImageBackground>}
        </> : (
          <Crossing key={version} index={game} version={version} skin={skin} reduceMotion={reduce} voice={voice}
            onWin={reward} onReplay={() => play(game)}
            onNext={() => { stopVoicePlayback(); setGame(null); setExplore(false); select(BAY); }} />
        )}
        {saveError && <Text style={s.notice}>Не удалось сохранить самоцветы</Text>}
        {accessError && <Text style={s.notice}>Не удалось загрузить данные</Text>}
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.shell, alignItems: 'center' },
  top: { width: '100%', maxWidth: 980, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 5, paddingHorizontal: 10 },
  short: { paddingVertical: 1 },
  back: { backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: SIZES.radiusRound, ...SIZES.shadowSm },
  title: { color: t.lagoonEdge, fontWeight: '900', fontSize: 24 },
  gemCount: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 5, backgroundColor: t.surface, borderRadius: SIZES.radiusRound, ...SIZES.shadowSm },
  count: { color: t.lagoonEdge, fontWeight: '900', fontSize: 15 },
  sea: { width: '100%', flex: 1, overflow: 'hidden', backgroundColor: t.accentCyan },
  island: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: SIZES.radiusRound, backgroundColor: t.lagoonEdge, paddingHorizontal: 9, paddingVertical: 4, marginTop: -4, maxWidth: '98%', ...SIZES.shadowSm },
  tinyBadge: { paddingVertical: 2 },
  name: { color: t.surface, fontSize: 14, fontWeight: '800' },
  tinyName: { fontSize: 12 },
  gold: { backgroundColor: t.honey },
  brown: { color: t.cocoa },
  secretBadge: { backgroundColor: c.plum },
  absolute: { position: 'absolute', top: 0, left: 0 },
  strip: { width: '100%', alignItems: 'center', paddingHorizontal: 8, paddingTop: 1, paddingBottom: 8, gap: 4, borderTopColor: t.parchment, borderTopWidth: 4, backgroundColor: t.parchment },
  slim: { gap: 0, paddingBottom: 3, paddingTop: 0 },
  scenery: { opacity: 0.34 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44 },
  worldName: { color: t.lagoonEdge, fontWeight: '900', fontSize: 17, flexShrink: 1, paddingHorizontal: 6 },
  branch: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.surfaceLight, borderColor: t.biscuit, borderWidth: 2,
    borderRadius: SIZES.radiusRound, minHeight: 44, paddingHorizontal: 10, gap: 4, ...SIZES.shadowSm },
  stops: { flexDirection: 'row', maxWidth: 720, width: '100%', alignItems: 'center', justifyContent: 'center' },
  rope: { backgroundColor: t.biscuit, height: 5, position: 'absolute', left: '8%', right: '8%' },
  stop: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  medal: { alignItems: 'center', justifyContent: 'center', backgroundColor: t.parchment, borderColor: t.surface, borderWidth: 2,
    borderBottomWidth: 4, borderBottomColor: t.biscuit, borderRadius: SIZES.radiusRound, ...SIZES.shadowMd },
  current: { backgroundColor: t.brightGold, borderColor: t.honey, borderBottomColor: t.toffee },
  complete: { backgroundColor: t.softMint, borderBottomColor: t.lagoon },
  tag: { position: 'absolute', top: -4, left: -5, width: 22, height: 22, borderWidth: 2, borderColor: t.surface, borderRadius: SIZES.radiusRound, alignItems: 'center', justifyContent: 'center' },
  initial: { fontWeight: '900', fontSize: 13 },
  check: { position: 'absolute', right: -3, top: -2, borderRadius: SIZES.radiusRound, backgroundColor: t.lagoonEdge, color: t.surface, fontSize: 13, fontWeight: '900', paddingHorizontal: 3 },
  label: { fontWeight: '800', color: t.lagoonEdge, fontSize: 13, borderRadius: SIZES.radiusSm, paddingHorizontal: 4, backgroundColor: t.surface },
  notice: { color: t.cocoa, fontWeight: '700' },
  press: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
