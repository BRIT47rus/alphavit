import { BadgeIcon, BadgeLabel } from '../components/BadgeIcon';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PetRoom from '../components/house/PetRoom';
import RoomIcon from '../components/house/RoomIcon';
import Furniture from '../components/house/Furniture';
import KittenFriends from '../components/house/KittenFriends';
import JourneyShelf, { JourneyMedal } from '../components/house/JourneyPrizes';
import Yard, { readGarden, saveGarden } from '../components/house/Yard';
import { YardIcon } from '../components/house/YardArt';
import { ymReachGoal } from '../utils/metrikaGame';
import { Chest, Toy, Treasure } from '../components/house/Keepsakes';
import AdventureSprite from '../components/maze/AdventureSprite';
import CoatChooser from '../components/maze/CoatChooser';
import { CAT_SKINS, isSkinUnlocked, totalStars } from '../data/catSkins';
import { FURNITURE, RUGS, TOYS, TREASURES, WALLS, showTreasure, waitingChest, type House } from '../data/house';
import { STAGES, STAGE_SIZE, stageLevels, stageDoneCount, firstIncompleteStage, firstUncompleted, dailyLevel, dateKey } from '../data/levels';
import { EXPEDITION_KEY, readProgress } from '../data/expedition';
import { journeyPrizes, availableSelection } from '../data/housePrizes';
import { loadDailyPaws } from '../utils/dailyPaws';
import { useResponsive } from '../utils/responsive';
import { playSfx } from '../utils/sounds';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { APP_THEME as t, ALBUM_THEME, ROOM } from '../utils/theme';
import {
  loadCompleted, loadHouse, loadMazeParams, loadSecretTotal, loadStars, mazeRouteParams, saveCatSkin, saveHouse, loadDailyStreak,
} from '../utils/storage';

const TABS = [
  { id: 'room', title: 'Уют' },
  { id: 'chests', title: 'Сундуки' },
  { id: 'cat', title: 'Котик' },
  { id: 'friends', title: 'Друзья' },
] as const;
type Tab = (typeof TABS)[number]['id'];
const OPTIONS = {
  wall: { title: 'Обои', values: WALLS },
  rug: { title: 'Ковёр', values: RUGS },
  toy: { title: 'Игрушка', values: TOYS.map(toy => toy.title) },
  furniture: { title: 'Мебель', values: FURNITURE.map(item => item.title) },
};
type Option = keyof typeof OPTIONS;

async function readHome() {
  const [slugs, secrets, stars, settings, streak, expedition] = await Promise.all([
    loadCompleted(), loadSecretTotal(), loadStars(), loadMazeParams(), loadDailyStreak(),
    AsyncStorage.getItem(EXPEDITION_KEY).catch(() => null),
  ]);
  const completed = new Set(slugs);
  const prizes = journeyPrizes(completed, readProgress(expedition).won);
  const [saved, paws, garden] = await Promise.all([loadHouse(completed, secrets), loadDailyPaws(streak), readGarden()]);
  const house = availableSelection(saved, prizes);
  if (FURNITURE[house.furniture ?? 0]!.paws > paws.length) delete house.furniture;
  return { completed, secrets, stars: totalStars(stars), settings, house, garden, prizes, paws: paws.length, last: streak.last };
}

function Choice({ field, id }: { field: Option; id: number }) {
  if (field === 'furniture') {
    return <Svg width={39} height={38} viewBox="0 0 120 100" style={{ pointerEvents: 'none' }}>
      <Furniture id={id} />
    </Svg>;
  }
  const wall = ROOM.walls[id]!;
  const rug = ROOM.rugs[id]!;
  return (
    <Svg width={38} height={38} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
      {field === 'wall' ? (
        <>
          <Rect x={7} y={7} width={50} height={50} rx={11} fill={wall[0]} />
          <Path d="M17 10 V54 M31 7 V57 M45 10 V54" stroke={wall[1]} strokeWidth={7} />
          <Path d="M8 37 Q21 44 31 37 T56 37 V46 Q57 57 47 57 H17 Q7 57 8 46Z" fill={wall[2]} />
        </>
      ) : field === 'rug' ? (
        <>
          <Ellipse cx={32} cy={34} rx={31} ry={19} fill={rug[2]} />
          <Ellipse cx={32} cy={31} rx={31} ry={19} fill={rug[0]} />
          <Ellipse cx={32} cy={31} rx={23} ry={12} fill={rug[1]} stroke={t.parchment} strokeWidth={2} strokeDasharray="4 3" />
        </>
      ) : <Toy id={id} />}
    </Svg>
  );
}

export default function HouseScreen() {
  const router = useRouter();
  const { width: screenWidth, height } = useResponsive();
  const width = Math.min(960, screenWidth);
  const [yard, setYard] = useState(false);
  const [shelf, setShelf] = useState(false);
  const narrowHeader = width < 410;
  const [home, setHome] = useState<Awaited<ReturnType<typeof readHome>> | null>(null);
  const [tab, setTab] = useState<Tab>('room');
  const [world, setWorld] = useState(0);
  const [hint, setHint] = useState('');
  const leaving = useRef(false);
  const openedAt = useRef(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    leaving.current = false;
    void readHome().then(data => {
      if (!active) return;
      const ready = waitingChest(data.completed, data.house.opened);
      setHome(data);
      setYard(false);
      setTab(ready ? 'chests' : 'room');
      setWorld(ready?.index ?? firstIncompleteStage(data.completed));
    });
    return () => {
      active = false;
      leaving.current = true;
    };
  }, []));

  if (!home) return null;
  const { completed, secrets, stars, settings, house, paws, last } = home;
  const ready = waitingChest(completed, house.opened);
  const selected = STAGES[world]!;
  const todo = stageLevels(world).find(level => !completed.has(level.slug));
  const placed = house.display === world;
  const useColumns = width >= 820 || (width >= 520 && width > height);
  const panelWidth = useColumns ? Math.min(400, Math.max(270, Math.floor(width * 0.39))) : Math.min(520, width - 16);
  const sceneWidth = Math.floor(Math.min(
    useColumns ? width - panelWidth - 28 : width - 16,
    useColumns ? 660 : 520,
    Math.max(155, height - (useColumns ? 120 : 404)) * 448 / 304,
  ));

  const save = (next: House) => {
    setHome({ ...home, house: next });
    void saveHouse(next);
  };
  const selectTab = (next: Tab) => {
    playSfx('click');
    setShelf(false);
    ymReachGoal('house_tab', { tab: next });
    setHint('');
    if (next === 'chests' && ready) setWorld(ready.index);
    setTab(next);
  };
  const choose = (field: Option, index: number) => {
    if (field === 'furniture' && FURNITURE[index]!.paws > paws) {
      selectTab('friends');
      setHint(`${FURNITURE[index]!.title} · лапки ${paws}/${FURNITURE[index]!.paws}`);
      return;
    }
    const toy = TOYS[index]!;
    if (field === 'toy' && secrets < toy.secrets) {
      playSfx('click');
      setHint(`${toy.title} · Секреты в лабиринтах  ${secrets}/${toy.secrets}`);
      return;
    }
    playSfx('click');
    setHint('');
    ymReachGoal('house_decor', { field, index });
    save({ ...house, [field]: index });
  };
  const pickChest = (index: number) => {
    setWorld(index);
    const next = showTreasure(house, completed, index);
    if (next === house) { playSfx('click'); return; }
    if (!house.opened.includes(index)) {
      openedAt.current = Date.now();
      playSfx('bonus');
      ymReachGoal('house_chest', { world: index });
    } else playSfx('click');
    save(next);
  };
  const chaseChest = () => {
    if (!todo || leaving.current) return;
    leaving.current = true;
    playSfx('click');
    router.replace({ pathname: '/maze', params: { slug: todo.slug, ...mazeRouteParams(settings) } });
  };
  const toggleShelf = () => {
    playSfx('click');
    if (!shelf) ymReachGoal('house_tab', { tab: 'prizes' });
    setShelf(!shelf);
  };
  const playForPrize = (episode?: number) => {
    if (leaving.current) return;
    leaving.current = true;
    playSfx('click');
    ymReachGoal('house_prize_play', { expedition: episode !== undefined });
    if (episode !== undefined) router.push({ pathname: '/expedition', params: { episode: String(episode) } });
    else router.push({ pathname: '/maze', params: { slug: firstUncompleted(completed).slug, ...mazeRouteParams(settings) } });
  };

  return (
    <GradientBackground colors={ALBUM_THEME.sky} animated={false}>
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <View style={[SCREEN_STYLES.topBar, styles.header]}>
          {yard ? <BackButton size={44} noBack label="Назад в домик" onPress={() => {
            playSfx('click');
            ymReachGoal('house_area', { area: 'living' });
            setYard(false);
          }} /> : <BackButton size={44} />}
          <Text numberOfLines={1} style={[styles.title, width < 430 && { fontSize: yard ? 20 : 17 }]} accessibilityRole="header">
            {yard ? 'Двор и комнаты' : width < 520 ? 'Домик' : 'Домик котика'}
          </Text>
          {!yard && <Pressable accessibilityRole="button" accessibilityLabel="Призы путешествий"
            accessibilityState={{ selected: shelf }} onPress={toggleShelf}
            style={({ pressed }) => [styles.yard, styles.prizes, shelf && styles.selected, narrowHeader && styles.smallAction, pressed && styles.pressed]}>
            <JourneyMedal size={narrowHeader ? 23 : 30} />
            <Text style={[styles.label, narrowHeader && styles.smallLabel]}>Призы</Text>
          </Pressable>}
          {!yard && <Pressable accessibilityRole="button" accessibilityLabel="Двор и комнаты"
            style={({ pressed }) => [styles.yard, narrowHeader && styles.smallAction, pressed && styles.pressed]}
            onPress={() => {
              playSfx('click');
              ymReachGoal('house_area', { area: 'garden' });
              setYard(true);
            }}>
            <YardIcon kind="garden" size={narrowHeader ? 23 : 30} />
            <Text style={[styles.label, narrowHeader && styles.smallLabel]}>{width < 620 ? 'Двор' : 'Двор и комнаты'}</Text>
          </Pressable>}
          <MusicButton size={44} />
        </View>
        {yard ? <Yard width={width} height={height} garden={home.garden} skin={settings.skin}
          onSave={garden => {
            setHome(before => before ? { ...before, garden } : before);
            void saveGarden(garden);
          }} /> : <View style={[styles.content, useColumns && styles.wide]}>
          <PetRoom house={house} skin={settings.skin} width={sceneWidth} onDresser={() => selectTab('chests')} />
          <View style={[styles.panel, { width: panelWidth, maxHeight: useColumns ? '100%' : undefined }]}>
            {shelf ? <JourneyShelf key={home.prizes.total} selected={house} progress={home.prizes}
              onClose={toggleShelf} onPlay={playForPrize}
              onSelect={({ kind, index }) => {
                const next = { ...house };
                if (next[kind] === index) delete next[kind];
                else next[kind] = index;
                save(next);
              }} /> : <>
            <View style={styles.row}>
              {TABS.map(item => (
                <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: tab === item.id }}
                  accessibilityLabel={item.title} onPress={() => selectTab(item.id)}
                  style={({ pressed }) => [styles.tab, tab === item.id && styles.selected, pressed && styles.pressed]}>
                  <RoomIcon kind={item.id === 'friends' ? 'heart' : item.id === 'chests' && ready ? 'gift' : item.id} size={24} />
                  <Text numberOfLines={1} style={[styles.label, panelWidth < 300 && { fontSize: 12 }]}>{item.title}</Text>
                </Pressable>
              ))}
            </View>
            <ScrollView key={tab} style={styles.scroll}
              contentContainerStyle={[styles.controls, tab === 'room' && height < 590 && styles.compactRoom]}>
              {tab === 'friends' && (
                <KittenFriends paws={paws} today={last === dateKey()} hint={hint} setHint={setHint}
                  onDaily={() => {
                    if (leaving.current) return;
                    leaving.current = true;
                    playSfx('click');
                    router.replace({ pathname: '/maze', params: { slug: dailyLevel().slug, ...mazeRouteParams(settings) } });
                  }} />
              )}
              {tab === 'room' && (
                <>
                  {(Object.keys(OPTIONS) as Option[]).map(field => (
                    <View key={field} style={styles.row}>
                      <Text style={styles.label}>{OPTIONS[field].title}</Text>
                      {OPTIONS[field].values.map((title, i) => {
                        const need = field === 'toy' && TOYS[i]!.secrets > secrets ? TOYS[i]!.secrets :
                          field === 'furniture' && FURNITURE[i]!.paws > paws ? FURNITURE[i]!.paws : 0;
                        const active = (house[field] ?? 0) === i;
                        return (
                          <Pressable key={title} accessibilityRole="button" accessibilityState={{ selected: active }}
                            accessibilityLabel={`${OPTIONS[field].title} ${title}${need ? (field === 'furniture' ? ', нужно лапок ' : ', нужно секретов ') + need : ''}`}
                            onPress={() => choose(field, i)}
                            style={({ pressed }) => [styles.tile, active && styles.selected, pressed && styles.pressed]}>
                            <Choice field={field} id={i} />
                            {need > 0 && <View pointerEvents="none" style={styles.lock}>
                              <RoomIcon kind="lock" size={14} /><Text style={styles.lockLabel}>{need}</Text>
                            </View>}
                            {active && <Text style={styles.check}>✓</Text>}
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                  <Text style={styles.hint} accessibilityLiveRegion="polite">
                    {hint || (secrets < TOYS[TOYS.length - 1]!.secrets ? 'Ищи секреты и открывай игрушки' : 'Все игрушки дома!')}
                  </Text>
                </>
              )}
              {tab === 'chests' && (
                <>
                  <Text style={styles.heading}>Сокровища · {house.opened.length}/{STAGES.length}</Text>
                  <View style={styles.row}>
                    {STAGES.map(stage => {
                      const count = stageDoneCount(completed, stage.index);
                      const opened = house.opened.includes(stage.index);
                      const waiting = count === STAGE_SIZE && !opened;
                      return (
                        <Pressable key={stage.index} accessibilityRole="button"
                          accessibilityState={{ selected: stage.index === world }}
                          accessibilityLabel={opened ? `Поставить на тумбочку. ${TREASURES[stage.index]}` :
                            `${waiting ? 'Открыть сундук' : 'Сундук'}. ${stage.name}, ${count} из ${STAGE_SIZE}`}
                          style={({ pressed }) => [styles.chest, waiting && styles.ready, world === stage.index && styles.selected, pressed && styles.pressed]}
                          onPress={() => pickChest(stage.index)}>
                          {opened ? (
                            <Svg width={42} height={42} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
                              <Treasure id={stage.index} />
                            </Svg>
                          ) : <Chest id={stage.index} ready={waiting} />}
                          {waiting ? <RoomIcon kind="gift" size={16} /> : opened ? (
                            <BadgeIcon symbol={house.display === stage.index ? '✅' : '⭐'} size={17} />
                          ) : <Text style={styles.label}>{count}/{STAGE_SIZE}</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text style={styles.label} accessibilityLiveRegion="polite">{selected.name}{placed ? ` · ${TREASURES[world]}` : ''}</Text>
                  {todo ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Играть за сундук. ${todo.word}`} style={styles.action} onPress={chaseChest}>
                      <BadgeLabel symbol="▶" style={styles.heading}>{todo.letter} · {todo.word}</BadgeLabel>
                    </Pressable>
                  ) : (
                    <Pressable accessibilityRole="button" style={styles.action} onPress={() => {
                      // Повторный тап по «Открыть сундук» не убирает только что полученный приз.
                      if (Date.now() - openedAt.current < 600) return;
                      if (placed) { playSfx('click'); save({ ...house, display: null }); }
                      else pickChest(world);
                    }} accessibilityLabel={placed ? 'Вернуть цветок' : house.opened.includes(world) ? 'На тумбочку' : 'Открыть сундук'}>
                      <RoomIcon size={28} kind={placed ? 'plant' : 'gift'} />
                      <Text style={styles.heading}>{placed ? 'Вернуть цветок' : house.opened.includes(world) ? 'На тумбочку' : 'Открыть сундук'}</Text>
                    </Pressable>
                  )}
                </>
              )}
              {tab === 'cat' && (
                <>
                  <CoatChooser />
                  <View style={styles.iconLine}>
                    <Text style={styles.heading}>Наряды</Text>
                    <RoomIcon size={19} kind="star" />
                    <Text style={styles.heading}>{stars}</Text>
                  </View>
                  <View style={styles.skins}>
                    {CAT_SKINS.map(skin => {
                      const available = isSkinUnlocked(skin, stars);
                      return (
                        <Pressable key={skin.id} disabled={!available} accessibilityRole="button"
                          accessibilityLabel={`${skin.label}${available ? '' : ', нужно звёзд ' + skin.needStars}`}
                          accessibilityState={{ selected: settings.skin === skin.id, disabled: !available }}
                          onPress={() => {
                            playSfx('click');
                            setHome({ ...home, settings: { ...settings, skin: skin.id } });
                            void saveCatSkin(skin.id);
                          }}
                          style={[styles.skin, settings.skin === skin.id && styles.selected]}>
                          <AdventureSprite kind="cat" size={50} skin={skin.id} reduceMotion />
                          {available ? <Text style={styles.label}>{skin.label}</Text> :
                            <View style={styles.iconLine}>
                              <RoomIcon size={15} kind="lock" />
                              <Text style={styles.label}>{skin.needStars}</Text>
                              <RoomIcon size={14} kind="star" />
                            </View>}
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}
            </ScrollView>
            </>}
          </View>
        </View>}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 10, height: 52, width: '100%', maxWidth: 960, alignSelf: 'center', justifyContent: 'space-between' },
  yard: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, gap: 4, backgroundColor: t.brightGold,
    borderRadius: SIZES.radiusRound, borderWidth: 2, borderBottomWidth: 4, borderColor: t.toffee, ...SIZES.shadowSm },
  prizes: { backgroundColor: t.shell, borderColor: t.lagoon },
  smallAction: { flexDirection: 'column', justifyContent: 'center', gap: 0, paddingHorizontal: 2, width: 60 },
  smallLabel: { fontSize: 12, lineHeight: 14 },
  title: { color: t.lagoonEdge, fontWeight: '900', fontSize: 24 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 6 },
  wide: { flexDirection: 'row' },
  panel: { flexShrink: 1, minHeight: 0, borderRadius: SIZES.radiusXl, padding: 8, backgroundColor: t.parchment, ...SIZES.shadowLg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusMd, minHeight: 50, backgroundColor: t.shell, borderWidth: 2, borderColor: t.shell },
  iconLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: { fontSize: 13, fontWeight: '800', color: t.lagoonEdge, textAlign: 'center' },
  heading: { color: t.cocoa, fontSize: 16, fontWeight: '900', textAlign: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  controls: { gap: 4, paddingTop: 6, paddingBottom: 2 },
  compactRoom: { gap: 2, paddingTop: 2 },
  tile: { minWidth: 44, width: '17.5%', height: 44, borderRadius: SIZES.radiusSm, borderWidth: 2, borderColor: t.surfaceMuted, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', right: -2, bottom: -2, backgroundColor: t.lagoonEdge, color: t.surface, fontSize: 13, fontWeight: '900', borderRadius: SIZES.radiusRound, lineHeight: 17, width: 17, overflow: 'hidden', textAlign: 'center' },
  lock: { position: 'absolute', bottom: 1, flexDirection: 'row', alignItems: 'center', gap: 1, backgroundColor: t.parchment, borderRadius: SIZES.radiusSm, paddingHorizontal: 4 },
  lockLabel: { color: t.cocoa, fontSize: 12, fontWeight: '800' },
  hint: { color: t.lagoon, fontWeight: '700', fontSize: 13, textAlign: 'center' },
  chest: { flex: 1, minWidth: 44, alignItems: 'center', paddingVertical: 5, borderColor: t.surfaceMuted, borderWidth: 2, backgroundColor: t.surface, borderRadius: SIZES.radiusSm },
  action: { flexDirection: 'row', gap: 6, backgroundColor: t.honey, borderBottomWidth: 4, borderColor: t.toffee, minHeight: 46, justifyContent: 'center', borderRadius: SIZES.radiusRound },
  skins: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5 },
  skin: { alignItems: 'center', width: '31%', borderWidth: 2, borderColor: t.shell, backgroundColor: t.surface, borderRadius: SIZES.radiusMd, paddingVertical: 4 },
  ready: { backgroundColor: t.surfaceLight, borderColor: t.honey },
  selected: { backgroundColor: t.brightGold, borderColor: t.lagoon },
  pressed: { opacity: 0.7 },
});
