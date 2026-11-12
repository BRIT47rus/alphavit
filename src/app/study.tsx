import { Speech } from '../utils/speech';
import AdBanner from '../components/AdBanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useVideoPlayer } from 'expo-video';
import VideoWithPoster from '../components/video/VideoWithPoster';
import { posterForLetter, EVENT_POSTERS } from '../utils/videoPosters';
import { hitSlopFor, useResponsive } from '../utils/responsive';
import { addStars } from '../utils/storage';
import { reportError } from '../utils/errors';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings, playLetterSound, stopLetterSound, playWordSound, stopWordSound, playActionSound, stopActionSound, playRhymeSound, stopRhymeSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { hasLetterAudio, LETTER_DURATIONS_MS } from '../utils/letterAudio';
import { RHYME_DURATIONS_MS } from '../utils/rhymeAudio';
import { APP_THEME } from '../utils/theme';
import { useReduceMotion } from '../utils/motion';
import { DARK_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { playSparkNote, SPARK_NOTES } from '../utils/sparkSound';
import { useTimers } from '../hooks/useTimers';
import {
  ALPHABET,
  LETTER_VARIANTS,
  RHYMES,
  VIDEO_MAP,
  VOWELS,
  type LetterVariant,
} from '../data/alphabet';
import LetterCell from '../components/study/LetterCell';
import DisplayCard, { type DisplayCardHandle, type DisplayCardSizes } from '../components/study/DisplayCard';
import FilterBar, { type FilterKey } from '../components/study/FilterBar';
import RhymeModal from '../components/study/RhymeModal';
import ExpandedVideo from '../components/study/ExpandedVideo';
import FirstUseHint from '../components/study/FirstUseHint';
import Confetti from '../components/study/Confetti';
import type { BoxLayout, SparkState } from '../components/study/types';

import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Animated as RNAnimated,
  type LayoutChangeEvent,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const SPARKS_COUNT = 6;
const STUDIED_KEY = '@alphabet_studied_letters';
const HINT_KEY = '@alphabet_hints_shown';
const MIN_TAP = 44;
/** Волна D: клеток на странице пагинации «Азбуки» — 12+12+9 при «Все»
 * (решение владельца 2026-11-10; см. docs/responsive-wave-D-2026-11-10.md). */
const GRID_PAGE_SIZE = 12;
const HINT_LETTER_DELAY = 600;
const HINT_DURATION = 3500;
const HINT_HALF = 24;
const HINT_OFFSET = 64;
// Подсветка строк стиха БЕЗ записи — приблизительная (fallback, P2-3:
// с записью длительность берётся из RHYME_DURATIONS_MS). Оценка символов
// откалибрована под TTS rate 0.85: речь ~на 6% медленнее, чем была на 0.9
// → 75 мс/символ стало 80.
const RHYME_MS_PER_CHAR = 80;
const RHYME_PAUSE_MS = 250;
// Голос TTS: тон ниже прежнего (1.1 → 1.0) — мягче, «не пискляво».
// Темп 0.85: медленнее — длинные слова («твёрдый знак, подъезд») звучат
// целиком и не обрываются следующей фразой при быстрых тапах ребёнка.
const WORD_SPEECH = { language: 'ru-RU', pitch: 1.0, rate: 0.85 };
// Задержка TTS-слова после аудио буквы: записи в bukvi/ — 0.40–1.28 с
// (медиана 0.64, ffprobe 2026-10-29), TTS «заводится» ещё ~100–200 мс.
// Константа — fallback: реальная задержка считается из LETTER_DURATIONS_MS
// (старые 31 файл были 0.5–1.1 с, медиана 0.65 — отсюда прежние 700 мс).
const LETTER_WORD_DELAY_MS = 700; // fallback, если буквы нет в LETTER_DURATIONS_MS
const WORD_AFTER_LETTER_GAP_MS = 200; // пауза между концом записи буквы и словом
const VOWEL_SET = new Set(VOWELS);

// Приветственное видео-иконка (кружок в левом верхнем углу)
const WELCOME_VIDEO = require('../../assets/images/events/hello-video.mp4');

type HintFlags = { letter: boolean };
type Pos = { left: number; top: number };

async function saveJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function measure(node: View | null): Promise<BoxLayout | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

export default function StudyScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  // ─── ФИЛЬТР ───────────────────────────────────────────
  // Объявлен до расчёта сетки: число рядов и размер ячейки зависят от того,
  // сколько букв реально показываем (иначе под фильтром «Гласные» сетка
  // считалась по 33 буквам и ячейки оставались мелкими).
  const [filterType, setFilterType] = useState<FilterKey>('all');
  const filteredAlphabet = useMemo(
    () =>
      ALPHABET.filter((letter) => {
        if (filterType === 'vowels') return VOWEL_SET.has(letter);
        if (filterType === 'consonants') return !VOWEL_SET.has(letter);
        return true;
      }),
    [filterType],
  );

  // ─── ПАГИНАЦИЯ СЕТКИ (волна D, решение владельца 2026-11-10) ───
  // На мобильном телефоне 33 клетки на 320–430 px высоты дают ячейки
  // 22–25 px с буквами 9–13 px (аудит P1-5) — нечитаемо для 2–7 лет.
  // Решение: страницы по 12 клеток (12+12+9 при фильтре «Все») с крупными
  // стрелками ‹ › и точками; планшеты/десктоп показывают все 33 как раньше.
  const paginateGrid = r.isMobilePhone;
  const [gridPage, setGridPage] = useState(0);
  const gridPageCount = paginateGrid
    ? Math.ceil(filteredAlphabet.length / GRID_PAGE_SIZE)
    : 1;
  const safeGridPage = Math.min(gridPage, gridPageCount - 1);
  const pagedAlphabet = useMemo(
    () =>
      paginateGrid
        ? filteredAlphabet.slice(
            safeGridPage * GRID_PAGE_SIZE,
            (safeGridPage + 1) * GRID_PAGE_SIZE,
          )
        : filteredAlphabet,
    [paginateGrid, filteredAlphabet, safeGridPage],
  );

  // ─── РАЗМЕРЫ ──────────────────────────────────────────
  const baseTopBarH = r.s(r.isSmall ? 44 : 52);
  const paddingH = r.padding;
  // Низкий экран (телефон в landscape, маленькое окно браузера или iframe):
  // на 360 px высоты шапка, отступы и баннер съедают почти всё, и на сетку
  // остаётся ~90 px — ячейки превращаются в точки (замер 568×320: 6 px при
  // pitch 16). В этом режиме убираем «воздух»: вертикальные отступы шапки,
  // нижний отступ контента и веб-запас. Смысл и размеры кнопок не меняются.
  const tightH = r.height < 370;
  const paddingV = tightH ? r.s(4) : r.padding / 2;
  const contentMaxW = r.contentMaxWidth;
  const contentW = Math.min(r.width, contentMaxW);

  // ─── HEADER BLOCK (замеры) ────────────────────────────
  // Высоты FilterBar и блока кнопок — единственный источник правды; они
  // приходят из onLayout. Дефолты нужны только до первого замера (один
  // кадр), иначе gridH считался бы «без шапки» и сетка наезжала на кнопки.
  const filterBarRef = useRef<View>(null);
  const controlsRef = useRef<View>(null);
  const filterBarHRef = useRef(0);
  const controlsHRef = useRef(0);
  const [, bumpHeaderLayout] = useState(0);
  // Реальный размер колонки букв (onLayout): сетка считается по нему, а не по
  // формуле от высоты окна — формула не знала точную высоту шапки и футера.
  const [gridBox, setGridBox] = useState<{ w: number; h: number } | null>(null);
  const handleGridBoxLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setGridBox((prev) =>
      prev && Math.abs(prev.w - width) < 0.5 && Math.abs(prev.h - height) < 0.5
        ? prev
        : { w: width, h: height },
    );
  }, []);

  // Кнопки прижаты к topBar (решение владельца 2026-11-11): верхнего отступа нет
  const headerPadBottom = tightH ? 0 : r.s(4);
  // Планшет/телефон: фильтр и кнопки управления и MusicButton меньше (< 1024 px)
  const compactControls = r.width < 1024;
  // Фильтр живёт в строке топбара (рядом с BackButton/MusicButton): высота
  // топбара подстраивается под замер фильтра, сетка вычитает фактическую.
  const filterBarH = filterBarHRef.current || r.s(r.isSmall ? 40 : 48);
  const controlsH = controlsHRef.current || r.s(r.isSmall ? 48 : 56);
  const topBarH = Math.max(baseTopBarH, filterBarH + r.s(6));
  const headerBlockH = controlsH + headerPadBottom;

  const gap = r.isWeb ? 10 : r.isSmall ? 2 : r.s(3);

  const cardRatio = paginateGrid ? 0.2 : r.isWeb ? 0.3 : 0.25;
  const gridRatio = 1 - cardRatio;
  const gapBetweenCols = r.s(14);
  const rightColW = (contentW - paddingH * 2) * gridRatio - gapBetweenCols;

  const bannerHeight = r.isWeb && !r.isMobilePhone ? 56 : 0;
  // Веб-запас 24 px — страховка от скролла на обычных экранах; на низком
  // экране он сам становится причиной сжатой сетки, поэтому снимается.
  const webSlack = r.isWeb && !tightH ? 24 : 0;
  // Стрелки-точки пагинации (волна D): высота резервируется у сетки;
  // сами стрелки — 44 px высоты (тап-зона)
  // Пагинация — отдельная строка у самого низа экрана (отступ как у шапки);
  // её высота вычитается здесь один раз, fitGrid её не трогает.
  const pagerH = paginateGrid ? 44 + SIZES.paddingSm : 0;
  const gridH = Math.max(
    0,
    r.height -
      topBarH -
      headerBlockH -
      paddingV * 2 -
      bannerHeight -
      webSlack -
      pagerH -
      r.s(8),
  );

  // Волна D: на телефоне считаем по СТРАНИЦЕ (12 клеток), а не по всем 33.
  // Клетки квадратные (решение владельца 2026-11-12). Перебираем число колонок
  // и берём вариант с самой крупной клеткой; остаток места делится поровну
  // (сетка центрируется). Ширина/высота — из реального замера колонки.
  // Планшет/десктоп: карточка не растягивается на всю высоту — по пропорции
  // картинки (≈ 1 : 2.4 по ширине колонки). Блок «карточка + буквы» центрируется
  // по экрану (решение владельца 2026-11-12), поэтому ширина сетки — по содержимому.
  const cardColW = Math.max(1, (contentW - paddingH * 2) * cardRatio - gapBetweenCols);
  const areaW = paginateGrid
    ? gridBox?.w ?? rightColW
    : Math.max(1, contentW - paddingH * 2 - cardColW - gapBetweenCols);
  const areaH = gridBox?.h ?? gridH;
  const fitGrid = (perRow: number) => {
    const rowCount = Math.ceil(pagedAlphabet.length / perRow);
    const cellW = (areaW - perRow * gap) / perRow;
    const cellH = (areaH - rowCount * gap) / rowCount;
    return { perRow, rows: rowCount, size: Math.min(cellW, cellH) };
  };
  // Берём максимально много колонок, пока клетка не меньше 95% от лучшей:
  // если места хватает — колонка (и ряд) добавляется сама, буквы почти не
  // уменьшаются. Иначе решает самая крупная клетка.
  // Телефон: не больше 2 рядов на страницу (решение владельца 2026-11-12) —
  // иначе на узком экране (SE) ряды не влезают по высоте и буквы обрезаются.
  const minPerRow = paginateGrid ? Math.max(1, Math.ceil(pagedAlphabet.length / 2)) : 1;
  const candidates = Array.from(
    { length: Math.max(1, Math.min(pagedAlphabet.length, 13) - minPerRow + 1) },
    (_, i) => fitGrid(minPerRow + i),
  );
  const bestSize = Math.max(...candidates.map((c) => c.size));
  const gridFit = candidates.reduce(
    (pick, c) => (c.size >= bestSize * 0.95 ? c : pick),
    candidates[0],
  );
  const lettersPerRow = gridFit.perRow;

  // P2-6 (2026-11-12): потолок клетки на десктопе 150 → 200 — на 1920×1080
  // и выше сетка 33 букв использовала место не полностью.
  const maxCellSize = r.isWeb ? 200 : r.isTablet ? 100 : 999;
  // Если места меньше, клетку уменьшаем (иначе буквы обрежутся), а тап-зону
  // добирает hitSlop до MIN_TAP.
  const cellSize = Math.max(1, Math.min(Math.floor(gridFit.size), maxCellSize));
  const cellWidth = cellSize;
  const cellHeight = cellSize;

  const cellFont = Math.floor(cellSize * 0.55);
  const cellRadius = cellSize * 0.28;
  // Тап-зону добираем до MIN_TAP, но не дальше половины зазора: иначе на
  // тесном экране зона залезает на соседнюю букву (см. hitSlopFor).
  const hitSlop = hitSlopFor(cellSize, gap, MIN_TAP);
  const sparkSize = Math.max(8, Math.floor(cellSize * 0.18));
  const sparkTravel = cellSize * 0.9;

  const bigLetterSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.09), 120)
    : r.s(r.isSmall ? 50 : r.isTablet ? 90 : 70);
  const bigWordSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.026), 32)
    : r.s(r.isSmall ? 16 : r.isTablet ? 26 : 22);
  const emojiSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.2), 240)
    : r.s(r.isSmall ? 90 : r.isTablet ? 160 : 130);

  // Телефон: карточка — по высоте всей области. Буква, слово и картинка
  // ограничены высотой, иначе точки-счётчик внизу обрезаются (баг 2026-11-12).
  const cardBoxH = gridH + pagerH;
  const fitEmoji = paginateGrid ? Math.min(emojiSize, Math.floor(cardBoxH * 0.42)) : emojiSize;
  const fitLetter = paginateGrid ? Math.min(bigLetterSize, Math.floor(cardBoxH * 0.22)) : bigLetterSize;
  const fitWord = paginateGrid ? Math.min(bigWordSize, Math.floor(cardBoxH * 0.06)) : bigWordSize;
  const cardFixedH = paginateGrid ? 0 : Math.min(areaH, Math.round(cardColW * 2.4));

  const cardSizes: DisplayCardSizes = {
    flex: cardRatio,
    marginRight: gapBetweenCols,
    borderWidth: 2,
    emoji: fitEmoji,
    bigLetter: fitLetter,
    bigWord: fitWord,
    dot: r.s(r.isSmall ? 6 : 8),
    dotGap: r.s(6),
  };

  const expandedSize = Math.min(r.width, r.height) * 0.72;
  const expandedRadius = r.s(24);
  const closeBtnSize = r.s(48);

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const rootRef = useRef<View>(null);
  const cardRef = useRef<DisplayCardHandle>(null);
  // DisplayCard.cycle не идемпотентен: второй вызов во время анимации
  // перезапускает те же Animated.Value, оба колбэка срабатывают и слово
  // озвучивается дважды. Гард живёт здесь, компонент не трогаем.
  const cardBusyRef = useRef(false);
  // P2-2 (2026-11-12): очередь тапов по карточке макс 1 (см. у handleVariantPress)
  const pendingVariantTapRef = useRef(false);
  const cardWrapRef = useRef<View>(null);
  const gridRef = useRef<View>(null);
  const cellNodesRef = useRef(new Map<string, View | null>());
  const cellLayoutsRef = useRef(new Map<string, BoxLayout>());
  const hintsRef = useRef<HintFlags>({ letter: false });

  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const activeLetterRef = useRef<string | null>(null);
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const studiedRef = useRef<Set<string>>(studied);

  const [variantIndices, setVariantIndices] = useState<Record<string, number>>({});
  const variantIndicesRef = useRef<Record<string, number>>({});

  const [wordText, setWordText] = useState('');
  const [wordKey, setWordKey] = useState(0);

  const [playingLetter, setPlayingLetter] = useState<string | null>(null);
  const pendingVideoRef = useRef<string | null>(null);
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null);

  const [showRhymeModal, setShowRhymeModal] = useState(false);
  const [isRhymePlaying, setIsRhymePlaying] = useState(false);
  const [rhymeLetter, setRhymeLetter] = useState('');
  const [currentRhyme, setCurrentRhyme] = useState('');
  const [activeLine, setActiveLine] = useState(-1);
  const rhymeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [hintsLoaded, setHintsLoaded] = useState(false);
  const [letterHint, setLetterHint] = useState<Pos | null>(null);
  const [letterHintVisible, setLetterHintVisible] = useState(false);
  // Размер экрана на момент замера подсказки: после поворота/ресайза координаты
  // (measureInWindow) устаревают, и 👇 висел бы не над тем элементом.
  const [hintScreen, setHintScreen] = useState({ w: 0, h: 0 });

  const [bgGlowColor, setBgGlowColor] = useState<string>(APP_THEME.accentBlue);
  const bgGlow = useSharedValue(0); // 0..1

  const bgGlowStyle = useAnimatedStyle(() => ({
    opacity: bgGlow.value * 0.22, // interpolate [0,1]→[0, 0.22]
  }));

  const [confettiKey, setConfettiKey] = useState(0);

  // ─── ПРИВЕТСТВЕННОЕ ВИДЕО ──────────────────────────────
  const [welcomeVisible, setWelcomeVisible] = useState(true);
  const welcomeOpacity = useSharedValue(0);
  const welcomeScale = useSharedValue(0.8);
  const welcomeHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sparks = useMemo<SparkState[]>(
    () =>
      Array.from({ length: SPARKS_COUNT }, () => ({
        progress: new RNAnimated.Value(0),
        angle: 0,
      })),
    [],
  );

  const flipValues = useMemo(() => {
    const map: Record<string, RNAnimated.Value> = {};
    Object.keys(VIDEO_MAP).forEach((letter) => {
      map[letter] = new RNAnimated.Value(0);
    });
    return map;
  }, []);

  // ─── ВИДЕО ────────────────────────────────────────────
  const cellSource = playingLetter ? VIDEO_MAP[playingLetter] ?? null : null;
  const expandedSource = expandedLetter ? VIDEO_MAP[expandedLetter] ?? null : null;

  const cellPlayer = useVideoPlayer(cellSource, (p) => {
    p.loop = true;
  });
  const expandedPlayer = useVideoPlayer(expandedSource, (p) => {
    p.loop = true;
  });

  // reduceMotion: декоративное welcome-видео не монтируется (как wink в trace-letter) —
  // постер и«дыры» здесь не нужны: кружок просто не рисуется
  const showWelcomeVideo = welcomeVisible && !reduceMotion;
  const welcomePlayer = useVideoPlayer(showWelcomeVideo ? WELCOME_VIDEO : null, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // useVideoPlayer пересоздаёт плеер при смене источника (новый объект на каждую
  // видео-букву и на скрытие welcome). Если держать плееры в deps useFocusEffect,
  // его cleanup срабатывает на каждом таком пересоздании — а cleanup глушит речь
  // (Speech.stop()), и озвучка буквы обрывалась через кадр после тапа.
  // Поэтому доступ к плеерам из focus-эффекта — только через ref.
  const playersRef = useRef({ cellPlayer, expandedPlayer, welcomePlayer });
  playersRef.current = { cellPlayer, expandedPlayer, welcomePlayer };

  // Автоскрытие приветственного видео
  const hideWelcome = useCallback(() => {
    setWelcomeVisible((prev) => {
      if (!prev) return prev;
      if (welcomeHideTimerRef.current) {
        clearTimeout(welcomeHideTimerRef.current);
        welcomeHideTimerRef.current = null;
      }
      try {
        welcomePlayer?.pause();
      } catch {}
      return false;
    });
  }, [welcomePlayer]);

  // Анимация приветственного видео: появление через 300мс, автоскрытие через 6с
  useEffect(() => {
    if (!welcomeVisible) return;

    if (reduceMotion) {
      // Без анимации — сразу показываем
      welcomeOpacity.value = 1;
      welcomeScale.value = 1;
    } else {
      welcomeOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
      welcomeScale.value = withDelay(
        300,
        withSpring(1, { damping: 12, stiffness: 140 }),
      );
    }

    const timer = setTimeout(() => {
      hideWelcome();
    }, 6300); // 300ms задержка + 6000ms показ

    welcomeHideTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [welcomeVisible, hideWelcome, welcomeOpacity, welcomeScale, reduceMotion]);

  const welcomeAnimStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [{ scale: welcomeScale.value }],
  }));

  // useVideoPlayer только создаёт плеер — автоплея нет, и без play() в кружке
  // висел статичный первый кадр ролика.
  useEffect(() => {
    if (!welcomeVisible || !welcomePlayer) return;
    const t = setTimeout(() => {
      try {
        welcomePlayer.play();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [welcomeVisible, welcomePlayer]);

  useEffect(() => {
    if (!cellPlayer) return;
    const t = setTimeout(() => {
      try {
        cellPlayer.loop = true;
        if (cellSource) cellPlayer.play();
        else cellPlayer.pause();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [cellPlayer, cellSource]);

  useEffect(() => {
    if (!cellPlayer) return;
    try {
      cellPlayer.muted = !!expandedLetter;
    } catch {}
  }, [cellPlayer, expandedLetter]);

  useEffect(() => {
    if (!expandedPlayer) return;
    const t = setTimeout(() => {
      try {
        expandedPlayer.loop = true;
        if (expandedSource) expandedPlayer.play();
        else expandedPlayer.pause();
      } catch {}
    }, 200);
    return () => clearTimeout(t);
  }, [expandedPlayer, expandedSource]);

  // ─── ЗАГРУЗКА ПРОГРЕССА И ПОДСКАЗОК ───────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STUDIED_KEY);
        if (raw) {
          const next = new Set(JSON.parse(raw) as string[]);
          studiedRef.current = next;
          setStudied(next);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HINT_KEY);
        if (raw) hintsRef.current = { ...hintsRef.current, ...JSON.parse(raw) };
      } catch {}
      setHintsLoaded(true);
    })();
  }, []);

  // ─── ОЗВУЧКА БУКВ И СЛОВ ФАЙЛАМИ ──────────────────────
  // Буква играет записью из assets/audio/bukvi/, слово — записью из
  // assets/audio/bukvi/words/ через (длительность файла буквы + 200 мс);
  // если записи слова нет — его говорит TTS (как раньше).
  // seq и таймер не дают «хвосту» прошлой буквы/слова прозвучать после тапа
  // по следующей (быстрые тапы — слышна только последняя; паттерн dropTokenRef
  // из mosaic). Всю цепочку рвёт cancelPendingWordSpeak.
  const speakSeqRef = useRef(0);
  const wordSpeakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPendingWordSpeak = useCallback(() => {
    if (wordSpeakTimerRef.current) {
      clearTimeout(wordSpeakTimerRef.current);
      wordSpeakTimerRef.current = null;
    }
    speakSeqRef.current++;
    // Глушим то, что уже звучит: TTS и запись слова (каналы разные —
    // stopWordSound не трогает играющую букву).
    Speech.stop();
    stopWordSound();
  }, []);

  // ─── ФОКУС И УХОД С ЭКРАНА ────────────────────────────
  const clearRhymeTimers = useCallback(() => {
    rhymeTimersRef.current.forEach(clearTimeout);
    rhymeTimersRef.current = [];
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Tier 2: прогрев mp3 слов/стихов этого экрана (не блокирует рендер).
      preloadForRoute('study');
      refreshSoundSettings();
      // видео-буква оставалась замершим кадром.
      if (pendingVideoRef.current) {
        try {
          playersRef.current.cellPlayer?.play();
        } catch {}
      }
      // Cleanup скрывает приветствие при уходе — значит, при возврате его надо
      // показать заново вместе с анимацией появления.
      setWelcomeVisible(true);
      welcomeOpacity.value = 0;
      welcomeScale.value = 0.8;
      return () => {
        Speech.stop();
        cancelPendingWordSpeak();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        stopRhymeSound();
        clearRhymeTimers();
        const players = playersRef.current;
        try {
          players.cellPlayer?.pause();
        } catch {}
        try {
          players.expandedPlayer?.pause();
        } catch {}
        try {
          players.welcomePlayer?.pause();
        } catch {}
        bgGlow.value = withTiming(0, { duration: 300 });
        // Сбрасываем приветственное видео, чтобы при возврате оно показалось заново
        setWelcomeVisible(false);
        if (welcomeHideTimerRef.current) {
          clearTimeout(welcomeHideTimerRef.current);
          welcomeHideTimerRef.current = null;
        }
      };
    }, [bgGlow, cancelPendingWordSpeak, clearRhymeTimers, welcomeOpacity, welcomeScale]),
  );

  // ─── ХЕЛПЕРЫ ОЗВУЧКИ И ПОКАЗА СЛОВА ───────────────────
  const startWord = useCallback((text: string) => {
    setWordText(text);
    setWordKey((k) => k + 1);
  }, []);

  const speakWord = useCallback(
    (letter: string, variantIdx: number): string => {
      const variants = LETTER_VARIANTS[letter] ?? [];
      const data: LetterVariant = variants[variantIdx] ?? {
        sound: letter,
        word: letter,
        emoji: '❓',
      };

      // Обрываем предыдущую цепочку: таймер слова, TTS, играющее слово.
      cancelPendingWordSpeak();
      const seq = speakSeqRef.current;

      // Слово: записью, если она есть, иначе TTS (прежнее поведение).
      const speakWordAloud = () => {
        if (seq !== speakSeqRef.current) return;
        void playWordSound(data.word).then((played) => {
          if (played) return;
          // Пока декодировали, тапнули другую букву — слово уже не нужно.
          if (seq !== speakSeqRef.current) return;
          Speech.speak(data.word, WORD_SPEECH);
        });
      };

      // Букв без записи больше нет (33/33), ветка оставлена на случай,
      // если файл уберут: тогда «буква, слово» звучит одной фразой TTS.
      if (!hasLetterAudio(letter)) {
        Speech.speak(`${data.sound}, ${data.word}`, WORD_SPEECH);
        return `${letter} — ${data.word}`;
      }

      void playLetterSound(letter).then((played) => {
        // Пока декодировали/играли файл, тапнули другую букву —
        // слово прошлой уже не говорим.
        if (seq !== speakSeqRef.current) return;
        if (played) {
          // Дать аудио буквы прозвучать (длительность из LETTER_DURATIONS_MS —
          // ffprobe 2026-10-29), затем озвучить слово.
          wordSpeakTimerRef.current = schedule(() => {
            wordSpeakTimerRef.current = null;
            speakWordAloud();
          }, (LETTER_DURATIONS_MS[letter] ?? LETTER_WORD_DELAY_MS) + WORD_AFTER_LETTER_GAP_MS);
        } else {
          // Файл не заиграл (нет движка/пауза/ошибка декода) — как раньше.
          Speech.speak(`${data.sound}, ${data.word}`, WORD_SPEECH);
        }
      });
      return `${letter} — ${data.word}`;
    },
    [cancelPendingWordSpeak, schedule],
  );

  /**
   * Озвучить только СЛОВО (смена варианта на карточке): букву повторно не
   * называем — её уже назвали при выборе буквы. Запись слова, если она есть,
   * иначе TTS.
   */
  const speakVariantWord = useCallback(
    (letter: string, variantIdx: number): string => {
      const data = (LETTER_VARIANTS[letter] ?? [])[variantIdx];
      if (!data) return `${letter} — `;

      cancelPendingWordSpeak();
      const seq = speakSeqRef.current;
      void playWordSound(data.word).then((played) => {
        if (played) return;
        if (seq !== speakSeqRef.current) return;
        Speech.speak(data.word, WORD_SPEECH);
      });
      return `${letter} — ${data.word}`;
    },
    [cancelPendingWordSpeak],
  );

  const updateBgGlow = useCallback(
    (letter: string) => {
      setBgGlowColor(LETTER_COLORS[letter] ?? APP_THEME.accentBlue);
      bgGlow.value = withTiming(1, { duration: 450, easing: Easing.out(Easing.quad) });
    },
    [bgGlow],
  );

  const presentLetter = useCallback(
    (letter: string, variantIdx: number) => {
      updateBgGlow(letter);
      startWord(speakWord(letter, variantIdx));
    },
    [updateBgGlow, startWord, speakWord],
  );

  const setVariantIdx = useCallback((letter: string, idx: number) => {
    variantIndicesRef.current = { ...variantIndicesRef.current, [letter]: idx };
    setVariantIndices(variantIndicesRef.current);
  }, []);

  // ─── ЗВЕЗДА И ПРОГРЕСС ────────────────────────────────
  // (полоса «Изучено N/33» и её полёт звезды/пульс убраны 2026-11-11)

  const markStudied = useCallback((letter: string): Set<string> | null => {
    if (studiedRef.current.has(letter)) return null;
    const next = new Set(studiedRef.current);
    next.add(letter);
    studiedRef.current = next;
    setStudied(next);
    saveJson(STUDIED_KEY, [...next]);
    // P2-8 (решение владельца 2026-11-12): +1 ⭐ в копилку при ПЕРВОМ
    // изучении буквы — только здесь, в ветке «буква новая» (guard выше),
    // поэтому повторный тап по изученной не начисляет ничего. Визуального
    // полёта звезды нет (удалён 0ef4f0a) — индикатор «изучена» это ⭐-бейдж
    // клетки. Не await: UI (setStudied) уже обновлён, тап не ждёт
    // AsyncStorage; сбой хранилища не откатывает изучение — ошибка
    // уходит в reportError, экран продолжается без звезды.
    addStars(1).catch((e: unknown) => {
      reportError({
        message: e instanceof Error ? e.message : String(e),
        severity: 'warning',
        context: { context: 'study:addStars-for-learned-letter', letter },
      });
    });
    return next;
  }, []);

  const celebrate = useCallback(() => {
    playSfx('win');
    setConfettiKey((k) => k + 1);
    cancelPendingWordSpeak();
    stopActionSound();
    void playActionSound('uratyviuchilvsebukvu').then((played) => {
      if (!played) {
        Speech.speak('Ура! Ты выучил все буквы!', { language: 'ru-RU', pitch: 1.05, rate: 0.85 });
      }
    });
  }, [cancelPendingWordSpeak]);

  // ─── ИСКРЫ ────────────────────────────────────────────
  // P2-7 (2026-11-12): ноты искр — не чаще раза в 350 мс: при быстрых тапах
  // по букве поток «нота ×6 каждые 25 мс» сливался в кашу поверх речи.
  // Визуал искр не тронут — рисуется на каждый тап, троттлится только звук.
  const lastSparkAtRef = useRef(0);
  const fireSparks = useCallback(() => {
    const now = Date.now();
    const playNotes = now - lastSparkAtRef.current >= 350;
    if (playNotes) lastSparkAtRef.current = now;
    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      schedule(() => {
        if (playNotes) playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length]);
        if (reduceMotion) return;
        RNAnimated.timing(spark.progress, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, i * 25);
    });
  }, [sparks, schedule, reduceMotion]);

  // ─── ВИДЕО-КЛЕТКИ ─────────────────────────────────────
  const flipBack = useCallback(
    (letter: string) => {
      RNAnimated.timing(flipValues[letter], {
        toValue: 0,
        duration: reduceMotion ? 0 : 400,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(() => setPlayingLetter(pendingVideoRef.current));
    },
    [flipValues, reduceMotion],
  );

  // ─── ПОДСКАЗКА НА БУКВУ ───────────────────────────────
  const showLetterHintOnce = useCallback(
    (letter: string) => {
      if (!hintsLoaded || hintsRef.current.letter) return;
      const layout = cellLayoutsRef.current.get(letter);
      if (!layout) return;
      (async () => {
        const [root, grid] = await Promise.all([
          measure(rootRef.current),
          measure(gridRef.current),
        ]);
        if (!root || !grid || hintsRef.current.letter) return;
        hintsRef.current = { ...hintsRef.current, letter: true };
        saveJson(HINT_KEY, hintsRef.current);
        setLetterHint({
          left: grid.x - root.x + layout.x + layout.width / 2 - HINT_HALF,
          top: grid.y - root.y + layout.y - HINT_OFFSET,
        });
        setHintScreen({ w: r.width, h: r.height });
        setLetterHintVisible(true);
        schedule(() => setLetterHintVisible(false), HINT_DURATION);
      })();
    },
    [schedule, hintsLoaded, r.width, r.height],
  );

  // ─── ОБРАБОТЧИКИ ──────────────────────────────────────
  const handleLetterPress = useCallback(
    (letter: string) => {
      hideWelcome();
      const hasVideo = !!VIDEO_MAP[letter];

      if (hasVideo && pendingVideoRef.current === letter) {
        playSfx('click');
        setExpandedLetter(letter);
        return;
      }

      playSfx('click');
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      // P2-2: отложенный тап по карточке не должен «переехать» на новую букву
      pendingVariantTapRef.current = false;
      presentLetter(letter, variantIndicesRef.current[letter] ?? 0);
      cardRef.current?.flash();
      fireSparks();

      const nextStudied = markStudied(letter);
      if (nextStudied) {
        if (nextStudied.size === ALPHABET.length) schedule(celebrate, 900);
      }

      const prev = pendingVideoRef.current;
      pendingVideoRef.current = hasVideo ? letter : null;

      if (hasVideo) {
        const flip = flipValues[letter];
        flip.setValue(0);
        RNAnimated.timing(flip, {
          toValue: 1,
          duration: reduceMotion ? 0 : 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start();
        schedule(() => {
          if (pendingVideoRef.current === letter) showLetterHintOnce(letter);
        }, HINT_LETTER_DELAY);
      }

      if (prev && prev !== letter) {
        flipBack(prev);
      } else {
        setPlayingLetter(pendingVideoRef.current);
      }
    },
    [
      presentLetter,
      fireSparks,
      markStudied,
      schedule,
      reduceMotion,
      celebrate,
      flipValues,
      showLetterHintOnce,
      flipBack,
      hideWelcome,
    ],
  );

  const handleRepeatWord = useCallback(() => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    playSfx('click');
    startWord(speakWord(letter, variantIndicesRef.current[letter] ?? 0));
  }, [speakWord, startWord, hideWelcome]);

  // ─── СМЕНА ВАРИАНТА (P2-2, 2026-11-12) ────────────────
  // Тап по карточке во время анимации не теряется, а становится ОДНИМ
  // отложенным переходом: 3 быстрых тапа → 2 перехода (не 1, как раньше;
  // не 3 — очередь макс 1). DisplayCard.cycle не идемпотентен (перезапуск
  // тех же Animated.Value даёт двойной колбэк), поэтому отложенный переход
  // стартует по страховочному таймеру цикла (700 мс), когда анимации
  // уже успокоились, — не сразу в onDone.
  const variantCycleIdRef = useRef(0);
  const variantCycleRef = useRef<() => void>(() => {});

  const handleVariantPress = useCallback(() => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = LETTER_VARIANTS[letter] ?? [];
    if (variants.length <= 1) return;
    if (cardBusyRef.current) {
      // Очередь макс 1: повторный тап только ставит флаг
      pendingVariantTapRef.current = true;
      return;
    }
    variantCycleRef.current();
  }, [hideWelcome]);

  // Выполняет один цикл смены варианта (busy-проверки уже пройдены).
  // Держится в ref: onDone → отложенный тап → новый цикл образует цикл
  // в зависимостях useCallback.
  variantCycleRef.current = () => {
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = LETTER_VARIANTS[letter] ?? [];
    if (variants.length <= 1) return;

    playSfx('click');
    const next = ((variantIndicesRef.current[letter] ?? 0) + 1) % variants.length;
    const cycleId = ++variantCycleIdRef.current;

    cardBusyRef.current = true;
    // 220 мс «уход» + 280 мс «приход». Страховка на случай, если onDone
    // не придёт (анимация прервана) — карточка не должна залипнуть. Здесь же
    // выполняется отложенный тап (P2-2), если он накопился. Token не даёт
    // страховке прошлого цикла сбить busy уже начавшегося следующего
    // (отложенный тап мог стартовать новый цикл между onDone и таймером).
    schedule(() => {
      if (variantCycleIdRef.current !== cycleId) return;
      cardBusyRef.current = false;
      if (pendingVariantTapRef.current && !cardBusyRef.current) {
        pendingVariantTapRef.current = false;
        variantCycleRef.current();
      }
    }, 700);

    cardRef.current?.cycle(
      () => setVariantIdx(letter, next),
      () => {
        if (variantCycleIdRef.current !== cycleId) return;
        cardBusyRef.current = false;
        if (activeLetterRef.current !== letter) return;
        startWord(speakVariantWord(letter, next));
        bgGlow.value = 0.7; // мгновенная установка
        bgGlow.value = withTiming(1, { duration: 400 }); // плавный переход 0.7→1
      },
    );
  };

  // ─── СТИХ ─────────────────────────────────────────────
  const finishRhyme = useCallback(() => {
    clearRhymeTimers();
    setIsRhymePlaying(false);
    setActiveLine(-1);
  }, [clearRhymeTimers]);

  const playRhyme = useCallback(
    (letter: string) => {
      const rhyme = RHYMES[letter];
      if (!rhyme) return;
      playSfx('click');
      Speech.stop();
      stopRhymeSound(); // тап по «Стих» другой буквы — предыдущий mp3 гасим (TTS очередь не встаёт, mp3 на своём канале)
      clearRhymeTimers();

      setRhymeLetter(letter);
      setCurrentRhyme(rhyme);
      setShowRhymeModal(true);
      setIsRhymePlaying(true);
      setActiveLine(0);

      let start = 0;
      // P2-3 (2026-11-12): если у стиха есть запись, длительность берём
      // ТОЧНУЮ (RHYME_DURATIONS_MS, ffprobe 2026-10-29) и делим её между
      // строками пропорционально длине строки — подсветка заканчивается
      // вместе с записью, а не «Й: подсветка длиннее на 1.3 с» / «Ы:
      // короче на 1.7 с» (замер ревью). Кнопка «Играет...» (isRhymePlaying)
      // отпускается через запись + 100 мс запаса. Без записи — прежняя
      // оценка по символам: TTS читает сам и гасит состояние через onDone.
      const lines = rhyme.split('\n');
      const totalChars = lines.reduce((s, l) => s + l.length, 0) || 1;
      const recordMs = RHYME_DURATIONS_MS[letter];
      lines.forEach((line, i) => {
        if (i > 0) {
          const at = start;
          rhymeTimersRef.current.push(setTimeout(() => setActiveLine(i), at));
        }
        start += recordMs
          ? (line.length / totalChars) * recordMs
          : line.length * RHYME_MS_PER_CHAR + RHYME_PAUSE_MS;
      });
      // Конец подсветки: у TTS финал приходит в onDone (и гасит таймеры),
      // у файла onEnded не слушается — гасим таймером по суммарной длине.
      const endTimer = setTimeout(() => {
        setActiveLine(-1);
        setIsRhymePlaying(false);
      }, recordMs ? recordMs + 100 : start);
      rhymeTimersRef.current.push(endTimer);

      // Стих — файлом из styhi/, если запись есть; иначе TTS (как раньше).
      // С записью подсветка теперь синхронна её длительности (P2-3); без
      // записи подсветка остаётся приблизительной (правило 10 AGENTS).
      void playRhymeSound(letter).then((played) => {
        if (played) {
          // Файл не попадает в очередь TTS и не вызывает onDone — финал
          // списка подсветки по таймерам уже запланирован выше
          return;
        }
        Speech.speak(rhyme, {
          language: 'ru-RU',
          pitch: 1.05,
          rate: 0.85,
          onDone: finishRhyme,
          onStopped: finishRhyme,
          onError: finishRhyme,
        });
      });
    },
    [clearRhymeTimers, finishRhyme],
  );

  const closeRhyme = useCallback(() => {
    Speech.stop();
    stopRhymeSound();
    finishRhyme();
    setShowRhymeModal(false);
  }, [finishRhyme]);

  const closeExpanded = useCallback(() => {
    setExpandedLetter(null);
  }, []);

  // ─── РЕГИСТРАЦИЯ ЯЧЕЕК И РАСКЛАДКА ────────────────────
  const registerCell = useCallback((letter: string, node: View | null) => {
    if (node) cellNodesRef.current.set(letter, node);
    else cellNodesRef.current.delete(letter);
  }, []);

  const handleCellLayout = useCallback((letter: string, layout: BoxLayout) => {
    cellLayoutsRef.current.set(letter, layout);
  }, []);

  // Замеры header'а: высоты держим в ref, одним setState-«толчком» просим
  // пересчитать gridH (без этого сетка жила бы по дефолтам до следующего
  // постороннего ререндера).
  const setHeaderHeight = useCallback((target: 'filter' | 'controls', height: number) => {
    const ref = target === 'filter' ? filterBarHRef : controlsHRef;
    if (Math.abs(ref.current - height) < 0.5) return;
    ref.current = height;
    bumpHeaderLayout((v) => v + 1);
  }, []);

  const handleFilterBarLayout = useCallback(
    (e: LayoutChangeEvent) => setHeaderHeight('filter', e.nativeEvent.layout.height),
    [setHeaderHeight],
  );

  const handleControlsLayout = useCallback(
    (e: LayoutChangeEvent) => setHeaderHeight('controls', e.nativeEvent.layout.height),
    [setHeaderHeight],
  );

  // Проп onLayout у DisplayCard обязательный; замеры карточки не нужны.
  const handleCardLayout = useCallback(() => {}, []);

  const activeVariants = activeLetter ? LETTER_VARIANTS[activeLetter] ?? [] : [];
  const activeVariantIdx = activeLetter ? variantIndices[activeLetter] ?? 0 : 0;
  const activeLetterColor = activeLetter ? LETTER_COLORS[activeLetter] : APP_THEME.accentBlue;
  // Координаты подсказок валидны только на том размере экрана, где замерялись.
  const hintsPositionValid = hintScreen.w === r.width && hintScreen.h === r.height;

  return (
    <ScreenBackground preset="study">
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: bgGlowColor,
          },
          bgGlowStyle,
        ]}
      />

      <SafeAreaView style={styles.safeArea}>
        <View ref={rootRef} style={styles.root}>
          {/* Единая строка-топбар: BackButton слева, MusicButton справа.
              Бар «Изучено N/33» убран 2026-11-11 (решение владельца: экономия места). */}
          <View
            style={[
              styles.topBar,
              {
                minHeight: topBarH,
                width: '100%',
                maxWidth: contentMaxW,
                alignSelf: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: SIZES.paddingSm,
                gap: r.s(r.isSmall ? 8 : 12),
              },
            ]}
          >
            <BackButton onPress={hideWelcome} />

            {/* Фильтр «Все / Гласные / Согласные» — в строке топбара, по центру
                (решение владельца 2026-11-11: выше по стрелкам на макете). */}
            <View style={styles.topBarCenter}>
              <View ref={filterBarRef} onLayout={handleFilterBarLayout}>
                <FilterBar
                  value={filterType}
                  onChange={(key) => {
                    hideWelcome();
                    // Волна D: смена фильтра — всегда первая страница (старая
                    // «страница 2» при «Гласные» могла остаться несуществующей)
                    setGridPage(0);
                    setFilterType(key);
                    // P2-1 (2026-11-12): если выбранной буквы нет в новом
                    // наборе — сбрасываем выбор, иначе карточка показывает
                    // букву, которой нет в сетке. Голос прошлой буквы гасим
                    // (seq + TTS/слово + запись буквы), чтобы он не
                    // «договаривал» после сброса.
                    const letter = activeLetterRef.current;
                    if (
                      letter &&
                      (key === 'vowels'
                        ? !VOWEL_SET.has(letter)
                        : key === 'consonants' && VOWEL_SET.has(letter))
                    ) {
                      cancelPendingWordSpeak();
                      stopLetterSound();
                      activeLetterRef.current = null;
                      setActiveLetter(null);
                    }
                  }}
                  paddingH={0}
                  reduceMotion={reduceMotion}
                />
              </View>
            </View>

            <MusicButton size={compactControls ? 36 : undefined} />
          </View>

          {/* Приветственное видео-иконка (появляется при входе и исчезает) */}
          {showWelcomeVideo && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.welcomeVideoWrap,
                {
                  width: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                  height: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                  borderRadius: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72) / 2,
                  top: topBarH + r.s(8),
                  left: paddingH,
                },
                welcomeAnimStyle,
              ]}
            >
              <VideoWithPoster
                player={welcomePlayer}
                poster={EVENT_POSTERS.welcome}
                style={{
                  width: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                  height: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                }}
                contentFit="cover"
              />
            </Animated.View>
          )}

          {/* Единый header: только кнопки управления, прижаты к topBar.
              Высота замеряется onLayout и вычитается из gridH — поэтому сетка
              больше не может «уехать» под кнопки. */}
          <View
            style={[
              styles.headerBlock,
              {
                maxWidth: contentMaxW,
                paddingHorizontal: paddingH,
                paddingBottom: headerPadBottom,
              },
            ]}
          >
            <View ref={controlsRef} onLayout={handleControlsLayout} style={styles.controlButtons}>
              <TouchableOpacity
                onPress={handleRepeatWord}
                disabled={!activeLetter}
                style={[
                  styles.controlButton,
                  compactControls && styles.controlButtonCompact,
                  styles.repeatButton,
                  !activeLetter && styles.controlButtonDisabled,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Повторить слово"
                // P2-4 (2026-11-12): VoiceOver поясняет, почему кнопка неактивна
                accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                accessibilityState={{ disabled: !activeLetter }}
              >
                <Text style={[styles.controlButtonEmoji, compactControls && styles.controlButtonEmojiCompact]}>🔄</Text>
                <Text style={[styles.controlButtonText, compactControls && styles.controlButtonTextCompact]}>Повторить</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => activeLetter && playRhyme(activeLetter)}
                disabled={!activeLetter || isRhymePlaying}
                style={[
                  styles.controlButton,
                  compactControls && styles.controlButtonCompact,
                  styles.rhymeButton,
                  (!activeLetter || isRhymePlaying) && styles.controlButtonDisabled,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Стих или песенка на букву"
                // P2-4 (2026-11-12): VoiceOver поясняет, почему кнопка неактивна
                accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                accessibilityState={{ disabled: !activeLetter || isRhymePlaying }}
              >
                <Text style={[styles.controlButtonEmoji, compactControls && styles.controlButtonEmojiCompact]}>🎵</Text>
                <Text style={[styles.controlButtonText, compactControls && styles.controlButtonTextCompact]}>{isRhymePlaying ? 'Играет...' : 'Стих'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.content,
                {
                  maxWidth: contentMaxW,
                  paddingHorizontal: paddingH,
                  paddingBottom: paddingV,
                  justifyContent: paginateGrid ? undefined : 'center',
                },
              ]}
            >
              <View
                ref={cardWrapRef}
                style={
                  cardFixedH > 0
                    ? { width: cardColW, height: cardFixedH, alignSelf: 'center', marginRight: gapBetweenCols }
                    : { flex: cardRatio, marginRight: gapBetweenCols }
                }
              >
                <DisplayCard
                  ref={cardRef}
                  activeLetter={activeLetter}
                  activeColor={activeLetterColor}
                  variants={activeVariants}
                  variantIdx={activeVariantIdx}
                  wordText={wordText}
                  wordKey={wordKey}
                  reduceMotion={reduceMotion}
                  sizes={{ ...cardSizes, flex: 1, marginRight: 0 }}
                  onLayout={handleCardLayout}
                  onPress={handleVariantPress}
                />
              </View>

              <View
                onLayout={handleGridBoxLayout}
                style={[
                  styles.lettersColumn,
                  paginateGrid
                    ? { flex: gridRatio }
                    : { width: lettersPerRow * (cellWidth + gap) },
                ]}
              >
                {/* Явный размер сетки: она центрируется по колонке (горизонталь и
                    вертикаль), а не прижимается к левому краю. */}
                <View
                  ref={gridRef}
                  style={[
                    styles.grid,
                    {
                      width: lettersPerRow * (cellWidth + gap),
                      height: Math.ceil(pagedAlphabet.length / lettersPerRow) * (cellHeight + gap),
                    },
                  ]}
                >
                  {pagedAlphabet.map((letter, index) => {
                    const hasVideo = !!VIDEO_MAP[letter];
                    const isActive = activeLetter === letter;
                    const showVideo = hasVideo && playingLetter === letter;
                    return (
                      <LetterCell
                        key={`${filterType}-${letter}`}
                        letter={letter}
                        index={index}
                        perRow={lettersPerRow}
                        size={cellWidth}
                        height={cellHeight}
                        font={cellFont}
                        radius={cellRadius}
                        gap={gap}
                        hitSlop={hitSlop}
                        baseColor={LETTER_COLORS[letter] ?? APP_THEME.accentBlue}
                        darkColor={DARK_LETTER_COLORS[letter] ?? APP_THEME.accentBlue}
                        isActive={isActive}
                        isStudied={studied.has(letter) && !isActive}
                        hasVideo={hasVideo}
                        flip={hasVideo ? flipValues[letter] : null}
                        player={cellPlayer}
                        showVideo={showVideo}
                        showSparks={!reduceMotion && isActive && !showVideo}
                        sparks={sparks}
                        sparkSize={sparkSize}
                        sparkTravel={sparkTravel}
                        reduceMotion={reduceMotion}
                        onPress={handleLetterPress}
                        onCellLayout={handleCellLayout}
                        registerCell={registerCell}
                      />
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Пагинация «Азбуки» (волна D): ‹ › по страницам + точки. По центру
                нижнего края экрана (решение владельца 2026-11-12). Крупные
                тап-зоны (≥ 44), текста нет — ребёнок 2–7 лет. */}
            {paginateGrid && (
              <View style={styles.gridPager}>
                <TouchableOpacity
                  onPress={() => setGridPage((p) => Math.max(0, p - 1))}
                  disabled={safeGridPage === 0}
                  style={[styles.gridPagerArrow, safeGridPage === 0 && styles.gridPagerDisabled]}
                  activeOpacity={0.7}
                  hitSlop={MIN_TAP / 2}
                  accessibilityRole="button"
                  accessibilityLabel="Предыдущая страница букв"
                >
                  <Text style={styles.gridPagerArrowText}>‹</Text>
                </TouchableOpacity>

                <View style={styles.gridPagerDots}>
                  {Array.from({ length: gridPageCount }, (_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.gridPagerDot,
                        i === safeGridPage && styles.gridPagerDotActive,
                      ]}
                    />
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() =>
                    setGridPage((p) => Math.min(gridPageCount - 1, p + 1))
                  }
                  disabled={safeGridPage >= gridPageCount - 1}
                  style={[
                    styles.gridPagerArrow,
                    safeGridPage >= gridPageCount - 1 && styles.gridPagerDisabled,
                  ]}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Следующая страница букв"
                >
                  <Text style={styles.gridPagerArrowText}>›</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Подсказки — на уровне root (вне обрезающих контейнеров),
              координаты считаются от root через measureInWindow. */}
          {letterHint && (
            <FirstUseHint
              visible={letterHintVisible && hintsPositionValid}
              left={letterHint.left}
              top={letterHint.top}
              reduceMotion={reduceMotion}
            />
          )}

          {r.isWeb && !r.isMobilePhone && <AdBanner height={bannerHeight} />}

          <Confetti trigger={confettiKey} reduceMotion={reduceMotion} />

          <RhymeModal
            visible={showRhymeModal}
            letter={rhymeLetter}
            rhyme={currentRhyme}
            activeLine={activeLine}
            reduceMotion={reduceMotion}
            onClose={closeRhyme}
          />

          {expandedLetter && expandedSource && expandedPlayer && (
            <ExpandedVideo
              player={expandedPlayer}
              poster={posterForLetter(expandedLetter)}
              size={expandedSize}
              radius={expandedRadius}
              closeSize={closeBtnSize}
              inset={r.s(12)}
              reduceMotion={reduceMotion}
              onClose={closeExpanded}
            />
          )}
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
  },
  welcomeVideoWrap: {
    position: 'absolute',
    // Ниже headerBlock (zIndex 10): фильтры и кнопки всегда сверху,
    // приветственный кружок не может их перекрыть.
    zIndex: 5,
    overflow: 'hidden',
    ...SIZES.shadowLg,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  root: {
    flex: 1,
    position: 'relative',
  },
  // Фильтр в строке топбара: занимает середину между Back и Music
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    width: '100%',
    alignSelf: 'center',
    zIndex: 10,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    position: 'relative',
    overflow: 'hidden',
  },
  lettersColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    flexShrink: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  // Пагинация «Азбуки» (волна D): ‹ точки › — крупные тап-зоны, без текста
  gridPager: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    height: 44,
    marginBottom: SIZES.paddingSm,
  },
  gridPagerArrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  gridPagerArrowText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: -2,
  },
  gridPagerDisabled: {
    opacity: 0.35,
  },
  gridPagerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gridPagerDot: {
    width: 10,
    height: 10,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
  },
  gridPagerDotActive: {
    backgroundColor: APP_THEME.accentViolet,
    width: 14,
    height: 14,
  },

  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TAP,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowMd,
  },
  repeatButton: {
    backgroundColor: APP_THEME.accentBlue,
  },
  rhymeButton: {
    backgroundColor: APP_THEME.accentGreen,
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlButtonEmoji: {
    fontSize: 22,
    marginRight: 6,
  },
  controlButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    // Фон кнопок — акценты (синий/фиолетовый/зелёный/красный): белый там
    // давал 2.0–3.7:1, тёмный — 4.5–8.2:1
    color: APP_THEME.textOnAccent,
  },
  // Планшет/телефон (< 1024 px): minHeight 44 сохраняем — тап-зона не меньше
  controlButtonCompact: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  controlButtonEmojiCompact: {
    fontSize: 18,
    marginRight: 4,
  },
  controlButtonTextCompact: {
    fontSize: 13,
  },
});
