import { BadgeIcon, BadgeLabel, PhraseIcon, StarMeter } from '../components/BadgeIcon';
import FullscreenButton from '../components/FullscreenButton';
import { EXPEDITION_KEY, readProgress } from '../data/expedition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LightButton from '../components/maze/LightButton';
import { lightParams, type NightChoice } from '../utils/night';
import MenuBanner, { menuBannerHeight } from '../components/ads/MenuBanner';
import { Balloon } from '../components/Balloon';
import { ymReachGoal } from '../utils/metrikaGame';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import { PracticePanel } from '../components/maze/ListeningStop';
import MusicButton from '../components/MusicButton';
import BrandTitle from '../components/BrandTitle';
import { stageTheme, LEVELS, dailyLevel, dateKey, firstUncompleted, stageLevels, type LevelInfo } from '../data/levels';
import { RUN_SENTENCES, dailyRun, runWorld } from '../data/wordMaze';
import { waitingChest } from '../data/house';
import { CottageIcon } from '../components/house/RoomArt';
import CoatChooser from '../components/maze/CoatChooser';
import { CAT_SKINS, isSkinUnlocked, nextLockedSkin, totalStars, type CatSkinId } from '../data/catSkins';
import { AWARDS } from '../data/awards';
import { riddleFor } from '../data/riddles';
import {
  loadCompleted, loadStars, loadHouse, loadDifficulty, saveDifficulty, loadDogEnabled, saveDogEnabled,
  loadVoiceEnabled, saveVoiceEnabled, loadHintsEnabled, saveHintsEnabled, loadMagnetEnabled, saveMagnetEnabled,
  loadMazeTheme, saveMazeTheme, loadSniffEnabled, saveSniffEnabled, loadCatSkin, saveCatSkin, loadDailyDone,
  loadDailyStreak, loadRunCompleted, loadRunStars, loadFreeOrder, saveFreeOrder, loadNightChoice, saveNightChoice,
  loadWinterEnabled, saveWinterEnabled, loadWordGate, saveWordGate, loadVibration, saveVibration, loadSyllableMode,
  saveSyllableMode, resetAllProgress, loadAwards, loadBonusFishTotal, loadBonusShieldTotal, loadSecretTotal,
  type Difficulty, type AwardId,
} from '../utils/storage';
import ToyIcon from '../components/maze/ToyIcon';
import BackButton from '../components/BackButton';
import { AtlasIcon } from '../components/map/IslandArt';
import JourneyMap from '../components/JourneyMap';
import AdventureSprite from '../components/maze/AdventureSprite';
import { LinearGradient } from 'expo-linear-gradient';
import { areEffectsEnabled, setEffectsEnabled } from '../utils/audioEngine';
import { playSfx } from '../utils/sounds';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME, type MazeThemeSetting } from '../utils/theme';
import { SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

// ─────────────────────────────────────────────────────────
// Главное меню «Лабиринтов».
//
export default function MenuScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [extraWon, setExtraWon] = useState(0);
  const [chests, setChests] = useState<number[]>([]);
  /** Рейтинг уровней ★1–4: `{ [slug]: звёзды }` — показываем на карточках. */
  const [stars, setStars] = useState<Record<string, number>>({});
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [dogEnabled, setDogEnabled] = useState(true);
  const [effectsOn, setEffectsOn] = useState(areEffectsEnabled);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [hintsEnabled, setHintsEnabled] = useState(true);
  const [magnetEnabled, setMagnetEnabled] = useState(true);
  const [mazeTheme, setMazeTheme] = useState<MazeThemeSetting>('auto');
  const [sniffEnabled, setSniffEnabled] = useState(true);
  const [freeOrder, setFreeOrder] = useState(false);
  const [nightChoice, setNightChoice] = useState<NightChoice>('auto');
  const [winterEnabled, setWinterEnabled] = useState(false);
  const [wordGate, setWordGate] = useState(false);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [syllableMode, setSyllableMode] = useState(false);
  const [catSkin, setCatSkin] = useState<CatSkinId>('none');
  /** Дата последнего пройденного «Лабиринта дня» (`YYYY-MM-DD`). */
  const [dailyDone, setDailyDone] = useState('');
  /** Сколько дней подряд проходят «Лабиринт дня» и когда последний. */
  const [dailyStreak, setDailyStreak] = useState(0);
  const [dailyStreakLast, setDailyStreakLast] = useState('');
  /** Пройденные предложения «Словарного лабиринта» (второй режим). */
  const [runCompleted, setRunCompleted] = useState<Set<string>>(new Set());
  /** Звёзды «Словарного лабиринта»: `{ [id]: 1–3 }`. */
  const [runStars, setRunStars] = useState<Record<string, number>>({});
  /** Сводка для родительской зоны: награды, рыбки/щиты, секретики. */
  const [awards, setAwards] = useState<AwardId[]>([]);
  const [fishTotal, setFishTotal] = useState(0);
  const [shieldTotal, setShieldTotal] = useState(0);
  const [secretTotal, setSecretTotal] = useState(0);
  /**
   * Фильтр сетки по стадии. Три состояния:
   *  - `null` - «авто»: показываем мир следующего непройденного уровня
   *    (ребёнок сразу видит СВОИ шесть карточек, а не все 30 и скролл);
   *  - число - конкретный мир, выбранный тапом по карточке мира;
   *  - `'all'` - все 30 букв (кнопка «🗺️ Все»).
   */
  const { panel: section } = useLocalSearchParams<{ panel?: string }>();
  const panel = section === 'levels' || section === 'more' ? section : 'home';
  const [stageFilter, setStageFilter] = useState<number | null | 'all'>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Простой замок для родителей: без верного ответа настройки не открыть. */
  const [settingsGateOpen, setSettingsGateOpen] = useState(false);
  /** Выбор предложения «Словарного лабиринта» (второй режим). */
  const [runPickerOpen, setRunPickerOpen] = useState(false);
  /** Сброс прогресса: первый тап «взводит», второй - стирает. */
  const [practiceRevision, refreshPractice] = useState(0);
  const [resetArmed, setResetArmed] = useState(false);
  const playPulse = useRef(new Animated.Value(1)).current;
  /** «Погладить котика»: сердечко взлетает над логотипом. */
  const petAnim = useRef(new Animated.Value(0)).current;
  const [petting, setPetting] = useState(false);
  const petCat = useCallback(() => {
    playSfx('pet');
    setPetting(true);
    petAnim.setValue(0);
    Animated.timing(petAnim, { toValue: 1, duration: reduceMotion ? 200 : 750, useNativeDriver: true }).start(() => {
      // Колбэк может догнать уже размонтированное меню (уход на /maze):
      // тихо завершаемся, без setState в мёртвый компонент.
      if (aliveRef.current) setPetting(false);
    });
  }, [petAnim, reduceMotion]);

  /** Экран жив? Колбэки анимаций проверяют перед setState. */
  const aliveRef = useRef(true);

  /** Сброс прогресса в родительской зоне: подтверждение вторым тапом. */
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetProgress = useCallback(async () => {
    if (!resetArmed) {
      playSfx('click');
      setResetArmed(true);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    playSfx('correct');
    await resetAllProgress();
    refreshPractice(x => x + 1);
    setCompleted(new Set());
    setExtraWon(0);
    setChests([]);
    setStars({});
    setRunCompleted(new Set());
    setRunStars({});
    setDailyDone('');
    setDailyStreak(0);
    setDailyStreakLast('');
    setCatSkin('none');
    setAwards([]);
    setFishTotal(0);
    setShieldTotal(0);
    setSecretTotal(0);
    setResetArmed(false);
  }, [resetArmed]);

  // Уход из меню: взведённый «⚠️ Точно?» не должен стрелять в размонтированный
  // экран, а колбэк «погладить» - звать setState в мёртвый компонент.
  useEffect(() => () => {
    aliveRef.current = false;
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      playPulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(playPulse, { toValue: 1.04, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(playPulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playPulse, reduceMotion]);

  // Прогресс читаем при каждом возврате фокуса (после победы экран меню
  // остаётся смонтированным - mount-effect видел бы только нули).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void Promise.all([loadCompleted(), loadSecretTotal()]).then(async ([list, secrets]) => {
        const done = new Set(list);
        const house = await loadHouse(done, secrets);
        if (!alive) return;
        setCompleted(done);
        setChests(house.opened);
        setSecretTotal(secrets);
      });
      void loadStars().then((map) => {
        if (alive) setStars(map);
      });
      void loadDifficulty().then((d) => {
        if (alive) setDifficulty(d);
      });
      void loadDogEnabled().then((v) => {
        if (alive) setDogEnabled(v);
      });
      void loadVoiceEnabled().then((v) => { if (alive) setVoiceEnabled(v); });
      void loadHintsEnabled().then((v) => { if (alive) setHintsEnabled(v); });
      void loadMagnetEnabled().then((v) => { if (alive) setMagnetEnabled(v); });
      void loadMazeTheme().then((v) => { if (alive) setMazeTheme(v); });
      void loadSniffEnabled().then((v) => { if (alive) setSniffEnabled(v); });
      void loadFreeOrder().then((v) => { if (alive) setFreeOrder(v); });
      void AsyncStorage.getItem(EXPEDITION_KEY).then(raw => {
        if (alive) setExtraWon(readProgress(raw).won.length);
      }).catch(() => {});
      void loadNightChoice().then((v) => { if (alive) setNightChoice(v); });
      void loadWinterEnabled().then((v) => { if (alive) setWinterEnabled(v); });
      void loadWordGate().then((v) => { if (alive) setWordGate(v); });
      void loadVibration().then((v) => { if (alive) setVibrationEnabled(v); });
      void loadSyllableMode().then((v) => { if (alive) setSyllableMode(v); });
      void loadCatSkin().then((v) => { if (alive) setCatSkin(v); });
      void loadDailyDone().then((v) => { if (alive) setDailyDone(v); });
      void loadDailyStreak().then((s) => {
        if (!alive) return;
        setDailyStreak(s.count);
        setDailyStreakLast(s.last);
      });
      void loadRunCompleted().then((list) => { if (alive) setRunCompleted(new Set(list)); });
      void loadRunStars().then((map) => { if (alive) setRunStars(map); });
      void loadAwards().then((list) => { if (alive) setAwards(list); });
      void loadBonusFishTotal().then((n) => { if (alive) setFishTotal(n); });
      void loadBonusShieldTotal().then((n) => { if (alive) setShieldTotal(n); });
      return () => {
        alive = false;
      };
    }, []),
  );

  /**
   * Анти-даблтап навигации: ребёнок 2–7 лет тычет в карточку дважды-трижды
   * подряд, и без замка в стеке оказываются два одинаковых экрана (второй
   * «Назад» возвращает не в меню, а в ещё один такой же раунд). Замок на
   * 600 мс поглощает всю очередь быстрых нажатий.
   */
  const navLockRef = useRef(0);
  const navUnlockAt = useCallback(() => {
    const now = Date.now();
    if (now - navLockRef.current < 600) return false;
    navLockRef.current = now;
    return true;
  }, []);

  const startLevel = useCallback(
    (level: LevelInfo, secret = false, moon = false) => {
      if (!navUnlockAt()) return;
      playSfx('click');
      ymReachGoal('level_select', { level: level.number, secret, moon });
      router.push({ pathname: '/maze', params: { slug: level.slug, ...(secret && { bay: '1' }), difficulty, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0', hints: hintsEnabled ? '1' : '0', magnet: magnetEnabled ? '1' : '0', theme: mazeTheme, sniff: sniffEnabled ? '1' : '0', skin: catSkin, free: freeOrder ? '1' : '0', ...lightParams(nightChoice, moon), winter: winterEnabled ? '1' : '0', gate: wordGate ? '1' : '0', vibration: vibrationEnabled ? '1' : '0', syllable: syllableMode ? '1' : '0' } });
    },
    [catSkin, difficulty, dogEnabled, freeOrder, hintsEnabled, magnetEnabled, mazeTheme, navUnlockAt, nightChoice, router, sniffEnabled, syllableMode, vibrationEnabled, voiceEnabled, winterEnabled, wordGate],
  );

  const startRun = useCallback(
    (id: string) => {
      if (!navUnlockAt()) return;
      playSfx('click');
      router.push({
        pathname: '/maze-run',
        params: { id, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0', vibration: vibrationEnabled ? '1' : '0' },
      });
    },
    [dogEnabled, navUnlockAt, router, vibrationEnabled, voiceEnabled],
  );

  const next = firstUncompleted(completed);
  const daily = dailyLevel();
  const dailyIsDone = dailyDone === dateKey();
  const availableHeight = r.height - menuBannerHeight(r, 850);
  const compact = r.width < 610 || availableHeight < 745;
  const short = availableHeight < 405;
  const showSideBySide = short && r.width >= 480;
  const petSize = Math.round(Math.max(80, Math.min(244, r.width * 0.53, availableHeight * 0.36)));
  const gap = Math.min(24, Math.max(6, Math.floor(availableHeight * .029)));
  const openPanel = (next: typeof panel) => { playSfx('click'); router.setParams({ panel: next }); };
  const gift = waitingChest(completed, chests);
  const starsTotal = totalStars(stars);
  const nextSkin = nextLockedSkin(starsTotal);
  const allDone = completed.size >= LEVELS.length;
  /**
   * Стадия, чьи карточки сейчас в сетке. По умолчанию («авто») - мир
   * следующего непройденного уровня: ребёнок открывает «Уровни» и видит
   * свои шесть букв, а не все 30 и длинный скролл. Алфавит пройден - все.
   */
  const gridStage: number | null =
    stageFilter === 'all'
      ? null
      : stageFilter !== null
        ? stageFilter
        : allDone
          ? null
          : next.stage;
  const selection = gridStage === null ? LEVELS : stageLevels(gridStage);
  const target = allDone && stageFilter === null ? daily
    : selection.find(l => !completed.has(l.slug)) ?? selection[0] ?? next;
  const runStarTotal = Object.values(runStars).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);
  // Серия «жива», только если последний день - сегодня или вчера; иначе
  // показывать старое число было бы обманом.
  const yesterday = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  })();
  const streakAlive = dailyStreak > 0 && (dailyStreakLast === dateKey() || dailyStreakLast === yesterday) ? dailyStreak : 0;

  return (
    <GradientBackground landscape={winterEnabled ? 'winter' : gridStage ? stageTheme(gridStage) : 'meadow'}>
      <SafeAreaView style={styles.safe}>
        {!settingsOpen ? (
          <View style={styles.safe}>
            <ScrollView contentContainerStyle={styles.center} key={panel}>
              {panel === 'home' ? (
                <View style={[styles.content, { gap }]}>
                  <View style={styles.bar}>
                    <Pressable onPress={() => { playSfx('click'); setSettingsGateOpen(true); }}
                      accessibilityRole="button" accessibilityLabel="Показать настройки для родителей (с вопросом)"
                      style={styles.gear}>
                      <BadgeIcon symbol="⚙️" size={28} />
                    </Pressable>
                    <BrandTitle size={Math.min(62, (r.width - 126) / 7.6, r.height * 0.085)} showSlogan={false} />
                    <MusicButton size={46} />
                  </View>
                  <View style={[styles.hero, { gap: short ? 6 : gap }, showSideBySide && styles.horizontal]}>
                    <Pressable onPress={petCat} accessibilityRole="button" accessibilityLabel="Погладить котика">
                      <AdventureSprite kind="cat" skin={catSkin} state={petting ? 'happy' : 'idle'}
                        size={petSize} reduceMotion={reduceMotion} />
                      {petting && <Animated.View pointerEvents="none" style={[styles.petHeart, {
                        opacity: petAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
                        transform: [{ translateY: petAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -30] }) }],
                      }]}><BadgeIcon symbol="💖" size={25} /></Animated.View>}
                    </Pressable>
                    <View style={styles.playRow}>
                      <Animated.View style={{ transform: [{ scale: playPulse }] }}>
                        <Pressable onPress={() => startLevel(target)} accessibilityRole="button"
                          accessibilityLabel={`Играть: буква ${target.letter}, слово ${target.word}`}
                          style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
                          <LinearGradient colors={[APP_THEME.brightGold, APP_THEME.honey]} style={[styles.playFace, { width: compact ? Math.min(219, r.width - 126) : 262 }]}>
                            <BadgeLabel symbol="▶" size={compact ? 24 : 32} style={[styles.playTitle, { fontSize: compact ? 26 : 36 }]}>Играть</BadgeLabel>
                            <Text numberOfLines={1} style={[styles.playSub, r.width < 367 && { fontSize: 12 }]}>{allDone && stageFilter === null ? 'Лабиринт дня' : `Уровень ${target.number}`}</Text>
                          </LinearGradient>
                        </Pressable>
                      </Animated.View>
                      <LightButton launch size={compact ? 56 : 68} onPress={() => startLevel(target, false, true)} />
                    </View>
                  </View>
                  <View style={styles.dock}>
                    <Pressable onPress={() => openPanel('levels')} accessibilityLabel="Выбрать уровень" accessibilityRole="button"
                      style={({ pressed }) => [styles.mode, pressed && styles.pressed]}>
                      <AtlasIcon size={32} />
                      <Text style={styles.modeLabel}>Уровни</Text>
                    </Pressable>
                    <Pressable onPress={() => { if (navUnlockAt()) { playSfx('click'); router.push('/house'); } }}
                      accessibilityLabel={gift ? 'Открыть домик котика, ждёт сундук' : 'Открыть домик котика'} accessibilityRole="button"
                      style={({ pressed }) => [styles.mode, { backgroundColor: gift ? APP_THEME.brightGold : APP_THEME.surfaceLight }, pressed && styles.pressed]}>
                      {gift ? <ToyIcon kind="gift" size={32} /> : <CottageIcon size={32} />}
                      <Text style={styles.modeLabel}>Домик</Text>
                    </Pressable>
                    <Pressable onPress={() => openPanel('more')} accessibilityLabel="Ещё игры и альбом" accessibilityRole="button"
                      style={({ pressed }) => [styles.mode, pressed && styles.pressed]}>
                      <View style={styles.dots}>
                        {[0, 1, 2].map(n => <View key={n} style={styles.dot} />)}
                      </View>
                      <Text style={styles.modeLabel}>Ещё</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={[styles.content, { gap }]}>
                  <View style={styles.panelHeader}>
                    <BackButton size={46} noBack label="Назад в главное меню" onPress={() => openPanel('home')} />
                    <Text style={styles.panelHeading}>{panel === 'levels' ? 'Уровни' : 'Ещё'}</Text>
                  </View>
                  {panel === 'levels' ? (
                    <JourneyMap stage={gridStage} completed={completed} stars={stars} target={target} skin={catSkin} voice={voiceEnabled}
                      onPlay={startLevel} onSelect={index => { playSfx('click'); ymReachGoal('world_select', { stage: index ?? 'auto' }); setStageFilter(index); }} />
                  ) : (
                    <View style={styles.options}>
                      <Pressable onPress={() => {
                        if (!navUnlockAt()) return;
                        playSfx('click');
                        router.push('/expedition');
                      }} accessibilityRole="button" accessibilityLabel="Экспедиция. Пять новых миров и конструктор"
                        style={({ pressed }) => [styles.option, { backgroundColor: APP_THEME.brightGold }, pressed && styles.pressed]}>
                        <Balloon size={34} />
                        <Text style={styles.modeLabel}>Экспедиция</Text>
                        {!short && <Text style={styles.small}>{extraWon ? extraWon + '/30' : '5 миров · 30 игр'}</Text>}
                      </Pressable>
                      <Pressable onPress={() => { if (navUnlockAt()) { playSfx('click'); router.push('/album'); } }}
                        accessibilityLabel="Открыть альбом слов" accessibilityRole="button"
                        style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                        <ToyIcon kind="album" size={32} />
                        <Text style={styles.modeLabel}>Альбом</Text>
                        {!short && <View style={styles.modeTotal}><Text style={styles.small}>{completed.size}/{LEVELS.length} ·</Text><BadgeLabel symbol="⭐" style={styles.small} size={13}>{starsTotal}</BadgeLabel></View>}
                      </Pressable>
                      <Pressable onPress={() => { ymReachGoal('daily_open'); startLevel(daily); }} accessibilityRole="button"
                        accessibilityLabel={`Лабиринт дня. ${dailyIsDone ? 'Сегодня пройден' : riddleFor(daily.slug) ?? daily.word}`}
                        style={({ pressed }) => [styles.option, { backgroundColor: APP_THEME.parchment }, pressed && styles.pressed]}>
                        {dailyIsDone ? <BadgeIcon symbol="✅" size={32} /> : <ToyIcon kind="gift" size={32} />}
                        <Text style={styles.modeLabel}>Лабиринт дня</Text>
                        {!short && <BadgeLabel symbol={dailyIsDone ? '🔥' : undefined} size={14} numberOfLines={2} style={styles.small}>{dailyIsDone ? `Лапка в домике · ${streakAlive}` : compact ? 'Разгадать' : riddleFor(daily.slug)}</BadgeLabel>}
                      </Pressable>
                      <Pressable onPress={() => { playSfx('click'); ymReachGoal('run_picker'); setRunPickerOpen(true); }} accessibilityRole="button"
                        accessibilityLabel={`Словарный лабиринт: пройдено ${runCompleted.size} из ${RUN_SENTENCES.length} предложений. Выбрать предложение`}
                        style={({ pressed }) => [styles.option, { backgroundColor: APP_THEME.softMint }, pressed && styles.pressed]}>
                        <ToyIcon kind="run" size={32} />
                        <Text style={styles.modeLabel}>{compact ? 'Забег' : 'Словарный забег'}</Text>
                        {!short && <View style={styles.modeTotal}><Text style={styles.small}>{runCompleted.size}/{RUN_SENTENCES.length} ·</Text><BadgeLabel symbol="⭐" style={styles.small} size={13}>{runStarTotal}</BadgeLabel></View>}
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
            <MenuBanner contentWidth={850} />
          </View>
        ) : (
          <View style={styles.safe}>
            <Pressable onPress={() => { playSfx('click'); setSettingsOpen(false); setResetArmed(false); }}
              accessibilityRole="button" accessibilityLabel="Скрыть настройки для родителей" style={styles.close}>
              <Text style={styles.modeLabel}>‹  Вернуться к игре</Text>
            </Pressable>
            <ScrollView contentContainerStyle={styles.center} key="settings">
            <View style={styles.settingsCard}>
              <Text style={styles.settingsTitle}>Настройки</Text>
              <FullscreenButton />
              <Text style={styles.modeLabel}>Путешествие · {completed.size + extraWon} из 60</Text>
              <Text style={styles.small}>Лабиринты {completed.size}/30  ·  Экспедиция {extraWon}/30</Text>
              <Text style={styles.small}>{nightChoice === 'auto' ? 'Ночь иногда сменяет день' :
                nightChoice === 'night' ? 'Каждый лабиринт начинается ночью' : 'Каждый лабиринт начинается днём'}.
                {' '}Кнопка с луной меняет только одно задание.</Text>
              {/* Сводка прогресса для родителя: всё в одном месте. */}
              <View style={styles.statsGrid}>
                {[
                  { icon: '📖', value: `${completed.size}/${LEVELS.length}`, label: 'слов' },
                  { icon: '⭐', value: `${starsTotal}/${LEVELS.length * 4}`, label: 'звёзд' },
                  { icon: '🏆', value: `${awards.length}/${AWARDS.length}`, label: 'наград' },
                  { icon: '🤫', value: String(secretTotal), label: 'секретиков' },
                  { icon: '🏃', value: `${runCompleted.size}/${RUN_SENTENCES.length}`, label: 'фраз' },
                  { icon: '🔥', value: String(streakAlive), label: 'дней' },
                  { icon: '🐟', value: String(fishTotal), label: 'рыбок' },
                  { icon: '🫧', value: String(shieldTotal), label: 'щитов' },
                ].map((s) => (
                  <View key={s.label} style={styles.statCard} accessibilityRole="text" accessibilityLabel={`${s.label}: ${s.value}`}>
                    <BadgeIcon symbol={s.icon} size={20} />
                    <Text style={styles.statValue}>{s.value}</Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>
              <PracticePanel key={practiceRevision} />
              <View style={styles.difficultyRow}>
                <Text style={styles.difficultyLabel}>Сложность:</Text>
                <Pressable
                  onPress={() => {
                    playSfx('click');
                    setDifficulty('easy');
                    void saveDifficulty('easy');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Лёгкий уровень"
                  style={[
                    styles.difficultyPill,
                    difficulty === 'easy' && styles.difficultyPillActiveEasy,
                  ]}
                >
                  <Text style={[styles.difficultyPillText, difficulty === 'easy' && styles.difficultyPillTextActive]}>Лёгкий</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    playSfx('click');
                    setDifficulty('medium');
                    void saveDifficulty('medium');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Средний уровень"
                  style={[
                    styles.difficultyPill,
                    difficulty === 'medium' && styles.difficultyPillActiveMedium,
                  ]}
                >
                  <Text style={[styles.difficultyPillText, difficulty === 'medium' && styles.difficultyPillTextActive]}>Средний</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  playSfx('click');
                  const nextValue = !dogEnabled;
                  setDogEnabled(nextValue);
                  void saveDogEnabled(nextValue);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked: dogEnabled }}
                accessibilityLabel={dogEnabled ? 'Пёсик включён' : 'Пёсик выключен'}
                style={[styles.dogToggle, dogEnabled ? styles.dogToggleOn : styles.dogToggleOff]}
              >
                <BadgeLabel symbol={dogEnabled ? '🐶' : '🐾'} size={17} style={[styles.dogToggleText, !dogEnabled && styles.dogToggleTextOff]}>{dogEnabled ? 'Пёсик: есть' : 'Пёсик: выключен (для малышей)'}</BadgeLabel>
              </Pressable>

              <View style={styles.themeRow}>
                {([
                  { id: 'auto', icon: '🎨', label: 'Авто (стадия)', color: APP_THEME.accentBlue },
                  { id: 'candy', icon: '🍬', label: 'Конфеты', color: APP_THEME.accentPink },
                  { id: 'forest', icon: '🌿', label: 'Лес', color: APP_THEME.accentGreen },
                  { id: 'space', icon: '🌌', label: 'Космос', color: APP_THEME.accentViolet },
                  { id: 'castle', icon: '🏰', label: 'Замок', color: APP_THEME.accentPurple },
                ] as const).map((t) => {
                  const active = mazeTheme === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => { playSfx('click'); setMazeTheme(t.id); void saveMazeTheme(t.id); }}
                      accessibilityRole="button"
                      accessibilityLabel={`Тема ${t.label}`}
                      style={[styles.themePill, active && { backgroundColor: t.color, borderColor: t.color }]}
                    >
                      <BadgeLabel symbol={t.icon} size={17} style={[styles.themePillText, active && styles.themePillTextActive]}>{t.label}</BadgeLabel>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.themeHint}>«Авто» меняет мир вместе со стадией</Text>
              <View style={styles.modeTotal}>
                {['🐾', '🌿', '🍬', '🚀', '🏰'].map((symbol, i) => <React.Fragment key={symbol}>
                  {i > 0 && <BadgeIcon symbol="▶" size={11} />}
                  <BadgeIcon symbol={symbol} size={20} />
                </React.Fragment>)}
              </View>
              <View style={styles.miniTogglesRow}>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !voiceEnabled; setVoiceEnabled(nextValue); void saveVoiceEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: voiceEnabled }}
                  accessibilityLabel={voiceEnabled ? 'Голос включён' : 'Голос выключен'}
                  style={[styles.miniToggle, voiceEnabled && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol={voiceEnabled ? '🔊' : '🔇'} size={17} style={[styles.miniToggleText, voiceEnabled && styles.miniToggleTextOn]}>{voiceEnabled ? 'Голос: вкл' : 'Голос: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setEffectsEnabled(!effectsOn);
                    setEffectsOn(!effectsOn);
                    if (!effectsOn) playSfx('click');
                  }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: effectsOn }}
                  accessibilityLabel={effectsOn ? 'Эффекты включены' : 'Эффекты выключены'}
                  style={[styles.miniToggle, effectsOn && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol="✨" size={17} style={[styles.miniToggleText, effectsOn && styles.miniToggleTextOn]}>{effectsOn ? 'Эффекты: вкл' : 'Эффекты: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !hintsEnabled; setHintsEnabled(nextValue); void saveHintsEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: hintsEnabled }}
                  accessibilityLabel={hintsEnabled ? 'Подсказки включены' : 'Подсказки выключены'}
                  style={[styles.miniToggle, hintsEnabled && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol={hintsEnabled ? '💡' : '💤'} size={17} style={[styles.miniToggleText, hintsEnabled && styles.miniToggleTextOn]}>{hintsEnabled ? 'Подсказки: вкл' : 'Подсказки: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !magnetEnabled; setMagnetEnabled(nextValue); void saveMagnetEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: magnetEnabled }}
                  accessibilityLabel={magnetEnabled ? 'Магнит включён' : 'Магнит выключен'}
                  style={[styles.miniToggle, magnetEnabled && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol="🧲" size={17} style={[styles.miniToggleText, magnetEnabled && styles.miniToggleTextOn]}>{magnetEnabled ? 'Магнит: вкл' : 'Магнит: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !sniffEnabled; setSniffEnabled(nextValue); void saveSniffEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: sniffEnabled }}
                  accessibilityLabel={sniffEnabled ? 'Нюх включён' : 'Нюх выключен'}
                  style={[styles.miniToggle, sniffEnabled && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol="🐽" size={17} style={[styles.miniToggleText, sniffEnabled && styles.miniToggleTextOn]}>{sniffEnabled ? 'Нюх: вкл' : 'Нюх: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !freeOrder; setFreeOrder(nextValue); void saveFreeOrder(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: freeOrder }}
                  accessibilityLabel={freeOrder ? 'Свободный порядок букв включён' : 'Буквы собираются по порядку'}
                  style={[styles.miniToggle, freeOrder && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol={freeOrder ? '🔀' : '🔤'} size={17} style={[styles.miniToggleText, freeOrder && styles.miniToggleTextOn]}>{freeOrder ? 'Порядок: любой' : 'Порядок: строгий'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !wordGate; setWordGate(nextValue); void saveWordGate(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: wordGate }}
                  accessibilityLabel={wordGate ? 'Задания у звезды включены' : 'Задания у звезды выключены'}
                  style={[styles.miniToggle, wordGate && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol="📖" size={17} style={[styles.miniToggleText, wordGate && styles.miniToggleTextOn]}>{wordGate ? 'Задания: вкл' : 'Задания: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !syllableMode; setSyllableMode(nextValue); void saveSyllableMode(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: syllableMode }}
                  accessibilityLabel={syllableMode ? 'Чтение по слогам включено' : 'Чтение по слогам выключено'}
                  style={[styles.miniToggle, syllableMode && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol="🔡" size={17} style={[styles.miniToggleText, syllableMode && styles.miniToggleTextOn]}>{syllableMode ? 'Слоги: вкл' : 'Слоги: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !vibrationEnabled; setVibrationEnabled(nextValue); void saveVibration(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: vibrationEnabled }}
                  accessibilityLabel={vibrationEnabled ? 'Вибрация включена' : 'Вибрация выключена'}
                  style={[styles.miniToggle, vibrationEnabled && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol={vibrationEnabled ? '📳' : '📴'} size={17} style={[styles.miniToggleText, vibrationEnabled && styles.miniToggleTextOn]}>{vibrationEnabled ? 'Вибрация: вкл' : 'Вибрация: выкл'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => {
                    playSfx('click');
                    const next = nightChoice === 'auto' ? 'night' : nightChoice === 'night' ? 'day' : 'auto';
                    setNightChoice(next);
                    void saveNightChoice(next);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={'Освещение. ' + (nightChoice === 'auto' ? 'Иногда ночь' : nightChoice === 'night' ? 'Всегда ночь' : 'Всегда день')}
                  accessibilityHint="Нажмите, чтобы сменить время суток для следующих уровней"
                  style={[styles.miniToggle, nightChoice !== 'day' && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol={nightChoice === 'auto' ? '🌗' : nightChoice === 'night' ? '🌙' : '☀️'} size={17} style={styles.miniToggleText}>{nightChoice === 'auto' ? 'Иногда ночь' : nightChoice === 'night' ? 'Всегда ночь' : 'Всегда день'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !winterEnabled; setWinterEnabled(nextValue); void saveWinterEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: winterEnabled }}
                  accessibilityLabel={winterEnabled ? 'Зимнее событие включено' : 'Зимнее событие выключено'}
                  style={[styles.miniToggle, winterEnabled && styles.miniToggleOn]}
                >
                  <BadgeLabel symbol={winterEnabled ? '❄️' : '☀️'} size={17} style={[styles.miniToggleText, winterEnabled && styles.miniToggleTextOn]}>{winterEnabled ? 'Зима: вкл' : 'Зима: выкл'}</BadgeLabel>
                </Pressable>
              </View>

              {/* Гардероб котика: аксессуары за суммарные звёзды */}
              <View style={styles.wardrobeHeader}>
                <BadgeLabel symbol="🐱" style={styles.settingsTitle}>Гардероб котика</BadgeLabel>
                <BadgeLabel symbol="⭐" style={styles.wardrobeStars}>{starsTotal}</BadgeLabel>
              </View>
              <CoatChooser />
              <View style={styles.wardrobeRow}>
                {CAT_SKINS.map((s) => {
                  const skinUnlocked = isSkinUnlocked(s, starsTotal);
                  const active = catSkin === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => {
                        if (!skinUnlocked) { playSfx('wrong'); return; }
                        playSfx('click');
                        setCatSkin(s.id);
                        void saveCatSkin(s.id);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active, disabled: !skinUnlocked }}
                      accessibilityLabel={skinUnlocked ? `Котик: ${s.label}${active ? ', выбран' : ''}` : `${s.label}: нужно ${s.needStars} звёзд`}
                      style={[styles.skinPill, active && styles.skinPillActive, !skinUnlocked && styles.skinPillLocked]}
                    >
                      <AdventureSprite kind="cat" size={54} skin={s.id} reduceMotion />
                      <BadgeLabel symbol={skinUnlocked ? undefined : '⭐'} size={14} style={[styles.skinLabel, active && styles.skinLabelActive]}>
                        {skinUnlocked ? s.label : s.needStars}
                      </BadgeLabel>
                    </Pressable>
                  );
                })}
              </View>
              {nextSkin && (
                <BadgeLabel symbol="⭐" size={16} style={styles.wardrobeHint}>Ещё {nextSkin.needStars - starsTotal} до «{nextSkin.label}»</BadgeLabel>
              )}
              <Pressable
                onPress={resetProgress}
                accessibilityRole="button"
                accessibilityLabel={resetArmed ? 'Подтвердить сброс прогресса' : 'Сбросить прогресс'}
                style={[styles.resetBtn, resetArmed && styles.resetBtnArmed]}
              >
                <BadgeLabel symbol={resetArmed ? '⚠️' : '🗑️'} size={17} style={[styles.resetBtnText, resetArmed && styles.resetBtnTextArmed]}>{resetArmed ? 'Точно? Нажми ещё раз' : 'Сбросить прогресс'}</BadgeLabel>
              </Pressable>
              <Text style={styles.themeHint}>Настройки и тема останутся, прогресс - нет</Text>
            </View>
            </ScrollView>
          </View>
        )}

        {/* Замок родительской зоны: малыш 2–7 не решит пример уверенно,
            а взрослому это один тап. */}
        <Modal
          visible={settingsGateOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setSettingsGateOpen(false)}
        >
          <Pressable style={styles.modalRoot} onPress={() => setSettingsGateOpen(false)}>
            <Pressable style={styles.gateCard} onPress={() => {}}>
              <BadgeLabel symbol="🙋" style={styles.gateTitle}>Для взрослых</BadgeLabel>
              <Text style={styles.gateQuestion}>Сколько будет 4 + 3?</Text>
              <View style={styles.gateAnswers}>
                {[6, 7, 8].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => {
                      playSfx(n === 7 ? 'correct' : 'wrong');
                      setSettingsGateOpen(false);
                      if (n === 7) setSettingsOpen(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Ответ ${n}`}
                    style={({ pressed }) => [
                      styles.gateAnswer,
                      { transform: [{ scale: pressed ? 0.94 : 1 }] },
                    ]}
                  >
                    <Text style={styles.gateAnswerText}>{n}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.gateHint}>Настройки меняют игру для ребёнка</Text>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Выбор предложения «Словарного лабиринта»: звёзды и прогресс видны
            до старта, а не только в карточке победы. */}
        <Modal
          visible={runPickerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setRunPickerOpen(false)}
        >
          <Pressable style={styles.modalRoot} onPress={() => setRunPickerOpen(false)}>
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.runHeading}>
                <BadgeLabel symbol="🏃" style={styles.modalTitle}>Словарный лабиринт</BadgeLabel>
                <Text style={styles.modalSub}>Выбери предложение</Text>
              </View>
              {/* Забег дня: одно и то же предложение в этот день на всех
                  устройствах - короткий повод зайти ещё раз. */}
              <Pressable
                onPress={() => { setRunPickerOpen(false); startRun(dailyRun().id); }}
                accessibilityRole="button"
                accessibilityLabel={`Забег дня: ${dailyRun().text}`}
                style={({ pressed }) => [styles.dailyRunRow, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
              >
                <BadgeIcon symbol="🎁" size={27} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.dailyRunTitle}>Забег дня</Text>
                  <BadgeLabel symbol={Array.from(dailyRun().emoji)[0]} style={styles.runRowText}>{dailyRun().text}</BadgeLabel>
                </View>
                <BadgeIcon symbol="▶" size={21} />
              </Pressable>
              <ScrollView
                style={styles.runList}
                contentContainerStyle={styles.runListContent}
                showsVerticalScrollIndicator={false}
              >
                {RUN_SENTENCES.map((s) => {
                  const done = runCompleted.has(s.id);
                  const st = Math.max(0, Math.min(3, runStars[s.id] ?? 0));
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => {
                        setRunPickerOpen(false);
                        startRun(s.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${s.text}${done ? `, пройдено, ${st} из 3 звёзд` : ', ещё не пройдено'}`}
                      style={({ pressed }) => [
                        styles.runRow,
                        done && styles.runRowDone,
                        { transform: [{ scale: pressed ? 0.98 : 1 }] },
                      ]}
                    >
                      <PhraseIcon symbols={s.emoji} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.runRowText}>{s.text}</Text>
                        <Text style={styles.runRowSub}>{runWorld(s.id).title}{done ? ' · Пройдено' : ''}</Text>
                      </View>
                      <StarMeter value={Math.min(3, st)} total={3} size={15} />
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Pressable
                onPress={() => setRunPickerOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Закрыть выбор предложения"
                style={styles.modalCloseBtn}
              >
                <Text style={styles.modalCloseText}>Закрыть</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 7 },
  content: { alignItems: 'center', width: '100%', maxWidth: 850 },
  bar: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gear: { width: 46, height: 46, backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusRound,
    justifyContent: 'center', alignItems: 'center', ...SIZES.shadowMd },
  playRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  play: { borderWidth: 3, borderBottomWidth: 7, borderColor: APP_THEME.toffee, borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.honey, ...SIZES.shadowLg },
  playFace: { alignItems: 'center', paddingVertical: 8, borderRadius: SIZES.radiusRound, borderWidth: 3, borderColor: APP_THEME.parchment },
  playTitle: { fontWeight: '900', color: APP_THEME.cocoa },
  playSub: { fontSize: 14, fontWeight: '800', color: APP_THEME.cocoa },
  petHeart: { position: 'absolute', top: 0, right: 0 },
  pressed: { transform: [{ scale: 0.95 }] },
  hero: { alignItems: 'center', justifyContent: 'center' },
  horizontal: { flexDirection: 'row', gap: 16 },
  dock: { width: '100%', maxWidth: 414, flexDirection: 'row', gap: 10 },
  dots: { flexDirection: 'row', gap: 4, alignItems: 'center', height: 32 },
  dot: { width: 9, height: 9, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.lagoon },
  panelHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  panelHeading: { color: APP_THEME.lagoonEdge, backgroundColor: APP_THEME.mazePaper,
    fontSize: 21, fontWeight: '900', paddingHorizontal: 18, paddingVertical: 8,
    borderRadius: SIZES.radiusRound, overflow: 'hidden' },
  options: { width: '100%', maxWidth: 490, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  option: { width: '47%', alignItems: 'center', justifyContent: 'center', backgroundColor: APP_THEME.shell,
    padding: 10, gap: 5, borderColor: APP_THEME.surface, borderWidth: 2, borderBottomWidth: 5,
    borderRadius: SIZES.radiusLg, ...SIZES.shadowMd },
  mode: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: APP_THEME.shell,
    paddingHorizontal: 2, paddingVertical: 5, borderColor: APP_THEME.surface, borderWidth: 2, borderBottomWidth: 5,
    borderRadius: SIZES.radiusLg, ...SIZES.shadowMd },
  modeTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  modeLabel: { fontWeight: '900', fontSize: 15, textAlign: 'center', color: APP_THEME.lagoonEdge },
  small: { fontSize: 12, fontWeight: '600', textAlign: 'center', color: APP_THEME.lagoon },
  close: { alignSelf: 'center', marginTop: 6, backgroundColor: APP_THEME.parchment, padding: 14, borderRadius: SIZES.radiusLg, ...SIZES.shadowMd },
  wardrobeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingXs,
  },
  wardrobeStars: {
    color: APP_THEME.goldTextDark,
    fontWeight: '800',
    fontSize: 14,
  },
  wardrobeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  skinPill: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 68,
    minHeight: 64,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingSm,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surfaceLight,
  },
  skinPillActive: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  skinPillLocked: {
    opacity: 0.55,
    backgroundColor: APP_THEME.surfaceMuted,
  },
  skinLabel: {
    marginTop: 2,
    color: APP_THEME.textSecondary,
    fontWeight: '700',
    fontSize: 11,
    textAlign: 'center',
  },
  skinLabelActive: {
    color: APP_THEME.goldTextDark,
  },
  wardrobeHint: {
    color: APP_THEME.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  resetBtn: {
    marginTop: SIZES.paddingSm,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentRed,
    backgroundColor: APP_THEME.surface,
    paddingHorizontal: SIZES.paddingLg,
  },
  resetBtnArmed: {
    backgroundColor: APP_THEME.accentRed,
    borderColor: APP_THEME.danger,
  },
  resetBtnText: {
    color: APP_THEME.danger,
    fontWeight: '800',
    fontSize: 14,
  },
  resetBtnTextArmed: {
    color: APP_THEME.surface,
  },
  difficultyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    flexWrap: 'wrap',
  },
  difficultyLabel: {
    ...TEXT_STYLES.subtitle,
    fontSize: 14,
  },
  difficultyPill: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusRound,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  difficultyPillActiveEasy: {
    backgroundColor: APP_THEME.accentGreen,
    borderColor: APP_THEME.accentGreen,
  },
  difficultyPillActiveMedium: {
    backgroundColor: APP_THEME.accentBlue,
    borderColor: APP_THEME.accentBlue,
  },
  difficultyPillText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  difficultyPillTextActive: {
    // Тёмные чернила на яркой заливке: белый на зелёном/синем не проходит WCAG.
    color: APP_THEME.textOnColor,
  },
  dogToggle: {
    borderRadius: SIZES.radiusRound,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    ...SIZES.shadowSm,
  },
  dogToggleOn: {
    backgroundColor: APP_THEME.accentGreen,
    borderColor: APP_THEME.accentGreen,
  },
  dogToggleOff: {
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.borderWarm,
  },
  dogToggleText: {
    color: APP_THEME.textOnColor,
    fontWeight: 'bold',
    fontSize: 14,
  },
  dogToggleTextOff: {
    color: APP_THEME.textPrimary,
  },
  settingsCard: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    padding: SIZES.paddingMd,
    gap: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  settingsTitle: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
  },
  statCard: {
    minWidth: 68,
    paddingVertical: SIZES.paddingXs,
    paddingHorizontal: SIZES.paddingSm,
    alignItems: 'center',
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surfaceLight,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: APP_THEME.textMuted,
  },
  themeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  themePill: {
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  themePillActive: {
    backgroundColor: APP_THEME.accentBlue,
    borderColor: APP_THEME.accentBlue,
  },
  themePillText: { color: APP_THEME.textPrimary, fontWeight: '700', fontSize: 13 },
  themePillTextActive: { color: APP_THEME.textOnColor },
  themeHint: {
    color: APP_THEME.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  miniTogglesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  miniToggle: {
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  miniToggleOn: {
    backgroundColor: APP_THEME.accentGreen,
    borderColor: APP_THEME.accentGreen,
  },
  miniToggleText: { color: APP_THEME.textPrimary, fontWeight: '700', fontSize: 13 },
  miniToggleTextOn: { color: APP_THEME.textOnColor },
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    padding: SIZES.paddingLg,
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  runHeading: { alignItems: 'center', flexShrink: 0, width: '100%' },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  modalSub: {
    marginTop: 2,
    marginBottom: SIZES.paddingSm,
    fontSize: 13,
    fontWeight: '700',
    color: APP_THEME.textSecondary,
  },
  gateCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentPurple,
    padding: SIZES.paddingXl,
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  gateTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  gateQuestion: {
    marginTop: SIZES.paddingSm,
    fontSize: 24,
    fontWeight: '800',
    color: APP_THEME.accentBlueDark,
  },
  gateAnswers: {
    flexDirection: 'row',
    gap: SIZES.paddingMd,
    marginTop: SIZES.paddingLg,
  },
  gateAnswer: {
    minWidth: 64,
    minHeight: 56,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surfaceLight,
  },
  gateAnswerText: {
    fontSize: 24,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  gateHint: {
    marginTop: SIZES.paddingMd,
    fontSize: 12,
    fontWeight: '700',
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
  runList: {
    alignSelf: 'stretch',
  },
  runListContent: {
    gap: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
  },
  dailyRunRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    minHeight: 56,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
    marginBottom: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
  dailyRunTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.goldTextDark,
  },
  runRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    minHeight: 56,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
  },
  runRowDone: {
    borderColor: APP_THEME.accentGreen,
    backgroundColor: APP_THEME.surfaceLight,
  },
  runRowText: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  runRowSub: {
    marginTop: 1,
    fontSize: 11,
    fontWeight: '700',
    color: APP_THEME.textMuted,
  },
  modalCloseBtn: {
    minHeight: 44,
    minWidth: 44,
    marginTop: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.textMuted,
  },
});
