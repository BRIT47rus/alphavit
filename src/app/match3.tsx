import { petWin } from '../utils/petRewards';
import { Speech } from '../utils/speech';
import BackButton from '../components/BackButton';
import { useCellInput } from '../components/match3/useCellInput';
import MatchStage from '../components/match3/MatchStage.web';
import { MatchTile, MoveGuide } from '../components/match3/MatchTiles.web';
import { matchLayout } from '../components/match3/matchLayout';
import { matchVoice } from '../components/match3/matchVoice';
import { categoryLabelForRoute } from '../data/menuGames';
import { MATCH3_STYLES as styles } from '../components/match3/match3Styles';
import SideAdBanners from '../components/ads/SideAdBanners';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { SkiaConfettiOnDemand as SkiaConfetti, SkiaMagicTrailOnDemand as SkiaMagicTrail } from '../components/skia/SkiaEffects';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у приветственного видео
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import Reanimated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import { ymGameWin } from '../utils/metrikaGame';
import { playSfx, refreshSoundSettings, playActionSound, stopActionSound, playSyllableSound, stopSyllableSound, stopLetterSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { hasUserGesture } from '../utils/firstGesture';
import { getSyllableDuration } from '../utils/syllableAudio';
import { getLetterDuration } from '../utils/letterAudio';
import { playVoiceSequence, type VoiceStep, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { APP_THEME } from '../utils/theme';
import { SIZES, SKY_KEY, SKY_LETTER } from '../utils/sharedStyles';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addStars, getStars, getBestScores, updateBestScore } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { match3DataFor, type Match3Data } from '../data/match3';
import { getBuildWordImage } from '../data/buildWordImages';
import { Image } from 'expo-image';
import { useLang } from '../i18n/language';
import {
  GRID_SIZE,
  type Grid,
  type CellPos,
  applyGravity,
  applyCollectionGravity,
  findCollectionMove,
  getDragOffset,
  createInitialGrid,
  findMatches,
  matchedTileTypes,
  getDropTarget,
  hasPossibleMoves,
  adjacent,
  findPossibleMove,
  swapCells,
} from '../utils/match3Grid';
import { pickRandomSet } from '../utils/randomize';
import * as Haptics from 'expo-haptics';

// ─── Режим отображения кубиков ────────────────────────────────
type TileMode = 'emoji' | 'letter';

// ─── Игровые элементы ────────────────────────────────────
type TileType = {
  emoji: string;
  letter: string;
  // Слово-подсказка: расшифровка картинки (попап) и карточки «Собрано»
  word: string;
  syllables: string[];
  color: string;
  /** Картинка-плитка (webp) или null - тогда рисуем эмодзи-фолбэк. */
  image: ReturnType<typeof getBuildWordImage>;
};

// Сколько разных кубиков в одной игре. Для сетки 4×4 и матча 3+
// пяти мало (матчи собираются сами собой) - берём шесть.
const SET_SIZE = 6;

// Случайный набор для режима картинок: шестёрка эмодзи, уникальная по словам.
// Цвета - по индексу в наборе, из палитры TILE_COLORS.
function buildEmojiTiles(d: Match3Data): TileType[] {
  return pickRandomSet(d.TILE_POOL, SET_SIZE, (t) => t.word).map((t, i) => ({
    ...t,
    image: getBuildWordImage(t.word),
    color: d.TILE_COLORS[i % d.TILE_COLORS.length],
  }));
}

// Случайный набор для режима букв: шестёрка букв + каноническое слово каждой
function buildLetterTiles(d: Match3Data): TileType[] {
  return pickRandomSet(d.LETTER_POOL, SET_SIZE).map((letter, i) => {
    const t = d.LETTER_TILES[letter];
    return {
      emoji: t?.emoji ?? '🔤',
      word: t?.word ?? letter,
      syllables: t?.syllables ?? [],
      letter,
      image: null,
      color: d.TILE_COLORS[i % d.TILE_COLORS.length],
    };
  });
}

/** DEV-предупреждение: записи нет - тишина, TTS-подмены нет (решение владельца). */
function reportMissingVoice(kind: 'letter' | 'word' | 'syllable' | 'action', key: string): void {
  if (__DEV__) console.warn(`[match3] нет mp3: ${kind}/${key}`);
}

const STARS_PER_MATCH = 8;
// Количество частиц во взрыве
const EXPLOSION_PARTICLES = 8;
// Ключ для сохранения режима отображения в AsyncStorage
const TILE_MODE_KEY = '@alphabet_match3_tile_mode';

// Приветственное видео-иконка (паттерн из study.tsx; реальный файл - magik.mp4)
const WELCOME_VIDEO = require('../../assets/images/events/magik.mp4');
// Сколько живём на экране после появления: 300мс задержка + 6с показ
const WELCOME_LIFETIME_MS = 6300;

// ─── Кубик-бомба 💣 ────────────────────────────────────────
// Появление: после BOMB_AFTER_MATCHES успешных матчей с шансом BOMB_CHANCE.
// Активация: тап по кубику-бомбе (не нужен матч 3+). Эффект: взрыв всей
// строки ИЛИ колонки (направление случайно каждый раз).
const BOMB_AFTER_MATCHES = 5;
const BOMB_CHANCE = 0.3;
const BOMB_IMAGE = require('../../assets/images/playsets/match-spark.webp');
const COLLECTION_STAR = require('../../assets/images/playsets/pair-star.webp');
// Сколько висит попап-расшифровка эмодзи «А - Арбуз» (задача 3)
const POPUP_LIFETIME_MS = 2000;

// Позиция взрыва в координатах слоя взрывов (пиксели от угла сетки)
// emoji - опциональная «наклейка» в центре (💥 для бомбы), обычные матчи без неё
type BurstDef = { id: number; x: number; y: number; color: string; emoji?: string };

// ─── Измерение для полёта звезды (паттерн из study) ───────
type BoxLayout = { x: number; y: number; width: number; height: number };

function measure(node: View | null): Promise<BoxLayout | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

// ─── Кубик-бомба 💣 (пульсирует, чтобы ребёнок видел особый кубик) ───
// Reanimated: worklet-анимация идёт в rAF и на web, и на Android.
// При «Уменьшить движение» - статичная, без цикла.
function BombFace({ fontSize, reduced }: { fontSize: number; reduced: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduced) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 340 }),
        withTiming(1, { duration: 340 }),
      ),
      -1,
      true,
    );
    return () => {
      pulse.value = 1;
    };
  }, [pulse, reduced]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <Reanimated.View style={[{ width: fontSize * 1.4, height: fontSize * 1.4 }, pulseStyle]}>
      <Image source={BOMB_IMAGE} style={StyleSheet.absoluteFill} contentFit="contain" />
    </Reanimated.View>
  );
}

// ─── Взрыв кубика (частицы + ударная волна) ────────────────
// Рендерится в слое поверх сетки, сам удаляется после анимации.
// Один Animated.Value управляет всеми частицами через interpolate -
// работает с useNativeDriver на web и Android.
function Explosion({
  id,
  x,
  y,
  color,
  emoji,
  size,
  reduced,
  onDone,
}: {
  id: number;
  x: number;
  y: number;
  color: string;
  emoji?: string;
  size: number;
  reduced: boolean;
  onDone: (id: number) => void;
}) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const particles = useMemo(() => {
    const list: { dx: number; dy: number; size: number; color: string }[] = [];
    for (let i = 0; i < EXPLOSION_PARTICLES; i++) {
      const angle = (Math.PI * 2 * i) / EXPLOSION_PARTICLES + (Math.random() - 0.5) * 0.7;
      const dist = size * (0.6 + Math.random() * 0.8);
      list.push({
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        size: Math.max(5, Math.round(size * (0.09 + Math.random() * 0.09))),
        color: i % 3 === 0 ? APP_THEME.white : i % 3 === 1 ? APP_THEME.accentYellow : color,
      });
    }
    return list;
  }, [color, size]);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = reduced ? 260 : 460;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    const timer = setTimeout(() => onDoneRef.current(id), duration + 90);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, reduced]);

  const ringSize = Math.max(24, Math.round(size * 0.9));
  const flashSize = Math.max(18, Math.round(size * 0.7));

  // Интерполяции собраны один раз на взрыв: в рендере узлы не создаются (RuStore-отчёт §3)
  const ringStyle = useMemo(
    () => ({
      opacity: progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.9, 0.6, 0] }),
      transform: reduced
        ? [{ scale: 1 }]
        : [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.1] }) }],
    }),
    [progress, reduced],
  );
  const particleStyles = useMemo(
    () =>
      particles.map((p) => ({
        opacity: progress.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 0.85, 0] }),
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] }) },
        ],
      })),
    [particles, progress],
  );
  const emojiStyle = useMemo(
    () => ({
      opacity: progress.interpolate({ inputRange: [0, 0.12, 0.7, 1], outputRange: [0, 1, 0.95, 0] }),
      transform: [{ scale: progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.15, 1] }) }],
    }),
    [progress],
  );

  return (
    <View style={[styles.burstAnchor, { left: x, top: y }]}>
      {/* Ударная волна */}
      <Animated.View
        style={[
          styles.burstRing,
          {
            left: -ringSize / 2,
            top: -ringSize / 2,
            width: ringSize,
            height: ringSize,
            borderRadius: SIZES.radiusRound,
            borderColor: reduced ? color : APP_THEME.glowYellow,
          },
          ringStyle,
        ]}
      />
      {/* Частицы (не показываем при «Уменьшить движение») */}
      {!reduced &&
        particles.map((p, i) => (
          <Animated.View
            key={i}
            style={[
              styles.burstParticle,
              {
                left: -p.size / 2,
                top: -p.size / 2,
                width: p.size,
                height: p.size,
                borderRadius: SIZES.radiusRound,
                backgroundColor: p.color,
              },
              particleStyles[i],
            ]}
          />
        ))}
      {/* «Наклейка» в центре (💥 для бомбы) - видна и при reduced motion */}
      {emoji ? (
        <Animated.Text
          style={[
            styles.burstEmoji,
            {
              fontSize: flashSize,
              width: flashSize,
              left: -flashSize / 2,
              top: -flashSize / 2,
            },
            emojiStyle,
          ]}
        >
          {emoji}
        </Animated.Text>
      ) : null}
    </View>
  );
}

export default function Match3Screen() {
  const r = useResponsive();
  const router = useRouter();
  const lang = useLang();
  const webGame = r.isWeb && lang === 'ru';
  const [won, setWon] = useState(false);
  const [chain, setChain] = useState(0);
  const firstMove = useRef(true);
  const misses = useRef(0);
  const voiceEnd = useRef(0);
  // Skia-праздники (волна 3): конфетти на сбор всего набора.
  const [skiaConfetti, setSkiaConfetti] = useState(0);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // Портрет телефона: «Собрано» - ряд карточек над полем, поле по центру и максимум.
  const portraitPhone = r.isMobilePhone && r.height > r.width;

  // ─── Заглушка РСЯ внизу (волна match3-rsy, 2026-11-18) ───
  // Портрет телефона + планшеты в портрете (волна 2, 2026-11-18). Ландшафт
  // (и телефона, и планшета) и десктоп исключены: там высота и без баннера
  // на пределе. Полоса - sibling снизу, место занято всегда: при подключении
  // реального SDK контент не прыгнет.
  //
  // «Планшет» на вебе нельзя брать из `r.isTablet` (там deviceType всегда
  // 'web'), поэтому - по геометрии окна, как в missing-letter.
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  const tabletPortrait = tabletViewport && r.height > r.width;
  const rsyShown = isRsySurfaceEnabled() && (portraitPhone || tabletPortrait);
  // Размеры блока: адаптивный слот - телефон 320×50/320×100, планшет 728×90
  // (или 468×60 в узком окне). На экране уже ширины блока - ужимаем по вьюпорту.
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const rsyAreaH = rsyShown ? BANNER_SAFE_GAP + rsySize.height : 0;

  // Левая колонка «Собрано» - только эмодзи, минимальная ширина (ландшафт/десктоп).
  // Правая колонка с кнопками убрана: кнопки переехали в шапку.
  const leftColW = r.isMobilePhone || r.isSmall ? r.s(64) : r.isTablet ? r.s(96) : r.s(110);
  const rightColW = 0;

  // Портрет: карточки в ряд по 6, если каждая ≥ 44 px, иначе 2 ряда по 3.
  const collectGap = 4;
  const collectRowW = r.width - paddingH * 2;
  const collectPerRow =
    portraitPhone && (collectRowW - collectGap * (SET_SIZE - 1)) / SET_SIZE >= 44 ? SET_SIZE : 3;
  const collectRows = portraitPhone ? Math.ceil(SET_SIZE / collectPerRow) : 1;
  const collectPortraitCardW = Math.floor(
    (collectRowW - collectGap * (collectPerRow - 1)) / collectPerRow,
  );
  const collectPortraitTitleH = r.s(11) + r.s(6);
  const collectPortraitH = collectPortraitTitleH + collectRows * (44 + collectGap);

  // Доска занимает всё доступное пространство по центру.
  const availW = r.width - (portraitPhone ? 0 : leftColW) - rightColW - paddingH * 2 - r.s(16);
  const availH = portraitPhone
    ? r.height - topBarH - collectPortraitH - r.s(24) - rsyAreaH
    : r.height - topBarH - r.s(16) - rsyAreaH;

  const cellByW = availW / GRID_SIZE;
  const cellByH = availH / GRID_SIZE;
  // Минимум 44 px - правило «крупные тапы» из AGENTS.md
  const layout = matchLayout(r.width, r.height - rsyAreaH);
  const cellSize = webGame ? layout.cell : Math.max(44, Math.floor(Math.min(cellByW, cellByH)));
  const cellGap = webGame ? layout.rim : r.isMobilePhone || r.isSmall ? 2 : 4;

  const cellEmojiSize = Math.floor((cellSize - cellGap * 2) * 0.62);
  const cardSize = cellSize - cellGap * 2;
  const rim = Math.max(4, Math.round(cardSize * 0.075));
  const cellImageSize = cardSize - 2 * rim;
  const cellRadius = cardSize * 0.25;
  const imageRadius = Math.max(0, cellRadius - rim);

  // Карточки «Собрано» - компактные, только эмодзи (без слов-расшифровок).
  const collectCardH = portraitPhone
    ? 44
    : r.isMobilePhone || r.isSmall
      ? r.s(36)
      : r.isTablet
        ? r.s(50)
        : r.s(40);
  const collectEmojiSize = r.s(portraitPhone ? 22 : r.isMobilePhone || r.isSmall ? 20 : r.isTablet ? 32 : 24);
  const collectCardW = portraitPhone ? collectPortraitCardW : leftColW - r.s(12);
  const collectImageSize = Math.floor(Math.min(collectCardH, collectCardW) * 0.82);
  const collectLetterSize = r.s(portraitPhone ? 20 : r.isMobilePhone || r.isSmall ? 18 : r.isTablet ? 26 : 20);

  const panelTitleSize = r.s(portraitPhone ? 11 : r.isMobilePhone || r.isSmall ? 8 : 12);

  // Кнопки в шапке: иконки, зона тапа ≥ 44 px
  const headerBtnSize = Math.max(44, r.s(r.isMobilePhone || r.isSmall ? 44 : r.isTablet ? 56 : 48));
  const headerIconSize = r.s(r.isMobilePhone || r.isSmall ? 20 : r.isTablet ? 28 : 24);
  const starValueSize = r.s(r.isMobilePhone || r.isSmall ? 12 : 14);

  // Попап-расшифровка эмодзи «А - Арбуз» (задача 3)
  const popupLetterSize = r.s(r.isMobilePhone || r.isSmall ? 24 : r.isTablet ? 34 : 32);
  const popupWordSize = r.s(r.isMobilePhone || r.isSmall ? 14 : r.isTablet ? 20 : 18);

  // МЕГА-БОМБА при deadlock: диаметр круга в центре поля
  const megaBombSize = r.s(r.isSmall ? 100 : 130);

  // Текущий набор кубиков: каждая новая игра - случайная выборка из пула (задача 2)
  const match3Data = useMemo(() => match3DataFor(lang), [lang]);
  const [tiles, setTiles] = useState<TileType[]>(() => buildEmojiTiles(match3Data));
  const [grid, updateGrid] = useState<Grid>(() => createInitialGrid(SET_SIZE));
  const [picked, setPicked] = useState<CellPos | null>(null);
  const [hint, setHint] = useState<[CellPos, CellPos] | null>(null);
  const setGrid = useCallback((next: Grid) => {
    updateGrid(next);
    setHint(null);
    setPicked(null);
  }, []);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);
  const [collected, setCollected] = useState<Set<number>>(new Set());
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [bestScore, setBestScore] = useState(0);
  // Режим отображения кубиков: эмодзи или буквы
  const [tileMode, setTileMode] = useState<TileMode>('emoji');
  // Режим для колбэков: попап-расшифровка показывается только в режиме картинок
  const tileModeRef = useRef<TileMode>(tileMode);
  tileModeRef.current = tileMode;
  // Кубик, который сейчас тащат (рисуется поверх соседей)
  const [dragging, setDragging] = useState<CellPos | null>(null);
  // Сосед, над которым находится палец (подсветка цели)
  const [hover, setHover] = useState<CellPos | null>(null);
  // Активные взрывы
  const [bursts, setBursts] = useState<BurstDef[]>([]);

  // ─── Кубик-бомба 💣 ──────────────────────────────────────
  // Позиции бомб - отдельное множество ключей «строка-столбец», сами ячейки
  // сетки не меняем: findMatches/applyGravity/гарантия хода работают как раньше.
  const [bombs, setBombs] = useState<Set<string>>(new Set());
  const bombsRef = useRef(bombs);
  bombsRef.current = bombs;
  // Счётчик успешных матчей до проверки появления бомбы
  const bombChargeRef = useRef(0);

  // Единая точка обновления бомб (ref + state), чтобы ref читался из колбэков
  const setBombsSynced = useCallback((next: Set<string>) => {
    bombsRef.current = next;
    setBombs(next);
  }, []);

  // Учёт системной настройки «Уменьшить движение» (общий хук из utils/motion)
  const reduceMotion = useReduceMotion();
  const reduceMotionRef = useRef(false);
  reduceMotionRef.current = reduceMotion;

  // ─── МЕГА-БОМБА (спасение при deadlock: возможных ходов нет) ─────
  // Появляется в центре поля, пульсирует; тап - взрыв ВСЕХ плиток.
  const [megaBombVisible, setMegaBombVisible] = useState(false);
  const megaBombRef = useRef(false);
  // Единая точка обновления (ref + state) - по образцу setBombsSynced:
  // колбэки-каскады читают актуальное значение без перезамыканий
  const setMegaBombSynced = useCallback((visible: boolean) => {
    megaBombRef.current = visible;
    setMegaBombVisible(visible);
  }, []);

  // Пульсация (Reanimated: worklet идёт в rAF и на web).
  // «Уменьшить движение» - без цикла, статичный размер.
  const bombPulse = useSharedValue(1);
  useEffect(() => {
    if (!megaBombVisible) {
      bombPulse.value = 1;
      return;
    }
    if (reduceMotion) return; // значение уже конечное (1)
    bombPulse.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 700 }),
        withTiming(1, { duration: 700 }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(bombPulse);
      bombPulse.value = 1;
    };
  }, [megaBombVisible, bombPulse, reduceMotion]);

  const bombStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bombPulse.value }],
  }));

  // Безопасная вибрация (web - тихий no-op внутри хука)
  const safeHaptic = useSafeHaptic();

  // ─── ПРИВЕТСТВЕННОЕ ВИДЕО (паттерн из study.tsx) ─────────
  // На вебе AccessibilityInfo отвечает асинхронно. Проверяем предпочтение
  // до первого кадра, чтобы не запустить и тут же оборвать загрузку ролика.
  const [welcomeVisible, setWelcomeVisible] = useState(() =>
    !webGame && (typeof window === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
  );
  // Дублируем видимость в ref: hideWelcome вызывается из колбэков жестов
  const welcomeVisibleRef = useRef(welcomeVisible);
  const welcomeOpacity = useSharedValue(0);
  const welcomeScale = useSharedValue(0.8);
  const welcomeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // null-источник после скрытия - плеер освобождает видеопамять (как в study).
  // reduceMotion: декоративное welcome-видео не монтируется (как в study/trace-letter).
  const showWelcomeVideo = welcomeVisible && !reduceMotion;
  const welcomePlayer = useVideoPlayer(showWelcomeVideo ? WELCOME_VIDEO : null, (p) => {
    p.loop = true;
    p.muted = true;
    if (showWelcomeVideo) p.play();
  });
  // Ref на плеер - чтобы чистить/возобновлять видео в useFocusEffect,
  // не добавляя welcomePlayer в зависимости (иначе эффект перезапускался бы
  // при смене источника и заново проигрывал приветствие и волну появления)
  const welcomePlayerRef = useRef(welcomePlayer);
  welcomePlayerRef.current = welcomePlayer;

  // fast = скрыть сразу (взаимодействие с кубиками), иначе - плавно за 400мс
  const hideWelcome = useCallback(
    (fast = false) => {
      if (!welcomeVisibleRef.current) return;
      welcomeVisibleRef.current = false;
      if (welcomeTimerRef.current) {
        clearTimeout(welcomeTimerRef.current);
        welcomeTimerRef.current = null;
      }
      try {
        welcomePlayer?.pause();
      } catch {}
      if (reduceMotionRef.current) {
        setWelcomeVisible(false);
        return;
      }
      const dur = fast ? 200 : 400;
      welcomeOpacity.value = withTiming(0, { duration: dur });
      welcomeScale.value = withTiming(0.8, { duration: dur });
      welcomeTimerRef.current = setTimeout(() => {
        welcomeTimerRef.current = null;
        setWelcomeVisible(false);
      }, dur);
    },
    [welcomeOpacity, welcomeScale, welcomePlayer],
  );

  // Появление через 300мс, автоскрытие через 6.3с
  useEffect(() => {
    if (!welcomeVisible) return;
    welcomeVisibleRef.current = true;

    if (reduceMotion) {
      welcomeOpacity.value = 1;
      welcomeScale.value = 1;
    } else {
      welcomeOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
      welcomeScale.value = withDelay(300, withSpring(1, { damping: 12, stiffness: 140 }));
    }

    const timer = setTimeout(() => hideWelcome(), WELCOME_LIFETIME_MS);
    welcomeTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [welcomeVisible, hideWelcome, reduceMotion, welcomeOpacity, welcomeScale]);

  const welcomeAnimStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [{ scale: welcomeScale.value }],
  }));

  // ─── Попап-расшифровка «буква + слово» (только режим картинок) ───
  // Появляется после успешного матча в левом верхнем углу - там же, где
  // приветственное видео: к этому моменту оно уже погасло (любое касание
  // гасит его раньше, а матч без касания не собрать).
  const [popupInfo, setPopupInfo] = useState<{ letter: string; word: string } | null>(null);
  const popupOpacity = useSharedValue(0);
  const popupScale = useSharedValue(0.8);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showEmojiPopup = useCallback((tile: TileType) => {
    // Только в режиме картинок и только со словом-расшифровкой
    if ((!webGame && tileModeRef.current !== 'emoji') || !tile.word) return;
    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
    setPopupInfo({ letter: tile.letter, word: tile.word });
  }, [webGame]);

  // Появление пружиной, автоскрытие через 2 секунды.
  // «Уменьшить движение» - без пружин, значения сразу конечные.
  useEffect(() => {
    if (popupInfo) {
      if (reduceMotionRef.current) {
        popupOpacity.value = 1;
        popupScale.value = 1;
      } else {
        popupOpacity.value = withTiming(1, { duration: 200 });
        popupScale.value = withSpring(1, { damping: 12, stiffness: 140 });
      }
      popupTimerRef.current = setTimeout(() => {
        popupTimerRef.current = null;
        setPopupInfo(null);
      }, webGame ? Math.max(POPUP_LIFETIME_MS, voiceEnd.current - Date.now() + 100) : POPUP_LIFETIME_MS);
    } else {
      if (reduceMotionRef.current) {
        popupOpacity.value = 0;
        popupScale.value = 0.8;
      } else {
        popupOpacity.value = withTiming(0, { duration: 200 });
        popupScale.value = withTiming(0.8, { duration: 200 });
      }
    }
  }, [popupInfo, popupOpacity, popupScale, webGame]);

  const popupAnimStyle = useAnimatedStyle(() => ({
    opacity: popupOpacity.value,
    transform: [{ scale: popupScale.value }],
  }));

  // ─── Анимационные значения на каждую клетку ─────────────
  const scalesRef = useRef<Animated.Value[][] | null>(null);
  if (scalesRef.current === null) {
    scalesRef.current = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => new Animated.Value(1)),
    );
  }
  const scales = scalesRef.current!;

  const translationsRef = useRef<Animated.ValueXY[][] | null>(null);
  if (translationsRef.current === null) {
    translationsRef.current = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => new Animated.ValueXY()),
    );
  }
  const translations = translationsRef.current!;

  const gridRef = useRef(grid);
  gridRef.current = grid;
  // Текущий набор кубиков - для колбэков (каскады читают кубик по индексу сетки)
  const tilesRef = useRef(tiles);
  tilesRef.current = tiles;
  const draggingRef = useRef<CellPos | null>(null);
  draggingRef.current = dragging;
  const hoverRef = useRef<CellPos | null>(null);
  hoverRef.current = hover;
  const collectedRef = useRef(collected);
  collectedRef.current = collected;
  const busyRef = useRef(false);
  const matchedCountRef = useRef(0);
  const [starProgress, setStarProgress] = useState(0);
  const burstIdRef = useRef(1);

  // Общие таймеры с автоочисткой (хук из hooks/useTimers - как в study)
  const { schedule, clearAll } = useTimers();

  // ─── Повторная озвучка собранной плитки - только mp3 (волна B) ──
  // Цепочка «Буква X» → слоги: handle playVoiceSequence + свои отложенные
  // шаги под токен. Новый тап бампит токен - отложенные слоги прежнего
  // тапа дальше не играют (без наезда «Буква А» на слоги «Кота»).
  const replayVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const replayChainRef = useRef(0);
  const speak = useCallback((steps: VoiceStep[]) => {
    replayChainRef.current++;
    replayVoiceRef.current?.cancel();
    replayVoiceRef.current = playVoiceSequence(steps);
    voiceEnd.current = Date.now() + replayVoiceRef.current.totalMs;
  }, []);

  const listen = useCallback((i: number) => {
    const tile = tilesRef.current[i];
    if (!tile || (busyRef.current && !won) || draggingRef.current || megaBombRef.current) return;
    if (!won) showEmojiPopup(tile);
    speak(matchVoice(tile, true));
  }, [showEmojiPopup, speak, won]);

  const guide = useCallback((voice: boolean) => {
    if (megaBombRef.current) {
      if (voice) speak([{ kind: 'action', key: 'najminabolshuyubombu' }]);
      return;
    }
    if (busyRef.current || draggingRef.current) return;
    const choice = (start?: CellPos) => findCollectionMove(gridRef.current, collectedRef.current, start, bombsRef.current);
    const fromSelected = picked && choice(picked);
    if (!fromSelected) setPicked(null);
    setHint(fromSelected || choice());
    setPopupInfo(null);
    if (voice) speak([{ kind: 'action', key: 'etotkubiksuda' }]);
  }, [picked, speak]);

  // ─── Полёт звезды к счётчику ⭐ в шапке (паттерн из study) ──
  const rootRef = useRef<View>(null);
  const boardRef = useRef<View>(null);
  const starChipRef = useRef<View>(null);
  const starSize = r.s(r.isSmall ? 24 : 32);
  const [starVisible, setStarVisible] = useState(false);
  const starX = useRef(new Animated.Value(0)).current;
  const starY = useRef(new Animated.Value(0)).current;
  const starOpacity = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0.5)).current;

  // Поп-ин карточек «Собрано»
  const collectScalesRef = useRef<Animated.Value[] | null>(null);
  if (collectScalesRef.current === null) {
    // Пружинка на каждый кубик текущего набора (SET_SIZE)
    collectScalesRef.current = Array.from({ length: SET_SIZE }, () => new Animated.Value(1));
  }
  const collectScales = collectScalesRef.current!;
  const prevCollectedRef = useRef<Set<number>>(new Set());

  const updateDragging = useCallback((pos: CellPos | null) => {
    draggingRef.current = pos;
    setDragging(pos);
  }, []);

  const clearHover = useCallback(() => {
    hoverRef.current = null;
    setHover(null);
  }, []);

  // Волна появления поля: кубики всплывают по диагонали
  const popInWave = useCallback(() => {
    const stagger = reduceMotionRef.current ? 0 : 22;
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        if (stagger > 0) {
          scales[rr][cc].setValue(0.2);
          const delay = (rr + cc) * stagger;
          schedule(() => {
            Animated.spring(scales[rr][cc], {
              toValue: 1,
              friction: 5,
              tension: 120,
              useNativeDriver: true,
            }).start();
          }, delay);
        } else {
          scales[rr][cc].setValue(1);
        }
      }
    }
    return stagger * 6;
  }, [schedule, scales]);

  // Новые карточки «Собрано» всплывают пружиной
  useEffect(() => {
    const added: number[] = [];
    collected.forEach((i) => {
      if (!prevCollectedRef.current.has(i)) added.push(i);
    });
    prevCollectedRef.current = collected;
    if (added.length === 0 || reduceMotion) return;
    added.forEach((i) => {
      collectScales[i].setValue(0.2);
      Animated.spring(collectScales[i], {
        toValue: 1,
        friction: 4,
        tension: 130,
        useNativeDriver: true,
      }).start();
    });
  }, [collected, collectScales, reduceMotion]);

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('match3');
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setBestScore(b.match3Score ?? 0));

      // Вернулись - возобновляем приветственное видео, если оно ещё живёт
      if (welcomeVisibleRef.current && !reduceMotionRef.current && !welcomePlayerRef.current?.playing) {
        try {
          welcomePlayerRef.current?.play();
        } catch {}
      }

      // Голосовое задание при входе - дети не читают подсказку
      schedule(() => {
        if (!hasUserGesture()) return;
        if (webGame) {
          if (replayVoiceRef.current || !firstMove.current || draggingRef.current) return;
          const letters = tileModeRef.current === 'letter';
          if (letters) setHint(findCollectionMove(gridRef.current, collectedRef.current));
          speak([{ kind: 'action', key: letters ? 'etotkubiksuda' : 'peretashikartinkiisoberitrivryad' }]);
          return;
        }
        void playActionSound('peretashikartinkiisoberitrivryad').then((played) => {
          if (!played) reportMissingVoice('action', 'peretashikartinkiisoberitrivryad');
        });
      }, 250);

      // Волна появления поля при входе
      if (!webGame) schedule(() => popInWave(), 300);

      return () => {
        clearAll();
        // Гасим приветствие: таймер фейда не должен «выстрелить» после ухода
        if (welcomeTimerRef.current) {
          clearTimeout(welcomeTimerRef.current);
          welcomeTimerRef.current = null;
        }
        // Ушли с экрана - глушим фоновое декоративное видео (как в study)
        try {
          welcomePlayerRef.current?.pause();
        } catch {}
        setBursts([]);
        updateDragging(null);
        clearHover();
        // Если ушли с экрана посреди каскада - поле может «залипнуть» без этого сброса
        busyRef.current = false;
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            translations[rr][cc].setValue({ x: 0, y: 0 });
            scales[rr][cc].setValue(1);
          }
        }
        // Ушли с экрана - гасим попап-расшифровку, таймер не должен «выстрелить»
        if (popupTimerRef.current) {
          clearTimeout(popupTimerRef.current);
          popupTimerRef.current = null;
        }
        setPopupInfo(null);
        // Цепочка тапа по собранной плитке не дочитывается после ухода
        replayVoiceRef.current?.cancel();
        replayVoiceRef.current = null;
        replayChainRef.current += 1;
        stopSyllableSound();
        stopLetterSound();
        Speech.stop();
        stopActionSound();
      };
    }, [
      clearAll,
      clearHover,
      speak,
      webGame,
      popInWave,
      schedule,
      scales,
      translations,
      updateDragging,
    ]),
  );

  const resetScales = useCallback(() => {
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        scales[rr][cc].setValue(1);
      }
    }
  }, [scales]);

  // ─── Полёт звезды от сгоревшего кубика к счётчику ⭐ (как в study) ───
  const animateStarFly = useCallback(
    (startX: number, startY: number, endX: number, endY: number) => {
      setStarVisible(true);
      starX.setValue(startX);
      starY.setValue(startY);
      starOpacity.setValue(0);
      starScale.setValue(0.5);

      Animated.parallel([
        Animated.timing(starOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(starScale, { toValue: 1.4, friction: 4, tension: 100, useNativeDriver: true }),
      ]).start(() => {
        Animated.parallel([
          Animated.timing(starX, {
            toValue: endX,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starY, {
            toValue: endY,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starOpacity, {
            toValue: 0,
            duration: 300,
            delay: 550,
            useNativeDriver: true,
          }),
          Animated.timing(starScale, { toValue: 0.6, duration: 800, useNativeDriver: true }),
        ]).start(() => setStarVisible(false));
      });
    },
    [starOpacity, starScale, starX, starY],
  );

  // boardX/boardY - центр кубика в координатах сетки (как у взрывов)
  const flyStar = useCallback(
    async (boardX: number, boardY: number) => {
      if (reduceMotionRef.current) return;
      const [root, board, to] = await Promise.all([
        measure(rootRef.current),
        measure(boardRef.current),
        measure(starChipRef.current),
      ]);
      if (!root || !board || !to) return;
      const sx = board.x - root.x + cellGap + boardX - starSize / 2;
      const sy = board.y - root.y + cellGap + boardY - starSize / 2;
      const ex = to.x - root.x + to.width / 2 - starSize / 2;
      const ey = to.y - root.y + to.height / 2 - starSize / 2;
      animateStarFly(sx, sy, ex, ey);
    },
    [animateStarFly, cellGap, starSize],
  );

  // ─── Перезапуск поля (кнопка «Перемешать» и нет ходов) ───
  const restartBoard = useCallback(() => {
    busyRef.current = true;
    setPopupInfo(null);
    misses.current = 0;
    updateDragging(null);
    clearHover();
    setBursts([]);
    // Новое поле - бомб нет (старые сгорели вместе со старым полем)
    setBombsSynced(new Set());
    // Мега-бомба от старого поля больше не нужна
    setMegaBombSynced(false);

    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        translations[rr][cc].setValue({ x: 0, y: 0 });
      }
    }

    // При перемешивании на вебе и при спасении сохраняем набор и прогресс.
    const waveMs = popInWave();
    setGrid(createInitialGrid(tilesRef.current.length, collectedRef.current));
    schedule(() => {
      busyRef.current = false;
    }, 240 + waveMs);
  }, [clearHover, popInWave, schedule, setBombsSynced, setGrid, setMegaBombSynced, translations, updateDragging]);

  // ─── Новая игра: новый случайный набор + свежее поле ─────
  // Вызывается при смене режима, по кнопке «Перемешать» и при входе
  // с сохранённым режимом букв. Раньше набор кубиков (5 эмодзи) был
  // фиксированным - теперь каждая игра играет своей шестёркой (задача 2).
  const startNewGame = useCallback(
    (mode: TileMode) => {
      setWon(false);
      firstMove.current = true;
      misses.current = 0;
      if (webGame) bombChargeRef.current = 0;
      replayVoiceRef.current?.cancel();
      replayVoiceRef.current = null;
      replayChainRef.current += 1;
      stopSyllableSound();
      setPopupInfo(null);
      // Набор под режим: картинки - случайные эмодзи, буквы - случайные буквы
      const nextTiles = mode === 'emoji' ? buildEmojiTiles(match3Data) : buildLetterTiles(match3Data);
      tilesRef.current = nextTiles;
      setTiles(nextTiles);

      // Индексы «Собрано» относились к старому набору - обнуляем
      const emptyCollected = new Set<number>();
      collectedRef.current = emptyCollected;
      setCollected(emptyCollected);

      updateDragging(null);
      clearHover();
      setBursts([]);
      // Новое поле - бомб нет (старые сгорели вместе со старым набором)
      setBombsSynced(new Set());
      // Мега-бомба от старого набора больше не нужна
      setMegaBombSynced(false);
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          translations[rr][cc].setValue({ x: 0, y: 0 });
        }
      }
      // Волна пересборки - на это время блокируем взаимодействия
      busyRef.current = true;
      const waveMs = popInWave();
      setGrid(createInitialGrid(nextTiles.length));
      schedule(() => {
        busyRef.current = false;
      }, 240 + waveMs);
    },
    [clearHover, match3Data, popInWave, schedule, setBombsSynced, setGrid, setMegaBombSynced, translations, updateDragging, webGame],
  );

  // ─── Очки и прогресс звёзд после очистки клеток ─────────
  // Используется и обычным матчем, и детонацией бомбы.
  // points - начисляемые очки, clearedCount - сколько кубиков снято (для звёзд),
  // src - взрыв, от которого лететь звезде.
  const awardMatch = useCallback(
    (points: number, clearedCount: number, src?: BurstDef) => {
      setScore((prevScore) => {
        const newScore = prevScore + points;
        updateBestScore('match3Score', newScore, 'max').then((result) => {
          if (result.updated) setBestScore(result.current);
        });
        return newScore;
      });

      const beforeStars = Math.floor(matchedCountRef.current / STARS_PER_MATCH);
      matchedCountRef.current += clearedCount;
      setStarProgress(matchedCountRef.current % STARS_PER_MATCH);
      const afterStars = Math.floor(matchedCountRef.current / STARS_PER_MATCH);
      if (afterStars > beforeStars) {
        const gained = afterStars - beforeStars;
        playSfx('star');
        // Звезда летит от сгоревшего кубика к счётчику ⭐ (как в study)
        if (src) flyStar(src.x, src.y);
        (async () => {
          const total = await addStars(gained);
          setStars(total);
        })();
      }
    },
    [flyStar],
  );

  // ─── Схлопывание поля: сжечь клетки → гравитация → анимации ───
  // Общий шаг для каскада матчей и взрыва бомбы. Бомбы при этом
  // «едут» вместе с кубиками: сгоревшая убирается, упавшая - меняет ключ.
  const collapseGrid = useCallback(
    (startGrid: Grid, cleared: Set<string>, reduced: boolean): Grid => {
      const cleaned: Grid = startGrid.map((row, rr) =>
        row.map((tile, cc) => (cleared.has(`${rr}-${cc}`) ? null : tile)),
      );
      const g = webGame
        ? applyCollectionGravity(cleaned, tilesRef.current.length, collectedRef.current)
        : applyGravity(cleaned, tilesRef.current.length);

      const nextBombs = new Set<string>();
      bombsRef.current.forEach((k) => {
        if (!cleared.has(k)) nextBombs.add(k);
      });
      // moves идут снизу вверх по каждой колонке - перенос корректен
      g.moves.forEach(({ from, to }) => {
        const fk = `${from.r}-${from.c}`;
        if (nextBombs.has(fk)) {
          nextBombs.delete(fk);
          nextBombs.add(`${to.r}-${to.c}`);
        }
      });
      setBombsSynced(nextBombs);

      resetScales();
      setGrid(g.grid);

      if (!reduced) {
        // Старые кубики падают на освободившиеся места
        g.moves.forEach(({ from, to }) => {
          const t = translations[to.r][to.c];
          t.setValue({ x: 0, y: -(to.r - from.r) * cellSize });
          Animated.timing(t.y, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        });
        // Новые кубики влетают сверху и «пружинятся»
        g.spawned.forEach(({ r: sr, c: sc, fall }) => {
          const t = translations[sr][sc];
          t.setValue({ x: 0, y: -(fall * cellSize) });
          Animated.timing(t.y, {
            toValue: 0,
            duration: 330,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
          scales[sr][sc].setValue(0.4);
          Animated.spring(scales[sr][sc], {
            toValue: 1,
            friction: 6,
            tension: 130,
            useNativeDriver: true,
          }).start();
        });
      }

      return g.grid;
    },
    [cellSize, resetScales, scales, setBombsSynced, setGrid, translations, webGame],
  );

  // ─── Появление бомбы (на стабильном поле, после каскада) ───
  const maybeSpawnBomb = useCallback(
    (g: Grid) => {
      if (bombsRef.current.size > 0) return; // на поле одновременно одна бомба
      if (bombChargeRef.current < BOMB_AFTER_MATCHES) return;
      if (Math.random() >= BOMB_CHANCE) return;

      const candidates: string[] = [];
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const k = `${rr}-${cc}`;
          if (g[rr][cc] !== null && !bombsRef.current.has(k) &&
            (!webGame || findCollectionMove(g, collectedRef.current, undefined, new Set([k])))) candidates.push(k);
        }
      }
      if (candidates.length === 0) return;

      const key = candidates[Math.floor(Math.random() * candidates.length)];
      const next = new Set(bombsRef.current);
      next.add(key);
      setBombsSynced(next);
      bombChargeRef.current = 0;

      // Звуковой сигнал появления - ребёнок не читает, заметит по звуку и пульсации
      playSfx('star');
    },
    [setBombsSynced, webGame],
  );

  // ─── Каскады: матчи → взрыв → падение → новые кубики ─────
  const processCascades = useCallback(
    (startGrid: Grid, chainLevel: number) => {
      const matched = findMatches(startGrid);

      if (matched.size === 0) {
        if (webGame && collectedRef.current.size === tilesRef.current.length) {
          // Последняя найденная буква должна прозвучать до праздника.
          schedule(() => {
            setWon(true);
            setPopupInfo(null);
            setSkiaConfetti(c => c + 1);
            playSfx('win');
            speak(tileModeRef.current === 'letter'
              ? [{ kind: 'action', key: 'umnizavsebukvisobranu' }]
              : [{ kind: 'action', key: 'pobeda' }, { kind: 'action', key: 'tuspravilsya' }]);
          }, Math.max(80, voiceEnd.current - Date.now() + 100));
          return;
        }
        if (!hasPossibleMoves(startGrid) || (webGame && bombsRef.current.size &&
          !findCollectionMove(startGrid, collectedRef.current, undefined, bombsRef.current))) {
          // Deadlock: ходов нет. Раньше поле тихо пересобиралось само
          // (schedule(restartBoard, 420)) - ребёнок видел «игра сама
          // перезапустилась». Теперь показываем мега-бомбу: спасение -
          // тап по ней (или 🔀 / смена режима). Поле остаётся заблокировано.
          schedule(() => {
            setMegaBombSynced(true);
            playSfx('star');
            if (webGame) {
              speak([{ kind: 'action', key: 'najminabolshuyubombu' }]);
              return;
            }
            Speech.stop();
            void playActionSound('najminabolshuyubombu').then((played) => {
              if (!played) reportMissingVoice('action', 'najminabolshuyubombu');
            });
          }, webGame ? Math.max(420, voiceEnd.current - Date.now() + 100) : 420);
        } else {
          // Поле стабильно - проверка появления бомбы (одна за раз)
          maybeSpawnBomb(startGrid);
          busyRef.current = false;
        }
        return;
      }

      playSfx('pop');
      if (chainLevel > 0) {
        schedule(() => playSfx('star'), 120);
        if (webGame) {
          setChain(chainLevel + 1);
          schedule(() => setChain(n => n === chainLevel + 1 ? 0 : n), 850);
        }
      }

      if (chainLevel === 0) {
        // Успешный ход игрока - копим «заряд» для бомбы
        bombChargeRef.current += 1;

        const types = matchedTileTypes(startGrid, matched);
        const first = webGame ? types.find(i => !collectedRef.current.has(i)) ?? types[0] : types[0];
        const tile = tilesRef.current[first];
        if (tile) {
          // Голосовое сопровождение матча - только короткая похвала.
          // Буквы и слова больше не озвучиваются при лопании кубиков:
          // расшифровка «А - Арбуз» осталась визуальной (попап).
          if (webGame) {
            misses.current = 0;
            speak(matchVoice(tile, false));
          } else {
            Speech.stop();
            void playActionSound('molodec').then((played) => {
              if (!played) reportMissingVoice('action', 'molodec');
            });
          }

          // Режим картинок: попап-расшифровка «А - Арбуз» (только визуально)
          if (webGame || tileModeRef.current === 'emoji') {
            showEmojiPopup(tile);
          }

          // При двойном ходе попап и похвала одни, но в набор идут обе картинки.
          const next = new Set([...collectedRef.current, ...types]);
          if (next.size > collectedRef.current.size) {
            collectedRef.current = next;
            setCollected(next);

            // Весь набор собран - мини-праздник (как win-экран в memory)
            if (next.size === tilesRef.current.length) {
              ymGameWin();
              petWin('match3');
              if (!webGame) setSkiaConfetti((c) => c + 1);
              if (!webGame) schedule(() => {
                if (collectedRef.current !== next) return;
                playSfx('win');
                Speech.stop();
                void playActionSound('umnizavsebukvisobranu').then((played) => {
                  if (!played) reportMissingVoice('action', 'umnizavsebukvisobranu');
                });
              }, 2300);
            }
          }
        }
      }

      // Взрывы + «сжатие» кубиков (при «Уменьшить движение» - просто исчезают)
      const reduced = reduceMotionRef.current;
      const newBursts: BurstDef[] = [];
      matched.forEach((key) => {
        const [rr, cc] = key.split('-').map(Number);
        const t = startGrid[rr][cc];
        const burstTile = t !== null ? tilesRef.current[t] : undefined;
        newBursts.push({
          id: burstIdRef.current++,
          x: cc * cellSize + cellSize / 2,
          y: rr * cellSize + cellSize / 2,
          color: burstTile ? burstTile.color : APP_THEME.accentYellow,
        });
        if (reduced) {
          Animated.timing(scales[rr][cc], {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.sequence([
            Animated.timing(scales[rr][cc], {
              toValue: 1.25,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scales[rr][cc], {
              toValue: 0,
              duration: 200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start();
        }
      });
      if (!reduced) setBursts((prev) => [...prev, ...newBursts]);

      const points = matched.size * (chainLevel + 1);
      awardMatch(points, matched.size, newBursts[0]);

      schedule(() => {
        const g = collapseGrid(startGrid, matched, reduced);
        schedule(() => processCascades(g, chainLevel + 1), 330);
      }, 350);
    },
    [
      awardMatch,
      cellSize,
      collapseGrid,
      maybeSpawnBomb,
      speak,
      webGame,
      schedule,
      scales,
      setMegaBombSynced,
      showEmojiPopup,
    ],
  );

  // ─── Детонация бомбы: вся строка ИЛИ колонка (направление случайно) ───
  const detonateBomb = useCallback(
    (pos: CellPos) => {
      const key = `${pos.r}-${pos.c}`;
      if (!bombsRef.current.has(key)) return;
      if (busyRef.current) return; // занято каскадом/свопом - дождаться
      busyRef.current = true;

      hideWelcome(true);

      const horizontal = Math.random() < 0.5;
      const cleared = new Set<string>();
      if (horizontal) {
        for (let cc = 0; cc < GRID_SIZE; cc++) cleared.add(`${pos.r}-${cc}`);
      } else {
        for (let rr = 0; rr < GRID_SIZE; rr++) cleared.add(`${rr}-${pos.c}`);
      }
      // Сама бомба уже «уходит» - её ключ убираем из множества сразу
      const nextBombs = new Set(bombsRef.current);
      nextBombs.delete(key);
      setBombsSynced(nextBombs);

      // Эффект: звук/вибрация + «Молодец!» + вспышка 💥 в каждой клетке линии
      playSfx('explosion');
      if (webGame) replayVoiceRef.current?.cancel();
      Speech.stop();
      void playActionSound('molodec').then((played) => {
        if (!played) reportMissingVoice('action', 'molodec');
      });

      const reduced = reduceMotionRef.current;
      const newBursts: BurstDef[] = [];
      cleared.forEach((k) => {
        const [rr, cc] = k.split('-').map(Number);
        newBursts.push({
          id: burstIdRef.current++,
          x: cc * cellSize + cellSize / 2,
          y: rr * cellSize + cellSize / 2,
          color: APP_THEME.accentOrange,
          emoji: '💥',
        });
        if (reduced) {
          Animated.timing(scales[rr][cc], {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.sequence([
            Animated.timing(scales[rr][cc], {
              toValue: 1.3,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scales[rr][cc], {
              toValue: 0,
              duration: 200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start();
        }
      });
      if (!reduced) setBursts((prev) => [...prev, ...newBursts]);

      // +1 очко за каждую клетку линии (как обычный матч без цепной надбавки)
      awardMatch(cleared.size, cleared.size, newBursts[0]);

      // 300мс - даём вспышке разыграться, затем пересборка поля и каскад
      schedule(() => {
        const cur = gridRef.current;
        // Сжигаем только непустые клетки линии (иначе гравитация считает лишние)
        const realCleared = new Set<string>();
        cleared.forEach((k) => {
          const [rr, cc] = k.split('-').map(Number);
          if (cur[rr][cc] !== null) realCleared.add(k);
        });
        const g = collapseGrid(cur, realCleared, reduced);
        // chainLevel = 1: продолжение «цепочки» бомбы - без нового баннера буквы,
        // чтобы не перебивать «Молодец!» от взрыва
        schedule(() => processCascades(g, 1), 330);
      }, 300);
    },
    [
      awardMatch,
      cellSize,
      collapseGrid,
      hideWelcome,
      processCascades,
      schedule,
      scales,
      setBombsSynced,
      webGame,
    ],
  );

  // ─── Мега-бомба: взрыв ВСЕХ плиток (спасение от deadlock) ───
  const explodeAllTiles = useCallback(() => {
    const reduced = reduceMotionRef.current;
    const newBursts: BurstDef[] = [];
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        newBursts.push({
          id: burstIdRef.current++,
          x: cc * cellSize + cellSize / 2,
          y: rr * cellSize + cellSize / 2,
          color: APP_THEME.accentOrange,
          emoji: '💥',
        });
        // Каждая плитка схлопывается (при «Уменьшить движение» - просто гаснет)
        if (reduced) {
          Animated.timing(scales[rr][cc], {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        } else {
          Animated.sequence([
            Animated.timing(scales[rr][cc], {
              toValue: 1.3,
              duration: 110,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scales[rr][cc], {
              toValue: 0,
              duration: 200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start();
        }
      }
    }
    if (!reduced) setBursts((prev) => [...prev, ...newBursts]);

    // Очки за каждую плитку поля (без прогресса круга - звезда отдельной наградой)
    awardMatch(GRID_SIZE * GRID_SIZE, 0);

    // 400мс - даём взрыву разыграться, затем свежее поле: restartBoard
    // сам создаёт расклад с гарантированным ходом и снимает busyRef
    schedule(() => restartBoard(), 400);
  }, [awardMatch, cellSize, restartBoard, scales, schedule]);

  const handleMegaBombPress = useCallback(() => {
    if (!megaBombRef.current) return; // бомбы нет / уже взорвана
    setMegaBombSynced(false);
    busyRef.current = true;

    playSfx('big_bomb');
    safeHaptic(Haptics.ImpactFeedbackStyle.Heavy);

    if (webGame) replayVoiceRef.current?.cancel();
    Speech.stop();
    void playActionSound('bumvseplitkivzorvalis').then((played) => {
      if (!played) reportMissingVoice('action', 'bumvseplitkivzorvalis');
    });

    // Награда за спасение: +1 ⭐ напрямую в копилку (мимо счётчика по матчам)
    (async () => {
      const total = await addStars(1);
      setStars(total);
    })();

    explodeAllTiles();
  }, [explodeAllTiles, safeHaptic, setMegaBombSynced, webGame]);

  const removeBurst = useCallback((id: number) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // ─── Перетаскивание ─────────────────────────────────────
  // Кубик возвращается на место без обмена
  const snapBack = useCallback(
    (rr: number, cc: number) => {
      const t = translations[rr][cc];
      Animated.parallel([
        Animated.spring(t.x, { toValue: 0, friction: 6, tension: 200, useNativeDriver: true }),
        Animated.spring(t.y, { toValue: 0, friction: 6, tension: 200, useNativeDriver: true }),
        Animated.spring(scales[rr][cc], {
          toValue: 1,
          friction: 5,
          tension: 150,
          useNativeDriver: true,
        }),
      ]).start();
      updateDragging(null);
      clearHover();
    },
    [clearHover, scales, translations, updateDragging],
  );

  // Обмен двух соседей с анимацией; без матча - плавный возврат
  const trySwap = useCallback(
    (a: CellPos, b: CellPos) => {
      if (busyRef.current) {
        snapBack(a.r, a.c);
        return;
      }
      busyRef.current = true;

      const ox = (b.c - a.c) * cellSize;
      const oy = (b.r - a.r) * cellSize;
      const ta = translations[a.r][a.c];
      const tb = translations[b.r][b.c];

      // Обмен местами (кубик A едет к B, B - к A)
      Animated.parallel([
        Animated.timing(ta.x, { toValue: ox, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(ta.y, { toValue: oy, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(tb.x, { toValue: -ox, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(tb.y, { toValue: -oy, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (!finished) {
          busyRef.current = false;
          tb.setValue({ x: 0, y: 0 });
          snapBack(a.r, a.c);
          return;
        }

        const currentGrid = gridRef.current;
        const swapped = swapCells(currentGrid, a, b);
        updateDragging(null);
        clearHover();
        Animated.timing(scales[a.r][a.c], { toValue: 1, duration: 120, useNativeDriver: true }).start();

        const matches = findMatches(swapped);
        const hiddenMatch = webGame && [...matches].some(k => bombsRef.current.has(k));
        if (matches.size > 0 && !hiddenMatch) {
          ta.setValue({ x: 0, y: 0 });
          tb.setValue({ x: 0, y: 0 });
          setGrid(swapped);
          // Бомба «переезжает» вместе с кубиком на новую позицию
          const ka = `${a.r}-${a.c}`;
          const kb = `${b.r}-${b.c}`;
          const bombA = bombsRef.current.has(ka);
          const bombB = bombsRef.current.has(kb);
          if (bombA !== bombB) {
            const next = new Set(bombsRef.current);
            if (bombA) {
              next.delete(ka);
              next.add(kb);
            } else {
              next.delete(kb);
              next.add(ka);
            }
            setBombsSynced(next);
          }
          schedule(() => processCascades(swapped, 0), 80);
        } else {
          // Не собралось - кубики плавно едут обратно
          playSfx('wrong');
          // Оставляем исходную сетку и возвращаем те же две карточки.
          Animated.parallel([
            Animated.timing(ta.x, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(ta.y, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(tb.x, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(tb.y, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ]).start(() => {
            busyRef.current = false;
            if (webGame && ++misses.current >= 2) {
              misses.current = 0;
              guide(false);
            }
          });
        }
      });
    },
    [
      cellSize,
      clearHover,
      processCascades,
      schedule,
      scales,
      setBombsSynced,
      setGrid,
      snapBack,
      webGame,
      guide,
      translations,
      updateDragging,
    ],
  );

  // Отпускание кубика: обмен, если палец на соседе
  const finishDrag = useCallback(
    (rr: number, cc: number, dx: number, dy: number) => {
      const target = getDropTarget(rr, cc, dx, dy, cellSize);
      clearHover();
      if (target) {
        trySwap({ r: rr, c: cc }, target);
      } else {
        snapBack(rr, cc);
      }
    },
    [cellSize, clearHover, snapBack, trySwap],
  );

  // One hint per idle board. Never intercept touches or perform a move for the child.
  useFocusEffect(useCallback(() => {
    if (dragging || megaBombVisible || welcomeVisible || popupInfo || won) return;
    if (webGame) {
      const delay = picked ? 1450 : firstMove.current ? 1350 : 8000;
      const timer = setTimeout(() => {
        if (gridRef.current === grid) guide(false);
      }, delay);
      return () => clearTimeout(timer);
    }
    const fromPicked = picked && !bombs.size ? findPossibleMove(grid, picked) : null;
    const timer = setTimeout(() => {
      if (busyRef.current || draggingRef.current || gridRef.current !== grid) return;
      if (picked && !fromPicked) setPicked(null);
      if (!bombs.size) setHint(fromPicked ?? findPossibleMove(grid));
    }, fromPicked ? 1250 : picked ? 4000 : 9000);
    return () => clearTimeout(timer);
  }, [grid, dragging, picked, bombs, megaBombVisible, welcomeVisible, popupInfo, guide, webGame, won]));

  const cellInput = useCellInput(cellSize, {
    canStart: (r, c) => !busyRef.current && !draggingRef.current && gridRef.current[r][c] !== null,
    tap(r, c) {
      firstMove.current = false;
      hideWelcome(true);
      setHint(null);
      const here = { r, c };
      if (bombsRef.current.has(`${r}-${c}`)) {
        setPicked(null);
        detonateBomb(here);
      } else if (picked && adjacent(picked, here)) {
        setPicked(null);
        trySwap(picked, here);
      } else {
        setPicked(picked?.r === r && picked.c === c ? null : here);
        playSfx('click');
      }
    },
    lift(r, c) {
      firstMove.current = false;
      setPicked(null);
      setHint(null);
      hideWelcome(true);
      updateDragging({ r, c });
      playSfx('click');
      Animated.spring(scales[r][c], {
        toValue: reduceMotion ? 1 : 1.065,
        friction: 7,
        tension: 180,
        useNativeDriver: true,
      }).start();
    },
    move(r, c, dx, dy) {
      translations[r][c].setValue(getDragOffset(r, c, dx, dy, cellSize));
      const target = getDropTarget(r, c, dx, dy, cellSize);
      if (target?.r !== hoverRef.current?.r || target?.c !== hoverRef.current?.c) {
        hoverRef.current = target;
        setHover(target);
      }
    },
    drop(r, c, dx, dy) {
      if (webGame && bombsRef.current.size) {
        const dest = getDropTarget(r, c, dx, dy, cellSize);
        if (bombsRef.current.has(`${r}-${c}`)) {
          snapBack(r, c);
          detonateBomb({ r, c });
          return;
        }
        if (dest && bombsRef.current.has(`${dest.r}-${dest.c}`)) {
          snapBack(r, c);
          detonateBomb(dest);
          return;
        }
      }
      finishDrag(r, c, dx, dy);
    },
    cancel: snapBack,
  });

  const handleShuffle = useCallback(() => {
    // При deadlock поле заблокировано (busyRef), но 🔀 остаётся выходом
    // наравне с мега-бомбой
    if (draggingRef.current) return;
    if (busyRef.current && !megaBombRef.current) return;
    hideWelcome(true);
    playSfx('click');
    if (webGame) {
      replayVoiceRef.current?.cancel();
      firstMove.current = true;
      restartBoard();
    } else {
      startNewGame(tileMode);
    }
  }, [hideWelcome, startNewGame, tileMode, webGame, restartBoard]);

  // ─── Переключение режима: эмодзи ↔ буквы ─────────────────
  // Смена режима - как новая игра: случайный набор под выбранный режим
  // и свежее поле. Выбор сохраняем в AsyncStorage.
  const handleModeChange = useCallback(
    (newMode: TileMode) => {
      if (newMode === tileMode) return;
      if (draggingRef.current) return;
      // При deadlock режимы тоже остаются выходом (как 🔀)
      if (busyRef.current && !megaBombRef.current) return;
      playSfx('click');
      setTileMode(newMode);
      AsyncStorage.setItem(TILE_MODE_KEY, newMode);
      startNewGame(newMode);
    },
    [startNewGame, tileMode],
  );

  // Загрузка сохранённого режима при монтировании. Если сохранён режим
  // букв - сразу пересобираем набор (стартовый собирали из эмодзи).
  // Флаг boardInitRef: эффект должен отработать РОВНО один раз. Без него
  // повторный запуск (StrictMode на web, повторный промис) пересобирал
  // поле без действий пользователя - причина «самоперезапуска» №2.
  const boardInitRef = useRef(false);
  useEffect(() => {
    if (boardInitRef.current) return;
    boardInitRef.current = true;
    AsyncStorage.getItem(TILE_MODE_KEY).then((saved) => {
      if (saved === 'letter' || saved === 'emoji') {
        setTileMode(saved);
        if (saved !== tileModeRef.current) startNewGame(saved);
      }
    });
  }, [startNewGame]);

  const board = (
    <View
      ref={boardRef}
      style={[
        styles.gridWrapper,
        webGame && { backgroundColor: APP_THEME.surface, ...SIZES.shadowMd },
        {
          padding: cellGap,
          borderRadius: webGame ? SIZES.radiusXl : SIZES.radiusLg,
        },
      ]}
    >
      {grid.map((row, rowIdx) => (
        <View
          key={rowIdx}
          style={dragging?.r === rowIdx ? [styles.gridRow, styles.gridRowRaised] : styles.gridRow}
        >
          {row.map((tileIdx, colIdx) => {
            const isDragSource = dragging?.r === rowIdx && dragging?.c === colIdx;
            const isPicked = picked?.r === rowIdx && picked.c === colIdx;
            const isHint = hint?.some(p => p.r === rowIdx && p.c === colIdx);
            const isTarget = hover?.r === rowIdx && hover?.c === colIdx;
            const tile = tileIdx !== null ? tiles[tileIdx] : null;
            // Кубик-бомба: обычный тайл + флаг бомбы на этой позиции
            const isBomb = tile !== null && bombs.has(`${rowIdx}-${colIdx}`);
            return (
              <View
                key={colIdx}
                {...cellInput(rowIdx, colIdx)}
                accessibilityState={{ selected: isPicked }}
                accessible
                accessibilityRole="button"
                accessibilityLabel={
                  !tile ? 'Пустая клетка' : isBomb
                    ? 'Бомба, нажми чтобы взорвать'
                    : `${tile.word}, буква ${tile.letter}`
                }
                style={[
                  styles.cellWrap,
                  isDragSource && styles.cellWrapRaised,
                  { width: cellSize, height: cellSize },
                ]}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    webGame && !isBomb ? { alignItems: 'center', justifyContent: 'center' } : styles.cell,
                    {
                      width: cardSize,
                      height: cardSize,
                      borderRadius: webGame ? SIZES.radiusMd : cellRadius,
                      backgroundColor: webGame && !isBomb ? 'transparent' : !tile ? APP_THEME.surfaceMuted : isBomb ? APP_THEME.danger : tile.color,
                      transform: [
                        ...translations[rowIdx][colIdx].getTranslateTransform(),
                        { scale: scales[rowIdx][colIdx] },
                      ],
                    },
                    !webGame && tile && tileMode === 'letter' && !isBomb && SKY_KEY,
                    !webGame && isDragSource && styles.cellSelected,
                    !webGame && isPicked && styles.cellPicked,
                    !webGame && isHint && styles.cellHint,
                    !webGame && isTarget && styles.cellHover,
                    isBomb && styles.cellBomb,
                  ]}
                >
                  {tile &&
                    (isBomb ? (
                      <BombFace fontSize={cellEmojiSize} reduced={reduceMotion} />
                    ) : webGame ? (
                      <MatchTile tile={tile} index={tileIdx!} letters={tileMode === 'letter'} size={cardSize}
                        selected={isPicked || isDragSource} guided={!!isHint} target={isTarget} still={reduceMotion}/>
                    ) : tileMode === 'letter' ? (
                      <Text
                        style={[
                          styles.cellLetter,
                          {
                            fontSize: cellEmojiSize * 0.8,
                            // на пастельных плитках белая буква давала 1.7–3.7:1
                            color: APP_THEME.textOnAccent,
                          },
                          SKY_LETTER,
                        ]}
                      >
                        {tile.letter}
                      </Text>
                    ) : tile.image ? (
                      <Image
                        source={tile.image}
                        style={[styles.picture, {
                          width: cellImageSize,
                          height: cellImageSize,
                          borderRadius: imageRadius,
                        }]}
                        contentFit="contain"
                      />
                    ) : (
                      <Text style={[styles.cellEmoji, { fontSize: cellEmojiSize }]}>
                        {tile.emoji}
                      </Text>
                    ))}
                </Animated.View>
              </View>
            );
          })}
        </View>
      ))}

      {webGame && hint && <MoveGuide move={hint} cell={cellSize} rim={cellGap} still={reduceMotion}/>}
      {!webGame && hint && (
        <View pointerEvents="none" accessible={false} aria-hidden style={[styles.swapMark, {
          left: cellGap + (hint[0].c + hint[1].c + 1) * cellSize / 2 - 15,
          top: cellGap + (hint[0].r + hint[1].r + 1) * cellSize / 2 - 15,
        }]}>
          <Text style={styles.swapArrow}>{hint[0].r === hint[1].r ? '↔' : '↕'}</Text>
        </View>
      )}

      {/* Слой взрывов - поверх сетки, не мешает касаниям */}
      <View
        pointerEvents="none"
        style={[
          styles.burstLayer,
          {
            left: cellGap,
            top: cellGap,
            width: cellSize * GRID_SIZE,
            height: cellSize * GRID_SIZE,
          },
        ]}
      >
        {bursts.map((b) => (
          <Explosion
            key={b.id}
            id={b.id}
            x={b.x}
            y={b.y}
            color={b.color}
            emoji={b.emoji}
            size={cellSize}
            reduced={reduceMotion}
            onDone={removeBurst}
          />
        ))}
      </View>

      {/* МЕГА-БОМБА: только при deadlock (ходов нет). Пульсирует,
          чтобы ребёнок заметил; тап - взрыв всех плиток. */}
      {megaBombVisible && (
        <Reanimated.View
          style={[
            styles.megaBombWrap,
            {
              width: megaBombSize,
              height: megaBombSize,
              borderRadius: megaBombSize / 2,
              marginLeft: -megaBombSize / 2,
              marginTop: -megaBombSize / 2,
            },
            bombStyle,
          ]}
        >
          <TouchableOpacity
            onPress={handleMegaBombPress}
            activeOpacity={0.8}
            style={styles.megaBombButton}
            accessibilityRole="button"
            accessibilityLabel="Большая бомба, нажми чтобы взорвать все плитки"
          >
            <Image source={BOMB_IMAGE} contentFit="contain"
              style={{ width: megaBombSize * 0.88, height: megaBombSize * 0.88 }} />
          </TouchableOpacity>
        </Reanimated.View>
      )}
    </View>
  );

  return (
    <ScreenBackground preset="match3">
      <SafeAreaView style={styles.safeArea}>
        <View ref={rootRef} style={styles.root}>
        {webGame ? (
          <MatchStage layout={layout} width={r.width} height={r.height - rsyAreaH} tiles={tiles}
            letters={tileMode === 'letter'} still={reduceMotion} collected={collected} stars={stars}
            progress={starProgress} goal={STARS_PER_MATCH} starRef={starChipRef} chain={chain}
            popup={popupInfo} won={won} bomb={megaBombVisible}
            onShuffle={handleShuffle} onHint={() => guide(true)} onListen={listen} onMode={handleModeChange}
            onNext={() => { playSfx('click'); startNewGame(tileMode); }}
            onExit={() => {
              if (router.canGoBack()) router.back();
              else {
                const cat = categoryLabelForRoute('/match3');
                router.replace(cat ? { pathname: '/', params: { cat } } : '/');
              }
            }}>
            {board}
          </MatchStage>
        ) : <>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH }]}>
          <BackButton />

          <View style={{ flex: 1 }} />

          <View style={[styles.headerCenter, { gap: r.s(8) }]}>
            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor: APP_THEME.accentBlue,
                },
              ]}
              onPress={handleShuffle}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Перемешать поле"
            >
              <Text style={{ fontSize: headerIconSize }}>🔀</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor:
                    tileMode === 'emoji' ? APP_THEME.accentGreen : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => handleModeChange('emoji')}
              disabled={tileMode === 'emoji'}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Показывать картинки"
            >
              <Text style={{ fontSize: headerIconSize }}>🖼️</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor:
                    tileMode === 'letter' ? APP_THEME.accentPurple : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => handleModeChange('letter')}
              disabled={tileMode === 'letter'}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Показывать буквы"
            >
              <Text
                style={{
                  fontSize: headerIconSize,
                  fontWeight: 'bold',
                  color: tileMode === 'letter' ? APP_THEME.white : APP_THEME.textSecondary,
                }}
              >
                АБВ
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1 }} />

          <View
            ref={starChipRef}
            style={[
              styles.starChip,
              {
                minWidth: r.isMobilePhone && r.height > r.width ? r.s(60) : r.s(72),
                height: headerBtnSize,
                paddingHorizontal: r.s(10),
                borderRadius: SIZES.radiusMd,
              },
            ]}
            accessibilityRole="text"
            accessibilityLabel={`Звёзды: ${stars}. До следующей звезды осталось плиток: ${STARS_PER_MATCH - starProgress}`}
          >
            <Text style={[styles.starChipText, { fontSize: starValueSize, color: APP_THEME.starDark }]}>
              ⭐ {stars}
            </Text>
            <View style={styles.starTrack}>
              <View style={[styles.starFill, { width: `${100 * starProgress / STARS_PER_MATCH}%` }]} />
            </View>
          </View>

          <MusicButton hideOnPhone />
        </View>

        {/* Приветственное видео-иконка (появляется при входе, гаснет сама или при тапе) */}
        {showWelcomeVideo && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.welcomeVideoWrap,
              {
                width: r.s(r.isMobilePhone || r.isSmall ? 56 : r.isTablet ? 88 : 72),
                height: r.s(r.isMobilePhone || r.isSmall ? 56 : r.isTablet ? 88 : 72),
                borderRadius: r.s(r.isMobilePhone || r.isSmall ? 56 : r.isTablet ? 88 : 72) / 2,
                top: topBarH + r.s(8),
                left: paddingH,
              },
              welcomeAnimStyle,
            ]}
          >
            <VideoWithPoster
              player={welcomePlayer}
              poster={EVENT_POSTERS.magik}
              style={{
                width: r.s(r.isMobilePhone || r.isSmall ? 56 : r.isTablet ? 88 : 72),
                height: r.s(r.isMobilePhone || r.isSmall ? 56 : r.isTablet ? 88 : 72),
              }}
              contentFit="cover"
            />
          </Reanimated.View>
        )}

        {/* Попап-расшифровка эмодзи: «А - Арбуз» (задача 3, только режим картинок).
            Левый верхний угол - где приветственное видео: к матчу оно уже погасло. */}
        {popupInfo && tileMode === 'emoji' && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.emojiPopup,
              {
                top: topBarH + r.s(8),
                left: paddingH,
                paddingHorizontal: r.s(12),
                paddingVertical: r.s(8),
                gap: r.s(8),
                borderRadius: SIZES.radiusLg,
              },
              popupAnimStyle,
            ]}
          >
            <Text style={[styles.emojiPopupLetter, { fontSize: popupLetterSize }]}>
              {popupInfo.letter}
            </Text>
            <Text style={[styles.emojiPopupWord, { fontSize: popupWordSize }]}>
              {popupInfo.word}
            </Text>
          </Reanimated.View>
        )}

        {/* Основная зона */}
        <View
          style={[
            styles.mainArea,
            { paddingHorizontal: paddingH },
            portraitPhone && styles.mainAreaPortrait,
          ]}
        >
          {/* ЛЕВАЯ ПАНЕЛЬ (на портрете - ряд карточек над полем) */}
          <View
            style={[
              styles.sidePanel,
              portraitPhone
                ? [styles.sidePanelPortrait, { rowGap: collectGap, columnGap: collectGap }]
                : { width: leftColW },
            ]}
          >
            <Text
              style={[
                styles.panelTitle,
                { fontSize: panelTitleSize },
                portraitPhone && styles.panelTitlePortrait,
              ]}
            >
              {portraitPhone ? 'Собрано ' : ''}{collected.size}/{tiles.length}
            </Text>
            {tiles.map((t, i) => {
              const isCollected = collected.has(i);
              return (
                <Animated.View
                  key={i}
                  style={{ transform: [{ scale: collectScales[i] }] }}
                >
                  <TouchableOpacity
                    disabled={!isCollected}
                    activeOpacity={0.7}
                    onPress={() => {
                      // Повторная озвучка буквы и слогов (закрепление) -
                      // только mp3: actions/bukva.mp3 + bukvi/ + slogi/.
                      // TTS убран волной B 2026-11-09 (отчёт
                      // docs/tts-audit-2026-11-09.md §P1-1); записи нет -
                      // тишина + reportMissingVoice (решение владельца).
                      playSfx('click');
                      // Новый тап гасит цепочку предыдущего: cancel()
                      // глушит action/letter + TTS, слог - руками, а
                      // отложенные шаги бампит токен.
                      replayVoiceRef.current?.cancel();
                      replayVoiceRef.current = null;
                      replayChainRef.current += 1;
                      const token = replayChainRef.current;
                      stopSyllableSound();
                      // «Буква X» склейкой: слово «Буква» -
                      // actions/bukva.mp3 (запись уже есть, не писать
                      // заново), имя буквы - bukvi/ (33/33).
                      const seq = playVoiceSequence([
                        { kind: 'action', key: 'bukva', fallback: `Буква ${t.letter}` },
                        { kind: 'letter', letter: t.letter },
                      ]);
                      replayVoiceRef.current = seq;
                      // Слоги по одному; пауза = длительность записи
                      // (SYLLABLE_DURATIONS_MS, для одинарных гласных -
                      // getLetterDuration: RU и EN карты) + 200 мс зазора -
                      // не фиксированные 700.
                      let delay = seq.totalMs + 200;
                      t.syllables.forEach((syl) => {
                        const sylMs =
                          syl.length === 1
                            ? (getLetterDuration(syl.toUpperCase()) ?? 700)
                            : getSyllableDuration(syl);
                        schedule(() => {
                          if (replayChainRef.current !== token) return;
                          void playSyllableSound(syl).then((played) => {
                            if (!played && replayChainRef.current === token) {
                              reportMissingVoice('syllable', syl.toLowerCase());
                            }
                          });
                        }, delay);
                        delay += sylMs + 200;
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isCollected
                        ? tileMode === 'emoji'
                          ? `Собрано: ${t.word}`
                          : `Буква ${t.letter}, нажми чтобы повторить`
                        : tileMode === 'emoji'
                          ? `${t.word}, ещё не собрано`
                          : `${t.letter}, ещё не собрано`
                    }
                    style={[
                      styles.collectCard,
                      {
                        width: collectCardW,
                        height: collectCardH,
                        borderRadius: SIZES.radiusSm,
                        marginVertical: portraitPhone ? 0 : r.s(r.isMobilePhone || r.isSmall ? 2 : 3),
                        backgroundColor: isCollected ? t.color : APP_THEME.surfaceMuted,
                      },
                    ]}
                  >
                    {tileMode === 'emoji' ? (
                      t.image ? (
                        <Image
                          source={t.image}
                          style={[styles.picture, {
                            width: collectImageSize,
                            height: collectImageSize,
                            borderRadius: Math.min(SIZES.radiusSm, collectImageSize * 0.21),
                            opacity: isCollected ? 1 : 0.38,
                          }]}
                          contentFit="contain"
                        />
                      ) : (
                        <Text
                          style={{
                            fontSize: collectEmojiSize,
                            opacity: isCollected ? 1 : 0.25,
                          }}
                        >
                          {t.emoji}
                        </Text>
                      )
                    ) : (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.collectLetter,
                          {
                            fontSize: collectLetterSize,
                            color: isCollected ? APP_THEME.white : APP_THEME.textMuted,
                          },
                        ]}
                      >
                        {t.letter}
                      </Text>
                    )}
                    {isCollected && (
                      <Image source={COLLECTION_STAR} contentFit="contain" style={styles.collectionStar} />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>

          {/* ЦЕНТР - игровое поле */}
          <View style={styles.gridArea}>
            {board}
          </View>

        </View>
        </>}

        {/* Заглушка РСЯ (волна match3-rsy, 2026-11-18): портрет телефона +
            планшеты в портрете (волна 2). Полоса - sibling снизу, не overlay:
            mainArea выше занимает screenH − topBarH − rsyAreaH и на баннер не
            наезжает (availH поля уже вычёл rsyAreaH). Место занято всегда -
            при подключении реального SDK контент не прыгнет. На AdBanner
            этого экрана нет вовсе (компонент в match3 не импортируется),
            поэтому дублей не бывает. */}
        {rsyShown && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

          {/* Летящая к прогрессу звезда (как в study) */}
          {starVisible && (
            <Animated.Text
              pointerEvents="none"
              style={[
                styles.flyingStar,
                {
                  fontSize: starSize,
                  opacity: starOpacity,
                  transform: [{ translateX: starX }, { translateY: starY }, { scale: starScale }],
                },
              ]}
            >
              ⭐
            </Animated.Text>
          )}
        </View>
      </SafeAreaView>

      {/* Skia-праздники (волна 3): шлейф «волшебной пыли» за пальцем при
          перетаскивании кубиков (только веб - на нативе слушателей window
          нет) и конфетти на сбор всего набора. pointerEvents none у обоих. */}
      {r.isWeb && (!webGame || (!reduceMotion && !won)) && <SkiaMagicTrail enabled={r.isWeb} />}
      <SkiaConfetti trigger={skiaConfetti} reduceMotion={reduceMotion} />

      {/* Боковые колонны РСЯ (2026-12-04): absolute в пустых полях окна
          (доска 8×8 связана высотой + панель «Собрано») - скрываются сами. */}
      <SideAdBanners
        side="left"
        contentWidth={webGame ? layout.contentWidth :
          (portraitPhone ? 0 : leftColW) +
          rightColW +
          cellSize * GRID_SIZE +
          cellGap * (GRID_SIZE - 1) +
          r.padding * 2
        }
        blockId={RSY_SIDE_ID}
      />
      <SideAdBanners
        side="right"
        contentWidth={webGame ? layout.contentWidth :
          (portraitPhone ? 0 : leftColW) +
          rightColW +
          cellSize * GRID_SIZE +
          cellGap * (GRID_SIZE - 1) +
          r.padding * 2
        }
        blockId={RSY_SIDE_ID}
      />
    </ScreenBackground>
  );
}
