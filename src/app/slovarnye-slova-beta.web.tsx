import { petReward } from '../utils/petRewards';
/**
 * «Словарные слова» - тренажёр словарных слов 1–4 классов. БЕТА.
 *
 * ВЕБ-ONLY (2026-12-10, задача RuStore): файл живёт как
 * slovarnye-slova-beta.web.tsx - в нативную (RuStore) сборку маршрут
 * не попадает вовсе (решение владельца: бета остаётся на вебе).
 *
 * Открытая бета (решение владельца 2026-12-04): игры в главном меню по-прежнему
 * нет, но маршрут `/slovarnye-slova-beta` открыт всем по прямой ссылке
 * (game.bukwosha.ru/slovarnye-slova-beta) - ВХОД ПО КОДУ СНЯТ. Плашка
 * «бета» остаётся (hero-карточка), игра дорабатывается по впечатлениям.
 * Как у остальных игр: РСЯ-полоса снизу + боковые колонны на своём домене
 * (вне Яндекс Игр, без подписки) и цели Метрики (game_start - из _layout,
 * game_win - в finishRound).
 *
 * Разделы:
 *  - главный экран: классы 1–4, «Моя подборка», прогресс;
 *  - конструктор подборки: поиск, фильтр по классу, галочки, свои слова;
 *  - раунд: 6 слов, четыре мини-игры (вставь букву, корректор, собери слово,
 *    диктант); слово выучено после двух разных игр без ошибок;
 *  - итоги раунда и «Мои успехи».
 *
 * Данные - data/vocabWords.ts (разметка `+` перед опасной буквой), чистая
 * логика - utils/vocabGame.ts, хранение - utils/vocabStorage.ts.
 *
 * Слова читает vocabVoice, инструкции и сказки идут через Speech,
 * SFX - через playSfx. Автозапуск задания возможен только после тапа:
 * экран монтируется prefetch-ом меню, поэтому озвучка живёт в эффекте раунда,
 * а не на монтировании.
 */
import React, { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Motion, { FadeInDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Animated, Easing, Modal, SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import { GradeDeck, DeckTitle } from '../components/vocab/GradeDeck';
import { Sky, Sparkles, WordArt } from '../components/vocab/VocabScene';
import { useThemeMode } from '../utils/themeMode';
import PressableScale from '../components/common/PressableScale';
import SideAdBanners from '../components/ads/SideAdBanners';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { VOCAB_STYLES as styles } from '../components/vocab/vocabStyles';
import { SrsBadge, PopStar, PulsingDot, FeedbackBlock } from '../components/vocab/VocabWidgets';
import ScreenBackground from '../components/ScreenBackground';
import WordWithTricky from '../components/vocab/WordWithTricky';
import VocabIntroCard from '../components/vocab/VocabIntroCard';
import { preloadSkia, useSkiaLoaded } from '../components/vocab/skiaLoad';
import { buildRoundStory, storyToSpeech, type VocabStory } from '../utils/vocabStory';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { buildVocabGroups } from '../utils/vocabGroups';
import SkiaSuspense from '../components/vocab/SkiaSuspense';
import {
  VOCAB_BY_GRADE,
  VOCAB_GRADES,
  VOCAB_WORDS,
  capitalizeWord,
  type VocabGrade,
  type VocabWord,
} from '../data/vocabWords';
import { showKidAlert } from '../utils/kidAlert';
import { hasUserGesture } from '../utils/firstGesture';
import { ymGameWin } from '../utils/metrikaGame';
import { shuffle } from '../utils/randomize';
import { useResponsive } from '../utils/responsive';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import { bottomRsyLayout, BANNER_SAFE_GAP, sideBannersFit } from '../utils/rsyLayout';
import { SIZES } from '../utils/sharedStyles';
import { playSfx } from '../utils/sounds';
import { Speech } from '../utils/speech';
import { speakVocabWord, stopVocabVoice } from '../utils/vocabVoice';
import { useSubscriptionActive } from '../utils/subscription';
import { addStars } from '../utils/storage';
import { APP_THEME } from '../utils/theme';
import {
  addCleanMode,
  buildAssemblePuzzle,
  buildCorrectorVariants,
  buildLetterOptions,
  cleanModesFor,
  countMastered,
  isAnswerCorrect,
  isWordMastered,
  pickTaskMode,
  VOCAB_MODE_HINTS,
  VOCAB_MODE_LABELS,
  type AssemblePuzzle,
  type AssembleTile,
  type VocabMode,
  type VocabProgress,
} from '../utils/vocabGame';
import {
  loadCustomVocabWords,
  loadVocabProgress,
  loadVocabSelection,
  loadVocabSrs,
  saveCustomVocabWords,
  saveVocabProgress,
  saveVocabSelection,
  saveVocabSrs,
} from '../utils/vocabStorage';
import {
  pickRoundWordsSrs,
  recordSrsReview,
  srsDueWords,
  srsToday,
  type VocabSrsState,
} from '../utils/vocabSrs';

// Сказка и конфетти - ленивые чанки: skia-модуль оценивается только после
// готовности CanvasKit на вебе (см. components/vocab/skiaLoad.ts).
const VocabStoryView = lazy(() => import('../components/vocab/VocabStoryView'));
const SkiaResultBurst = lazy(() => import('../components/vocab/SkiaResultBurst'));

// ─── Константы раунда ───────────────────────────────────

const ROUND_SIZE = 6;
/** Страховка: слово с ошибкой возвращается один раз, раунд не растёт бесконечно. */
const MAX_ROUND_ITEMS = 12;
/** Базовая награда за раунд и бонус за раунд без ошибок. */
const STARS_BASE = 1;
const STARS_CLEAN_BONUS = 2;
const NEXT_CORRECT_MS = 950;
const NEXT_WRONG_MS = 1900;
const TASK_VOICE_DELAY_MS = 320;
const SPEECH_OPTS = { language: 'ru-RU', pitch: 1.05, rate: 0.9 } as const;

const MODE_ICONS: Record<VocabMode, string> = {
  insert: '🔤',
  corrector: '🔍',
  assemble: '🧩',
  dictation: '🎧',
};

type ViewName = 'families' | 'home' | 'builder' | 'play' | 'result' | 'wins' | 'story';
type GradeFilter = 'all' | VocabGrade | 'custom';

type RoundItem = {
  word: VocabWord;
  mode: VocabMode;
  /** Повтор после ошибки: прогресс за него не начисляется. */
  retry: boolean;
  trickyIndex: number;
  correctLetter: string;
  letterOptions: string[];
  variants: string[];
  puzzle: AssemblePuzzle | null;
};

function makeRoundItem(word: VocabWord, mode: VocabMode, retry: boolean): RoundItem {
  const trickyIndex = word.tricky[0] ?? 0;
  const { letter, options } = buildLetterOptions(word, trickyIndex);
  return {
    word,
    mode,
    retry,
    trickyIndex,
    correctLetter: letter,
    letterOptions: options,
    variants: buildCorrectorVariants(word),
    puzzle: buildAssemblePuzzle(word),
  };
}

/** Раунд: слова к повторению (SRS) + невыученные + выученные, разные режимы. */
function buildRound(
  pool: VocabWord[],
  progress: VocabProgress,
  srs: VocabSrsState,
  size: number,
): RoundItem[] {
  const words = pickRoundWordsSrs(pool, progress, srs, size, srsToday());
  const items: RoundItem[] = [];
  let previous: VocabMode | undefined;
  for (const word of words) {
    const mode = pickTaskMode(progress, word, previous);
    items.push(makeRoundItem(word, mode, false));
    previous = mode;
  }
  return items;
}

/** Карточка-знакомство нужна: слово новое (ни одной чистой игры) и не повтор ошибки. */
function needsIntro(item: RoundItem | undefined, progress: VocabProgress): boolean {
  return !!item && !item.retry && cleanModesFor(progress, item.word.id).length === 0;
}

function normalizeCustomInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^а-яё\s-]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^\s+/, '')
    .slice(0, 30);
}

function makeCustomId(): string {
  return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Экран ──────────────────────────────────────────────

export default function SlovarnyeSlovaScreen() {
  const r = useResponsive();
  const router = useRouter();
  const { schedule, clearAll } = useTimers();

  const [view, setView] = useState<ViewName>('home');
  const [loaded, setLoaded] = useState(false);

  // Прогресс, свои слова и подборка.
  const [progress, setProgress] = useState<VocabProgress>({});
  const progressRef = useRef<VocabProgress>({});
  const [srs, setSrs] = useState<VocabSrsState>({});
  const srsRef = useRef<VocabSrsState>({});
  const [customWords, setCustomWords] = useState<VocabWord[]>([]);
  const [selection, setSelection] = useState<string[]>([]);

  // Конструктор подборки.
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<GradeFilter>(1);

  // Своё слово.
  const [customOpen, setCustomOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [customTricky, setCustomTricky] = useState<number[]>([]);

  // Раунд.
  const [items, setItems] = useState<RoundItem[]>([]);
  const itemsRef = useRef<RoundItem[]>([]);
  // Карточка-знакомство: слово, которое показываем перед первым заданием.
  const [introWord, setIntroWord] = useState<VocabWord | null>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const [mistakes, setMistakes] = useState(0);
  const mistakesRef = useRef(0);
  const [answered, setAnswered] = useState(false);
  const answeredRef = useRef(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [typed, setTyped] = useState('');
  const [built, setBuilt] = useState<AssembleTile[]>([]);
  const [earnedStars, setEarnedStars] = useState(0);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);
  const poolRef = useRef<VocabWord[]>([]);
  // Сказка раунда: слова -> персонажи с фразами-ассоциациями.
  const [story, setStory] = useState<VocabStory | null>(null);
  const [storyReturnTo, setStoryReturnTo] = useState<ViewName>('result');

  // ─── Загрузка ─────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [savedProgress, savedSrs, savedCustom, savedSelection] = await Promise.all([
        loadVocabProgress(),
        loadVocabSrs(),
        loadCustomVocabWords(),
        loadVocabSelection(),
      ]);
      if (cancelled) return;
      progressRef.current = savedProgress;
      setProgress(savedProgress);
      srsRef.current = savedSrs;
      setSrs(savedSrs);
      setCustomWords(savedCustom);
      // В подборке могли остаться id удалённых своих слов - чистим при старте.
      const knownIds = new Set([...VOCAB_WORDS, ...savedCustom].map((w) => w.id));
      const cleanSelection = savedSelection.filter((id) => knownIds.has(id));
      setSelection(cleanSelection);
      if (cleanSelection.length !== savedSelection.length) {
        void saveVocabSelection(cleanSelection);
      }
      setLoaded(true);
      // Прогрев Skia (CanvasKit WASM): к первому раунду декор уже готов.
      preloadSkia();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Уход с экрана: голос не должен дочитывать задание в меню.
  useEffect(
    () => () => {
      stopVocabVoice();
    },
    [],
  );

  const allWords = useMemo(() => [...VOCAB_WORDS, ...customWords], [customWords]);
  const allById = useMemo(() => {
    const map = new Map<string, VocabWord>();
    for (const word of VOCAB_WORDS) map.set(word.id, word);
    for (const word of customWords) map.set(word.id, word);
    return map;
  }, [customWords]);

  const selectionWords = useMemo(
    () =>
      selection
        .map((id) => allById.get(id))
        .filter((word): word is VocabWord => word !== undefined),
    [allById, selection],
  );

  const totalWords = allWords.length;
  const masteredTotal = countMastered(allWords, progress);

  const low = r.height < 440 && r.width >= 530;
  const night = useThemeMode() === 'night';
  const paddingH = r.padding;
  const deckWidth = Math.min(904, Math.floor(r.width - 2 * paddingH));
  const contentW = Math.min(r.width, r.contentMaxWidth, 760) - paddingH * 2;
  const gradeGap = r.s(10);
  const gradeCardW = Math.floor((Math.min(760, r.width - 2 * paddingH) - gradeGap) / 2);
  const isPhone = r.isSmall || r.isMobilePhone;

  // ─── Реклама (открытая бета, 2026-12-04) ────────────────
  // Полоса РСЯ снизу: web-не-телефон вне Яндекс Игр без подписки
  // (bottomRsyLayout); телефоны не трогаем - их контент дороже.
  // contentArea (flex:1) ужимается, все вьюхи - ScrollView.
  const subscriptionActive = useSubscriptionActive();
  const { desktopRsy, rsySize } = bottomRsyLayout(r, subscriptionActive);
  // Боковые колонны - в пустых полях окна (контент не сдвигается);
  // contentW - фактическая центральная колонка, шире реального контента
  // не бывает, значит зазор считается консервативно.
  const vocabSideContentWidth = view === 'home' ? deckWidth : Math.min(760, r.width - 2 * paddingH);
  // Три рекламные поверхности на одном экране - перебор: если по бокам влезают
  // вертикальные 240×600, нижнюю полосу не показываем (на телефоне боковых нет).
  const sidesFit = sideBannersFit(r.width, r.height, vocabSideContentWidth);
  const showStrip = desktopRsy && !sidesFit;
  const rsyAreaH = showStrip ? BANNER_SAFE_GAP + rsySize.height : 0;

  // ─── Звук ─────────────────────────────────────────────

  const speak = useCallback((text: string) => {
    stopVocabVoice();
    Speech.speak(text, SPEECH_OPTS);
  }, []);

  // Задание раунда: только когда раунд реально открыт (после тапа).
  // Гейт hasUserGesture - по правилу 16 Web/Яндекс: экран может быть смонтирован
  // prefetch-ом меню, звук разрешён только после жеста на своём маршруте.
  const currentItem = items[index] ?? null;
  useEffect(() => {
    if (view !== 'play' || !currentItem || answered || introWord) return;
    if (!hasUserGesture()) return;
    speakVocabWord(currentItem.word.word, { mode: currentItem.mode, delay: TASK_VOICE_DELAY_MS });
    return stopVocabVoice;
  }, [view, currentItem, answered, introWord]);

  const closeIntro = useCallback(() => {
    void playSfx('click');
    stopVocabVoice();
    setIntroWord(null);
  }, []);

  // ─── Переходы между экранами ──────────────────────────

  const handleBackPress = useCallback(() => {
    stopVocabVoice();
    if (view === 'play') {
      showKidAlert('Выйти из раунда?', 'Раунд не будет засчитан.', [
        { text: 'Продолжить', cancel: true },
        {
          text: 'Выйти',
          onPress: () => {
            clearAll();
            setItems([]);
            itemsRef.current = [];
            setIntroWord(null);
            setView('home');
          },
        },
      ]);
      return;
    }
    if (view === 'story') {
      // Из сказки - назад к итогам раунда (или на главную, если сказка оттуда).
      clearAll();
      stopVocabVoice();
      setView(storyReturnTo);
      return;
    }
    if (view !== 'home') {
      // Отложенные фразы (похвала раунда и т.п.) не должны звучать в меню.
      clearAll();
      stopVocabVoice();
      setView('home');
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [clearAll, router, storyReturnTo, view]);

  // ─── Раунд ────────────────────────────────────────────

  const resetAnswerState = useCallback(() => {
    answeredRef.current = false;
    setAnswered(false);
    setLastCorrect(null);
    setTyped('');
    setBuilt([]);
  }, []);

  const finishRound = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const clean = mistakesRef.current === 0;
    const stars = STARS_BASE + (clean ? STARS_CLEAN_BONUS : 0);
    setEarnedStars(stars);
    if (stars > 0) petReward('task');
    void addStars(stars);
    void playSfx('win');
    // Цель Метрики «победа в игре» (route уже в параметрах, см. metrikaGame).
    ymGameWin();
    setView('result');
    schedule(() => {
      Speech.speak(clean ? 'Молодец! Ни одной ошибки!' : 'Молодец! Раунд пройден!', SPEECH_OPTS);
    }, 350);
  }, [schedule]);

  const advance = useCallback(() => {
    if (!answeredRef.current) return;
    answeredRef.current = false;
    setAnswered(false);
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    stopVocabVoice();
    const next = indexRef.current + 1;
    if (next >= itemsRef.current.length) {
      setIntroWord(null);
      finishRound();
      return;
    }
    indexRef.current = next;
    setIndex(next);
    setLastCorrect(null);
    setTyped('');
    setBuilt([]);
    // Карточка-знакомство для следующего нового слова (если нужно).
    const nextItem = itemsRef.current[next];
    setIntroWord(needsIntro(nextItem, progressRef.current) ? nextItem.word : null);
  }, [finishRound]);

  const handleAnswer = useCallback(
    (correct: boolean) => {
      if (answeredRef.current) return;
      answeredRef.current = true;
      setAnswered(true);
      setLastCorrect(correct);
      stopVocabVoice();

      const item = itemsRef.current[indexRef.current];
      if (correct) {
        void playSfx('correct');
        if (item && !item.retry) {
          const wasMastered = isWordMastered(progressRef.current, item.word.id);
          const nextProgress = addCleanMode(progressRef.current, item.word.id, item.mode);
          if (nextProgress !== progressRef.current) {
            progressRef.current = nextProgress;
            setProgress(nextProgress);
            void saveVocabProgress(nextProgress);
          }
          if (!wasMastered && isWordMastered(progressRef.current, item.word.id)) {
            schedule(() => void playSfx('star'), 420);
          }
        }
      } else {
        void playSfx('wrong');
        mistakesRef.current += 1;
        setMistakes(mistakesRef.current);
        // Слово с ошибкой возвращается в конце раунда другой мини-игрой.
        if (item && !item.retry && itemsRef.current.length < MAX_ROUND_ITEMS) {
          const retryMode = pickTaskMode(progressRef.current, item.word, item.mode);
          const retryItem = makeRoundItem(item.word, retryMode, true);
          const nextItems = [...itemsRef.current, retryItem];
          itemsRef.current = nextItems;
          setItems(nextItems);
        }
      }

      // Интервальное повторение: верно - коробка вверх, ошибка - сброс до 0.
      if (item) {
        const nextSrs = recordSrsReview(srsRef.current, item.word.id, correct, srsToday());
        if (nextSrs !== srsRef.current) {
          srsRef.current = nextSrs;
          setSrs(nextSrs);
          void saveVocabSrs(nextSrs);
        }
      }

      advanceTimerRef.current = schedule(advance, correct ? NEXT_CORRECT_MS : NEXT_WRONG_MS);
    },
    [advance, schedule],
  );

  const startRound = useCallback(
    (pool: VocabWord[]) => {
      const roundItems = buildRound(pool, progressRef.current, srsRef.current, ROUND_SIZE);
      if (roundItems.length === 0) return;
      stopVocabVoice();
      clearAll();
      poolRef.current = pool;
      itemsRef.current = roundItems;
      setItems(roundItems);
      indexRef.current = 0;
      setIndex(0);
      mistakesRef.current = 0;
      setMistakes(0);
      finishedRef.current = false;
      resetAnswerState();
      // Карточка-знакомство для первого слова раунда (если нужно).
      const first = roundItems[0];
      setIntroWord(needsIntro(first, progressRef.current) ? first.word : null);
      setView('play');
    },
    [clearAll, resetAnswerState],
  );

  const playSelection = useCallback(() => {
    if (selectionWords.length === 0) {
      showKidAlert('Пока пусто', 'Отметь слова галочками или добавь своё слово.');
      return;
    }
    startRound(selectionWords);
  }, [selectionWords, startRound]);

  // ─── Подборка ─────────────────────────────────────────

  const persistSelection = useCallback((next: string[]) => {
    setSelection(next);
    void saveVocabSelection(next);
  }, []);

  const toggleSelection = useCallback(
    (id: string) => {
      void playSfx('click');
      const has = selection.includes(id);
      persistSelection(has ? selection.filter((x) => x !== id) : [...selection, id]);
    },
    [persistSelection, selection],
  );

  const pickRandomTen = useCallback(() => {
    const pool = filter === 'all' ? allWords : filter === 'custom' ? customWords : VOCAB_BY_GRADE[filter];
    if (pool.length === 0) return;
    void playSfx('click');
    persistSelection(shuffle(pool).slice(0, 10).map((word) => word.id));
  }, [allWords, customWords, filter, persistSelection]);

  const clearSelection = useCallback(() => {
    void playSfx('click');
    persistSelection([]);
  }, [persistSelection]);

  const confirmDeleteCustom = useCallback(
    (word: VocabWord) => {
      showKidAlert(
        'Удалить слово?',
        `«${capitalizeWord(word.word)}» исчезнет из «Моих слов».`,
        [
          { text: 'Отмена', cancel: true },
          {
            text: 'Удалить',
            onPress: () => {
              const nextWords = customWords.filter((w) => w.id !== word.id);
              setCustomWords(nextWords);
              void saveCustomVocabWords(nextWords);
              if (selection.includes(word.id)) {
                persistSelection(selection.filter((id) => id !== word.id));
              }
            },
          },
        ],
      );
    },
    [customWords, persistSelection, selection],
  );

  // ─── Своё слово ───────────────────────────────────────

  const openCustomModal = useCallback(() => {
    void playSfx('click');
    setCustomInput('');
    setCustomTricky([]);
    setCustomOpen(true);
  }, []);

  const closeCustomModal = useCallback(() => {
    setCustomOpen(false);
    setCustomInput('');
    setCustomTricky([]);
  }, []);

  const customWord = normalizeCustomInput(customInput).trim();

  const toggleCustomTricky = useCallback((letterIndex: number) => {
    void playSfx('click');
    setCustomTricky((prev) =>
      prev.includes(letterIndex) ? prev.filter((i) => i !== letterIndex) : [...prev, letterIndex],
    );
  }, []);

  const saveCustomWord = useCallback(() => {
    const word = customWord;
    if (word.length < 2) {
      showKidAlert('Слишком короткое слово', 'Напиши слово целиком.');
      return;
    }
    if (customTricky.length === 0) {
      showKidAlert('Отметь трудную букву', 'Нажми на букву, которую надо запомнить.');
      return;
    }
    if (allWords.some((w) => w.word === word)) {
      showKidAlert('Такое слово уже есть', 'Попробуй другое слово.');
      return;
    }
    const nextWord: VocabWord = {
      id: makeCustomId(),
      word,
      grade: 0,
      tricky: [...customTricky].sort((a, b) => a - b),
      custom: true,
    };
    const nextWords = [...customWords, nextWord];
    setCustomWords(nextWords);
    void saveCustomVocabWords(nextWords);
    persistSelection([...selection, nextWord.id]);
    void playSfx('correct');
    closeCustomModal();
  }, [
    allWords,
    closeCustomModal,
    customTricky,
    customWord,
    customWords,
    persistSelection,
    selection,
  ]);

  // ─── Списки конструктора ──────────────────────────────

  const visibleWords = useMemo(() => {
    const query = search.trim().toLowerCase();
    let list: VocabWord[];
    if (filter === 'all') list = allWords;
    else if (filter === 'custom') list = customWords;
    else list = VOCAB_BY_GRADE[filter];
    if (query) list = list.filter((word) => word.word.includes(query));
    return list;
  }, [allWords, customWords, filter, search]);

  const selectedSet = useMemo(() => new Set(selection), [selection]);

  const masteredWords = useMemo(
    () => allWords.filter((word) => isWordMastered(progress, word.id)),
    [allWords, progress],
  );

  // Интервальное повторение: слова, срок которых подошёл сегодня.
  const today = srsToday();
  const dueWords = useMemo(() => srsDueWords(allWords, srs, today), [allWords, srs, today]);
  const dueCount = dueWords.length;

  // ─── Анимации главного экрана ─────────────────────────
  const reduceMotion = useReduceMotion();
  const skiaReady = useSkiaLoaded();
  // Семьи слов: группировка по орфограммам.
  const familyGroups = useMemo(() => buildVocabGroups(allWords), [allWords]);
  const familyEntrance = useMemo(
    () => familyGroups.map(() => new Animated.Value(reduceMotion ? 1 : 0)),
    [familyGroups, reduceMotion],
  );
  useEffect(() => {
    if (view !== 'families' || reduceMotion || familyEntrance.length === 0) return;
    familyEntrance.forEach(value => value.setValue(0));
    const stagger = Animated.stagger(
      90,
      familyEntrance.map((value) =>
        Animated.timing(value, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    );
    stagger.start();
    return () => stagger.stop();
  }, [familyEntrance, reduceMotion, view]);

  // «Дыхание» эмодзи на карточке повторения.
  const reviewBreath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (view !== 'home' || reduceMotion || dueCount === 0) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(reviewBreath, { toValue: 1.12, duration: 900, useNativeDriver: true }),
        Animated.timing(reviewBreath, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [dueCount, reduceMotion, reviewBreath, view]);

  /** Уникальные слова текущего раунда (для итогового списка). */
  const roundWords = useMemo(() => {
    const seen = new Set<string>();
    const unique: VocabWord[] = [];
    for (const item of items) {
      if (seen.has(item.word.id)) continue;
      seen.add(item.word.id);
      unique.push(item.word);
    }
    return unique;
  }, [items]);

  // ─── Сказка раунда ────────────────────────────────────

  /** Открыть сказку из слов раунда; озвучка - после жеста кнопки. */
  const openStory = useCallback(() => {
    if (roundWords.length < 2) {
      showKidAlert('Мало слов', 'Сыграй раунд - и слова расскажут свою сказку.');
      return;
    }
    const newStory = buildRoundStory(roundWords);
    if (!newStory) return;
    void playSfx('click');
    clearAll();
    stopVocabVoice();
    setStoryReturnTo('result');
    setStory(newStory);
    setView('story');
    // Открытие сказки - действие по кнопке (жест есть): озвучиваем после входа.
    if (hasUserGesture()) {
      schedule(() => {
        stopVocabVoice();
        Speech.speak(storyToSpeech(newStory), SPEECH_OPTS);
      }, 420);
    }
  }, [clearAll, roundWords, schedule]);

  // ─── Рендер шапки ─────────────────────────────────────

  const topTitle =
    view === 'families' ? 'Семьи слов' : view === 'builder'
      ? 'Моя подборка'
      : view === 'wins'
        ? 'Мои успехи'
        : view === 'story'
          ? '📖 Сказка раунда'
          : 'Словарные слова';

  const openSection = (section: 'families' | 'wins' | 'builder') => {
    void playSfx('click');
    stopVocabVoice();
    setView(section);
  };
  const topBar = (
    <View
      style={[
        styles.topBar,
        {
          paddingHorizontal: paddingH,
          paddingVertical: r.s(6),
        },
      ]}
    >
      <BackButton noBack onPress={handleBackPress} />
      {view === 'home' && !low ? (
        <View style={[styles.betaBadge, { borderRadius: SIZES.radiusRound, marginLeft: 8 }]}>
          <Text style={styles.betaBadgeText}>бета</Text>
        </View>
      ) : (
        <Text numberOfLines={1} style={[styles.topTitle, { fontSize: r.s(isPhone ? 16 : 20), marginLeft: r.s(10) }]}>
          {topTitle}
        </Text>
      )}
      <View style={styles.topSpacer} />
      {view === 'home' && (
        <TouchableOpacity onPress={() => speak(
          'Словарные слова. Выбери класс, семью слов или свою подборку. Перед новым словом покажем карточку-подсказку. Слово считается выученным, когда пройдено две разные игры без ошибок.',
        )} accessibilityRole="button" accessibilityLabel="Как играть" style={styles.rulesButton}>
          <Text style={styles.rulesButtonText}>🔊 Как играть</Text>
        </TouchableOpacity>
      )}
      <MusicButton hideOnPhone />
    </View>
  );

  // ─── Главный экран ────────────────────────────────────

  const renderHome = () => (
    <ScrollView contentContainerStyle={[styles.page, { justifyContent: 'center', paddingBottom: r.height < 600 ? 6 : 20, paddingTop: 6 }]}>
      <View style={{ width: deckWidth }}>
        <DeckTitle width={deckWidth} />
        {dueCount > 0 && (
          <PressableScale
            onPress={() => {
              void playSfx('click');
              startRound(dueWords);
            }}
            accessibilityLabel={`Повторить сегодня: ${dueCount} слов`}
            style={[styles.reviewCard, { borderRadius: SIZES.radiusLg }]}
          >
            <Animated.Text
              style={[styles.reviewEmoji, { transform: [{ scale: reviewBreath }] }]}
            >
              🔄
            </Animated.Text>
            <View style={styles.reviewTextWrap}>
              <Text style={[styles.reviewTitle, { fontSize: r.s(isPhone ? 16 : 18) }]}>
                Повторить сегодня
              </Text>
              <Text style={[styles.reviewText, { fontSize: r.s(13) }]}>
                Срок подошёл у {dueCount} {dueCount === 1 ? 'слова' : 'слов'}
              </Text>
            </View>
            <Text style={styles.selectionArrow}>▶</Text>
          </PressableScale>
        )}

        <GradeDeck width={deckWidth} progress={progress} done={masteredTotal} total={totalWords}
          selection={selectionWords} onFamilies={() => openSection('families')} onEdit={() => openSection('builder')}
          onWins={() => openSection('wins')} onStart={(words) => { void playSfx('click'); startRound(words); }} />
      </View>
    </ScrollView>
  );

  const renderFamilies = () => (
    <ScrollView contentContainerStyle={[styles.page, { paddingHorizontal: paddingH, paddingBottom: 24 }]}>
      <View style={styles.pageInner}>
        {familyGroups.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { fontSize: r.s(isPhone ? 16 : 18) }]}>
              Семьи слов
            </Text>
            <Text style={[styles.familySectionHint, { fontSize: r.s(isPhone ? 12 : 14) }]}>
              Слова с одинаковой хитростью запоминаются вместе
            </Text>
            <View style={[styles.familyGrid, { gap: gradeGap }]}>
              {familyGroups.map((group, i) => {
                const done = countMastered(group.words, progress);
                const entrance = familyEntrance[i] ?? familyEntrance[0];
                return (
                  <Animated.View
                    key={group.id}
                    style={[
                      { width: gradeCardW },
                      {
                        opacity: entrance,
                        transform: [
                          {
                            translateY: entrance.interpolate({
                              inputRange: [0, 1],
                              outputRange: [r.s(12), 0],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <PressableScale
                      onPress={() => {
                        void playSfx('click');
                        startRound(group.words);
                      }}
                      accessibilityLabel={`${group.title}: выучено ${done} из ${group.words.length}. Играть`}
                      style={[styles.familyCard, { borderRadius: SIZES.radiusLg }]}
                    >
                      <Text style={styles.familyEmoji}>{group.emoji}</Text>
                      <Text style={[styles.familyTitle, { fontSize: r.s(isPhone ? 15 : 17) }]}>
                        {group.title}
                      </Text>
                      <Text style={[styles.familyHint, { fontSize: r.s(11) }]} numberOfLines={2}>
                        {group.hint}
                      </Text>
                      <Text style={[styles.familyCount, { fontSize: r.s(12) }]}>
                        {done} / {group.words.length} слов
                      </Text>
                    </PressableScale>
                  </Animated.View>
                );
              })}
            </View>
          </>
        )}

      </View>
    </ScrollView>
  );

  // ─── Конструктор подборки ─────────────────────────────

  const filters: { key: GradeFilter; label: string }[] = [
    { key: 'all', label: 'Все' },
    ...VOCAB_GRADES.map((grade) => ({ key: grade as GradeFilter, label: `${grade} класс` })),
    { key: 'custom', label: 'Мои слова' },
  ];

  const renderBuilder = () => (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { paddingHorizontal: paddingH, paddingBottom: r.s(28) },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageInner}>
        <Text style={[styles.builderTitle, { fontSize: r.s(isPhone ? 18 : 22) }]}>
          Выбери слова
        </Text>
        <Text style={[styles.builderHint, { fontSize: r.s(isPhone ? 12 : 14) }]}>
          Отметь слова галочками или добавь свои. Слово выучено, когда пройдено две разные игры без ошибок.
        </Text>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Найти слово"
          placeholderTextColor={APP_THEME.textSoft}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          accessibilityLabel="Поиск слова"
          style={[
            styles.searchInput,
            {
              minHeight: Math.max(44, r.s(48)),
              borderRadius: SIZES.radiusMd,
              fontSize: r.s(16),
              paddingHorizontal: r.s(14),
            },
          ]}
        />

        <View style={styles.filterRow}>
          {filters.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={String(f.key)}
                onPress={() => {
                  void playSfx('click');
                  setFilter(f.key);
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={f.label}
                accessibilityState={{ selected: active }}
                style={[
                  styles.filterChip,
                  {
                    minHeight: Math.max(44, r.s(40)),
                    borderRadius: SIZES.radiusRound,
                    backgroundColor: active ? APP_THEME.vocab.blue : APP_THEME.surface,
                    borderColor: active ? APP_THEME.vocab.blue : APP_THEME.borderWarm,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      fontSize: r.s(13),
                      color: active ? APP_THEME.white : APP_THEME.textPrimary,
                    },
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.builderActions}>
          <TouchableOpacity
            onPress={pickRandomTen}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Выбрать 10 случайных слов"
            style={[
              styles.actionButton,
              { minHeight: r.s(46), borderRadius: SIZES.radiusMd, backgroundColor: APP_THEME.accentPurple },
            ]}
          >
            <Text style={[styles.actionButtonText, { fontSize: r.s(14) }]}>🎲 10 случайных</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openCustomModal}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Добавить своё слово"
            style={[
              styles.actionButton,
              { minHeight: r.s(46), borderRadius: SIZES.radiusMd, backgroundColor: APP_THEME.accentGreen },
            ]}
          >
            <Text style={[styles.actionButtonText, { fontSize: r.s(14) }]}>➕ Своё слово</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={playSelection}
          disabled={selection.length === 0}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`Играть: выбрано ${selection.length} слов`}
          accessibilityState={{ disabled: selection.length === 0 }}
          style={[
            styles.playSelectedButton,
            {
              minHeight: r.s(56),
              borderRadius: SIZES.radiusLg,
              backgroundColor: selection.length > 0 ? APP_THEME.accentGold : APP_THEME.surfaceMuted,
            },
          ]}
        >
          <Text
            style={[
              styles.playSelectedText,
              {
                fontSize: r.s(isPhone ? 17 : 20),
                color: selection.length > 0 ? APP_THEME.textOnAccent : APP_THEME.textMuted,
              },
            ]}
          >
            Играть: {selection.length} слов ▶
          </Text>
        </TouchableOpacity>

        <View style={styles.listHeader}>
          <Text style={[styles.listCount, { fontSize: r.s(13) }]}>
            Найдено: {visibleWords.length}
          </Text>
          {selection.length > 0 && (
            <TouchableOpacity
              onPress={clearSelection}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Очистить подборку"
              style={styles.clearLink}
            >
              <Text style={[styles.clearLinkText, { fontSize: r.s(13) }]}>Очистить</Text>
            </TouchableOpacity>
          )}
        </View>

        {visibleWords.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🔎</Text>
            <Text style={[styles.emptyText, { fontSize: r.s(14) }]}>
              Ничего не нашлось. Попробуй другое слово.
            </Text>
          </View>
        ) : (
          visibleWords.map((word) => {
            const isSelected = selectedSet.has(word.id);
            return (
              <View key={word.id} style={styles.wordRowWrap}>
                <TouchableOpacity
                  onPress={() => toggleSelection(word.id)}
                  activeOpacity={0.8}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={`${capitalizeWord(word.word)}, ${
                    word.grade === 0 ? 'моё слово' : `${word.grade} класс`
                  }`}
                  style={[
                    styles.wordRow,
                    {
                      minHeight: Math.max(44, r.s(48)),
                      borderRadius: SIZES.radiusMd,
                      borderColor: isSelected ? APP_THEME.accentBlue : APP_THEME.borderWarm,
                      backgroundColor: isSelected ? APP_THEME.surfaceLight : APP_THEME.surface,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isSelected && styles.checkboxOn,
                    ]}
                  >
                    {isSelected && <Text style={styles.checkboxMark}>✓</Text>}
                  </View>
                  <View style={styles.wordRowText}>
                    <WordWithTricky
                      word={capitalizeWord(word.word)}
                      tricky={word.tricky}
                      fontSize={r.s(16)}
                    />
                    <Text style={[styles.wordRowMeta, { fontSize: r.s(11) }]}>
                      {word.grade === 0 ? 'Моё слово' : `${word.grade} класс`}
                    </Text>
                  </View>
                </TouchableOpacity>
                {word.custom && (
                  <TouchableOpacity
                    onPress={() => confirmDeleteCustom(word)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`Удалить слово ${word.word}`}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteText}>🗑</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );

  // ─── Раунд ────────────────────────────────────────────

  const renderInsert = (item: RoundItem) => {
    const fontSize = Math.max(
      20,
      Math.min(
        r.s(44),
        Math.floor((Math.min(contentW, 560) - r.s(32)) / Math.max(4, item.word.word.length) / 0.62),
      ),
    );
    return (
      <>
        <View style={styles.taskWordRow}>
          {Array.from(item.word.word).map((ch, i) => {
            const isGap = i === item.trickyIndex;
            return isGap ? (
              <View
                key={`gap-${i}`}
                style={[
                  styles.gapBox,
                  {
                    width: fontSize * 1.15,
                    height: fontSize * 1.35,
                    borderRadius: r.s(10),
                  },
                ]}
              >
                <Text style={[styles.gapChar, { fontSize }]}>?</Text>
              </View>
            ) : (
              <Text key={`ch-${i}`} style={[styles.wordChar, { fontSize }]}>
                {ch}
              </Text>
            );
          })}
        </View>
        <View style={styles.optionsGrid}>
          {item.letterOptions.map((option) => {
            const isCorrectOption = option === item.correctLetter;
            return (
              <TouchableOpacity
                key={option}
                onPress={() => handleAnswer(isCorrectOption)}
                disabled={answered}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Буква ${option}`}
                style={[
                  styles.optionButton,
                  {
                    minHeight: low ? 48 : r.s(64),
                    width: low ? '23%' : '48%',
                    borderRadius: SIZES.radiusLg,
                  },
                ]}
              >
                <Text style={[styles.optionText, { fontSize: r.s(28) }]}>{option}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </>
    );
  };

  const renderCorrector = (item: RoundItem) => {
    const maxLen = item.variants.reduce((m, v) => Math.max(m, v.length), 1);
    const fontSize = Math.max(
      15,
      Math.min(r.s(24), Math.floor((Math.min(contentW, 560) - r.s(32)) / (maxLen * 0.62))),
    );
    return (
      <View style={[styles.variantsColumn, low && { flexDirection: 'row' }]}>
        {item.variants.map((variant) => {
          const isCorrectVariant = variant === item.word.word;
          return (
            <TouchableOpacity
              key={variant}
              onPress={() => handleAnswer(isCorrectVariant)}
              disabled={answered}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Написание: ${variant}`}
              style={[
                styles.variantButton,
                {
                  minHeight: low ? 48 : r.s(56),
                  flex: low ? 1 : undefined,
                  borderRadius: SIZES.radiusLg,
                },
              ]}
            >
              <Text style={[styles.variantText, { fontSize }]}>{variant}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const renderAssemble = (item: RoundItem) => {
    const puzzle = item.puzzle;
    if (!puzzle) return null;
    const usedIds = new Set(built.map((tile) => tile.id));

    const answer = built.map((tile) => tile.text).join('');
    return (
      <>
        <View style={[styles.answerRow, { minHeight: r.s(60) }]}>
          {built.length === 0 ? (
            <Text style={[styles.answerPlaceholder, { fontSize: r.s(14) }]}>
              Нажимай на кусочки - слово соберётся здесь
            </Text>
          ) : (
            built.map((tile, i) => (
              <Motion.View key={tile.id} entering={reduceMotion ? undefined : FadeInDown.duration(145)}>
              <TouchableOpacity
                onPress={() => {
                  if (answered) return;
                  void playSfx('click');
                  setBuilt((prev) => prev.filter((_, idx) => idx !== i));
                }}
                disabled={answered}
                accessibilityRole="button"
                accessibilityLabel={`Убрать кусочек ${tile.text}`}
                style={[
                  styles.answerChip,
                  {
                    minHeight: Math.max(44, r.s(44)),
                    borderRadius: SIZES.radiusMd,
                  },
                ]}
              >
                <Text style={[styles.answerChipText, { fontSize: r.s(20) }]}>{tile.text}</Text>
              </TouchableOpacity>
              </Motion.View>
            ))
          )}
        </View>

        <View style={styles.tilesRow}>
          {puzzle.tiles.map((tile) => (
            <TouchableOpacity
              key={tile.id}
              accessibilityElementsHidden={usedIds.has(tile.id)}
              onPress={() => {
                if (answered) return;
                void playSfx('click');
                setBuilt((prev) => [...prev, tile]);
              }}
              disabled={answered || usedIds.has(tile.id)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Кусочек ${tile.text}`}
              style={[
                styles.tileButton,
                {
                  minHeight: r.s(54),
                  minWidth: r.s(54),
                  opacity: usedIds.has(tile.id) ? 0.18 : 1,
                  borderRadius: SIZES.radiusMd,
                },
              ]}
            >
              <Text style={[styles.tileText, { fontSize: r.s(22) }]}>{tile.text}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.assembleActions}>
          <TouchableOpacity
            onPress={() => {
              if (answered) return;
              void playSfx('click');
              setBuilt([]);
            }}
            disabled={answered || built.length === 0}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Сбросить собранное слово"
            style={[
              styles.secondaryButton,
              {
                minHeight: r.s(50),
                borderRadius: SIZES.radiusMd,
                opacity: answered || built.length === 0 ? 0.5 : 1,
              },
            ]}
          >
            <Text style={[styles.secondaryButtonText, { fontSize: r.s(16) }]}>↺ Сброс</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleAnswer(isAnswerCorrect(answer, item.word.word))}
            disabled={answered || built.length !== puzzle.tiles.length}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Проверить слово"
            style={[
              styles.checkButton,
              {
                minHeight: r.s(50),
                borderRadius: SIZES.radiusMd,
                opacity: answered || built.length !== puzzle.tiles.length ? 0.5 : 1,
              },
            ]}
          >
            <Text style={[styles.checkButtonText, { fontSize: r.s(16) }]}>Проверить ✓</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  };

  const renderDictation = (item: RoundItem) => (
    <>
      <TouchableOpacity
        onPress={() => speakVocabWord(item.word.word)}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Послушать слово ещё раз"
        style={[
          styles.listenButton,
          { minHeight: r.s(56), borderRadius: SIZES.radiusLg },
        ]}
      >
        <Text style={[styles.listenButtonText, { fontSize: r.s(18) }]}>🔊 Послушать слово</Text>
      </TouchableOpacity>
      <TextInput
        value={typed}
        onChangeText={setTyped}
        editable={!answered}
        placeholder="Напиши слово"
        placeholderTextColor={APP_THEME.textSoft}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        maxLength={30}
        returnKeyType="done"
        onSubmitEditing={() => {
          if (!answered && typed.trim().length > 0) {
            handleAnswer(isAnswerCorrect(typed, item.word.word));
          }
        }}
        accessibilityLabel="Напиши слово"
        style={[
          styles.dictationInput,
          {
            minHeight: r.s(58),
            borderRadius: SIZES.radiusMd,
            fontSize: r.s(22),
            paddingHorizontal: r.s(14),
          },
        ]}
      />
      <TouchableOpacity
        onPress={() => handleAnswer(isAnswerCorrect(typed, item.word.word))}
        disabled={answered || typed.trim().length === 0}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Проверить написанное слово"
        style={[
          styles.checkButton,
          {
            minHeight: r.s(52),
            borderRadius: SIZES.radiusMd,
            opacity: answered || typed.trim().length === 0 ? 0.5 : 1,
          },
        ]}
      >
        <Text style={[styles.checkButtonText, { fontSize: r.s(17) }]}>Проверить ✓</Text>
      </TouchableOpacity>
    </>
  );

  const renderPlay = () => {
    if (!currentItem) return null;
    const modeLabel = `${MODE_ICONS[currentItem.mode]} ${VOCAB_MODE_LABELS[currentItem.mode]}`;
    const hint = VOCAB_MODE_HINTS[currentItem.mode];
    return (
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingHorizontal: paddingH, paddingBottom: r.s(24) },
        ]}
        key={index + (answered ? '-feedback' : '-task')}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.pageInner, { maxWidth: 620 }]}>
          <View style={styles.roundHeader}>
            <Text style={[styles.roundCount, { fontSize: r.s(14) }]}>
              Задание {index + 1} из {items.length}
            </Text>
            {mistakes > 0 && r.width >= 500 && (
              <Text style={[styles.roundMistakes, { fontSize: r.s(13) }]}>Ошибки: {mistakes}</Text>
            )}
            <View style={styles.dotsRow}>
              {items.map((item, i) => {
                const dotStyle = [
                  styles.dot,
                  i < index && styles.dotDone,
                  i === index && styles.dotCurrent,
                  item.retry && styles.dotRetry,
                ];
                return i === index ? (
                  <PulsingDot key={`${item.word.id}-${i}`} style={dotStyle} />
                ) : (
                  <View key={`${item.word.id}-${i}`} style={dotStyle} />
                );
              })}
            </View>
          </View>
          <View style={[styles.taskCard, low && { padding: 6, marginTop: 4 }]}>
            {!answered && (
              <>
                {r.height > 500 && (
                  <WordArt word={currentItem.mode === 'dictation' ? undefined : currentItem.word.word}
                    mode={currentItem.mode} size={isPhone ? 64 : 102} />
                )}
                <View style={low ? { flexDirection: 'row', alignItems: 'center', gap: 12 } : { alignItems: 'center' }}>
                  {!low && <View style={styles.modeChip}>
                    <Text style={[styles.modeChipText, { fontSize: r.s(13) }]}>{modeLabel}</Text>
                  </View>}
                  <Text style={[styles.taskHint, { fontSize: r.s(isPhone ? 15 : 18) }]}>{hint}</Text>

                  {/* Ребёнок не читает: задание всегда можно послушать ещё раз. */}
                  <TouchableOpacity
                    onPress={() => speakVocabWord(currentItem.word.word, { mode: currentItem.mode })}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Послушать задание ещё раз"
                    style={[
                      styles.speakAgainButton,
                      { minHeight: Math.max(44, r.s(44)), borderRadius: SIZES.radiusRound, marginBottom: low ? 4 : SIZES.paddingMd },
                    ]}
                  >
                    <Text style={[styles.speakAgainText, { fontSize: r.s(14) }]}>🔊 Повторить</Text>
                  </TouchableOpacity>
                </View>
                {currentItem.mode === 'insert' && renderInsert(currentItem)}
                {currentItem.mode === 'corrector' && renderCorrector(currentItem)}
                {currentItem.mode === 'assemble' && renderAssemble(currentItem)}
                {currentItem.mode === 'dictation' && renderDictation(currentItem)}
              </>
            )}
            {answered && (
              <FeedbackBlock
                correct={!!lastCorrect}
                style={[styles.feedback, lastCorrect ? styles.feedbackOk : styles.feedbackBad]}
              >
                {lastCorrect && <Sparkles />}
                {!low && <WordArt word={currentItem.word.word} won={!!lastCorrect} size={isPhone ? 80 : 112} />}
                <Text style={[styles.feedbackTitle, { fontSize: r.s(18) }]}>
                  {lastCorrect ? 'Верно! ✅' : 'Почти! 💛'}
                </Text>
                <View style={styles.feedbackWordRow}>
                  <Text style={[styles.feedbackPrefix, { fontSize: r.s(15) }]}>
                    {lastCorrect ? 'Так пишется:' : 'Правильно:'}
                  </Text>
                  {/* Опасные буквы подсвечены - закрепляем верное написание. */}
                  <WordWithTricky
                    word={capitalizeWord(currentItem.word.word)}
                    tricky={currentItem.word.tricky}
                    fontSize={r.s(18)}
                  />
                </View>
                {!lastCorrect && !currentItem.retry && (
                  <Text style={[styles.feedbackHint, { fontSize: r.s(12) }]}>
                    Это слово вернётся в конце раунда
                  </Text>
                )}
                <TouchableOpacity
                  onPress={advance}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Дальше"
                  style={[
                    styles.nextButton,
                    { minHeight: Math.max(44, r.s(48)), borderRadius: SIZES.radiusMd },
                  ]}
                >
                  <Text style={[styles.nextButtonText, { fontSize: r.s(17) }]}>Дальше ▶</Text>
                </TouchableOpacity>
              </FeedbackBlock>
            )}
          </View>
        </View>
      </ScrollView>
    );
  };

  // ─── Итоги раунда ─────────────────────────────────────

  const renderResult = () => (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { paddingHorizontal: paddingH, paddingBottom: r.s(28) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageInner}>
        <View
          style={[
            styles.resultCard,
            low && { padding: SIZES.paddingSm, marginTop: 4, gap: 4 },
            { borderRadius: SIZES.radiusXl, overflow: 'hidden' },
          ]}
        >
          {/* Конфетти на Skia - за содержимым карточки. */}
          {!reduceMotion && skiaReady === true && (
            <View style={styles.skiaLayer} pointerEvents="none">
              <SkiaSuspense>
                <SkiaResultBurst />
              </SkiaSuspense>
            </View>
          )}
          <Sparkles />
          {!low && <WordArt won size={isPhone ? 90 : 140} />}
          <Text style={[styles.resultTitle, { fontSize: r.s(isPhone ? 24 : 30) }]}>
            Молодец!
          </Text>
          <Text style={[styles.resultSubtitle, { fontSize: r.s(isPhone ? 14 : 16) }]}>
            {mistakes === 0
              ? 'Ни одной ошибки - отличная работа!'
              : `Ошибок: ${mistakes}. Трудные слова ещё вернутся.`}
          </Text>
          <View style={styles.starsRow}>
            {[0, 1, 2].map((i) => (
              <PopStar key={i} index={i} filled={i < earnedStars} />
            ))}
          </View>
          <Text style={[styles.resultProgress, { fontSize: r.s(14) }]}>
            Выучено {masteredTotal} из {totalWords} слов
          </Text>

          <TouchableOpacity
            onPress={() => {
              void playSfx('click');
              startRound(poolRef.current);
            }}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Ещё раунд"
            style={[
              styles.primaryButton,
              { minHeight: r.s(56), borderRadius: SIZES.radiusLg },
            ]}
          >
            <Text style={[styles.primaryButtonText, { fontSize: r.s(18) }]}>Ещё раунд ▶</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openStory}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Сказка раунда"
            style={[
              styles.primaryButton,
              { minHeight: r.s(54), borderRadius: SIZES.radiusLg, backgroundColor: APP_THEME.accentSky, borderColor: APP_THEME.vocab.shadow },
            ]}
          >
            <Text style={[styles.primaryButtonText, { fontSize: r.s(17), color: APP_THEME.textDark }]}>
              📖 Сказка раунда ▶
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              void playSfx('click');
              clearAll();
              stopVocabVoice();
              setView('home');
            }}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="К словам"
            style={[
              styles.secondaryButton,
              { minHeight: r.s(50), borderRadius: SIZES.radiusMd, alignSelf: 'stretch' },
            ]}
          >
            <Text style={[styles.secondaryButtonText, { fontSize: r.s(16) }]}>К словам</Text>
          </TouchableOpacity>

          {roundWords.length > 0 && (
            <View style={styles.roundSummary}>
              <Text style={[styles.roundSummaryTitle, { fontSize: r.s(13) }]}>Слова раунда</Text>
              {roundWords.map((word) => (
                <View key={word.id} style={styles.roundWordRow}>
                  <Text style={styles.roundWordMark}>
                    {isWordMastered(progress, word.id) ? '✅' : '🌱'}
                  </Text>
                  <WordWithTricky
                    word={capitalizeWord(word.word)}
                    tricky={word.tricky}
                    fontSize={r.s(15)}
                  />
                </View>
              ))}
              <Text style={[styles.roundSummaryHint, { fontSize: r.s(11) }]}>
                ✅ выучено · 🌱 ещё учим
              </Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );

  // ─── Мои успехи ───────────────────────────────────────

  const renderWins = () => {
    const groups: { label: string; words: VocabWord[] }[] = [
      ...VOCAB_GRADES.map((grade) => ({
        label: `${grade} класс`,
        words: masteredWords.filter((word) => word.grade === grade),
      })),
      { label: 'Мои слова', words: masteredWords.filter((word) => word.grade === 0) },
    ].filter((group) => group.words.length > 0);

    /** Подпись SRS у выученного слова: срок повторения. */
    const srsBadgeFor = (
      wordId: string,
    ): { label: string; urgent: boolean } | null => {
      const entry = srs[wordId];
      if (!entry) return null;
      const days = Math.max(0, entry.due - today);
      if (days === 0) return { label: '🔄 повторить сегодня', urgent: true };
      return { label: `через ${days} дн.`, urgent: false };
    };

    return (
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingHorizontal: paddingH, paddingBottom: r.s(28) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageInner}>
          <View style={styles.winsHeader}>
            <Text style={[styles.winsTitle, { fontSize: r.s(isPhone ? 20 : 24) }]}>
              Выучено {masteredTotal} из {totalWords}
            </Text>
            <Text style={[styles.winsHint, { fontSize: r.s(13) }]}>
              Слово попадает сюда после двух разных игр без ошибок.
            </Text>
          </View>

          {groups.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🌱</Text>
              <Text style={[styles.emptyText, { fontSize: r.s(14) }]}>
                Пока пусто. Сыграй раунд - и первые слова появятся здесь!
              </Text>
              <TouchableOpacity
                onPress={() => {
                  void playSfx('click');
                  startRound(VOCAB_BY_GRADE[1]);
                }}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Начать учить слова"
                style={[
                  styles.primaryButton,
                  { minHeight: r.s(50), borderRadius: SIZES.radiusMd, alignSelf: 'stretch' },
                ]}
              >
                <Text style={[styles.primaryButtonText, { fontSize: r.s(16) }]}>Начать ▶</Text>
              </TouchableOpacity>
            </View>
          ) : (
            groups.map((group) => (
              <View key={group.label} style={styles.winsGroup}>
                <Text style={[styles.sectionTitle, { fontSize: r.s(16) }]}>{group.label}</Text>
                <View style={styles.masteredGrid}>
                  {group.words.map((word, i) => {
                    const badge = srsBadgeFor(word.id);
                    return (
                      <View
                        key={word.id}
                        style={[styles.masteredChip, { borderRadius: SIZES.radiusMd }]}
                      >
                        <WordWithTricky
                          word={capitalizeWord(word.word)}
                          tricky={word.tricky}
                          fontSize={r.s(15)}
                        />
                        {badge && (
                          <SrsBadge
                            label={badge.label}
                            urgent={badge.urgent}
                            delay={Math.min(600, i * 60)}
                          />
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    );
  };

  // ─── Своё слово (модалка) ─────────────────────────────

  const customLetters = Array.from(normalizeCustomInput(customInput));

  const customModal = (
    <Modal
      visible={customOpen}
      transparent
      animationType="fade"
      onRequestClose={closeCustomModal}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { borderRadius: SIZES.radiusXl }]}>
          <Text style={[styles.modalTitle, { fontSize: r.s(20) }]}>Своё слово</Text>
          <Text style={[styles.modalHint, { fontSize: r.s(13) }]}>
            Напиши слово, затем нажми на буквы, которые нужно запомнить.
          </Text>
          <TextInput
            value={customInput}
            onChangeText={(value) => {
              setCustomInput(normalizeCustomInput(value));
              setCustomTricky([]);
            }}
            placeholder="Например: корова"
            placeholderTextColor={APP_THEME.textSoft}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            maxLength={30}
            accessibilityLabel="Новое слово"
            style={[
              styles.modalInput,
              {
                minHeight: r.s(50),
                borderRadius: SIZES.radiusMd,
                fontSize: r.s(20),
                paddingHorizontal: r.s(14),
              },
            ]}
          />

          {customLetters.length > 0 && (
            <>
              <Text style={[styles.modalStep, { fontSize: r.s(13) }]}>
                Отметь трудные буквы:
              </Text>
              <View style={styles.letterChips}>
                {customLetters.map((ch, i) => {
                  if (ch === ' ') {
                    return <View key={`space-${i}`} style={styles.letterSpace} />;
                  }
                  if (ch === '-') {
                    return (
                      <Text key={`dash-${i}`} style={styles.letterDash}>
                        -
                      </Text>
                    );
                  }
                  const marked = customTricky.includes(i);
                  return (
                    <TouchableOpacity
                      key={`${ch}-${i}`}
                      onPress={() => toggleCustomTricky(i)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: marked }}
                      accessibilityLabel={`Буква ${ch}${marked ? ', отмечена' : ''}`}
                      style={[
                        styles.letterChip,
                        marked && styles.letterChipMarked,
                      ]}
                    >
                      <Text
                        style={[
                          styles.letterChipText,
                          marked && styles.letterChipTextMarked,
                        ]}
                      >
                        {ch}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          <View style={styles.modalActions}>
            <TouchableOpacity
              onPress={closeCustomModal}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Отмена"
              style={[
                styles.secondaryButton,
                { minHeight: Math.max(44, r.s(48)), borderRadius: SIZES.radiusMd, flex: 1 },
              ]}
            >
              <Text style={[styles.secondaryButtonText, { fontSize: r.s(15) }]}>Отмена</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={saveCustomWord}
              disabled={customWord.length < 2 || customTricky.length === 0}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Сохранить слово"
              style={[
                styles.checkButton,
                {
                  minHeight: Math.max(44, r.s(48)),
                  borderRadius: SIZES.radiusMd,
                  flex: 1,
                  opacity: customWord.length < 2 || customTricky.length === 0 ? 0.5 : 1,
                },
              ]}
            >
              <Text style={[styles.checkButtonText, { fontSize: r.s(15) }]}>Сохранить</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // ─── Сборка экрана ────────────────────────────────────

  return (
    <ScreenBackground preset="slovarnyeSlova" animated={false} decor={false}
      colors={night ? undefined : APP_THEME.vocab.sky}>
      <Sky night={night} width={r.width} height={r.height} />
      <SafeAreaView style={styles.safeArea}>
        {topBar}
        <View style={styles.contentArea}>
          {!loaded ? (
            <View style={styles.loadingWrap}>
              <Text style={[styles.loadingText, { fontSize: r.s(15) }]}>Загружаем слова…</Text>
            </View>
          ) : view === 'home' ? (
            renderHome()
          ) : view === 'families' ? (
            renderFamilies()
          ) : view === 'builder' ? (
            renderBuilder()
          ) : view === 'play' ? (
            introWord ? <VocabIntroCard key={introWord.id} word={introWord} onClose={closeIntro} /> : renderPlay()
          ) : view === 'result' ? (
            renderResult()
          ) : view === 'story' && story ? (
            <SkiaSuspense>
              <VocabStoryView story={story} onBack={handleBackPress} />
            </SkiaSuspense>
          ) : (
            renderWins()
          )}
        </View>

        {/* РСЯ-полоса снизу (открытая бета, 2026-12-04): web-не-телефон вне
            Яндекс Игр; зазор BANNER_SAFE_GAP держит тап-зоны от баннера. */}
        {showStrip && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Боковые колонны РСЯ (тренажёр-паттерн): в пустых полях окна,
            контент не сдвигается; телефоны/подписка/VK их не видят. */}
        <SideAdBanners
          side="left"
          place="bottom"
          contentWidth={vocabSideContentWidth}
          blockId={RSY_SIDE_ID}
        />
        <SideAdBanners
          side="right"
          place="bottom"
          contentWidth={vocabSideContentWidth}
          blockId={RSY_SIDE_ID}
        />
        {customModal}
      </SafeAreaView>
    </ScreenBackground>
  );
}

// ─── Мелкие анимированные элементы ──────────────────────
