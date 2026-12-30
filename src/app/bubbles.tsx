import { petWin } from '../utils/petRewards';
import { Speech } from '../utils/speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AdBanner from '../components/AdBanner';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize } from '../utils/rsyLayout';
import { useSubscriptionActive } from '../utils/subscription';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import FlyingCat from '../components/mascot/FlyingCat';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { trainerFinishStep, trainerLetterFromRoute, trainerReportError } from '../utils/trainer';
import { dailyLetterFromRoute, markDailyTaskDone } from '../utils/dailyTask';
import {
  journeyLetterFromRoute,
  journeyTaskIdFromRoute,
  markJourneyTask,
} from '../utils/journey';
import { reportLetterAnswer } from '../utils/letterStats';
import { whenRouteReady } from '../utils/routeGate';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME, BG_GRADIENT } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { addStars, updateBestScore } from '../utils/storage';
import { scheduleCloudSync } from '../utils/cloudSave';
import { isYandexPlatform, onPlatformPause } from '../utils/yandex';
import {
  letterWordsFor,
  type WordEntry,
  TARGET_HITS_PER_LETTER,
  WEATHERS,
  type Weather,
} from '../data/bubbles';
import { useLang } from '../i18n/language';
import { alphabetFor } from '../data/alphabetByLang';
import { shuffle } from '../utils/randomize';
import { getBuildWordImage } from '../data/buildWordImages';
import { preloadImageAssets } from '../utils/imagePrefetch';
import BubbleHud from '../components/bubbles/BubbleHud.web';
import BubbleGift from '../components/bubbles/BubbleGift.web';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { playLoop, type LoopHandle } from '../utils/audioEngine';
import {
  BASE_FRAME_MS,
  createBubble,
  randomTargetLetter,
  stepBubbles,
  type Bubble,
} from '../utils/bubblePhysics';
import { Image } from 'expo-image';
import BubbleView from '../components/bubbles/BubbleView';
import { SkiaStarBurstOnDemand as SkiaStarBurst } from '../components/skia/SkiaEffects';
import WeatherLayer from '../components/bubbles/WeatherLayer';
import EffectsLayer, {
  type Bolt,
  type Flash,
  type FlyEmoji,
  type GlowRing,
  type PopEffect,
  type Ring,
  type Shard,
} from '../components/bubbles/EffectsLayer';
import OverlayPanel from '../components/bubbles/OverlayPanel';
import CollectionModal from '../components/bubbles/CollectionModal';
import ReAnimated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PanResponder, Platform, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Праздничный «диско»-фон (2026-12-02, как в game): 5 кругов, оборот 360°
// за 1200 мс. Цвета - токены (accentBlue/Purple/Gold/Green, 5-й повтор).
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
] as const;

// ─── Декоративный ряд над баннером (декор «лес», запрос владельца
// 2026-12-02: больше предметов, разных размеров, чуть крупнее) ───
// Наборы по погоде; внутри набора эмодзи варьируются по кругу.
const DECO_GREEN = ['🌳', '🌲', '🌿', '🍄', '🌾', '🌷'] as const;
const DECO_AUTUMN = ['🌳', '🍂', '🍁', '🍄', '🌾'] as const;
const DECO_WINTER = ['🌲', '❄️'] as const;
/** Размеры декора (масштабируются r.s): разные по кругу, крупнее прежних 14 px. */
const DECO_SIZES = [17, 24, 19, 27, 16, 22, 26, 18, 23, 20, 28, 17] as const;
const DECO_COUNT = 22;

const COLLECTION_KEY = '@alphabet_bubbles_collection';
/** Через сколько минут игры предлагаем отдохнуть (настройка для родителей - по желанию) */
const SESSION_LIMIT_MS = 15 * 60 * 1000;
const TRANSITION_MS = 700;
const NEXT_ROUND_MS = 1700;
/**
 * Кнопка «Малыши» в шапке - переключатель облегчённого режима (правка
 * владельца 2026-11-17: индикатор-бейдж снова стал кликабельным тогглом).
 * По умолчанию игра идёт в полном объёме (7/10/14 шариков, рост с уровнем,
 * враги/молния/магнит); при включении «Малыши» - 4 шарика, крупнее, без
 * «опасных» и спецшариков. Состояние переживает перезапуск
 * (@alphabet_bubbles_toddler). Набор букв - полный алфавит (33 буквы),
 * см. randomTargetLetter() в utils/bubblePhysics.
 */
const TODDLER_KEY = '@alphabet_bubbles_toddler';
const TODDLER_COUNT = 4;
/** Крупнее обычных шариков - для самых маленьких */
const TODDLER_SIZE_SCALE = 1.15;
/** Вероятность появления волшебного квадрата (почти каждый раунд) */
const MAGIC_CHANCE = 0.9;
/** Шанс второго волшебного квадрата в том же раунде */
const DOUBLE_MAGIC_CHANCE = 0.3;

/**
 * Погода → записанная фраза в actions/ (все девять ярлыков записаны,
 * см. docs/audio-new-assets.md). Ключа нет в карте - остаётся TTS-ярлык.
 */
const WEATHER_VOICE: Record<string, string> = {
  sun: 'solnce',
  rain: 'dojd',
  snow: 'sneg',
  storm: 'molnii',
  winter: 'zima',
  autumn: 'osen',
  night: 'noch',
  fog: 'tuman',
  rainbow: 'raduga',
};

/**
 * Погода → фоновый луп assets/sounds/weather_*.mp3 (5 файлов по 15.000 с,
 * ffprobe 2026-11-02; те же файлы играют и в snake.tsx). Записаны только
 * sun/rain/snow/autumn/night - для storm/winter/fog/rainbow файла НЕТ:
 * null = тишина (остаются фраза-ярлык из WEATHER_VOICE и SFX 'rainbow').
 */
const WEATHER_LOOP_FILES: Record<string, number | null> = {
  sun: require('../../assets/sounds/weather_sunny.mp3'),
  rain: require('../../assets/sounds/weather_rain.mp3'),
  snow: require('../../assets/sounds/weather_snow.mp3'),
  storm: null,
  winter: null,
  autumn: require('../../assets/sounds/weather_autumn.mp3'),
  night: require('../../assets/sounds/weather_night.mp3'),
  fog: null,
  rainbow: null,
};

/**
 * Громкость лупов - ПО ЗАМЕРУ (Mmax, ffprobe ebur128), та же таблица, что
 * в snake.tsx: записи владельца сделаны на разных уровнях (rain на ~15 dB
 * громче night), плоский gain дал бы рваный фон. Цель −28 LUFS Mmax -
 * тихий фон поверх музыки (playLoop громкость из SOUND_PARAMS не читает).
 */
const WEATHER_LOOP_VOLUME: Record<string, number> = {
  sun: 0.274, // −16.77 → −28
  rain: 0.852, // −26.61 → −28
  snow: 0.199, // −13.98 → −28
  autumn: 0.672, // −24.54 → −28
  night: 0.153, // −11.72 → −28
};

type Overlay = 'pause' | 'rest' | null;

let uidCounter = 1;
const nextUid = () => uidCounter++;

async function saveJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    scheduleCloudSync();
  } catch {}
}

function persistBest(value: number) {
  if (value > 0) updateBestScore('bubblesScore', value);
}

export default function BubblesScreen() {
  const r = useResponsive();
  // r.s создаётся заново каждый рендер - стабилизируем, чтобы мемоизированные
  // слои (WeatherLayer и его частицы) не перерисовывались при каждом очке
  // Зависимость только r.scale достаточно: scale - число, и React сравнивает значения,
  // а не ссылки. Функция s использует только scale в замыкании.
  const s = useCallback((value: number) => Math.round(value * r.scale), [r.scale]);
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();
  // Режим тренажёра (utils/trainer.ts): цель зафиксирована, ошибки в раунд,
  // после праздника раунда - возврат на экран тренажёра
  const trainerParams = useLocalSearchParams<{
    trainer?: string;
    letter?: string;
    daily?: string;
    journey?: string;
    task?: string;
  }>();
  // Буква фиксируется при монтировании: автостарт раунда идёт на первом рендере
  const trainerLetter = trainerLetterFromRoute(trainerParams);
  // Задание дня (2026-12-09): раунд с буквой дня; после праздника раунда
  // задание закрывается (+2 звезды) и ведём назад в меню
  const dailyLetter = dailyLetterFromRoute(trainerParams);
  // Путь Буквоши (2026-12-09): задание «Поймай шарики с буквой» остановки
  const journeyLetter = journeyLetterFromRoute(trainerParams);
  const lang = useLang();
  const webGame = r.isWeb && lang === 'ru';
  const fixedLetter = webGame ? trainerLetter ?? dailyLetter ?? journeyLetter : trainerLetter;
  const journeyTask = journeyTaskIdFromRoute(trainerParams) ?? 'pop';
  /** Отмена голоса задания, ожидающего снятия оверлея загрузки (см. beginRound). */
  const readyVoiceCancelRef = useRef<() => void>(() => {});
  useEffect(() => () => readyVoiceCancelRef.current(), []);

  // ─── РАЗМЕРЫ ──────────────────────────────────────────
  const paddingH = r.padding;
  // Воздух в шапке (паттерн memory / game v2 / missing-letter / spot-it):
  // раньше кнопки «Назад»/«Музыка» стояли в полосе высотой ровно с кнопку
  // (topBarH = 44/52) и прилепали к верхнему краю (y = 0). Центрирование
  // внутри общих BackButton/MusicButton уже есть - прижим был снаружи.
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  // Панель режимов удалена (A/B/C) - её высота больше не резервируется:
  // всё место между шапкой и краем/баннером отдаётся полю шариков.
  const subscriptionActive = useSubscriptionActive();
  // РСЯ-полоса снизу на планшетах и десктопе вне Яндекс Игр (телефоны - без неё).
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsySize = adaptiveRsySize(r);
  // Отступ над баннером (детям не нажать по баннеру) + декор по погоде/сезону.
  // Полоса выше с волны 2026-12-02: декор крупнее и разного размера (до ~28 px).
  const stripH = r.s(30);
  const rsyAreaH = desktopRsy ? stripH + rsySize.height : 0;
  const bannerHeight = r.isWeb && !r.isMobilePhone && !subscriptionActive && !desktopRsy ? r.s(56) : 0;
  const [measuredFieldH, setMeasuredFieldH] = useState(0);
  // Портрет телефона: ряд задания (буква, счётчик, «Малыши») - отдельная строка
  // под шапкой, а не поверх неё: на 320 px он налезал на «Назад», «Паузу» и «Музыку».
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const twoRows = portraitPhone || (webGame && r.width < 510);
  const taskRowH = twoRows ? 48 : 0;
  const fieldH = measuredFieldH || Math.max(160, r.height - topBarH - taskRowH - bannerHeight - rsyAreaH);
  const screenW = r.width;

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const [toddler, setToddler] = useState(false);
  const [gift, setGift] = useState<WordEntry | null>(null);
  const missesRef = useRef(0);
  const [target, setTarget] = useState<string>(
    () => trainerLetter ?? dailyLetter ?? journeyLetter ?? randomTargetLetter(lang),
  );
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const [targetHits, setTargetHits] = useState(0);
  const [bubbleList, setBubbleList] = useState<Bubble[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [popEffects, setPopEffects] = useState<PopEffect[]>([]);
  const [flyEmojis, setFlyEmojis] = useState<FlyEmoji[]>([]);
  const [rings, setRings] = useState<Ring[]>([]);
  const [glowRings, setGlowRings] = useState<GlowRing[]>([]);
  const [flashes, setFlashes] = useState<Flash[]>([]);
  const [bolts, setBolts] = useState<Bolt[]>([]);
  const [shards, setShards] = useState<Shard[]>([]);
  const [comboText, setComboText] = useState('');
  const [weather, setWeather] = useState<Weather | null>(null);
  const [crossfadeColor, setCrossfadeColor] = useState<string>(BG_GRADIENT.colors[1]);
  const [introEmoji, setIntroEmoji] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [restCycle, setRestCycle] = useState(0);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [collection, setCollection] = useState<string[]>([]);
  // Дискотека победы (2026-12-02, как в game): вместо прежней белой вспышки
  // экрана (victoryFlash) - 5 градиентных кругов за контентом на 1200 мс.
  const [discoOn, setDiscoOn] = useState(false);
  /** Пауза платформы (Яндекс: game_api_pause) - отдельно от ручной паузы. */
  const [platformPaused, setPlatformPaused] = useState(false);

  const bubblesRef = useRef<Bubble[]>([]);
  const targetRef = useRef(target);
  targetRef.current = target;
  const transitioningRef = useRef(false);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const comboRef = useRef(0);
  comboRef.current = combo;
  const levelRef = useRef(1);
  levelRef.current = level;
  const hitsRef = useRef(0);
  const targetHitsRef = useRef(0);
  targetHitsRef.current = targetHits;
  const usedWordsRef = useRef<Set<string>>(new Set());
  const collectionRef = useRef<string[]>([]);
  const pausedRef = useRef(false);
  pausedRef.current = overlay !== null || collectionOpen || platformPaused;
  /** Праздник раунда (3-й целевой шарик): физика стоит, пока шарик надувается */
  const victoryRef = useRef(false);

  // Пауза площадки: останавливаем физику, но не сбрасываем раунд.
  useEffect(() => onPlatformPause(setPlatformPaused), []);
  const speedRef = useRef(1);
  const weatherFxRef = useRef({ speed: 1, gravity: 0 });
  const sizesRef = useRef({ screenW, fieldH });
  const handlePressRef = useRef<(b: Bubble) => void>(() => {});
  const gestureRef = useRef({ hit: new Set<number>(), ox: 0, oy: 0, lastX: 0, lastY: 0 });
  const fieldRef = useRef<View>(null);
  // Skia-брызги лопания (волна 5): точка последнего лопнувшего шарика (поле).
  const [skiaPop, setSkiaPop] = useState({ tick: 0, x: 0, y: 0 });
  // Голосовые последовательности (задание, погода, хлопок, спец-шарики):
  // cleanup экрана их отменяет - фраза не дочитывается на другом экране.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const weatherVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const popVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const specialVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const victoryVoiceRef = useRef<VoiceSequenceHandle | null>(null);

  const bubbleSize = r.isSmall
    ? Math.floor(Math.min(r.width, r.height) * 0.22)
    : r.isTablet
      ? Math.floor(Math.min(r.width, r.height) * 0.16)
      : Math.floor(Math.min(r.width, r.height) * 0.22);
  const bubbleSizeClamped = Math.max(
    40,
    Math.min(Math.round(bubbleSize * (toddler ? TODDLER_SIZE_SCALE : 1)), 110),
  );
  const bubbleFontSize = Math.floor(bubbleSizeClamped * 0.55);
  // Android (2026-12-10, решение владельца): в обычном режиме один шарик
  // меньше - физика на нативе гоняет полный объём поля 60 Гц, и на слабых
  // устройствах он важнее плотности. Режим «Малыши» и веб не трогаем.
  const androidCountTrim = Platform.OS === 'android' && !toddler ? 1 : 0;
  const baseCount = toddler
    ? TODDLER_COUNT
    : r.isSmall
      ? 7
      : r.isTablet
        ? 14 - androidCountTrim
        : 10 - androidCountTrim;
  const speedBase = (r.isSmall ? 0.9 : r.isTablet ? 2.0 : 1.4) * 0.9;

  const spawnConfigRef = useRef({
    toddler: false,
    lettersOnly: false,
    baseCount: 10,
    speed: 1,
    spawnSize: 60,
    allowEnemy: true,
    allowLightning: true,
  });
  spawnConfigRef.current = {
    toddler,
    lettersOnly: webGame && (toddler || !!fixedLetter),
    baseCount,
    speed: webGame && toddler ? 0.58 : speedBase,
    spawnSize: r.isSmall ? bubbleSizeClamped * 0.8 : bubbleSizeClamped,
    allowEnemy: !toddler,
    allowLightning: !toddler && !(webGame && fixedLetter),
  };

  // Обновляем ref через useEffect с правильными зависимостями
  useEffect(() => {
    speedRef.current = reduceMotion ? 0.35 : 1;
  }, [reduceMotion]);

  useEffect(() => {
    weatherFxRef.current = {
      speed: weather?.key === 'winter' ? 0.5 : 1,
      gravity: weather?.key === 'autumn' ? 0.02 : 0,
    };
  }, [weather?.key]);

  useEffect(() => {
    sizesRef.current = { screenW, fieldH };
  }, [screenW, fieldH]);

  /** Пульс трёх звёздочек при каждом попадании */
  const counterPulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      counterPulse.value = 1;
      return;
    }
    cancelAnimation(counterPulse);
    counterPulse.value = 1;
    counterPulse.value = withSequence(
      withTiming(1.12, { duration: 110 }),
      withTiming(1, { duration: 110 }),
    );
  }, [targetHits, counterPulse, reduceMotion]);

  const counterPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: counterPulse.value }],
  }));

  // Переходы погоды - Reanimated: общие значения анимируются без JS-таймеров
  const bgFade = useSharedValue(0);
  const weatherStyle = useAnimatedStyle(() => ({ opacity: reduceMotion ? 0 : bgFade.value }));
  const weatherFade = useSharedValue(0);
  const weatherIntro = useSharedValue(0);
  /** счётчик цепочек смены погоды - отменяет «устаревшие» шаги */
  const weatherSeqRef = useRef(0);

  // DEV-only: /bubbles?w=<ключ> - показать погоду принудительно (в проде вырезается).
  // С задержкой: авто-старт раунда сбрасывает погоду, должны успеть отработать оба.
  const weatherParam = useLocalSearchParams<{ w?: string }>().w;
  useEffect(() => {
    if (!__DEV__ || !weatherParam) return;
    const w = WEATHERS.find((x) => x.key === weatherParam);
    if (!w) return;
    const t = setTimeout(() => {
      setWeather(w);
      setIntroEmoji(null);
      weatherFade.value = 1;
    }, 600);
    return () => clearTimeout(t);
  }, [weatherParam, weatherFade]);

  // ─── ЗАГРУЗКА НАСТРОЕК ────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(TODDLER_KEY);
        if (raw) setToddler(JSON.parse(raw) === true);
      } catch {}
      try {
        const raw = await AsyncStorage.getItem(COLLECTION_KEY);
        if (raw) {
          const list = JSON.parse(raw) as string[];
          collectionRef.current = list;
          setCollection(list);
        }
      } catch {}
    })();
  }, []);

  // ─── ВЫБОР ЗАДАНИЯ И РАУНДЫ ───────────────────────────
  const [hintLetter, setHintLetter] = useState<string | null>(null);
  const hintToken = useRef(0);
  const taskToken = useRef(0);
  const speakTask = useCallback(
    (letter: string, delay: number) => {
      const token = ++taskToken.current;
      schedule(() => {
        if (token !== taskToken.current || targetRef.current !== letter || victoryRef.current || pausedRef.current) return;
        // Склейка: «Найди букву» (actions/) + имя буквы (bukvi/). Раньше это
        // был один TTS-вызов, и записанные фразы в задании не участвовали.
        taskVoiceRef.current = playVoiceSequence([
          { kind: 'action', key: 'naidybukvu', fallback: 'Найди букву' },
          { kind: 'letter', letter },
        ]);
      }, delay);
    },
    [schedule],
  );

  const repeatTarget = useCallback(() => {
    if (pausedRef.current || transitioningRef.current || victoryRef.current) return;
    const token = ++hintToken.current;
    const letter = targetRef.current;
    setHintLetter(letter);
    speakTask(letter, 0);
    schedule(() => {
      if (token === hintToken.current) setHintLetter(null);
    }, 2200);
  }, [schedule, speakTask]);

  const pickNewTarget = useCallback(
    (speechDelay = 700) => {
      setHintLetter(null);
      const others = alphabetFor(lang).ALPHABET.filter(letter => letter !== targetRef.current);
      const newTarget = webGame && others.length ? others[Math.floor(Math.random() * others.length)] : randomTargetLetter(lang);
      targetRef.current = newTarget;
      missesRef.current = 0;
      setTarget(newTarget);
      speakTask(newTarget, speechDelay);
      return newTarget;
    },
    [lang, speakTask, webGame],
  );

  const spawnBubbles = useCallback(
    (t: string, keepHits = 0) => {
      if (!keepHits) usedWordsRef.current.clear();
      const cfg = spawnConfigRef.current;
      const { screenW: sw, fieldH: fh } = sizesRef.current;
      const count = cfg.toddler ? cfg.baseCount : cfg.baseCount + (levelRef.current - 1) * 2;
      // Оставляем место для движения даже на высоких уровнях и маленьких экранах.
      const capacity = Math.max(4, Math.min(18, Math.floor(sw * fh * .36 / (cfg.spawnSize ** 2))));
      const total = (webGame ? Math.min(count, capacity) : count) - keepHits;
      const needed = TARGET_HITS_PER_LETTER - keepHits;
      const positions: { x: number; y: number }[] = [];
      const newBubbles: Bubble[] = [];
      for (let i = 0; i < total; i++) {
        // Минимум 3 шарика с нужной буквой (и хотя бы один «обманщик»)
        const b = createBubble({
          lang,
          target: t,
          forceTarget: i < needed && i < total - 1,
          lettersOnly: cfg.lettersOnly || (webGame && i === needed),
          excluded: positions,
          screenW: sw,
          fieldH: fh,
          bubbleSize: cfg.spawnSize,
          speed: webGame ? cfg.speed + (cfg.toddler ? 0 : Math.min(levelRef.current * .16, .8)) : cfg.speed + levelRef.current * 0.3,
          allowEnemy: cfg.allowEnemy && levelRef.current >= 3,
        });
        b.index = i; // Порядковый номер для каскадной анимации появления
        positions.push({ x: b.x + b.size / 2, y: b.y + b.size / 2 });
        newBubbles.push(b);
      }
      // Android (2026-12-10, решение владельца): максимум ОДНО событие-шарик
      // за раунд (погода/молния/магнит). Несколько событий сразу нагружали
      // слабые устройства (погода поднимает целый WeatherLayer, молния -
      // болты и кольца, магнит - притяжение всех целей) и роняли кадры.
      // Веб - прежняя логика (события могли совпадать).
      const oneEventPerRound = Platform.OS === 'android';
      // Волшебный квадрат с погодой 🌈 - почти каждый раунд, иногда два
      let magicCount = 0;
      if (!cfg.lettersOnly && Math.random() < MAGIC_CHANCE) magicCount = 1;
      if (magicCount === 1 && !oneEventPerRound && Math.random() < DOUBLE_MAGIC_CHANCE) {
        magicCount = 2;
      }
      for (let m = 0; m < magicCount; m++) {
        const candidates = newBubbles.filter((b) => b.type === 'normal' && !b.isTarget);
        if (candidates.length > (webGame ? 1 : 0)) {
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          pick.type = 'magic';
          pick.color = APP_THEME.accentPink;
          pick.size = Math.round(pick.size * 0.85);
          pick.magicWeather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
        }
      }
      // Молния ⚡ - примерно в 30% раундов (не в режиме малышей)
      let roundEventUsed = oneEventPerRound && magicCount > 0;
      if (cfg.allowLightning && !roundEventUsed && Math.random() < 0.3) {
        const candidates = newBubbles.filter((b) => b.type === 'normal' && !b.isTarget);
        if (candidates.length > (webGame ? 1 : 0)) {
          const m = candidates[Math.floor(Math.random() * candidates.length)];
          m.type = 'lightning';
          m.color = APP_THEME.accentAmber;
          m.size = Math.round(m.size * 0.85);
          // Молния всплывает вверх: медленная скорость, лёгкое покачивание
          m.vy = -(0.4 + Math.random() * 0.2);
          m.vx = (Math.random() - 0.5) * 0.3;
          m.upwardSpeed = 0.4 + Math.random() * 0.2;
          if (oneEventPerRound) roundEventUsed = true;
        }
      }
      // Магнит 🧲 - в 30% раундов, притягивает правильные буквы (не в режиме малышей)
      if (cfg.allowLightning && !roundEventUsed && Math.random() < 0.3) {
        const candidates = newBubbles.filter((b) => b.type === 'normal' && !b.isTarget);
        if (candidates.length > (webGame ? 1 : 0)) {
          const m = candidates[Math.floor(Math.random() * candidates.length)];
          m.type = 'magnet';
          m.color = APP_THEME.accentPurple;
          m.size = Math.round(m.size * 0.85);
        }
      }
      // Очерёдность появления, цвет и порядок клавиатурного фокуса не выдают ответ.
      const ordered = webGame ? shuffle(newBubbles) : newBubbles;
      ordered.forEach((bubble, i) => { bubble.index = i; });
      bubblesRef.current = ordered;
      setBubbleList(ordered);
    },
    [lang, webGame],
  );

  // ─── ЭФФЕКТЫ ──────────────────────────────────────────
  const showComboText = useCallback(
    (text: string) => {
      setComboText(text);
      schedule(() => setComboText(''), 800);
    },
    [schedule],
  );

  const addPopEffect = useCallback((x: number, y: number, color: string, emoji = '✨') => {
    // «Уменьшить движение» - эффекты лопания глушим (сбор эмодзи - addFlyEmoji - работает)
    if (reduceMotion) return;
    const id = nextUid();
    setPopEffects((prev) => [...prev, { id, x, y, color, emoji }]);
    // Удаляем после завершения анимации (600ms в PopEffectItem)
    schedule(() => setPopEffects((prev) => prev.filter((e) => e.id !== id)), 650);
  }, [schedule, reduceMotion]);

  const addShards = useCallback((x: number, y: number, color: string) => {
    if (reduceMotion) return;
    const id = nextUid();
    const parts = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
      const d = 52 + Math.random() * 34;
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d };
    });
    setShards((prev) => [...prev, { id, x, y, color, parts }]);
    // Удаляем после завершения анимации (480ms в ShardItem)
    schedule(() => setShards((prev) => prev.filter((s) => s.id !== id)), 500);
  }, [schedule, reduceMotion]);

  const addFlash = useCallback((x: number, y: number, color: string, size = 24) => {
    if (reduceMotion) return;
    const id = nextUid();
    setFlashes((prev) => [...prev, { id, x, y, color, size }]);
    // Удаляем после завершения анимации (160ms в FlashItem)
    schedule(() => setFlashes((prev) => prev.filter((f) => f.id !== id)), 210);
  }, [schedule, reduceMotion]);

  /** Шарик лопает с осколками и убирается с поля (раунд не перезапускается) */
  const popAndRemoveBubble = useCallback(
    (bubble: Bubble) => {
      // Иммутабельная копия, чтобы React.memo BubbleView увидел изменение
      const popping = { ...bubble, isPopping: true };
      bubblesRef.current = bubblesRef.current.map((b) => (b.id === bubble.id ? popping : b));
      setBubbleList(bubblesRef.current);
      addShards(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, bubble.color);
      addFlash(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, bubble.color, bubble.size * 0.55);
      // Skia-брызги (волна 5): светящиеся искры в центре лопнувшего шарика
      if (!reduceMotion) {
        setSkiaPop((prev) => ({
          tick: prev.tick + 1,
          x: bubble.x + bubble.size / 2,
          y: bubble.y + bubble.size / 2,
        }));
      }
      // Анимация исчезновения выполняется внутри BubbleView через Reanimated
      schedule(() => {
        bubblesRef.current = bubblesRef.current.filter((b) => b.id !== bubble.id);
        setBubbleList((prev) => prev.filter((b) => b.id !== bubble.id));
      }, 300);
    },
    [addShards, addFlash, schedule, reduceMotion],
  );

  // ─── КОЛЛЕКЦИЯ ЭМОДЗИ ─────────────────────────────────
  /**
   * Случайное слово с эмодзи для буквы.
   * В рамках раунда не повторяет уже использованные пары (используется usedWordsRef).
   */
  const pickWord = useCallback((letter: string): WordEntry => {
    const list = letterWordsFor(lang)[letter];
    if (!list || list.length === 0) return { word: letter, emoji: '🌟' };
    if (list.length === 1) return list[0];
    
    // Ключи вида «буква+слово» - для отслеживания использованных в раунде
    const allKeys = list.map((w) => `${letter}${w.word}`);
    const usedKeys = usedWordsRef.current;
    const available = list.filter((w) => !usedKeys.has(`${letter}${w.word}`));
    
    let pick: WordEntry;
    if (available.length === 0) {
      // Все слова для этой буквы уже использованы - сбрасываем и выбираем любое
      allKeys.forEach((k) => usedKeys.delete(k));
      pick = list[Math.floor(Math.random() * list.length)];
    } else {
      pick = available[Math.floor(Math.random() * available.length)];
    }
    
    usedKeys.add(`${letter}${pick.word}`);
    return pick;
  }, [lang]);

  const collectEmoji = useCallback((letter: string, emoji: string) => {
    const key = `${letter}${emoji}`;
    if (collectionRef.current.includes(key)) return;
    const next = [...collectionRef.current, key];
    collectionRef.current = next;
    setCollection(next);
    saveJson(COLLECTION_KEY, next);
  }, []);

  /** Из места лопнувшего целевого шарика вверх улетает подарок «на букву» и попадает в коллекцию */
  const addFlyEmoji = useCallback(
    (x: number, y: number, letter: string, emoji: string, word?: string) => {
      collectEmoji(letter, emoji);
      const id = nextUid();
      setFlyEmojis((prev) => [...prev, { id, x, y, emoji, word }]);
      // Удаляем после завершения анимации (1100ms в FlyEmojiItem)
      schedule(() => setFlyEmojis((prev) => prev.filter((e) => e.id !== id)), 1150);
    },
    [collectEmoji, schedule],
  );

  const addRing = useCallback((x: number, y: number, color: string) => {
    if (reduceMotion) return;
    const id = nextUid();
    setRings((prev) => [...prev, { id, x, y, color }]);
    // Удаляем после завершения анимации (550ms в RingItem)
    schedule(() => setRings((prev) => prev.filter((rr) => rr.id !== id)), 600);
  }, [schedule, reduceMotion]);

  const addGlowRing = useCallback((x: number, y: number, color: string, size = 50) => {
    if (reduceMotion) return;
    const id = nextUid();
    setGlowRings((prev) => [...prev, { id, x, y, color, size }]);
    // Удаляем после завершения анимации (380ms в GlowRingItem)
    schedule(() => setGlowRings((prev) => prev.filter((gr) => gr.id !== id)), 430);
  }, [schedule, reduceMotion]);

  // ─── ПОГОДА ───────────────────────────────────────────
  /**
   * Фоновый луп погоды (assets/sounds/weather_*.mp3) через playLoop
   * audioEngine. Дедуп строго по ключу: пока погода не сменилась, повторный
   * вызов (эффект пауз, возврат фокуса) ничего не делает - раньше
   * animateWeather и эффект пауз могли стартовать второй playLoop, и фонов
   * играли два.
   * Токен гонит «сменилась погода, пока буфер декодировался» - запоздавший
   * handle гасится и не остается играть на фоне (та же схема, что у
   * startWeatherSound в snake.tsx). Если playLoop вернул null (пауза,
   * свёрнутая вкладка, тумблер звука) ключ освобождается - следующий вызов
   * сможет повторить попытку.
   */
  const weatherLoopRef = useRef<LoopHandle | null>(null);
  const weatherLoopKeyRef = useRef<string | null>(null);
  const weatherLoopTokenRef = useRef(0);

  const stopWeatherLoop = useCallback(() => {
    weatherLoopTokenRef.current++;
    weatherLoopKeyRef.current = null;
    weatherLoopRef.current?.stop();
    weatherLoopRef.current = null;
  }, []);

  const startWeatherLoop = useCallback((key: string) => {
    if (weatherLoopKeyRef.current === key) return; // эта погода уже стартует/играет
    const src = WEATHER_LOOP_FILES[key];
    const token = ++weatherLoopTokenRef.current;
    weatherLoopKeyRef.current = key;
    weatherLoopRef.current?.stop();
    weatherLoopRef.current = null;
    if (src == null) return; // файла нет - тишина (фраза-ярлык играет отдельно)
    void playLoop(src, WEATHER_LOOP_VOLUME[key] ?? 0.08).then((handle) => {
      if (!handle) {
        // движок недоступен / реклама / фон / тумблер звука - вернём ключ,
        // чтобы следующий startWeatherLoop смог повторить попытку
        if (token === weatherLoopTokenRef.current) weatherLoopKeyRef.current = null;
        return;
      }
      if (token !== weatherLoopTokenRef.current) {
        // пока декодировался - погода сменилась / бросили / ушли с экрана
        handle.stop();
        return;
      }
      weatherLoopRef.current = handle;
    });
  }, []);

  /**
   * Плавная смена погоды: эффекты гаснут → фон перетекает → эффекты и интро
   * проявляются. Шаги - через `schedule()` (отменяются при уходе с экрана и
   * при новой смене погоды через weatherSeqRef), сами переходы - Reanimated.
   */
  const animateWeather = useCallback(
    (w: Weather | null) => {
      const seq = ++weatherSeqRef.current;
      const nextColors = w ? w.colors : BG_GRADIENT.colors;
      const fadeOutMs = w ? 500 : 600;
      if (w) {
        // Голосом называем погоду - дети не читают интро-эмодзи. Все девять
        // ярлыков записаны в actions/ (WEATHER_VOICE), иначе - прежний TTS.
        const key = WEATHER_VOICE[w.key];
        const label = w.label.replace('!', '').trim();
        weatherVoiceRef.current = playVoiceSequence([
          key ? { kind: 'action', key, fallback: label } : { kind: 'tts', text: label },
        ]);
        // Радуга - «вау»-погода: короткий звенящий аккорд вторит голосу
        // (файлы rainbows появились 2026-10-30).
        if (w.key === 'rainbow') playSfx('rainbow');
        // Атмосферный фон погоды (для погод без файла - тихо). Файл есть
        // только у sun/rain/snow/autumn/night - см. WEATHER_LOOP_FILES.
        startWeatherLoop(w.key);
      } else {
        // Погода гаснет в конце раунда - фон тоже замолкает.
        stopWeatherLoop();
      }
      weatherFade.value = withTiming(0, { duration: fadeOutMs });
      schedule(() => {
        if (seq !== weatherSeqRef.current) return;
        setCrossfadeColor(nextColors[1]);
        bgFade.value = withTiming(1, { duration: 400 });
        schedule(() => {
          if (seq !== weatherSeqRef.current) return;
          setWeather(w);
          bgFade.value = withTiming(0, { duration: 550 });
          if (w) {
            weatherFade.value = withTiming(1, { duration: 700 });
            setIntroEmoji(w.emoji);
            weatherIntro.value = 0;
            weatherIntro.value = withSequence(
              withSpring(1, { damping: 12, stiffness: 140, mass: 0.8 }),
              withDelay(700, withTiming(0, { duration: 400 })),
            );
            schedule(() => {
              if (seq === weatherSeqRef.current) setIntroEmoji(null);
            }, 1900);
          }
        }, 400);
      }, fadeOutMs);
    },
    [schedule, bgFade, weatherFade, weatherIntro, startWeatherLoop, stopWeatherLoop],
  );

  const resetWeather = useCallback(() => {
    weatherSeqRef.current++;
    setWeather(null);
    setIntroEmoji(null);
    stopWeatherLoop();
    cancelAnimation(bgFade);
    cancelAnimation(weatherFade);
    cancelAnimation(weatherIntro);
    bgFade.value = 0;
    weatherFade.value = 0;
    weatherIntro.value = 0;
  }, [bgFade, weatherFade, weatherIntro, stopWeatherLoop]);

  const currentWeatherKey = weather?.key;
  // Луп погоды vs паузы: пауза/отдых/платформенная пауза/коллекция - стоп;
  // вернулись к игре - луп той же погоды снова играет. Дедуп по ключу в
  // startWeatherLoop не даёт перезапускать его зря между рендерами.
  useEffect(() => {
    const paused = overlay !== null || platformPaused || collectionOpen;
    if (paused) {
      stopWeatherLoop();
    } else if (currentWeatherKey) {
      startWeatherLoop(currentWeatherKey);
    }
  }, [overlay, platformPaused, collectionOpen, currentWeatherKey, startWeatherLoop, stopWeatherLoop]);

  // ─── ЛОГИКА РАУНДА ────────────────────────────────────
  /** Засчитать один лопнутый цель-шарик; после последнего - новая буква и новый раунд */
  const registerTargetHit = useCallback(() => {
    if (transitioningRef.current) return;
    const next = targetHitsRef.current + 1;
    if (next >= TARGET_HITS_PER_LETTER) {
      targetHitsRef.current = next;
      setTargetHits(next);
      schedule(() => {
        targetHitsRef.current = 0;
        setTargetHits(0);
      }, 500);
      showComboText('Все лопнули! 🎉');
      // Погода держалась до конца раунда - при смене буквы гаснет
      animateWeather(null);
      transitioningRef.current = true;
      setIsTransitioning(true);
      pickNewTarget(NEXT_ROUND_MS);
      schedule(() => {
        spawnBubbles(targetRef.current);
        transitioningRef.current = false;
        setIsTransitioning(false);
      }, TRANSITION_MS);
    } else {
      targetHitsRef.current = next;
      setTargetHits(next);
    }
  }, [schedule, showComboText, pickNewTarget, spawnBubbles, animateWeather]);

  // ─── ПРАЗДНИК РАУНДА ──────────────────────────────────
  /**
   * Фаза C+D победы: все шарики разом лопаются, затем новый раунд.
   * Один playSfx('pop') на всё поле - иначе 10 лопаний звучат «кашей».
   * Эмодзи коллекции собирается от центра (шарик уже переехал туда).
   */
  const popAllVictory = useCallback(
    (big: Bubble, reward?: WordEntry) => {
      const sw = sizesRef.current.screenW;
      const fh = sizesRef.current.fieldH;
      const cx = sw / 2;
      const cy = fh / 2;
      playSfx('pop');
      addShards(cx, cy, big.color);
      addPopEffect(cx, cy, big.color, '✨');
      // Конфетти праздника: эмодзи разлетаются по полю (гейт - в addPopEffect)
      for (const emoji of ['🎉', '🎊', '⭐', '🌟', '💖', '🎈', '✨']) {
        addPopEffect(
          cx + (Math.random() - 0.5) * sw * 0.6,
          cy + (Math.random() - 0.5) * fh * 0.5,
          APP_THEME.accentGold,
          emoji,
        );
      }
      let holdMs = 320;
      if (reward) {
        collectEmoji(big.letter, reward.emoji);
        setGift(reward);
        victoryVoiceRef.current = playVoiceSequence([{ kind: 'word', word: reward.word }]);
        holdMs = Math.max(NEXT_ROUND_MS, victoryVoiceRef.current.totalMs + 200);
      } else {
        const entry = pickWord(big.letter);
        addFlyEmoji(cx, cy, big.letter, entry.emoji, entry.word);
      }
      // isInflating остаётся true: popStyle сжимает большой шарик в ноль
      // (итоговый scale = winScale × popScale → 0), остальные - обычные
      bubblesRef.current = bubblesRef.current.map((b) => {
        if (b.id === big.id) return { ...b, isPopping: true };
        if (b.isPopping) return b;
        return { ...b, isPopping: true, popFade: true };
      });
      setBubbleList(bubblesRef.current);
      // Фаза D - новый раунд сразу после угасания старых (320 мс, взрыв 300):
      // новая буква и шарики появляются вместе и плавно проявляются - без пустого поля.
      schedule(() => {
        setGift(null);
        victoryRef.current = false;
        transitioningRef.current = false;
        if (trainerLetter) {
          trainerFinishStep();
          router.back();
          return;
        }
        // Задание дня: раунд с буквой дня выполнен (+2 звезды) - назад в меню
        // (запись ждём: иначе меню перечитает звёзды до записи)
        if (dailyLetter) {
          void markDailyTaskDone(dailyLetter).then(() => router.back());
          return;
        }
        // Путь Буквоши: задание «Шарики» остановки закрыто - назад на карту
        if (journeyLetter) {
          void markJourneyTask(journeyLetter, journeyTask).then(() => router.back());
          return;
        }
        setIsTransitioning(true);
        targetHitsRef.current = 0;
        setTargetHits(0);
        const next = pickNewTarget(350);
        spawnBubbles(next);
        schedule(() => setIsTransitioning(false), 700);
      }, holdMs);
    },
    [schedule, addShards, addPopEffect, addFlyEmoji, collectEmoji, pickWord, pickNewTarget, spawnBubbles, trainerLetter, dailyLetter, journeyLetter, journeyTask, router],
  );

  /**
   * Праздник раунда (3-й целевой шарик, тапом): шарик НЕ лопается сразу.
   * Фаза A - надувание до ~90 % меньшей стороны экрана с переездом в центр
   * поля (400 мс, анимирует BubbleView); физика стоит (victoryRef).
   * Фаза B - голос «Буква X» записями (actions/bukva + bukvi/).
   * Дальше popAllVictory ждёт конца записи (+200 мс) - не фикс-таймер.
   * Награды и рекорд пишутся до анимации: уход ребёнка во время надувания
   * ничего не теряет.
   */
  const startVictory = useCallback(
    (bubble: Bubble) => {
      transitioningRef.current = true;
      victoryRef.current = true;
      targetHitsRef.current = TARGET_HITS_PER_LETTER;
      setTargetHits(TARGET_HITS_PER_LETTER);
      const reward = webGame ? pickWord(bubble.letter) : undefined;
      if (reward) {
        taskToken.current++;
        setHintLetter(null);
        setComboText('');
        const image = getBuildWordImage(reward.word);
        if (image != null) void preloadImageAssets([image]);
      } else {
        showComboText('Все лопнули! 🎉');
      }
      // Погода держалась до конца раунда - при смене буквы гаснет
      animateWeather(null);
      const sw = sizesRef.current.screenW;
      const fh = sizesRef.current.fieldH;
      // Дискотека-праздник (2026-12-02, как в game) вместо прежней белой
      // вспышки victoryFlash: 5 градиентных кругов за контентом, 1200 мс,
      // снимает себя по onDone. «Моргание» владелец убрал.
      setDiscoOn(true);
      const inflating = {
        ...bubble,
        isInflating: true,
        inflate: {
          scale: (Math.min(sw, fh) * 0.9) / bubble.size,
          dx: sw / 2 - (bubble.x + bubble.size / 2),
          dy: fh / 2 - (bubble.y + bubble.size / 2),
        },
      };
      bubblesRef.current = bubblesRef.current.map((b) => (b.id === bubble.id ? inflating : b));
      setBubbleList(bubblesRef.current);
      schedule(
        () => {
          // Склейка «Буква» + имя буквы; handle.totalMs - конец записи
          victoryVoiceRef.current = playVoiceSequence([
            { kind: 'action', key: 'bukva', fallback: 'Буква' },
            { kind: 'letter', letter: bubble.letter },
          ]);
          schedule(() => popAllVictory(bubble, reward), victoryVoiceRef.current.totalMs + 200);
        },
        reduceMotion ? 100 : 400,
      );
    },
    [schedule, showComboText, animateWeather, popAllVictory, reduceMotion, pickWord, webGame],
  );

  /**
   * Общий финиш целевого шарика из спец-шариков (бонус/молния): если это
   * последний цель-шарик раунда - запускаем праздник, иначе обычный хит.
   * Возвращает true, если запущен праздник (вызывающий должен остановиться).
   */
  const handleSpecialTargetHit = useCallback(
    (bubble: Bubble, points: number) => {
      if (transitioningRef.current) return false;
      const next = targetHitsRef.current + 1;
      if (next >= TARGET_HITS_PER_LETTER) {
        scoreRef.current += points;
        persistBest(scoreRef.current);
        petWin('bubbles', 'letter', bubble.letter);
        startVictory(bubble);
        return true;
      }
      registerTargetHit();
      return false;
    },
    [registerTargetHit, startVictory],
  );

  const handleBubblePress = useCallback(
    (bubble: Bubble) => {
      if (bubble.isPopping || transitioningRef.current || pausedRef.current) return;

      if (bubble.type === 'enemy') {
        // Лопнули врага - штраф, враг исчезает
        playSfx('wrong');
        setScore((s) => Math.max(0, s - 1));
        comboRef.current = 0;
        setCombo(0);
        addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, '💥');
        addGlowRing(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, 44);
        popAndRemoveBubble(bubble);
        return;
      }

      if (bubble.type === 'bonus') {
        // Звезда 💥: взрыв, шарики вокруг лопаются или разлетаются волной
        playSfx('win');
        const cx = bubble.x + bubble.size / 2;
        const cy = bubble.y + bubble.size / 2;
        popAndRemoveBubble(bubble);
        // Двойная волна колец: первое сразу, второе с задержкой
        addRing(cx, cy, APP_THEME.accentGold);
        schedule(() => addRing(cx, cy, APP_THEME.accentGold), 120);
        addPopEffect(cx, cy, APP_THEME.accentGold, '💥');
        addPopEffect(cx - 30, cy - 20, APP_THEME.accentGold, '🌟');
        addPopEffect(cx + 28, cy + 16, APP_THEME.accentOrange, '✨');
        addGlowRing(cx, cy, APP_THEME.accentGold, 70);
        const bs = spawnConfigRef.current.spawnSize;
        for (const b of [...bubblesRef.current]) {
          if (b.isPopping) continue;
          const dx = b.x + b.size / 2 - cx;
          const dy = b.y + b.size / 2 - cy;
          const d = Math.hypot(dx, dy) || 1;
          if (d < bs * 0.5) {
            // Ближние шарики лопаются
            if (b.isTarget && b.letter === targetRef.current) {
              const fx = b.x + b.size / 2;
              const fy = b.y + b.size / 2;
              const fl = b.letter;
              const entry = pickWord(fl);
              schedule(() => addFlyEmoji(fx, fy, fl, entry.emoji, entry.word), 250);
              if (handleSpecialTargetHit(b, 1)) return;
              popAndRemoveBubble(b);
              addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
            } else {
              popAndRemoveBubble(b);
              addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
            }
          } else if (d < bs * 2.5) {
            // Дальние шарики отбрасываются волной
            const force = 9 * (1 - d / (bs * 2.5)) + 2.0;
            b.vx += (dx / d) * force;
            b.vy += (dy / d) * force;
            // Визуальный эффект отбрасывания
            addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentAmber, '💫');
          }
        }
        return;
      }

      if (bubble.type === 'lightning') {
        // Молния ⚡: бьёт вниз, задетые шарики лопаются
        playSfx('lightning');
        // Голос: «Молнии!» записью из actions/ (ключа `molniya` в карте нет -
        // `molnii` это та же фраза, что у грозовой погоды)
        specialVoiceRef.current = playVoiceSequence([{ kind: 'action', key: 'molnii' }]);
        const cx = bubble.x + bubble.size / 2;
        const startY = bubble.y;
        popAndRemoveBubble(bubble);
        addPopEffect(cx, startY, APP_THEME.accentAmber, '⚡');
        addRing(cx, startY, APP_THEME.accentAmber);
        addGlowRing(cx, startY, APP_THEME.accentAmber, 60);
        const boltId = nextUid();
        setBolts((prev) => [...prev, { id: boltId, x: cx, startY }]);
        // Логика поражения шариков после падения молнии (260ms в BoltItem)
        schedule(() => {
          const fh = sizesRef.current.fieldH;
          for (const b of [...bubblesRef.current]) {
            if (b.isPopping) continue;
            const bx = b.x + b.size / 2;
            if (Math.abs(bx - cx) < Math.max(44, b.size * 0.7) && b.y + b.size / 2 > startY) {
              if (b.isTarget && b.letter === targetRef.current) {
                const fx = b.x + b.size / 2;
                const fy = b.y + b.size / 2;
                const fl = b.letter;
                const entry = pickWord(fl);
                schedule(() => addFlyEmoji(fx, fy, fl, entry.emoji, entry.word), 250);
                if (handleSpecialTargetHit(b, 1)) return;
                popAndRemoveBubble(b);
                addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
              } else {
                popAndRemoveBubble(b);
                addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
              }
            }
          }
          addRing(cx, Math.max(20, fh - r.s(20)), APP_THEME.accentAmber);
        }, 260);
        // Удаляем болт после завершения анимации (260ms + 110ms мигание)
        schedule(() => setBolts((prev) => prev.filter((bb) => bb.id !== boltId)), 400);
        return;
      }

      if (bubble.type === 'magnet') {
        // Магнит 🧲: притягивает все правильные буквы, но не лопается
        playSfx('star');
        // «Магнит!» - запись из actions/ (тот же файл, что в змейке)
        specialVoiceRef.current = playVoiceSequence([{ kind: 'action', key: 'magnit' }]);
        const cx = bubble.x + bubble.size / 2;
        const cy = bubble.y + bubble.size / 2;
        addRing(cx, cy, APP_THEME.accentPurple);
        // Находим все правильные шарики и притягиваем их к магниту
        const targetLetter = targetRef.current;
        let magnetCount = 0;
        for (const b of [...bubblesRef.current]) {
          // Пропускаем уже прилипшие, лопающиеся, не-target шарики
          if (b.isPopping || b.magnetStuck || b.magnetPull) continue;
          if (b.type !== 'normal' || b.letter !== targetLetter) continue;
          b.magnetPull = { x: cx, y: cy };
          magnetCount++;
        }
        if (magnetCount > 0) {
          addPopEffect(cx, cy, APP_THEME.accentPurple, '🧲');
          showComboText(`🧲 x${magnetCount}!`);
        }
        return;
      }

      if (bubble.type === 'magic') {
        // Волшебный квадрат 🌈 - конфетти и новая погода на фоне
        playSfx('magic');
        popAndRemoveBubble(bubble);
        const cx = bubble.x + bubble.size / 2;
        const cy = bubble.y + bubble.size / 2;
        addGlowRing(cx, cy, APP_THEME.accentPink, 72);
        const confetti = ['🎉', '🎊', '✨', '💖', '🌈', '⭐'];
        confetti.forEach((emoji) => {
          addPopEffect(
            cx + (Math.random() - 0.5) * 90,
            cy + (Math.random() - 0.5) * 90,
            APP_THEME.accentPink,
            emoji,
          );
        });
        const w = bubble.magicWeather ?? WEATHERS[0];
        animateWeather(w);
        showComboText(`${w.emoji} ${w.label}`);
        return;
      }

      const isCorrect = bubble.letter === targetRef.current;
      if (isCorrect) {
        playSfx('correct');
        missesRef.current = 0;
        if (webGame) void reportLetterAnswer(targetRef.current, true);
        taskToken.current += 1;
        const newCombo = ++comboRef.current;
        setCombo(newCombo);
        const points = 1 + Math.floor(newCombo / 3);
        setScore((s) => s + points);
        hitsRef.current += 1;

        // Уровень - каждые 10 верных шариков; за уровень - звезда в копилку
        const newLevel = Math.floor(hitsRef.current / 10) + 1;
        if (newLevel !== levelRef.current) {
          levelRef.current = newLevel;
          setLevel(newLevel);
          playSfx('win');
          showComboText(`Уровень ${newLevel}! ⭐`);
          addStars(1).catch(() => {});
        }

        // 3-й целевой шарик - праздник: не лопаем, надуваем (см. startVictory)
        if (
          targetHitsRef.current + 1 >= TARGET_HITS_PER_LETTER &&
          !transitioningRef.current
        ) {
          scoreRef.current += points;
          persistBest(scoreRef.current);
          petWin('bubbles', 'letter', bubble.letter);
          startVictory(bubble);
          return;
        }

        const entry = pickWord(bubble.letter);
        // Склейка: имя буквы (bukvi/) + слово (words/). Половина слов
        // LETTER_WORDS записи не имеет (аист, панда, машина…) - там TTS-фолбэк
        // хелпера, но буква всё равно звучит записью.
        popVoiceRef.current = playVoiceSequence([
          { kind: 'letter', letter: bubble.letter },
          { kind: 'word', word: entry.word },
        ]);

        if (newCombo === 3) showComboText('Отлично! 🔥');
        else if (newCombo === 5) showComboText('Супер! 🌟');
        else if (newCombo === 10) showComboText('Невероятно! 👑');

        addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.accentGreen, '✨');
        addGlowRing(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, bubble.color, 52);
        popAndRemoveBubble(bubble);
        const flyX = bubble.x + bubble.size / 2;
        const flyY = bubble.y + bubble.size / 2;
        const flyLetter = bubble.letter;
        schedule(() => addFlyEmoji(flyX, flyY, flyLetter, entry.emoji, entry.word), 250);

        // Отчёт родителю: верный тап по целевой букве (2026-12-09)
        if (!webGame) void reportLetterAnswer(targetRef.current, true);
        registerTargetHit();
      } else {
        if (trainerLetter) trainerReportError();
        // Отчёт родителю: промах по целевой букве (2026-12-09)
        void reportLetterAnswer(targetRef.current, false);
        playSfx('wrong');
        if (webGame && ++missesRef.current >= 2) {
          missesRef.current = 0;
          repeatTarget();
        }
        setCombo(0);
        addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, '💥');
        addGlowRing(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, 44);
      }
    },
    [
      addPopEffect,
      addGlowRing,
      showComboText,
      popAndRemoveBubble,
      addFlyEmoji,
      addRing,
      animateWeather,
      trainerLetter,
      webGame,
      repeatTarget,
      registerTargetHit,
      handleSpecialTargetHit,
      startVictory,
      schedule,
      pickWord,
      r,
    ],
  );

  handlePressRef.current = handleBubblePress;

  /** Начало раунда: сбрасываем поле, при необходимости - очки и уровень */
  const beginRound = useCallback(
    (resetScore: boolean, keepProgress = false) => {
      clearAll();
      setGift(null);
      missesRef.current = 0;
      transitioningRef.current = false;
      setIsTransitioning(false);
      victoryRef.current = false;
      bubblesRef.current = [];
      setBubbleList([]);
      setPopEffects([]);
      setFlyEmojis([]);
      setRings([]);
      setGlowRings([]);
      setFlashes([]);
      setBolts([]);
      setShards([]);
      setComboText('');
      setHintLetter(null);
      setCombo(0);
      comboRef.current = 0;
      const kept = keepProgress ? targetHitsRef.current : 0;
      setTargetHits(kept);
      targetHitsRef.current = kept;
      if (resetScore) {
        setScore(0);
        scoreRef.current = 0;
        setLevel(1);
        levelRef.current = 1;
        hitsRef.current = 0;
      }
      resetWeather();
      // Новый раунд - новые шарики полного размера: осеннее сжатие придёт заново
      autumnAppliedRef.current = false;
      const t = keepProgress ? targetRef.current : fixedLetter ?? randomTargetLetter(lang);
      targetRef.current = t;
      setTarget(t);
      readyVoiceCancelRef.current();
      const token = ++taskToken.current;
      readyVoiceCancelRef.current = whenRouteReady('bubbles', () => {
        if (token === taskToken.current) speakTask(t, 700);
      });
      schedule(() => spawnBubbles(t, kept), 200);
    },
    [clearAll, resetWeather, speakTask, schedule, spawnBubbles, fixedLetter, lang],
  );

  const toggleToddler = useCallback(() => {
    if (webGame && (victoryRef.current || pausedRef.current)) return;
    playSfx('click');
    const next = !toddler;
    setToddler(next);
    saveJson(TODDLER_KEY, next);
    beginRound(false, webGame);
  }, [toddler, beginRound, webGame]);

  // Автостарт: игра начинается сразу при входе на экран. Если буква тренажёра
  // пришла позже первого рендера - раунд начинается заново с ней.
  const startedLetterRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (startedLetterRef.current === fixedLetter) return;
    startedLetterRef.current = fixedLetter;
    beginRound(true);
  }, [fixedLetter, beginRound]);

  // ─── ЖИЗНЕННЫЙ ЦИКЛ ЭКРАНА ────────────────────────────
  useFocusEffect(
    useCallback(() => {
      // Tier 2: прогрев mp3 слов этого экрана (не блокирует рендер).
      preloadForRoute('bubbles');
      // Обновляем настройки звука при фокусе
      refreshSoundSettings();
      
      // Запускаем анимационный цикл физики
      let raf = 0;
      let last = 0;
      let alive = true;
      const tick = (ts: number) => {
        if (!alive) return;
        const dt = last ? Math.min(ts - last, 50) / BASE_FRAME_MS : 1;
        last = ts;
        if (!pausedRef.current && !victoryRef.current) {
          const fx = weatherFxRef.current;
          stepBubbles(bubblesRef.current, {
            screenW: sizesRef.current.screenW,
            fieldH: sizesRef.current.fieldH,
            speed: speedRef.current * fx.speed,
            gravity: fx.gravity,
            dt,
          });
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      
      // Cleanup: останавливаем анимацию и очищаем состояние
      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        // Последовательности живут на своих таймерах - гасим их, а не только звук
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        weatherVoiceRef.current?.cancel();
        weatherVoiceRef.current = null;
        popVoiceRef.current?.cancel();
        popVoiceRef.current = null;
        specialVoiceRef.current?.cancel();
        specialVoiceRef.current = null;
        victoryVoiceRef.current?.cancel();
        victoryVoiceRef.current = null;
        stopWeatherLoop();
        Speech.stop();
        clearAll();
        bubblesRef.current = [];
        transitioningRef.current = false;
        setIsTransitioning(false);
        // Дискотека не «доигрывает» за экраном
        setDiscoOn(false);
        persistBest(scoreRef.current);
      };
    }, [clearAll, stopWeatherLoop]),
  );

  // Отдых: после длинной сессии предлагаем передохнуть
  useEffect(() => {
    const t = setTimeout(() => setOverlay((o) => o ?? 'rest'), SESSION_LIMIT_MS);
    return () => clearTimeout(t);
  }, [restCycle]);

  const pauseGame = useCallback(() => {
    playSfx('click');
    if (webGame) {
      taskToken.current++;
      taskVoiceRef.current?.cancel();
      popVoiceRef.current?.cancel();
      weatherVoiceRef.current?.cancel();
      specialVoiceRef.current?.cancel();
    }
    persistBest(scoreRef.current);
    setOverlay('pause');
  }, [webGame]);

  const resumeGame = useCallback(() => {
    playSfx('click');
    setOverlay((o) => {
      if (o === 'rest') setRestCycle((c) => c + 1);
      return null;
    });
    if (webGame) speakTask(targetRef.current, 200);
  }, [webGame, speakTask]);

  // ─── ЭФФЕКТЫ ПО СПИСКУ ШАРИКОВ ────────────────────────
  // Шлейф ⚡ за всплывающей молнией (каждые 300мс, если reduceMotion выключен)
  useEffect(() => {
    if (reduceMotion) return;
    const interval = setInterval(() => {
      // Гейт как у rAF-физики (RuStore-волна 2): под оверлеями (пауза/
      // отдых/победа/коллекция) шлейф не сыплет ⚡ - interval жил весь
      // сеанс и генерил эффекты впустую.
      if (pausedRef.current || victoryRef.current) return;
      for (const b of bubblesRef.current) {
        if (b.type === 'lightning' && !b.isPopping && b.y > 0) {
          addPopEffect(b.x + b.size / 2, b.y + b.size, APP_THEME.accentAmber, '⚡');
        }
      }
    }, 300);
    return () => clearInterval(interval);
  }, [reduceMotion, addPopEffect]);

  // Осень: шарики уменьшаются на 20% и становятся тёплыми.
  // Флаг - чтобы повторный вход в осень не умножал 0.8 на 0.8 (0.64×):
  // эффект срабатывает на каждый рендер [weather], а объект Weather -
  // один и тот же из WEATHERS.
  const autumnAppliedRef = useRef(false);
  useEffect(() => {
    if (weather?.key !== 'autumn') {
      autumnAppliedRef.current = false; // ушли из осени - следующий вход применит снова
      return;
    }
    if (autumnAppliedRef.current) return; // уже применили - не накапливаем
    autumnAppliedRef.current = true;
    const warmColors = [
      APP_THEME.accentTangerine,
      APP_THEME.accentDeepOrange,
      APP_THEME.accentAmber,
      APP_THEME.accentGold,
    ];
    let i = 0;
    bubblesRef.current.forEach((b) => {
      if (b.type !== 'normal') return;
      b.size = Math.round(b.size * 0.8);
      b.color = warmColors[i++ % warmColors.length];
    });
    setBubbleList([...bubblesRef.current]);
  }, [weather]);

  // ─── УПРАВЛЕНИЕ КАСАНИЕМ: ТАП И СВАЙП ─────────────────
  const hitBubble = useCallback((x: number, y: number, allowEnemy: boolean): Bubble | undefined => {
    const list = bubblesRef.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (b.isPopping) continue;
      if (!allowEnemy && b.type === 'enemy') continue;
      const cx = b.x + b.size / 2;
      const cy = b.y + b.size / 2;
      if (Math.hypot(x - cx, y - cy) <= b.size / 2 + 6) return b;
    }
    return undefined;
  }, []);

  /** Тап - по любому шарику (включая врага); свайп - лопает обычные и бонусные, врага не трогает */
  const popAt = useCallback(
    (pageX: number, pageY: number, isTap: boolean) => {
      if (pausedRef.current) return;
      const g = gestureRef.current;
      const x = pageX - g.ox;
      const y = pageY - g.oy;
      const dx = x - g.lastX;
      const dy = y - g.lastY;
      // На телефоне между двумя событиями палец может проскочить целый шарик.
      const steps = webGame && !isTap ? Math.min(128, Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12))) : 1;
      for (let i = 1; i <= steps && !transitioningRef.current; i++) {
        const b = hitBubble(g.lastX + dx * i / steps, g.lastY + dy * i / steps, isTap);
        if (!b || g.hit.has(b.id)) continue;
        g.hit.add(b.id);
        handlePressRef.current(b);
      }
      g.lastX = x;
      g.lastY = y;
    },
    [hitBubble, webGame],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !pausedRef.current,
        onStartShouldSetPanResponderCapture: () => !pausedRef.current,
        onMoveShouldSetPanResponder: () => !pausedRef.current,
        onMoveShouldSetPanResponderCapture: () => !pausedRef.current,
        onPanResponderGrant: (e) => {
          const { pageX, pageY } = e.nativeEvent;
          gestureRef.current.hit.clear();
          if (webGame) {
            // RN Web уже даёт координаты относительно поля в момент захвата.
            const { locationX, locationY } = e.nativeEvent;
            gestureRef.current.ox = pageX - locationX;
            gestureRef.current.oy = pageY - locationY;
            popAt(pageX, pageY, true);
            return;
          }
          fieldRef.current?.measureInWindow((x, y) => {
            gestureRef.current.ox = x;
            gestureRef.current.oy = y;
            popAt(pageX, pageY, true);
          });
        },
        onPanResponderMove: (e) => popAt(e.nativeEvent.pageX, e.nativeEvent.pageY, false),
        onPanResponderRelease: () => gestureRef.current.hit.clear(),
        onPanResponderTerminate: () => gestureRef.current.hit.clear(),
      }),
    [popAt, webGame],
  );

  const handleActivate = useCallback((b: Bubble) => handlePressRef.current(b), []);

  // Задание: целевая буква + счётчик раунда + кнопка «Малыши» (переключатель
  // облегчённого режима). На портрете - строка под шапкой, на ландшафте - в шапке
  // по центру (абсолютный слой). pointerEvents="box-none" - пустые зоны пропускают.
  const taskRowNode = (
    <View
      style={
        portraitPhone
          ? [styles.headerTaskFlow, { height: taskRowH }]
          : [styles.headerTask, { top: topBarPadTop, bottom: r.s(6) }]
      }
      pointerEvents="box-none"
    >
      <TouchableOpacity
        style={styles.headerLetterBox}
        accessibilityRole="button"
        onPress={repeatTarget}
        accessibilityHint="Повторить задание и подсветить шарики"
        accessibilityLabel={`Целевая буква ${target}`}
      >
        <Text
          style={[styles.headerLetter, { fontSize: r.s(r.isSmall ? 26 : 32) }]}
          accessible={false}
        >
          {target}
        </Text>
      </TouchableOpacity>
      <ReAnimated.View style={[styles.headerCounter, counterPulseStyle]} accessible
        accessibilityLabel={`Поймано ${targetHits} из ${TARGET_HITS_PER_LETTER}`}>
        {Array.from({ length: TARGET_HITS_PER_LETTER }, (_, i) => (
          <View key={i} style={styles.pearl}>
            {i < targetHits && <Image source={require('../../assets/images/playsets/pair-star.webp')}
              style={StyleSheet.absoluteFill} contentFit="contain" />}
          </View>
        ))}
      </ReAnimated.View>
      {/* Режим «Малыши» - кнопка-переключатель. Состояние видно без чтения:
          тёплый фон = включён. */}
      <TouchableOpacity
        onPress={toggleToddler}
        style={[
          styles.modeBadge,
          toddler ? styles.modeBadgeActive : styles.modeBadgeIdle,
          { height: Math.max(44, topBarBtnH) },
        ]}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={toddler ? 'Режим малышей включён' : 'Режим малышей выключен'}
        accessibilityState={{ selected: toddler }}
      >
        <Text
          style={[
            styles.modeBadgeEmoji,
            { fontSize: r.s(r.isSmall ? 13 : 15), lineHeight: r.s(r.isSmall ? 15 : 17) },
          ]}
          accessible={false}
        >
          👶
        </Text>
        <Text
          style={[styles.modeBadgeLabel, { fontSize: r.s(r.isSmall ? 11 : 13) }]}
          accessible={false}
        >
          {lang === 'en' ? 'Toddler' : 'Малыши'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  // ─── ВЫЧИСЛЕНИЯ ДЛЯ РАЗМЕТКИ ─────────────────────────
  return (
    <ScreenBackground
      preset="bubbles"
      colors={weather ? weather.colors : undefined}
      locations={weather?.locations}
      // Погода занимает весь фон (Reanimated-слой) - декор только без неё
      decor={!weather}
    >
      {/* Переход меняет фон, не перекрывая игровые объекты и кнопки. */}
      <ReAnimated.View
        pointerEvents="none"
        style={[styles.weatherCrossfade, { backgroundColor: crossfadeColor }, weatherStyle]}
      />
      {/* Дискотека победы (2026-12-02, как в game): первым ребёнком - за
          контентом, pointerEvents none, тапы проходят насквозь. Снимает себя
          по onDone (1200 мс; reduceMotion - статичный слой 400 мс). */}
      {discoOn && (
        <DiscoBackdrop
          colors={DISCO_COLORS}
          bounds={{ width: r.width, height: r.height }}
          reduceMotion={reduceMotion}
          onDone={() => setDiscoOn(false)}
        />
      )}
      <FlyingCat
        source={require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp')}
        ratio={180 / 156}
        facing="right"
        from={{ x: -0.12, y: 0.1 }}
        to={{ x: 1.12, y: 0.36 }}
        delayMs={9000}
        everyMs={26000}
      />
      <SafeAreaView style={styles.safeArea}>
        {webGame ? (
          <BubbleHud target={target} hits={targetHits} toddler={toddler} still={reduceMotion}
            hint={hintLetter === target} width={r.width} barHeight={topBarH} twoRows={twoRows}
            phone={r.isMobilePhone} onRepeat={repeatTarget} onToddler={toggleToddler} onPause={pauseGame}/>
        ) : <>
        {/* ВЕРХНЯЯ ПАНЕЛЬ: воздух сверху/снизу - кнопки не прилепают к краю */}
        <View
          style={[
            styles.topBar,
            {
              height: topBarH,
              paddingTop: topBarPadTop,
              paddingBottom: r.s(6),
              paddingHorizontal: paddingH,
            },
          ]}
        >
          <View style={styles.backWrap}>
            <BackButton />
          </View>
          <View style={styles.spacer} />
          <TouchableOpacity
            onPress={pauseGame}
            style={styles.hudBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={lang === 'en' ? 'Pause' : 'Пауза'}
          >
            <Text style={styles.hudText}>⏸️</Text>
          </TouchableOpacity>

          <MusicButton hideOnPhone />

          {!portraitPhone && taskRowNode}
        </View>
        {portraitPhone && taskRowNode}
        </>}

        {/* ИГРОВОЕ ПОЛЕ: тап и свайп обрабатываются одним PanResponder */}
        <View
          ref={fieldRef}
          style={[styles.field, webGame && { touchAction: 'none' }]}
          onLayout={(e) => setMeasuredFieldH(Math.round(e.nativeEvent.layout.height))}
          {...panResponder.panHandlers}
        >
          {bubbleList.map((bubble) => (
            <BubbleView
              key={bubble.id}
              soap={webGame}
              bubble={bubble}
              fontSize={bubbleFontSize}
              highlight={hintLetter === target && bubble.isTarget && targetHits < TARGET_HITS_PER_LETTER}
              sleepy={weather?.key === 'night'}
              onActivate={handleActivate}
              reduceMotion={reduceMotion}
            />
          ))}

          <EffectsLayer
            popEffects={popEffects}
            flyEmojis={flyEmojis}
            rings={rings}
            glowRings={glowRings}
            flashes={flashes}
            bolts={bolts}
            shards={shards}
            comboText={comboText}
            fieldH={fieldH}
            s={s}
            ghostLetter={isTransitioning ? target : null}
            reduceMotion={reduceMotion}
          />

          {/* Skia-брызги лопания (волна 5): искры-звёздочки в центре лопнувшего
              шарика, координаты - поле; канвас сам снимается через ~1.5 с. */}
          {!reduceMotion && (
            <SkiaStarBurst trigger={skiaPop.tick} x={skiaPop.x} y={skiaPop.y} count={16} reduceMotion={reduceMotion} />
          )}

          {weather && (
            <WeatherLayer
              weather={weather}
              fieldH={fieldH}
              screenW={screenW}
              fade={weatherFade}
              introEmoji={introEmoji}
              introAnim={weatherIntro}
              s={s}
              reduceMotion={reduceMotion}
            />
          )}
          {webGame && gift && <BubbleGift entry={gift} letter={target} width={screenW} height={fieldH} still={reduceMotion}/>}
        </View>

        {/* ПАНЕЛЬ РЕЖИМОВ удалена: режим один («Малыши»), его индикатор - в шапке */}

        {/* РЕКЛАМНЫЙ БАННЕР (только веб) */}
        {desktopRsy && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: stripH }]}>
            <View pointerEvents="none" style={[styles.decoRow, { height: stripH }]}>
              {Array.from({ length: DECO_COUNT }, (_, i) => {
                const set =
                  weather?.key === 'snow' || weather?.key === 'winter'
                    ? DECO_WINTER
                    : weather?.key === 'autumn'
                      ? DECO_AUTUMN
                      : DECO_GREEN;
                return (
                  <Text key={i} style={{ fontSize: r.s(DECO_SIZES[i % DECO_SIZES.length]) }}>
                    {set[(i * 3 + Math.floor(i / 5)) % set.length]}
                  </Text>
                );
              })}
            </View>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}
        {r.isWeb && !r.isMobilePhone && !desktopRsy && <AdBanner height={bannerHeight} />}

        <OverlayPanel
          visible={overlay !== null && !collectionOpen}
          onCollection={webGame ? () => setCollectionOpen(true) : undefined}
          emoji={overlay === 'rest' ? '🌳' : '⏸️'}
          title={overlay === 'rest' ? 'Отдохни немножко!' : 'Пауза'}
          actions={[
            { label: overlay === 'rest' ? 'Ещё!' : 'Продолжить', emoji: '▶️', onPress: resumeGame },
            { label: 'Выйти', emoji: '🏠', onPress: () => router.back() },
          ]}
        />

        <CollectionModal
          visible={collectionOpen}
          collected={collection}
          onClose={() => setCollectionOpen(false)}
        />
      </SafeAreaView>

    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  // РСЯ-полоса снизу (высота из rsyAreaH)
  rsyArea: { alignItems: 'center', justifyContent: 'center' },
  decoRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  topBar: { ...SCREEN_STYLES.topBar, justifyContent: 'space-between' },
  backWrap: { zIndex: 2 },
  spacer: { flex: 1 },

  hudBtn: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    ...SIZES.shadowSm,
  },
  hudText: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textPrimary },

  // Задание в шапке: целевая буква + счётчик раунда + кнопка «Малыши», по
  // центру (pointerEvents box-none - пустые зоны пропускают, кнопка кликается;
  // top/bottom инлайном - по вертикали выровнено с «Назад»/«Паузой»)
  headerTask: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  // Портрет: то же задание отдельной строкой под шапкой (в потоке, не абсолютно)
  headerTaskFlow: {
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  headerLetterBox: {
    minHeight: 44,
    minWidth: 44,
    backgroundColor: APP_THEME.accentBlue,
    borderRadius: SIZES.radiusSm,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  // Контраст (2026-12-04): тёмная буква на синем бейдже шапки (была белая
  // ~2.95:1 - на грани для крупного текста, правило 5)
  headerLetter: { color: APP_THEME.textDark, fontWeight: 'bold' },
  headerCounter: { flexDirection: 'row', gap: 3 },
  pearl: {
    width: 23, height: 23, borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.glassLight, borderColor: APP_THEME.borderWarm, borderWidth: 1,
  },

  field: { flex: 1, overflow: 'hidden' },

  // Кнопка режима «Малыши» в шапке: тот же ряд, что целевая буква
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
  },
  // Включён - тёплый фон; выключен - стеклянная подложка (как были сегменты)
  modeBadgeActive: {
    backgroundColor: APP_THEME.accentYellow,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },
  modeBadgeIdle: {
    backgroundColor: APP_THEME.glassLight,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  // lineHeight задаётся инлайном (≥ fontSize) - эмодзи не обрезается сверху
  modeBadgeEmoji: { textAlignVertical: 'center' },
  modeBadgeLabel: { fontWeight: 'bold', color: APP_THEME.textPrimary },

  weatherCrossfade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
