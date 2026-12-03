/**
 * «Словарные слова» - тренажёр словарных слов 1–4 классов. БЕТА.
 *
 * Бета-режим (решение владельца 2026-11-29): игры нет в главном меню,
 * маршрут `/slovarnye-slova-beta` открывается только по прямой ссылке
 * (game.bukwosha.ru/slovarnye-slova-beta) и закрыт PIN-экраном (пароль
 * у владельца). Пароль - клиентский барьер «от случайных глаз», а не
 * защита: бандл статический и публичный.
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
 * Звук: TTS идёт через обёртку Speech (уважает тумблер «Включить озвучку»),
 * SFX - через playSfx. Автозапуск задания возможен только после тапа:
 * экран монтируется prefetch-ом меню, поэтому озвучка живёт в эффекте раунда,
 * а не на монтировании.
 */
import React, { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Animated, Easing, Modal, SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PressableScale from '../components/common/PressableScale';
import { VOCAB_STYLES as styles } from '../components/vocab/vocabStyles';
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
import { shuffle } from '../utils/randomize';
import { useResponsive } from '../utils/responsive';
import { SIZES } from '../utils/sharedStyles';
import { playSfx } from '../utils/sounds';
import { Speech } from '../utils/speech';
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
/** Пароль бета-доступа (решение владельца 2026-11-29): ссылка передаётся
 *  вручную, вход - по 4-значному коду. Клиентский барьер, не защита. */
const BETA_PIN = '1113';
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

/** Цвет карточки класса (токены темы: hex в экранах запрещены правилами). */
const GRADE_ACCENTS: Record<VocabGrade, string> = {
  1: APP_THEME.accentBlue,
  2: APP_THEME.accentGreen,
  3: APP_THEME.accentOrange,
  4: APP_THEME.accentViolet,
};

type ViewName = 'home' | 'builder' | 'play' | 'result' | 'wins' | 'story';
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

function taskSpeech(item: RoundItem): string {
  const word = item.word.word;
  switch (item.mode) {
    case 'insert':
      return `Вставь пропущенную букву. Слово ${word}.`;
    case 'corrector':
      return `Найди правильное написание слова ${word}.`;
    case 'assemble':
      return `Собери слово ${word}.`;
    case 'dictation':
      return `Слушай и напиши слово. ${word}.`;
    default:
      return word;
  }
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

  // Бета-доступ: пока не введён пароль, игра не показывается.
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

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
  const [selectedAnswer, setSelectedAnswer] = useState('');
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
      Speech.stop();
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

  const paddingH = r.padding;
  const contentW = Math.min(r.width, r.contentMaxWidth, 760) - paddingH * 2;
  const gradeGap = r.s(10);
  const gradeCardW = Math.floor((contentW - gradeGap) / 2);
  const isPhone = r.isSmall || r.isMobilePhone;

  // ─── Звук ─────────────────────────────────────────────

  const speak = useCallback((text: string) => {
    Speech.stop();
    Speech.speak(text, SPEECH_OPTS);
  }, []);

  // Задание раунда: только когда раунд реально открыт (после тапа).
  // Гейт hasUserGesture - по правилу 16 Web/Яндекс: экран может быть смонтирован
  // prefetch-ом меню, звук разрешён только после жеста на своём маршруте.
  const currentItem = items[index] ?? null;
  useEffect(() => {
    if (view !== 'play' || !currentItem || answered || introWord) return;
    if (!hasUserGesture()) return;
    const id = schedule(() => {
      Speech.speak(taskSpeech(currentItem), SPEECH_OPTS);
    }, TASK_VOICE_DELAY_MS);
    return () => clearTimeout(id);
  }, [view, currentItem, answered, introWord, schedule]);

  const closeIntro = useCallback(() => {
    void playSfx('click');
    Speech.stop();
    setIntroWord(null);
  }, []);

  // ─── Переходы между экранами ──────────────────────────

  const handleBackPress = useCallback(() => {
    Speech.stop();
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
      Speech.stop();
      setView(storyReturnTo);
      return;
    }
    if (view !== 'home') {
      // Отложенные фразы (похвала раунда и т.п.) не должны звучать в меню.
      clearAll();
      Speech.stop();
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
    setSelectedAnswer('');
    setTyped('');
    setBuilt([]);
  }, []);

  const finishRound = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const clean = mistakesRef.current === 0;
    const stars = STARS_BASE + (clean ? STARS_CLEAN_BONUS : 0);
    setEarnedStars(stars);
    void addStars(stars);
    void playSfx('win');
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
    Speech.stop();
    const next = indexRef.current + 1;
    if (next >= itemsRef.current.length) {
      setIntroWord(null);
      finishRound();
      return;
    }
    indexRef.current = next;
    setIndex(next);
    setLastCorrect(null);
    setSelectedAnswer('');
    setTyped('');
    setBuilt([]);
    // Карточка-знакомство для следующего нового слова (если нужно).
    const nextItem = itemsRef.current[next];
    setIntroWord(needsIntro(nextItem, progressRef.current) ? nextItem.word : null);
  }, [finishRound]);

  const handleAnswer = useCallback(
    (correct: boolean, answerLabel = '') => {
      if (answeredRef.current) return;
      answeredRef.current = true;
      setAnswered(true);
      setSelectedAnswer(answerLabel);
      setLastCorrect(correct);
      Speech.stop();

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
      Speech.stop();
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
    if (reduceMotion || familyEntrance.length === 0) return;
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
  }, [familyEntrance, reduceMotion]);

  // «Дыхание» эмодзи на карточке повторения.
  const reviewBreath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion || dueCount === 0) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(reviewBreath, { toValue: 1.12, duration: 900, useNativeDriver: true }),
        Animated.timing(reviewBreath, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [dueCount, reduceMotion, reviewBreath]);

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
    setStoryReturnTo('result');
    setStory(newStory);
    setView('story');
    // Открытие сказки - действие по кнопке (жест есть): озвучиваем после входа.
    if (hasUserGesture()) {
      schedule(() => {
        Speech.stop();
        Speech.speak(storyToSpeech(newStory), SPEECH_OPTS);
      }, 420);
    }
  }, [roundWords, schedule]);

  // ─── Рендер шапки ─────────────────────────────────────

  const topTitle =
    view === 'builder'
      ? 'Моя подборка'
      : view === 'wins'
        ? 'Мои успехи'
        : view === 'story'
          ? '📖 Сказка раунда'
          : 'Словарные слова';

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
      <Text
        numberOfLines={1}
        style={[styles.topTitle, { fontSize: r.s(isPhone ? 16 : 20), marginLeft: r.s(10) }]}
      >
        📖 {topTitle}
      </Text>
      <View style={styles.topSpacer} />
      <MusicButton />
    </View>
  );

  // ─── Главный экран ────────────────────────────────────

  const renderHome = () => (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { paddingHorizontal: paddingH, paddingBottom: r.s(28) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageInner}>
        <View style={styles.heroCard}>
          <Text style={styles.heroEmoji}>📖</Text>
          <Text style={[styles.heroTitle, { fontSize: r.s(isPhone ? 22 : 28) }]}>
            Словарные слова
          </Text>
          <Text style={[styles.heroText, { fontSize: r.s(isPhone ? 13 : 15) }]}>
            Запоминай трудные буквы и собирай звёзды. Выбери класс или свою подборку.
          </Text>
          <TouchableOpacity
            onPress={() =>
              speak(
                'Словарные слова. Выбери класс, семью слов или свою подборку. Перед новым словом покажем карточку-подсказку. Слово считается выученным, когда пройдено две разные игры без ошибок.',
              )
            }
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Как играть"
            style={[
              styles.rulesButton,
              { minHeight: r.s(46), borderRadius: SIZES.radiusRound },
            ]}
          >
            <Text style={[styles.rulesButtonText, { fontSize: r.s(15) }]}>🔊 Как играть</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statsTop}>
            <Text style={[styles.statsLabel, { fontSize: r.s(14) }]}>Выучено слов</Text>
            <Text style={[styles.statsValue, { fontSize: r.s(18) }]}>
              {masteredTotal} из {totalWords}
            </Text>
          </View>
          <View style={styles.progressTrack} accessibilityRole="progressbar">
            <AnimatedStatsBar
              pct={totalWords > 0 ? Math.round((masteredTotal / totalWords) * 100) : 0}
              trackStyle={styles.progressTrack}
              fillStyle={styles.progressFill}
              reduceMotion={reduceMotion}
            />
          </View>
          <TouchableOpacity
            onPress={() => {
              void playSfx('click');
              setView('wins');
            }}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Мои успехи"
            style={[styles.winsLink, { minHeight: r.s(44), borderRadius: SIZES.radiusMd }]}
          >
            <Text style={[styles.winsLinkText, { fontSize: r.s(15) }]}>🏆 Мои успехи</Text>
          </TouchableOpacity>
        </View>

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

        <Text style={[styles.sectionTitle, { fontSize: r.s(isPhone ? 16 : 18) }]}>Классы</Text>
        <View style={[styles.gradeGrid, { gap: gradeGap }]}>
          {VOCAB_GRADES.map((grade) => {
            const words = VOCAB_BY_GRADE[grade];
            const done = countMastered(words, progress);
            const pct = words.length > 0 ? Math.round((done / words.length) * 100) : 0;
            return (
              <PressableScale
                key={grade}
                onPress={() => {
                  void playSfx('click');
                  startRound(words);
                }}
                accessibilityLabel={`${grade} класс: выучено ${done} из ${words.length}. Играть`}
                style={[
                  styles.gradeCard,
                  {
                    width: gradeCardW,
                    borderRadius: SIZES.radiusLg,
                    borderTopColor: GRADE_ACCENTS[grade],
                  },
                ]}
              >
                <Text style={[styles.gradeTitle, { fontSize: r.s(isPhone ? 16 : 18) }]}>
                  {grade} класс
                </Text>
                <Text style={[styles.gradeCount, { fontSize: r.s(13) }]}>
                  {done} / {words.length} слов
                </Text>
                <View style={styles.gradeTrack}>
                  <View
                    style={[styles.gradeFill, { width: `${pct}%`, backgroundColor: GRADE_ACCENTS[grade] }]}
                  />
                </View>
                <Text
                  style={[
                    styles.gradePlay,
                    { fontSize: r.s(14), color: GRADE_ACCENTS[grade] },
                  ]}
                >
                  Играть ▶
                </Text>
              </PressableScale>
            );
          })}
        </View>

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

        <Text style={[styles.sectionTitle, { fontSize: r.s(isPhone ? 16 : 18) }]}>Свои слова</Text>
        <TouchableOpacity
          onPress={() => {
            void playSfx('click');
            if (selectionWords.length > 0) startRound(selectionWords);
            else setView('builder');
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={
            selectionWords.length > 0
              ? `Моя подборка: ${selectionWords.length} слов. Играть`
              : 'Моя подборка: выбрать слова'
          }
          style={[styles.selectionCard, { borderRadius: SIZES.radiusLg }]}
        >
          <View style={styles.selectionTextWrap}>
            <Text style={[styles.selectionTitle, { fontSize: r.s(isPhone ? 16 : 18) }]}>
              ⭐ Моя подборка
            </Text>
            <Text style={[styles.selectionText, { fontSize: r.s(13) }]}>
              {selectionWords.length > 0
                ? `${selectionWords.length} слов выбрано - можно играть`
                : customWords.length > 0
                  ? `У тебя ${customWords.length} своих слов. Отметь их в подборке.`
                  : 'Выбери слова сам или добавь свои'}
            </Text>
          </View>
          <Text style={styles.selectionArrow}>{selectionWords.length > 0 ? '▶' : '›'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            void playSfx('click');
            setView('builder');
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Изменить подборку"
          style={[styles.builderLink, { minHeight: r.s(46), borderRadius: SIZES.radiusMd }]}
        >
          <Text style={[styles.builderLinkText, { fontSize: r.s(15) }]}>✏️ Изменить подборку</Text>
        </TouchableOpacity>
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
              minHeight: r.s(48),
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
                accessibilityState={{ selected: active }}
                style={[
                  styles.filterChip,
                  {
                    minHeight: r.s(40),
                    borderRadius: SIZES.radiusRound,
                    backgroundColor: active ? APP_THEME.accentBlue : APP_THEME.surface,
                    borderColor: active ? APP_THEME.accentBlue : APP_THEME.borderWarm,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      fontSize: r.s(13),
                      color: active ? APP_THEME.surface : APP_THEME.textPrimary,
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
                      minHeight: r.s(48),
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
            const isChosen = option === selectedAnswer;
            return (
              <TouchableOpacity
                key={option}
                onPress={() => handleAnswer(isCorrectOption, option)}
                disabled={answered}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Буква ${option}`}
                style={[
                  styles.optionButton,
                  {
                    minHeight: r.s(64),
                    borderRadius: SIZES.radiusLg,
                  },
                  answered && isCorrectOption && styles.optionCorrect,
                  answered && isChosen && !isCorrectOption && styles.optionWrong,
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
      <View style={styles.variantsColumn}>
        {item.variants.map((variant) => {
          const isCorrectVariant = variant === item.word.word;
          const isChosen = variant === selectedAnswer;
          return (
            <TouchableOpacity
              key={variant}
              onPress={() => handleAnswer(isCorrectVariant, variant)}
              disabled={answered}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Написание: ${variant}`}
              style={[
                styles.variantButton,
                {
                  minHeight: r.s(56),
                  borderRadius: SIZES.radiusLg,
                },
                answered && isCorrectVariant && styles.optionCorrect,
                answered && isChosen && !isCorrectVariant && styles.optionWrong,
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
    const remaining = puzzle.tiles.filter((tile) => !usedIds.has(tile.id));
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
              <TouchableOpacity
                key={`${tile.id}-${i}`}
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
                    minHeight: r.s(44),
                    borderRadius: SIZES.radiusMd,
                  },
                ]}
              >
                <Text style={[styles.answerChipText, { fontSize: r.s(20) }]}>{tile.text}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.tilesRow}>
          {remaining.map((tile) => (
            <TouchableOpacity
              key={tile.id}
              onPress={() => {
                if (answered) return;
                void playSfx('click');
                setBuilt((prev) => [...prev, tile]);
              }}
              disabled={answered}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Кусочек ${tile.text}`}
              style={[
                styles.tileButton,
                {
                  minHeight: r.s(54),
                  minWidth: r.s(54),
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
            onPress={() => handleAnswer(isAnswerCorrect(answer, item.word.word), answer)}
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
        onPress={() => speak(`Слово ${item.word.word}.`)}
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
            handleAnswer(isAnswerCorrect(typed, item.word.word), typed);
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
        onPress={() => handleAnswer(isAnswerCorrect(typed, item.word.word), typed)}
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageInner}>
          <View style={styles.roundHeader}>
            <Text style={[styles.roundCount, { fontSize: r.s(14) }]}>
              Задание {index + 1} из {items.length}
            </Text>
            {mistakes > 0 && (
              <Text style={[styles.roundMistakes, { fontSize: r.s(13) }]}>Ошибки: {mistakes}</Text>
            )}
          </View>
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

          <View style={styles.taskCard}>
            <View style={styles.modeChip}>
              <Text style={[styles.modeChipText, { fontSize: r.s(13) }]}>{modeLabel}</Text>
            </View>
            <Text style={[styles.taskHint, { fontSize: r.s(isPhone ? 15 : 18) }]}>{hint}</Text>

            {/* Ребёнок не читает: задание всегда можно послушать ещё раз. */}
            <TouchableOpacity
              onPress={() => speak(taskSpeech(currentItem))}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Послушать задание ещё раз"
              style={[
                styles.speakAgainButton,
                { minHeight: r.s(44), borderRadius: SIZES.radiusRound, marginBottom: SIZES.paddingMd },
              ]}
            >
              <Text style={[styles.speakAgainText, { fontSize: r.s(14) }]}>🔊 Повторить</Text>
            </TouchableOpacity>

            {currentItem.mode === 'insert' && renderInsert(currentItem)}
            {currentItem.mode === 'corrector' && renderCorrector(currentItem)}
            {currentItem.mode === 'assemble' && renderAssemble(currentItem)}
            {currentItem.mode === 'dictation' && renderDictation(currentItem)}

            {answered && (
              <FeedbackBlock
                correct={!!lastCorrect}
                style={[styles.feedback, lastCorrect ? styles.feedbackOk : styles.feedbackBad]}
              >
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
                    { minHeight: r.s(48), borderRadius: SIZES.radiusMd },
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
            { borderRadius: SIZES.radiusXl, overflow: 'hidden' },
          ]}
        >
          {/* Конфетти на Skia - за содержимым карточки. */}
          {skiaReady === true && (
            <View style={styles.skiaLayer} pointerEvents="none">
              <SkiaSuspense>
                <SkiaResultBurst />
              </SkiaSuspense>
            </View>
          )}
          <Text style={styles.resultEmoji}>{earnedStars === 3 ? '🏆' : '🎉'}</Text>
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

          <TouchableOpacity
            onPress={openStory}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Сказка раунда"
            style={[
              styles.primaryButton,
              { minHeight: r.s(54), borderRadius: SIZES.radiusLg, backgroundColor: APP_THEME.accentSky },
            ]}
          >
            <Text style={[styles.primaryButtonText, { fontSize: r.s(17), color: APP_THEME.textDark }]}>
              📖 Сказка раунда ▶
            </Text>
          </TouchableOpacity>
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
            onPress={() => {
              void playSfx('click');
              clearAll();
              Speech.stop();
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

  // ─── Бета-гейт (пароль) ───────────────────────────────

  const tryUnlock = useCallback(() => {
    if (pinInput === BETA_PIN) {
      void playSfx('correct');
      setUnlocked(true);
      setPinInput('');
      setPinError(false);
      return;
    }
    void playSfx('wrong');
    setPinError(true);
  }, [pinInput]);

  const renderGate = () => (
    <View style={styles.gateWrap}>
      <View style={[styles.gateCard, { borderRadius: SIZES.radiusXl }]}>
        <Text style={styles.gateEmoji}>🔒</Text>
        <Text style={[styles.gateTitle, { fontSize: r.s(isPhone ? 20 : 24) }]}>
          Словарные слова — бета
        </Text>
        <Text style={[styles.gateHint, { fontSize: r.s(14) }]}>
          Введите пароль, чтобы играть
        </Text>
        <TextInput
          value={pinInput}
          onChangeText={(value) => {
            setPinInput(value.replace(/\D/g, '').slice(0, 4));
            setPinError(false);
          }}
          maxLength={4}
          secureTextEntry
          keyboardType="number-pad"
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          accessibilityLabel="Пароль доступа"
          placeholder="Пароль"
          placeholderTextColor={APP_THEME.textSoft}
          onSubmitEditing={tryUnlock}
          style={[
            styles.gateInput,
            {
              minHeight: r.s(56),
              borderRadius: SIZES.radiusMd,
              fontSize: r.s(26),
              borderColor: pinError ? APP_THEME.danger : APP_THEME.borderWarm,
            },
          ]}
        />
        {pinError && (
          <Text style={[styles.gateError, { fontSize: r.s(13) }]}>Неверный пароль. Попробуйте ещё раз.</Text>
        )}
        <TouchableOpacity
          onPress={tryUnlock}
          disabled={pinInput.length < 4}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Играть"
          style={[
            styles.gateButton,
            {
              minHeight: r.s(54),
              borderRadius: SIZES.radiusLg,
              opacity: pinInput.length < 4 ? 0.5 : 1,
            },
          ]}
        >
          <Text style={[styles.gateButtonText, { fontSize: r.s(17) }]}>Играть ▶</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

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
                { minHeight: r.s(48), borderRadius: SIZES.radiusMd, flex: 1 },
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
                  minHeight: r.s(48),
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
    <ScreenBackground preset="slovarnyeSlova">
      <SafeAreaView style={styles.safeArea}>
        {!unlocked ? (
          renderGate()
        ) : (
          <>
            {topBar}
            <View style={styles.contentArea}>
              {!loaded ? (
                <View style={styles.loadingWrap}>
                  <Text style={[styles.loadingText, { fontSize: r.s(15) }]}>Загружаем слова…</Text>
                </View>
              ) : view === 'home' ? (
                renderHome()
              ) : view === 'builder' ? (
                renderBuilder()
              ) : view === 'play' ? (
                renderPlay()
              ) : view === 'result' ? (
                renderResult()
              ) : view === 'story' && story ? (
                <SkiaSuspense>
                  <VocabStoryView story={story} onBack={handleBackPress} />
                </SkiaSuspense>
              ) : (
                renderWins()
              )}
              {/* Карточка-знакомство поверх задания (только в раунде).
                  key - по id слова: каждое слово открывается заново,
                  анимации проигрываются с нуля. */}
              {view === 'play' && introWord && (
                <VocabIntroCard key={introWord.id} word={introWord} onClose={closeIntro} />
              )}
            </View>
            {customModal}
          </>
        )}
      </SafeAreaView>
    </ScreenBackground>
  );
}

// ─── Стили ──────────────────────────────────────────────

// ─── Мелкие анимированные элементы ──────────────────────

/** Бейдж SRS у выученного слова: «повторить сегодня» / «через N дн.». */
function SrsBadge({ label, urgent, delay }: { label: string; urgent: boolean; delay: number }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const spring = Animated.spring(scale, {
      toValue: 1,
      delay,
      friction: 5,
      tension: 170,
      useNativeDriver: true,
    });
    spring.start();
    return () => spring.stop();
  }, [delay, reduceMotion, scale]);
  return (
    <Animated.Text
      style={[
        styles.srsBadge,
        { color: urgent ? APP_THEME.redTextDark : APP_THEME.textMuted, transform: [{ scale }] },
      ]}
    >
      {label}
    </Animated.Text>
  );
}

/** Звезда итогов: появляется пружинкой одна за другой. */
function PopStar({ index, filled }: { index: number; filled: boolean }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const spring = Animated.spring(scale, {
      toValue: 1,
      delay: 220 + index * 190,
      friction: 4,
      tension: 170,
      useNativeDriver: true,
    });
    spring.start();
    return () => spring.stop();
  }, [index, reduceMotion, scale]);
  return (
    <Animated.Text
      style={[
        styles.star,
        { color: filled ? APP_THEME.star : APP_THEME.textSoft, transform: [{ scale }] },
      ]}
    >
      ★
    </Animated.Text>
  );
}

/** Текущая точка прогресса раунда: мягко пульсирует. */
function PulsingDot({ style }: { style: object }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.35, duration: 700, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, scale]);
  return <Animated.View style={[style, { transform: [{ scale }] }]} />;
}

/** Блок фидбека: выезжает снизу; на ошибке - короткая встряска. */
function FeedbackBlock({
  correct,
  style,
  children,
}: {
  correct: boolean;
  style: object;
  children: React.ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const appear = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      appear.setValue(1);
      return;
    }
    const entrance = Animated.timing(appear, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    if (correct) {
      entrance.start();
      return () => entrance.stop();
    }
    // Ошибка: въезжает и встряхивается.
    const steps: Animated.CompositeAnimation[] = [];
    for (const value of [-6, 6, -4, 4, 0]) {
      steps.push(Animated.timing(shake, { toValue: value, duration: 55, useNativeDriver: true }));
    }
    const shakeSequence = Animated.sequence(steps);
    entrance.start();
    shakeSequence.start();
    return () => {
      entrance.stop();
      shakeSequence.stop();
    };
  }, [appear, correct, reduceMotion, shake]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: appear,
          transform: [
            {
              translateY: appear.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
            { translateX: shake },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// ─── Анимированный прогресс-бар «Выучено слов» ───────────

function AnimatedStatsBar({
  pct,
  trackStyle,
  fillStyle,
  reduceMotion,
}: {
  pct: number;
  trackStyle: object;
  fillStyle: object;
  reduceMotion: boolean;
}) {
  const [trackW, setTrackW] = useState(0);
  const fillW = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = Math.round((pct / 100) * trackW);
    if (reduceMotion) {
      fillW.setValue(target);
      return;
    }
    Animated.timing(fillW, {
      toValue: target,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [fillW, pct, reduceMotion, trackW]);

  return (
    <View style={[trackStyle]} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
      <Animated.View style={[fillStyle, { width: fillW }]} />
    </View>
  );
}

// ─── Стили ──────────────────────────────────────────────
