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
import { SCREEN_STYLES, SIZES, textShadowStyle } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings, playLetterSound, stopLetterSound, playWordSound, stopWordSound, playActionSound, stopActionSound, playRhymeSound, stopRhymeSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { hasLetterAudio, LETTER_DURATIONS_MS } from '../utils/letterAudio';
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
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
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
const MIN_CELL = 40;
const MIN_TAP = 44;
/** Волна D: клеток на странице пагинации «Азбуки» — 12+12+9 при «Все»
 * (решение владельца 2026-11-10; см. docs/responsive-wave-D-2026-11-10.md). */
const GRID_PAGE_SIZE = 12;
const HINT_LETTER_DELAY = 600;
const HINT_DURATION = 3500;
const HINT_HALF = 24;
const HINT_OFFSET = 64;
// Подсветка строк стиха приблизительная; при rate 0.85 речь ~на 6% медленнее,
// чем была на 0.9 → 75 мс/символ стало 80.
const RHYME_MS_PER_CHAR = 80;
const RHYME_PAUSE_MS = 250;
// Голос TTS: тон ниже прежнего (1.1 → 1.0) — мягче, «не пискляво».
// Темп оставлен 0.85: медленнее — «твёрдый знак, подъезд» не влезает
// в цикл «Показать все» (2.2 с на букву) и будет резаться следующей фразой.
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

type HintFlags = { letter: boolean; image: boolean };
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
  const topBarH = r.s(r.isSmall ? 44 : 52);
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

  const headerPadTop = tightH ? 0 : r.s(4);
  const headerPadBottom = tightH ? 0 : r.s(4);
  const headerGap = tightH ? r.s(2) : r.s(6);
  const filterBarH = filterBarHRef.current || r.s(r.isSmall ? 40 : 48);
  const controlsH = controlsHRef.current || r.s(r.isSmall ? 48 : 56);
  const headerBlockH = filterBarH + controlsH + headerPadTop + headerPadBottom + headerGap;

  const baseLettersPerRow = r.isWeb ? 7 : r.isTablet ? 11 : r.isSmall ? 7 : 9;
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
  const pagerH = paginateGrid ? r.s(44) : 0;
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

  // Колонки: базовое число, но если ячейка не проходит по высоте даже в
  // MIN_CELL (телефон в landscape), добавляем колонки — рядов меньше,
  // ячейки крупнее. На обычных экранах базовое число не меняется.
  // Волна D: на телефоне считаем по СТРАНИЦЕ (12 клеток), а не по всем 33 —
  // имен ими и выбраны 2 ряда по 6 (см. комментарий пагинации выше).
  const fitGrid = (perRow: number) => {
    const rowCount = Math.ceil(pagedAlphabet.length / perRow);
    const cellW = (rightColW - perRow * gap) / perRow;
    const cellH = (gridH - pagerH - rowCount * gap) / rowCount;
    return { perRow, rows: rowCount, size: Math.min(cellW, cellH) };
  };
  let gridFit = paginateGrid ? fitGrid(6) : fitGrid(baseLettersPerRow);
  if (gridFit.size < MIN_CELL) {
    // Волна D: при пагинации бежим по колонкам страницы (до 12), иначе — как
    // раньше до 13 колонок полной сетки
    const candidateCap = paginateGrid ? pagedAlphabet.length : 13;
    for (let candidate = baseLettersPerRow + 1; candidate <= candidateCap; candidate++) {
      const next = fitGrid(candidate);
      if (next.size > gridFit.size) gridFit = next;
    }
  }
  const lettersPerRow = gridFit.perRow;

  const maxCellSize = r.isWeb ? 150 : r.isTablet ? 100 : 999;
  // MIN_CELL — ориентир: если места меньше, ячейку уменьшаем (иначе буквы
  // обрежутся), а тап-зону добирает hitSlop до MIN_TAP.
  const cellSize = Math.max(1, Math.min(Math.floor(gridFit.size), maxCellSize));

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
  const placeholderEmojiSize = r.isWeb ? 140 : r.s(r.isSmall ? 40 : 60);

  const cardSizes: DisplayCardSizes = {
    flex: cardRatio,
    marginRight: gapBetweenCols,
    borderWidth: 2,
    emoji: emojiSize,
    bigLetter: bigLetterSize,
    bigWord: bigWordSize,
    dot: r.s(r.isSmall ? 6 : 8),
    dotGap: r.s(6),
    placeholderEmoji: placeholderEmojiSize,
  };

  const expandedSize = Math.min(r.width, r.height) * 0.72;
  const expandedRadius = r.s(24);
  const closeBtnSize = r.s(48);
  const starSize = r.s(r.isSmall ? 28 : 40);

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const rootRef = useRef<View>(null);
  const progressRef = useRef<View>(null);
  const cardRef = useRef<DisplayCardHandle>(null);
  // DisplayCard.cycle не идемпотентен: второй вызов во время анимации
  // перезапускает те же Animated.Value, оба колбэка срабатывают и слово
  // озвучивается дважды. Гард живёт здесь, компонент не трогаем.
  const cardBusyRef = useRef(false);
  const cardWrapRef = useRef<View>(null);
  const gridRef = useRef<View>(null);
  const cellNodesRef = useRef(new Map<string, View | null>());
  const cellLayoutsRef = useRef(new Map<string, BoxLayout>());
  const hintsRef = useRef<HintFlags>({ letter: false, image: false });

  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const activeLetterRef = useRef<string | null>(null);
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const studiedRef = useRef<Set<string>>(studied);
  const [showAll, setShowAll] = useState(false);
  const showAllTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Флаг жизни цепочки «Показать все»: таймер-тик может быть уже поставлен, но
  // после stop/unmount его нельзя доигрывать (иначе речь идёт на другом экране).
  const showAllActiveRef = useRef(false);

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
  const [imageHint, setImageHint] = useState<Pos | null>(null);
  const [imageHintVisible, setImageHintVisible] = useState(false);
  // Размер экрана на момент замера подсказки: после поворота/ресайза координаты
  // (measureInWindow) устаревают, и 👇 висел бы не над тем элементом.
  const [hintScreen, setHintScreen] = useState({ w: 0, h: 0 });

  const [bgGlowColor, setBgGlowColor] = useState<string>(APP_THEME.accentBlue);
  const bgGlow = useSharedValue(0); // 0..1

  const bgGlowStyle = useAnimatedStyle(() => ({
    opacity: bgGlow.value * 0.22, // interpolate [0,1]→[0, 0.22]
  }));

  const [starVisible, setStarVisible] = useState(false);
  const starX = useSharedValue(0);
  const starY = useSharedValue(0);
  const starOpacity = useSharedValue(0);
  const starScale = useSharedValue(0.5);

  const starStyle = useAnimatedStyle(() => ({
    opacity: starOpacity.value,
    transform: [
      { translateX: starX.value },
      { translateY: starY.value },
      { scale: starScale.value },
    ],
  }));

  const progressValue = useSharedValue(0);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value * 100}%`,
  }));
  const progressPulse = useSharedValue(1);

  const progressPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: progressPulse.value }],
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

  // ─── ПОДСКАЗКА НА КАРТИНКУ (ПОСЛЕ ПЕРВОГО КЛИКА) ────
  // Подсказки теперь рендерятся в корне экрана (а не внутри content/grid):
  // contentWrapper обрезает сетку по overflow, поэтому координаты считаем
  // от root через measureInWindow — визуально подсказка там же, где была.
  const showImageHint = useCallback(
    (pos: Pos) => {
      setImageHint(pos);
      setHintScreen({ w: r.width, h: r.height });
      setImageHintVisible(true);
      void playActionSound('najminakartinu').then((played) => {
        if (!played) {
          Speech.speak('Нажми на картинку!', { language: 'ru-RU', pitch: 1.0, rate: 0.85 });
        }
      });
      schedule(() => setImageHintVisible(false), HINT_DURATION);
    },
    [schedule, r.width, r.height],
  );

  const maybeShowImageHint = useCallback(() => {
    // До загрузки @alphabet_hints_shown флаги пустые — иначе подсказка
    // показывается повторно при медленном старте AsyncStorage.
    if (!hintsLoaded || hintsRef.current.image) return;
    (async () => {
      const [root, card] = await Promise.all([
        measure(rootRef.current),
        measure(cardWrapRef.current),
      ]);
      if (!root || !card || hintsRef.current.image) return;
      hintsRef.current = { ...hintsRef.current, image: true };
      saveJson(HINT_KEY, hintsRef.current);
      showImageHint({
        left: card.x - root.x + card.width / 2 - HINT_HALF,
        top: card.y - root.y - HINT_OFFSET,
      });
    })();
  }, [showImageHint, hintsLoaded]);

  useEffect(() => {
    const progressTo = studied.size / ALPHABET.length;
    progressValue.value = withTiming(progressTo, {
      duration: reduceMotion ? 0 : 600,
      easing: Easing.out(Easing.cubic),
    });
  }, [studied.size, reduceMotion, progressValue]);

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

  // Объявлено до useFocusEffect: его cleanup обязан гасить цепочку «Показать все»,
  // иначе setTimeout продолжает звать presentLetter → Speech.speak уже на другом
  // экране. resetCard=false — при уходе с экрана карточку не чистим.
  const stopShowAll = useCallback((resetCard = true) => {
    showAllActiveRef.current = false;
    if (showAllTimerRef.current) {
      clearTimeout(showAllTimerRef.current);
      showAllTimerRef.current = null;
    }
    setShowAll(false);
    Speech.stop();
    cancelPendingWordSpeak();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    if (resetCard) {
      activeLetterRef.current = null;
      setActiveLetter(null);
    }
  }, [cancelPendingWordSpeak]);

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
        stopShowAll(false);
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
    }, [bgGlow, cancelPendingWordSpeak, clearRhymeTimers, stopShowAll, welcomeOpacity, welcomeScale]),
  );

  useEffect(() => {
    return () => {
      if (showAllTimerRef.current) clearTimeout(showAllTimerRef.current);
    };
  }, []);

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
  const animateStarFly = useCallback(
    (startX: number, startY: number, endX: number, endY: number) => {
      // Начальные позиции (синхронно на UI-thread)
      starX.value = startX;
      starY.value = startY;
      starOpacity.value = 0;
      starScale.value = 0.5;
      setStarVisible(true);

      // Фаза 1: появление (opacity 200ms + spring scale)
      starOpacity.value = withTiming(1, { duration: 200 });
      starScale.value = withSpring(
        1.4,
        { damping: 8, stiffness: 200 },
        () => {
          'worklet';
          // Фаза 2: полёт к прогресс-бару (после завершения spring)
          starX.value = withTiming(endX, {
            duration: 800,
            easing: Easing.inOut(Easing.quad),
          });
          starY.value = withTiming(endY, {
            duration: 800,
            easing: Easing.inOut(Easing.quad),
          });
          starScale.value = withTiming(0.6, { duration: 800 });
          // Исчезновение с задержкой 550ms (пока звезда летит)
          starOpacity.value = withDelay(
            550,
            withTiming(0, { duration: 300 }, () => {
              'worklet';
              runOnJS(setStarVisible)(false);
            }),
          );
        },
      );
    },
    [starX, starY, starOpacity, starScale],
  );

  const pulseProgress = useCallback(() => {
    if (reduceMotion) return;
    progressPulse.value = withSequence(
      withSpring(1.06, { damping: 4, stiffness: 160 }),
      withSpring(1, { damping: 5, stiffness: 120 }),
    );
  }, [progressPulse, reduceMotion]);

  const flyStarToProgress = useCallback(
    async (letter: string) => {
      if (reduceMotion) return;
      const [root, from, to] = await Promise.all([
        measure(rootRef.current),
        measure(cellNodesRef.current.get(letter) ?? null),
        measure(progressRef.current),
      ]);
      if (!root || !from || !to) return;
      const sx = from.x - root.x + from.width / 2 - starSize / 2;
      const sy = from.y - root.y + from.height / 2 - starSize / 2;
      const ex = to.x - root.x + to.width - starSize * 0.6;
      const ey = to.y - root.y + to.height / 2 - starSize / 2;
      animateStarFly(sx, sy, ex, ey);
    },
    [reduceMotion, animateStarFly, starSize],
  );

  const markStudied = useCallback((letter: string): Set<string> | null => {
    if (studiedRef.current.has(letter)) return null;
    const next = new Set(studiedRef.current);
    next.add(letter);
    studiedRef.current = next;
    setStudied(next);
    saveJson(STUDIED_KEY, [...next]);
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
  const fireSparks = useCallback(() => {
    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      schedule(() => {
        playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length]);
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

      if (showAllTimerRef.current) stopShowAll();

      playSfx('click');
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      presentLetter(letter, variantIndicesRef.current[letter] ?? 0);
      schedule(maybeShowImageHint, HINT_LETTER_DELAY);
      cardRef.current?.flash();
      fireSparks();

      const nextStudied = markStudied(letter);
      if (nextStudied) {
        flyStarToProgress(letter);
        schedule(pulseProgress, reduceMotion ? 0 : 780);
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
      stopShowAll,
      presentLetter,
      fireSparks,
      markStudied,
      flyStarToProgress,
      schedule,
      pulseProgress,
      reduceMotion,
      celebrate,
      flipValues,
      showLetterHintOnce,
      flipBack,
      maybeShowImageHint,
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

  const handleShowAll = useCallback(() => {
    hideWelcome();
    if (showAll) {
      stopShowAll();
      return;
    }
    playSfx('click');
    setShowAll(true);
    showAllActiveRef.current = true;

    // Волна D: итерируем СОВПАДАЮЩИЙ фильтр (как раньше — всё требуемое,
    // теперь — то, что реально видно в сетке), и при пагинации страница
    // следует за озвучиваемой буквой (12+12+9).
    let idx = 0;
    const showNext = () => {
      if (!showAllActiveRef.current) return;
      if (idx >= filteredAlphabet.length) {
        showAllActiveRef.current = false;
        showAllTimerRef.current = null;
        setShowAll(false);
        activeLetterRef.current = null;
        setActiveLetter(null);
        return;
      }
      const letter = filteredAlphabet[idx];
      idx++;
      // Страница — за буквой: «Показать все» само листает 12+12+9
      if (paginateGrid) {
        const listIdx = filteredAlphabet.indexOf(letter);
        if (listIdx >= 0) setGridPage(Math.floor(listIdx / GRID_PAGE_SIZE));
      }
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      presentLetter(letter, variantIndicesRef.current[letter] ?? 0);
      showAllTimerRef.current = setTimeout(showNext, 2200);
    };

    showAllTimerRef.current = setTimeout(showNext, 400);
  }, [
    showAll,
    stopShowAll,
    presentLetter,
    hideWelcome,
    filteredAlphabet,
    paginateGrid,
  ]);

  const handleVariantPress = useCallback(() => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = LETTER_VARIANTS[letter] ?? [];
    if (variants.length <= 1) return;
    if (cardBusyRef.current) return;

    playSfx('click');
    const next = ((variantIndicesRef.current[letter] ?? 0) + 1) % variants.length;

    cardBusyRef.current = true;
    // 220 мс «уход» + 280 мс «приход». Страховка на случай, если onDone
    // не придёт (анимация прервана) — карточка не должна залипнуть.
    schedule(() => {
      cardBusyRef.current = false;
    }, 700);

    cardRef.current?.cycle(
      () => setVariantIdx(letter, next),
      () => {
        cardBusyRef.current = false;
        if (activeLetterRef.current !== letter) return;
        startWord(speakVariantWord(letter, next));
        bgGlow.value = 0.7; // мгновенная установка
        bgGlow.value = withTiming(1, { duration: 400 }); // плавный переход 0.7→1
      },
    );
  }, [setVariantIdx, startWord, speakVariantWord, bgGlow, hideWelcome, schedule]);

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
      rhyme.split('\n').forEach((line, i) => {
        if (i > 0) {
          const at = start;
          rhymeTimersRef.current.push(setTimeout(() => setActiveLine(i), at));
        }
        start += line.length * RHYME_MS_PER_CHAR + RHYME_PAUSE_MS;
      });
      // Конец подсветки: у TTS финал приходит в onDone (и гасит таймеры),
      // у файла onEnded не слушается — гасим таймером по суммарной длине.
      const endTimer = setTimeout(() => {
        setActiveLine(-1);
        setIsRhymePlaying(false);
      }, start);
      rhymeTimersRef.current.push(endTimer);

      // Стих — файлом из styhi/, если запись есть; иначе TTS (как раньше).
      // Подсветка строк остаётся приблизительной (по длине строки): точная
      // синхронизация с mp3 не обещалась и без записи (правило 10 AGENTS).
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

  // Проп onLayout у DisplayCard обязательный; позицию карточки для
  // подсказки берём у её обёртки (cardWrapRef) — координаты от root,
  // а не от content, чтобы подсказка не обрезалась overflow'ом.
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
          {/* Единая строка-топбар: BackButton слева, прогресс-бар справа от него.
              maxWidth ограничивает строку как content (веб), а maxWidth бара гасит
              вылет пульса scale 1.06 за экран и наезд на кнопку. */}
          <View
            style={[
              styles.topBar,
              {
                minHeight: topBarH,
                width: '100%',
                maxWidth: contentMaxW,
                alignSelf: 'center',
                paddingHorizontal: paddingH,
                gap: r.s(r.isSmall ? 8 : 12),
              },
            ]}
          >
            <BackButton onPress={hideWelcome} />
            <Animated.View
              ref={progressRef}
              style={[styles.progressBarContainer, { flex: 1, maxWidth: 420 }, progressPulseStyle]}
            >
              <View style={styles.progressBarTrack}>
                <Animated.View style={[styles.progressBarFill, progressStyle]} />
              </View>
              <Text style={styles.progressBarText}>
                Изучено: {studied.size} / {ALPHABET.length}
              </Text>
            </Animated.View>

            <MusicButton />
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

          {/* Единый header: фильтры + кнопки, прижат к topBar. Высоты детей
              замеряются onLayout и вычитаются из gridH — поэтому сетка
              больше не может «уехать» под кнопки. */}
          <View
            style={[
              styles.headerBlock,
              {
                maxWidth: contentMaxW,
                paddingHorizontal: paddingH,
                paddingTop: headerPadTop,
                paddingBottom: headerPadBottom,
                gap: headerGap,
              },
            ]}
          >
            <View ref={filterBarRef} onLayout={handleFilterBarLayout}>
              <FilterBar
                value={filterType}
                onChange={(key) => {
                  hideWelcome();
                  // Волна D: смена фильтра — всегда первая страница (старая
                  // «страница 2» при «Гласные» могла остаться несуществующей)
                  setGridPage(0);
                  setFilterType(key);
                }}
                paddingH={0}
                reduceMotion={reduceMotion}
              />
            </View>

            <View ref={controlsRef} onLayout={handleControlsLayout} style={styles.controlButtons}>
              <TouchableOpacity
                onPress={handleRepeatWord}
                disabled={!activeLetter}
                style={[
                  styles.controlButton,
                  styles.repeatButton,
                  !activeLetter && styles.controlButtonDisabled,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Повторить слово"
              >
                <Text style={styles.controlButtonEmoji}>🔄</Text>
                <Text style={styles.controlButtonText}>Повторить</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => activeLetter && playRhyme(activeLetter)}
                disabled={!activeLetter || isRhymePlaying}
                style={[
                  styles.controlButton,
                  styles.rhymeButton,
                  (!activeLetter || isRhymePlaying) && styles.controlButtonDisabled,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Стих или песенка на букву"
              >
                <Text style={styles.controlButtonEmoji}>🎵</Text>
                <Text style={styles.controlButtonText}>{isRhymePlaying ? 'Играет...' : 'Стих'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleShowAll}
                style={[
                  styles.controlButton,
                  styles.showAllButton,
                  showAll && styles.controlButtonActive,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={showAll ? 'Остановить' : 'Показать все буквы'}
              >
                <Text style={styles.controlButtonEmoji}>{showAll ? '⏹️' : '▶️'}</Text>
                <Text style={styles.controlButtonText}>{showAll ? 'Стоп' : 'Показать все'}</Text>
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
                },
              ]}
            >
              <View ref={cardWrapRef} style={{ flex: cardRatio, marginRight: gapBetweenCols }}>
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

              <View style={[styles.lettersColumn, { flex: gridRatio }]}>
                <View ref={gridRef} style={styles.grid}>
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
                        size={cellSize}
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
                {/* Пагинация «Азбуки» (волна D): ‹ › по страницам + точки.
                    Крупные тап-зоны (≥ 44), текста нет — ребёнок 2–7 лет. */}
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
            </View>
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

          {imageHint && (
            <FirstUseHint
              visible={imageHintVisible && hintsPositionValid}
              left={imageHint.left}
              top={imageHint.top}
              reduceMotion={reduceMotion}
            />
          )}

          {r.isWeb && !r.isMobilePhone && <AdBanner height={bannerHeight} />}

          {starVisible && (
            <Animated.Text
              pointerEvents="none"
              style={[
                styles.flyingStar,
                { fontSize: starSize },
                starStyle,
              ]}
            >
              ⭐
            </Animated.Text>
          )}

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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    height: 44,
    marginTop: 2,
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
  flyingStar: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1000,
    ...textShadowStyle(0, 0, 10, APP_THEME.sparkGlow),
  },

  progressBarContainer: {
    paddingTop: 6,
    paddingBottom: 6,
  },
  progressBarTrack: {
    height: 14,
    backgroundColor: APP_THEME.glassLight,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 5,
  },
  progressBarText: {
    fontSize: 11,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 4,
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
  showAllButton: {
    backgroundColor: APP_THEME.accentPurple,
  },
  rhymeButton: {
    backgroundColor: APP_THEME.accentGreen,
  },
  controlButtonActive: {
    backgroundColor: APP_THEME.accentRed,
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
});
