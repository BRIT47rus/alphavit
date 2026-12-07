import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import MusicButton from '../components/MusicButton';
import BrandTitle from '../components/BrandTitle';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS, STAGES, dailyLevel, dateKey, firstIncompleteStage, firstUncompleted, isStageComplete, stageDoneCount, stageLevels, type LevelInfo } from '../data/levels';
import { RUN_SENTENCES, dailyRun } from '../data/wordMaze';
import { CAT_SKINS, isSkinUnlocked, nextLockedSkin, totalStars, type CatSkinId } from '../data/catSkins';
import { AWARDS } from '../data/awards';
import { riddleFor } from '../data/riddles';
import { loadCompleted, loadStars, loadDifficulty, saveDifficulty, loadDogEnabled, saveDogEnabled, loadVoiceEnabled, saveVoiceEnabled, loadHintsEnabled, saveHintsEnabled, loadMagnetEnabled, saveMagnetEnabled, loadMazeTheme, saveMazeTheme, loadSniffEnabled, saveSniffEnabled, loadCatSkin, saveCatSkin, loadDailyDone, loadDailyStreak, loadRunCompleted, loadRunStars, loadFreeOrder, saveFreeOrder, loadNightEnabled, saveNightEnabled, loadWinterEnabled, saveWinterEnabled, loadWordGate, saveWordGate, loadVibration, saveVibration, loadSyllableMode, saveSyllableMode, resetAllProgress, loadAwards, loadBonusFishTotal, loadBonusShieldTotal, loadSecretTotal, type Difficulty, type AwardId } from '../utils/storage';
import { GAME_ART } from '../data/gameArt';
import { WORD_ART } from '../data/wordImages';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import { playSfx } from '../utils/sounds';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME, type MazeThemeSetting } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

// ─────────────────────────────────────────────────────────
// Главное меню «Лабиринтов» (после ввода пароля).
//
// Всё на одном экране - меньше тапов для ребёнка: брендовая шапка
// (кот-путешественник + цветной заголовок, как в меню Буквоша), баннер
// игры, большая кнопка «Играть» (первый непройденный уровень) и сетка
// 30 букв (как у печатных листов: буква + слово). Буквы окрашены
// палитрой азбуки (гласные тёплые, согласные холодные), пройденные -
// ⭐ с золотой рамкой, уровни с пёсиком помечены 🐶.
// ─────────────────────────────────────────────────────────

export default function MenuScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  /** Рейтинг уровней ★1–4: `{ [slug]: звёзды }` — показываем на карточках. */
  const [stars, setStars] = useState<Record<string, number>>({});
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [dogEnabled, setDogEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [hintsEnabled, setHintsEnabled] = useState(true);
  const [magnetEnabled, setMagnetEnabled] = useState(true);
  const [mazeTheme, setMazeTheme] = useState<MazeThemeSetting>('auto');
  const [sniffEnabled, setSniffEnabled] = useState(true);
  const [freeOrder, setFreeOrder] = useState(false);
  const [nightEnabled, setNightEnabled] = useState(false);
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
  const [stageFilter, setStageFilter] = useState<number | null | 'all'>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Простой замок для родителей: без верного ответа настройки не открыть. */
  const [settingsGateOpen, setSettingsGateOpen] = useState(false);
  /** Выбор предложения «Словарного лабиринта» (второй режим). */
  const [runPickerOpen, setRunPickerOpen] = useState(false);
  /** Сброс прогресса: первый тап «взводит», второй - стирает. */
  const [resetArmed, setResetArmed] = useState(false);
  const playPulse = useRef(new Animated.Value(1)).current;
  const floatA = useRef(new Animated.Value(0)).current;
  const floatB = useRef(new Animated.Value(0)).current;
  const floatC = useRef(new Animated.Value(0)).current;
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
    setCompleted(new Set());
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
      floatA.setValue(0);
      floatB.setValue(0);
      floatC.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(playPulse, { toValue: 1.04, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(playPulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    const mkFloat = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      );
    const a = mkFloat(floatA, 0);
    const b = mkFloat(floatB, 500);
    const c = mkFloat(floatC, 1000);
    loop.start(); a.start(); b.start(); c.start();
    return () => { loop.stop(); a.stop(); b.stop(); c.stop(); };
  }, [floatA, floatB, floatC, playPulse, reduceMotion]);

  // Прогресс читаем при каждом возврате фокуса (после победы экран меню
  // остаётся смонтированным - mount-effect видел бы только нули).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadCompleted().then((list) => {
        if (alive) setCompleted(new Set(list));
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
      void loadNightEnabled().then((v) => { if (alive) setNightEnabled(v); });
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
      void loadSecretTotal().then((n) => { if (alive) setSecretTotal(n); });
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
    (level: LevelInfo) => {
      if (!navUnlockAt()) return;
      playSfx('click');
      router.push({ pathname: '/maze', params: { slug: level.slug, difficulty, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0', hints: hintsEnabled ? '1' : '0', magnet: magnetEnabled ? '1' : '0', theme: mazeTheme, sniff: sniffEnabled ? '1' : '0', skin: catSkin, free: freeOrder ? '1' : '0', night: nightEnabled ? '1' : '0', winter: winterEnabled ? '1' : '0', gate: wordGate ? '1' : '0', vibration: vibrationEnabled ? '1' : '0', syllable: syllableMode ? '1' : '0' } });
    },
    [catSkin, difficulty, dogEnabled, freeOrder, hintsEnabled, magnetEnabled, mazeTheme, navUnlockAt, nightEnabled, router, sniffEnabled, syllableMode, vibrationEnabled, voiceEnabled, winterEnabled, wordGate],
  );

  const playNext = useCallback(() => {
    // Все 30 слов собраны - большая кнопка ведёт в «Лабиринт дня»,
    // а не молча начинает заново с «А».
    if (completed.size >= LEVELS.length) {
      startLevel(dailyLevel());
      return;
    }
    startLevel(firstUncompleted(completed));
  }, [completed, startLevel]);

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

  if (!unlocked) return null;

  const next = firstUncompleted(completed);
  const currentStage = firstIncompleteStage(completed);
  const daily = dailyLevel();
  const dailyIsDone = dailyDone === dateKey();
  const logoSide = r.s(r.isSmall ? 46 : 56);
  const starsTotal = totalStars(stars);
  const nextSkin = nextLockedSkin(starsTotal);
  const allDone = completed.size >= LEVELS.length;
  /**
   * Стадия, чьи карточки сейчас в сетке. По умолчанию («авто») - мир
   * следующего непройденного уровня: ребёнок открывает меню и сразу видит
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
  const visibleLevels = gridStage === null ? LEVELS : stageLevels(gridStage);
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
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: лого-кот + цветной заголовок + музыка */}
        <View style={[styles.topBar, { paddingHorizontal: r.padding }]}>
          <View style={styles.brandRow}>
            <Pressable
              onPress={petCat}
              accessibilityRole="button"
              accessibilityLabel="Погладить котика"
              style={[
                styles.logoBox,
                { width: logoSide, height: logoSide, borderRadius: logoSide * 0.32 },
              ]}
            >
              <Image
                source={GAME_ART.cat}
                style={styles.logoImg}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
              {petting && (
                <Animated.Text
                  pointerEvents="none"
                  style={[
                    styles.petHeart,
                    {
                      opacity: petAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
                      transform: [
                        { translateY: petAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) },
                        { scale: petAnim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.6, 1.2, 1] }) },
                      ],
                    },
                  ]}
                >
                  💖
                </Animated.Text>
              )}
            </Pressable>
            <BrandTitle size={r.s(r.isSmall ? 24 : 30)} />
          </View>
          <MusicButton />
        </View>
        <View pointerEvents="none" style={styles.fxLayer}>
          <Animated.Text style={[styles.floater, styles.floaterA, { transform: [{ translateY: floatA.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }, { rotate: floatA.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '8deg'] }) }] }]}>✨</Animated.Text>
          <Animated.Text style={[styles.floater, styles.floaterB, { transform: [{ translateY: floatB.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }, { rotate: floatB.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-10deg'] }) }] }]}>🌟</Animated.Text>
          <Animated.Text style={[styles.floater, styles.floaterC, { transform: [{ translateY: floatC.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) }, { rotate: floatC.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '12deg'] }) }] }]}>💫</Animated.Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: r.padding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Баннер игры: лабиринт-изгородь с золотой буквой */}
          <View style={[styles.heroCard, CARD_STYLES.bordered]}>
            <Image
              source={GAME_ART.hero}
              style={styles.heroImg}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              accessibilityLabel="Лабиринт-изгородь: котёнок у входа, в центре золотая буква"
            />
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>Следующее: {next.letter} · {next.word}</Text>
            </View>
          </View>

          {/* Прогресс */}
          <View style={styles.progressRow}>
            <View style={styles.starsChip}>
              <Text style={styles.starsText}>
                📖 {completed.size}/{LEVELS.length} слов
              </Text>
            </View>
            <Pressable
              onPress={() => { playSfx('click'); router.push('/album' as never); }}
              accessibilityRole="button"
              accessibilityLabel="Открыть альбом слов"
              style={styles.albumBtn}
            >
              <Text style={styles.albumBtnText}>🏆 Альбом</Text>
            </Pressable>
          </View>

          {/* Карта путешествия: миры-карточки вместо пилюль. Ребёнок видит
              «где я сейчас» (🐱), прогресс мира и полученные наклейки. */}
          <View style={styles.journey}>
            <Pressable
              onPress={() => { playSfx('click'); setStageFilter('all'); }}
              accessibilityRole="button"
              accessibilityLabel="Показать все 30 букв"
              accessibilityState={{ selected: stageFilter === 'all' }}
              style={[styles.journeyAll, stageFilter === 'all' && styles.journeyAllActive]}
            >
              <Text style={[styles.journeyAllText, stageFilter === 'all' && styles.journeyAllTextActive]}>🗺️ Все</Text>
            </Pressable>
            {STAGES.map((s) => {
              const done = stageDoneCount(completed, s.index);
              const complete = isStageComplete(completed, s.index);
              // Подсветка «ты здесь»: и в «авто», и при явном выборе мира.
              const active = gridStage === s.index;
              const current = s.index === currentStage && !complete;
              return (
                <Pressable
                  key={s.index}
                  onPress={() => { playSfx('click'); setStageFilter(s.index); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Мир ${s.name}: ${done} из 6 уровней${complete ? ', наклейка получена' : ''}`}
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.journeyCard,
                    active && styles.journeyCardActive,
                    complete && styles.journeyCardDone,
                    { transform: [{ scale: pressed ? 0.96 : 1 }] },
                  ]}
                >
                  <Text style={styles.journeyIcon}>{s.icon}</Text>
                  <Text style={styles.journeyName} numberOfLines={2}>{s.name}</Text>
                  <Text style={[styles.journeyProgress, complete && styles.journeyProgressDone]}>
                    {complete ? s.sticker : `${done}/6`}
                  </Text>
                  {current && <Text style={styles.journeyCat}>🐱</Text>}
                </Pressable>
              );
            })}
          </View>

          {/* Большая кнопка «Играть» — первое действие для ребёнка */}
          <Animated.View style={{ transform: [{ scale: playPulse }], width: '100%', maxWidth: 560 }}>
            <Pressable
              onPress={playNext}
              accessibilityRole="button"
              accessibilityLabel={allDone ? 'Все слова собраны. Играть в лабиринт дня' : `Играть: буква ${next.letter}, слово ${next.word}`}
              style={({ pressed }) => [
                styles.playButton,
                { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.9 : 1 },
              ]}
            >
              {allDone ? (
                <Text style={styles.playEmoji}>👑</Text>
              ) : WORD_ART[next.slug]?.image ? (
                <Image
                  source={WORD_ART[next.slug]!.image!}
                  style={styles.playWordArt}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <Text style={styles.playEmoji}>▶</Text>
              )}
              <View style={styles.playTexts}>
                <Text style={styles.playText}>{allDone ? 'Все слова собраны!' : 'Играть'}</Text>
                <Text style={styles.playSub}>
                  {allDone
                    ? '🎁 Лабиринт дня ждёт'
                    : `Буква ${next.letter} · ${next.word}${next.hasDog ? ' · с пёсиком' : ''}`}
                </Text>
              </View>
            </Pressable>
          </Animated.View>

          {/* Лабиринт дня: один и тот же на всех устройствах в этот день */}
          <Pressable
            onPress={() => startLevel(daily)}
            accessibilityRole="button"
            accessibilityLabel={dailyIsDone ? `Лабиринт дня: буква ${daily.letter}, слово ${daily.word}, сегодня пройден` : `Лабиринт дня. Загадка: ${riddleFor(daily.slug) ?? `буква ${daily.letter}, слово ${daily.word}`}`}
            style={({ pressed }) => [
              styles.dailyCard,
              dailyIsDone && styles.dailyCardDone,
              { transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <Text style={styles.dailyIcon}>{dailyIsDone ? '✅' : '🎁'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.dailyTitle}>Лабиринт дня</Text>
              {/* До прохождения ответ спрятан за загадкой - родитель или
                  старший ребёнок читает, малыш узнаёт слово в игре. */}
              <Text style={styles.dailySub}>
                {dailyIsDone
                  ? `${daily.letter} · ${daily.word} · сегодня пройден`
                  : riddleFor(daily.slug) ?? `${daily.letter} · ${daily.word}`}
              </Text>
              {streakAlive > 0 && (
                <View style={styles.streakDots} accessibilityLabel={`Серия: ${streakAlive} дней`}>
                  {Array.from({ length: 7 }).map((_, i) => (
                    <View key={i} style={[styles.streakDot, i < Math.min(7, streakAlive) && styles.streakDotOn]} />
                  ))}
                </View>
              )}
            </View>
            {streakAlive > 1 && (
              <Text
                style={styles.dailyStreak}
                accessibilityLabel={`Серия: ${streakAlive} дней подряд`}
              >
                🔥 {streakAlive}
              </Text>
            )}
            <Text style={styles.dailyArrow}>▶</Text>
          </Pressable>

          {/* Второй режим: «Словарный лабиринт» - слоги → слова → предложение */}
          <Pressable
            onPress={() => {
              playSfx('click');
              setRunPickerOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Словарный лабиринт: пройдено ${runCompleted.size} из ${RUN_SENTENCES.length} предложений. Выбрать предложение`}
            style={({ pressed }) => [styles.runCard, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Text style={styles.runIcon}>🏃</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.runTitle}>Словарный лабиринт</Text>
              <Text style={styles.runSub}>
                Слоги → слова → предложение · {runCompleted.size}/{RUN_SENTENCES.length}
                {runStarTotal > 0 ? ` · ⭐ ${runStarTotal}` : ''}
              </Text>
            </View>
            <Text style={styles.runArrow}>▶</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              playSfx('click');
              if (settingsOpen) {
                setSettingsOpen(false);
                return;
              }
              // Настройки меняют игру для ребёнка - открываем только через
              // простой вопрос взрослому, а не одним тапом малыша.
              setSettingsGateOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={settingsOpen ? 'Скрыть настройки для родителей' : 'Показать настройки для родителей (с вопросом)'}
            style={styles.settingsToggle}
          >
            <Text style={styles.settingsToggleText}>{settingsOpen ? '▾ Настройки для родителей' : '▸ Настройки для родителей 🔒'}</Text>
          </Pressable>

          {settingsOpen && (
            <View style={styles.settingsCard}>
              <Text style={styles.settingsTitle}>Настройки</Text>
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
                    <Text style={styles.statIcon}>{s.icon}</Text>
                    <Text style={styles.statValue}>{s.value}</Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>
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
                <Text style={[styles.dogToggleText, !dogEnabled && styles.dogToggleTextOff]}>{dogEnabled ? '🐶 Пёсик: есть' : '🐾 Пёсик: выключен (для малышей)'}</Text>
              </Pressable>

              <View style={styles.themeRow}>
                {([
                  { id: 'auto', label: '🎨 Авто (стадия)', color: APP_THEME.accentBlue },
                  { id: 'candy', label: '🍬 Конфеты', color: APP_THEME.accentPink },
                  { id: 'forest', label: '🌿 Лес', color: APP_THEME.accentGreen },
                  { id: 'space', label: '🌌 Космос', color: APP_THEME.accentViolet },
                  { id: 'castle', label: '🏰 Замок', color: APP_THEME.accentPurple },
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
                      <Text style={[styles.themePillText, active && styles.themePillTextActive]}>{t.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.themeHint}>«Авто» меняет мир вместе со стадией: 🐾 → 🌿 → 🍬 → 🚀 → 🏰</Text>
              <View style={styles.miniTogglesRow}>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !voiceEnabled; setVoiceEnabled(nextValue); void saveVoiceEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: voiceEnabled }}
                  accessibilityLabel={voiceEnabled ? 'Голос включён' : 'Голос выключен'}
                  style={[styles.miniToggle, voiceEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, voiceEnabled && styles.miniToggleTextOn]}>{voiceEnabled ? '🔊 Голос: вкл' : '🔇 Голос: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !hintsEnabled; setHintsEnabled(nextValue); void saveHintsEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: hintsEnabled }}
                  accessibilityLabel={hintsEnabled ? 'Подсказки включены' : 'Подсказки выключены'}
                  style={[styles.miniToggle, hintsEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, hintsEnabled && styles.miniToggleTextOn]}>{hintsEnabled ? '💡 Подсказки: вкл' : '💤 Подсказки: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !magnetEnabled; setMagnetEnabled(nextValue); void saveMagnetEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: magnetEnabled }}
                  accessibilityLabel={magnetEnabled ? 'Магнит включён' : 'Магнит выключен'}
                  style={[styles.miniToggle, magnetEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, magnetEnabled && styles.miniToggleTextOn]}>{magnetEnabled ? '🧲 Магнит: вкл' : '🧲 Магнит: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !sniffEnabled; setSniffEnabled(nextValue); void saveSniffEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: sniffEnabled }}
                  accessibilityLabel={sniffEnabled ? 'Нюх включён' : 'Нюх выключен'}
                  style={[styles.miniToggle, sniffEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, sniffEnabled && styles.miniToggleTextOn]}>{sniffEnabled ? '🐽 Нюх: вкл' : '🐽 Нюх: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !freeOrder; setFreeOrder(nextValue); void saveFreeOrder(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: freeOrder }}
                  accessibilityLabel={freeOrder ? 'Свободный порядок букв включён' : 'Буквы собираются по порядку'}
                  style={[styles.miniToggle, freeOrder && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, freeOrder && styles.miniToggleTextOn]}>{freeOrder ? '🔀 Порядок: любой' : '🔤 Порядок: строгий'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !wordGate; setWordGate(nextValue); void saveWordGate(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: wordGate }}
                  accessibilityLabel={wordGate ? 'Задания у звезды включены' : 'Задания у звезды выключены'}
                  style={[styles.miniToggle, wordGate && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, wordGate && styles.miniToggleTextOn]}>{wordGate ? '📖 Задания: вкл' : '📖 Задания: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !syllableMode; setSyllableMode(nextValue); void saveSyllableMode(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: syllableMode }}
                  accessibilityLabel={syllableMode ? 'Чтение по слогам включено' : 'Чтение по слогам выключено'}
                  style={[styles.miniToggle, syllableMode && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, syllableMode && styles.miniToggleTextOn]}>{syllableMode ? '🔡 Слоги: вкл' : '🔡 Слоги: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !vibrationEnabled; setVibrationEnabled(nextValue); void saveVibration(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: vibrationEnabled }}
                  accessibilityLabel={vibrationEnabled ? 'Вибрация включена' : 'Вибрация выключена'}
                  style={[styles.miniToggle, vibrationEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, vibrationEnabled && styles.miniToggleTextOn]}>{vibrationEnabled ? '📳 Вибрация: вкл' : '📴 Вибрация: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !nightEnabled; setNightEnabled(nextValue); void saveNightEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: nightEnabled }}
                  accessibilityLabel={nightEnabled ? 'Ночной режим включён' : 'Ночной режим выключен'}
                  style={[styles.miniToggle, nightEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, nightEnabled && styles.miniToggleTextOn]}>{nightEnabled ? '🌙 Ночь: вкл' : '☀️ Ночь: выкл'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => { playSfx('click'); const nextValue = !winterEnabled; setWinterEnabled(nextValue); void saveWinterEnabled(nextValue); }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: winterEnabled }}
                  accessibilityLabel={winterEnabled ? 'Зимнее событие включено' : 'Зимнее событие выключено'}
                  style={[styles.miniToggle, winterEnabled && styles.miniToggleOn]}
                >
                  <Text style={[styles.miniToggleText, winterEnabled && styles.miniToggleTextOn]}>{winterEnabled ? '❄️ Зима: вкл' : '☀️ Зима: выкл'}</Text>
                </Pressable>
              </View>

              {/* Гардероб котика: аксессуары за суммарные звёзды */}
              <View style={styles.wardrobeHeader}>
                <Text style={styles.settingsTitle}>🐱 Гардероб котика</Text>
                <Text style={styles.wardrobeStars}>⭐ {starsTotal}</Text>
              </View>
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
                      <Text style={styles.skinEmoji}>{s.emoji || '🐱'}</Text>
                      <Text style={[styles.skinLabel, active && styles.skinLabelActive]}>
                        {skinUnlocked ? s.label : `${s.needStars}⭐`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {nextSkin && (
                <Text style={styles.wardrobeHint}>
                  Ещё {nextSkin.needStars - starsTotal} ⭐ до «{nextSkin.label}»
                </Text>
              )}
              <Pressable
                onPress={resetProgress}
                accessibilityRole="button"
                accessibilityLabel={resetArmed ? 'Подтвердить сброс прогресса' : 'Сбросить прогресс'}
                style={[styles.resetBtn, resetArmed && styles.resetBtnArmed]}
              >
                <Text style={[styles.resetBtnText, resetArmed && styles.resetBtnTextArmed]}>
                  {resetArmed ? '⚠️ Точно? Нажми ещё раз' : '🗑️ Сбросить прогресс'}
                </Text>
              </Pressable>
              <Text style={styles.themeHint}>Настройки и тема останутся, прогресс - нет</Text>
            </View>
          )}

          {/* Сетка букв */}
          <Text style={styles.gridTitle}>
            {gridStage === null
              ? 'Или выбери букву'
              : `${STAGES[gridStage]!.icon} ${STAGES[gridStage]!.name}`}
          </Text>
          <View style={styles.grid}>
            {visibleLevels.map((level) => {
              const done = completed.has(level.slug);
              const tint = LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight;
              const ink = LETTER_INK[level.letter] ?? APP_THEME.accentBlueDark;
              const starCount = Math.max(1, Math.min(4, stars[level.slug] ?? 1));
              return (
                <Pressable
                  key={level.slug}
                  onPress={() => startLevel(level)}
                  accessibilityRole="button"
                  accessibilityLabel={`Буква ${level.letter}, слово ${level.word}${done ? `, пройдено, рейтинг ${starCount} из 4` : ''}${level.hasDog ? ', с пёсиком' : ''}`}
                  style={({ pressed }) => [
                    CARD_STYLES.base,
                    styles.letterCard,
                    {
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                      borderColor: done ? APP_THEME.accentGold : APP_THEME.borderWarm,
                      borderWidth: done ? 3 : 2,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.letterMedallion,
                      {
                        width: r.s(r.isSmall ? 40 : 44),
                        height: r.s(r.isSmall ? 40 : 44),
                        borderRadius: SIZES.radiusRound,
                        backgroundColor: tint,
                      },
                    ]}
                  >
                    <Text
                      adjustsFontSizeToFit
                      numberOfLines={1}
                      style={[styles.letter, { fontSize: r.s(r.isSmall ? 22 : 25), color: ink }]}
                    >
                      {level.letter}
                    </Text>
                  </View>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[styles.word, { fontSize: r.s(r.isSmall ? 11 : 13) }]}
                  >
                    {level.word}
                  </Text>
                  {done && (
                    <Text style={styles.cardStars}>
                      {Array.from({ length: starCount }, (_, i) => (i === 3 ? '🌟' : '⭐')).join('')}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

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
              <Text style={styles.gateTitle}>🙋 Для взрослых</Text>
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
              <Text style={styles.modalTitle}>🏃 Словарный лабиринт</Text>
              <Text style={styles.modalSub}>Выбери предложение</Text>
              {/* Забег дня: одно и то же предложение в этот день на всех
                  устройствах - короткий повод зайти ещё раз. */}
              <Pressable
                onPress={() => { setRunPickerOpen(false); startRun(dailyRun().id); }}
                accessibilityRole="button"
                accessibilityLabel={`Забег дня: ${dailyRun().text}`}
                style={({ pressed }) => [styles.dailyRunRow, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
              >
                <Text style={styles.runRowEmoji}>🎁</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dailyRunTitle}>Забег дня</Text>
                  <Text style={styles.runRowText}>{dailyRun().emoji} {dailyRun().text}</Text>
                </View>
                <Text style={styles.dailyRunArrow}>▶</Text>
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
                      <Text style={styles.runRowEmoji}>{s.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.runRowText}>{s.text}</Text>
                        <Text style={styles.runRowSub}>{done ? 'Пройдено' : 'Ещё не пройдено'}</Text>
                      </View>
                      <Text style={styles.runRowStars}>
                        {[1, 2, 3].map((i) => (i <= st ? '⭐' : '☆')).join('')}
                      </Text>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SIZES.paddingSm,
    paddingBottom: SIZES.paddingXs,
    gap: SIZES.paddingSm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    flexShrink: 1,
  },
  logoBox: {
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
    ...SIZES.shadowSm,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  petHeart: {
    position: 'absolute',
    top: -10,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 22,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: SIZES.paddingXl,
    gap: SIZES.paddingMd,
  },
  heroCard: {
    width: '100%',
    maxWidth: 560,
    aspectRatio: 2.15,
    overflow: 'hidden',
    borderRadius: SIZES.radiusLg,
    ...SIZES.shadowLg,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroBadge: {
    position: 'absolute',
    left: SIZES.paddingSm,
    bottom: SIZES.paddingSm,
    backgroundColor: APP_THEME.glassLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: APP_THEME.accentGold,
  },
  heroBadgeText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 12,
  },
  settingsToggle: {
    alignSelf: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    minHeight: 44,
    justifyContent: 'center',
  },
  settingsToggleText: {
    color: APP_THEME.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  playWordArt: {
    width: 54,
    height: 54,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  journey: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'stretch',
    gap: SIZES.paddingSm,
    width: '100%',
    maxWidth: 640,
  },
  journeyAll: {
    minHeight: 44,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  journeyAllActive: {
    backgroundColor: APP_THEME.accentBlue,
    borderColor: APP_THEME.accentBlue,
  },
  journeyAllText: {
    color: APP_THEME.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  journeyAllTextActive: {
    color: APP_THEME.textOnColor,
  },
  journeyCard: {
    position: 'relative',
    width: 102,
    minHeight: 92,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingXs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  journeyCardActive: {
    borderColor: APP_THEME.accentBlue,
    backgroundColor: APP_THEME.glassLight,
  },
  journeyCardDone: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
  },
  journeyIcon: {
    fontSize: 24,
  },
  journeyName: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 13,
  },
  journeyProgress: {
    color: APP_THEME.textSecondary,
    fontWeight: '800',
    fontSize: 12,
  },
  journeyProgressDone: {
    fontSize: 18,
  },
  journeyCat: {
    position: 'absolute',
    top: -10,
    right: -8,
    fontSize: 18,
  },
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
  skinEmoji: {
    fontSize: 26,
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
  starsChip: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowSm,
  },
  albumBtn: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowSm,
  },
  albumBtnText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  starsText: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 16,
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
  statIcon: { fontSize: 16 },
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
  streakDots: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
  },
  streakDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: APP_THEME.surfaceMuted,
  },
  streakDotOn: {
    backgroundColor: APP_THEME.accentDeepOrange,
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
  dailyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    width: '100%',
    maxWidth: 560,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    minHeight: 56,
    ...SIZES.shadowSm,
  },
  dailyCardDone: {
    borderColor: APP_THEME.accentGreen,
    backgroundColor: APP_THEME.surfaceLight,
  },
  dailyIcon: {
    fontSize: 26,
  },
  dailyTitle: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 15,
  },
  dailySub: {
    color: APP_THEME.textSecondary,
    fontWeight: '700',
    fontSize: 12,
    marginTop: 1,
  },
  dailyArrow: {
    color: APP_THEME.accentGreen,
    fontWeight: '800',
    fontSize: 16,
  },
  dailyStreak: {
    color: APP_THEME.accentDeepOrange,
    fontWeight: '800',
    fontSize: 14,
  },
  runCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    width: '100%',
    maxWidth: 560,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentBlue,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    minHeight: 56,
    ...SIZES.shadowSm,
  },
  runIcon: {
    fontSize: 26,
  },
  runTitle: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 15,
  },
  runSub: {
    color: APP_THEME.textSecondary,
    fontWeight: '700',
    fontSize: 12,
    marginTop: 1,
  },
  runArrow: {
    color: APP_THEME.accentBlue,
    fontWeight: '800',
    fontSize: 16,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingMd,
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingXl,
    width: '100%',
    maxWidth: 560,
    borderWidth: 3,
    borderColor: APP_THEME.surface,
    ...SIZES.shadowLg,
  },
  playEmoji: {
    // Тёмные чернила на ярком зелёном (6.3:1): белый давал только 2:1.
    color: APP_THEME.textOnColor,
    fontSize: 26,
    fontWeight: 'bold',
  },
  playTexts: {
    alignItems: 'flex-start',
  },
  playText: {
    color: APP_THEME.textOnColor,
    fontSize: 22,
    fontWeight: 'bold',
  },
  playSub: {
    color: APP_THEME.textOnColor,
    opacity: 0.85,
    fontSize: 13,
    marginTop: 2,
  },
  gridTitle: {
    ...TEXT_STYLES.subtitle,
    fontSize: 14,
    alignSelf: 'center',
    marginTop: SIZES.paddingXs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    width: '100%',
    maxWidth: 640,
  },
  letterCard: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 76,
    height: 88,
    borderWidth: 2,
    position: 'relative',
  },
  letterMedallion: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    ...TEXT_STYLES.title,
    fontWeight: 'bold',
  },
  cardStars: {
    fontSize: 10,
    lineHeight: 13,
    marginTop: 1,
    textAlign: 'center',
  },
  word: {
    ...TEXT_STYLES.muted,
    marginTop: 3,
  },
  fxLayer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
  },
  floater: {
    position: 'absolute',
    fontSize: 28,
    opacity: 0.75,
  },
  floaterA: { top: 90, left: 24 },
  floaterB: { top: 150, right: 28, fontSize: 32 },
  floaterC: { top: 260, left: 40, fontSize: 24 },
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
    maxHeight: '85%',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    padding: SIZES.paddingLg,
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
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
  dailyRunArrow: {
    color: APP_THEME.accentGreen,
    fontWeight: '800',
    fontSize: 16,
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
  runRowEmoji: {
    fontSize: 24,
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
  runRowStars: {
    fontSize: 12,
    letterSpacing: 1,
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
