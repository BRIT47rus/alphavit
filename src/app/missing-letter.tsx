import * as Speech from 'expo-speech';
import { useVideoPlayer, VideoView } from 'expo-video';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import AdBanner from '../components/AdBanner';
import Confetti from '../components/study/Confetti';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { LETTER_COLORS } from '../utils/studyColors';
import { ALPHABET } from '../data/alphabet';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
  Modal,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { addStars, getStars, getBestScores, incrementBestScore, updateBestScore } from '../utils/storage';

// ─── Слова: пропущена одна буква ────────────────────────
type Puzzle = {
  emoji: string;
  word: string;
  missingIndex: number;
  distractors: string[];
};

const PUZZLES: Puzzle[] = [
  // ─── Животные ────────────────────────────────────────
  { emoji: '🐱', word: 'КОТ', missingIndex: 0, distractors: ['Р', 'М', 'Т'] },
  { emoji: '🦊', word: 'ЛИСА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐺', word: 'ВОЛК', missingIndex: 0, distractors: ['М', 'Н', 'Р'] },
  { emoji: '🐰', word: 'ЗАЯЦ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐻', word: 'МЕДВЕДЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐯', word: 'ТИГР', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐘', word: 'СЛОН', missingIndex: 0, distractors: ['М', 'Н', 'Р'] },
  { emoji: '🦒', word: 'ЖИРАФ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🦓', word: 'ЗЕБРА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐼', word: 'ПАНДА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐒', word: 'ОБЕЗЬЯНА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },

  // ─── Еда ─────────────────────────────────────────────
  { emoji: '🧀', word: 'СЫР', missingIndex: 0, distractors: ['М', 'Н', 'Р'] },
  { emoji: '🍞', word: 'ХЛЕБ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🍰', word: 'ТОРТ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🍕', word: 'ПИЦЦА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🍎', word: 'ЯБЛОКО', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🍌', word: 'БАНАН', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🥕', word: 'МОРКОВЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🍉', word: 'АРБУЗ', missingIndex: 0, distractors: ['О', 'У', 'И'] },

  // ─── Природа ─────────────────────────────────────────
  { emoji: '🌲', word: 'ЛЕС', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '⛰️', word: 'ГОРА', missingIndex: 0, distractors: ['О', 'У', 'И'] },
  { emoji: '🏞️', word: 'РЕКА', missingIndex: 0, distractors: ['Н', 'М', 'Т'] },
  { emoji: '☀️', word: 'СОЛНЦЕ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🌙', word: 'ЛУНА', missingIndex: 0, distractors: ['М', 'Н', 'Р'] },
  { emoji: '⭐', word: 'ЗВЕЗДА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '☁️', word: 'ОБЛАКО', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '❄️', word: 'СНЕГ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },

  // ─── Техника ─────────────────────────────────────────
  { emoji: '🚗', word: 'МАШИНА', missingIndex: 0, distractors: ['О', 'У', 'Е'] },
  { emoji: '🚂', word: 'ПОЕЗД', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '✈️', word: 'САМОЛЁТ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🚀', word: 'РАКЕТА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🤖', word: 'РОБОТ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '📱', word: 'ТЕЛЕФОН', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },

  // ─── Дом ─────────────────────────────────────────────
  { emoji: '🏠', word: 'ДОМ', missingIndex: 0, distractors: ['О', 'М', 'К'] },
  { emoji: '🪑', word: 'СТУЛ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🛏️', word: 'КРОВАТЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🪟', word: 'ОКНО', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🚪', word: 'ДВЕРЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },

  // ─── Разное ──────────────────────────────────────────
  { emoji: '🌲', word: 'ЕЛЬ', missingIndex: 0, distractors: ['Э', 'И', 'Ю'] },
  { emoji: '🐟', word: 'РЫБА', missingIndex: 0, distractors: ['Л', 'М', 'С'] },
  { emoji: '🐄', word: 'КОРОВА', missingIndex: 0, distractors: ['Л', 'М', 'Н'] },
  { emoji: '🥛', word: 'МОЛОКО', missingIndex: 0, distractors: ['А', 'У', 'Ы'] },
  { emoji: '🐔', word: 'КУРИЦА', missingIndex: 0, distractors: ['Л', 'М', 'Н'] },
  { emoji: '🐶', word: 'СОБАКА', missingIndex: 0, distractors: ['Р', 'М', 'Т'] },
  { emoji: '🖼️', word: 'КАРТИНА', missingIndex: 0, distractors: ['Л', 'М', 'Н'] },
  { emoji: '🌊', word: 'МОРЕ', missingIndex: 0, distractors: ['А', 'У', 'Ы'] },
  { emoji: '🐐', word: 'КОЗА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Словарь слов по буквам для рандомизации озвучки (задача 4)
const WORD_BY_LETTER: Record<string, string[]> = {
  А: ['арбуз', 'ананас', 'аист', 'астра'],
  Б: ['банан', 'бабочка', 'белка', 'барабан'],
  В: ['волк', 'вода', 'виноград', 'ворона'],
  Г: ['гриб', 'гора', 'гном', 'груша'],
  Д: ['дом', 'дельфин', 'дерево', 'дятел'],
  Е: ['енот', 'ель'],
  Ё: ['ёжик', 'ёлка'],
  Ж: ['жук', 'жираф', 'жаба'],
  З: ['заяц', 'зебра', 'зима'],
  И: ['игрушка', 'индюк', 'ива'],
  Й: ['йогурт', 'йо-йо'],
  К: ['кот', 'корова', 'кит', 'коза'],
  Л: ['лев', 'лиса', 'лимон'],
  М: ['мышка', 'медведь', 'мяч', 'молоко'],
  Н: ['нос', 'носорог', 'носки'],
  О: ['облако', 'олень', 'орех'],
  П: ['пингвин', 'пёс', 'птица'],
  Р: ['рыба', 'роза', 'рак'],
  С: ['солнце', 'слон', 'сова'],
  Т: ['тигр', 'торт', 'трава'],
  У: ['утка', 'ухо', 'улитка'],
  Ф: ['флаг', 'футбол', 'фонарь'],
  Х: ['хлеб', 'хомяк', 'хвост'],
  Ц: ['цветок', 'цыплёнок', 'цапля'],
  Ч: ['часы', 'черепаха', 'чай'],
  Ш: ['шарик', 'шапка', 'шоколад'],
  Щ: ['щенок', 'щука', 'щёлка'],
  Ъ: ['съел'],
  Ы: ['сыр', 'мышь'],
  Ь: ['медведь', 'лось'],
  Э: ['эскимо', 'эму', 'экскаватор'],
  Ю: ['юла', 'юбка'],
  Я: ['яблоко', 'ягода', 'яхта'],
};

// Защита от повтора слова подряд для одной буквы
const lastWordIndexRef = { current: {} as Record<string, number> };

function pickWord(letter: string): string {
  const words = WORD_BY_LETTER[letter];
  if (!words || words.length === 0) return letter.toLowerCase();

  const lastIndex = lastWordIndexRef.current[letter] ?? -1;
  let idx = Math.floor(Math.random() * words.length);

  // Если выпало то же слово — берём следующее
  if (words.length > 1 && idx === lastIndex) {
    idx = (idx + 1) % words.length;
  }

  lastWordIndexRef.current[letter] = idx;
  return words[idx];
}

type Option = { id: number; letter: string; isCorrect: boolean };

let nextId = 1;

// Эмодзи для «взрыва» при верном ответе (циклично по 6 искрам)
const SPARK_CHARS = ['✨', '⭐', '🎉'];

// Видео-реакции: кружок над эмодзи-картинкой при ответе
const SUCCESS_VIDEO = require('../../assets/images/events/success.mp4');
const SAD_VIDEO = require('../../assets/images/events/sad.mp4');
const REACTION_SHOW_MS = 1500;

export default function MissingLetterScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [options, setOptions] = useState<Option[]>([]);
  const [solved, setSolved] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalSolved, setTotalSolved] = useState(0);
  const [stars, setStars] = useState(0);
  // Подряд идущие ошибки: с 2-й включаем подсветку правильного варианта + голосовую подсказку
  const [wrongStreak, setWrongStreak] = useState(0);
  // Серия правильных ответов подряд (задача 2)
  const [streak, setStreak] = useState(0);
  // Искры-«взрыв» вокруг эмодзи при верном ответе (задача 6)
  const [sparks, setSparks] = useState<{ progress: Animated.Value; angle: number; char: string }[]>(
    [],
  );
  // Триггер конфетти для серии 5+ и финальной модалки (задача 2, 9)
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  // Финальная модалка после 10 правильных (задача 9)
  const [showSummary, setShowSummary] = useState(false);

  // Видео-реакция над эмодзи-картинкой (успех / ошибка)
  const [reactionVideo, setReactionVideo] = useState<{
    type: 'success' | 'sad';
  } | null>(null);
  const reactionOpacity = useSharedValue(0);
  const reactionScale = useSharedValue(0.8);
  const pendingReactionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Индекс пропущенной буквы выбирается случайно при каждом показе пузла —
  // иначе ребёнок запоминает, что пропуск всегда в одном месте.
  const [currentMissing, setCurrentMissing] = useState(() =>
    Math.floor(Math.random() * PUZZLES[0].word.length),
  );

  const puzzle = PUZZLES[puzzleIndex];
  // correctLetter зависит от currentMissing, а не от puzzle.missingIndex
  const correctLetter = puzzle.word[currentMissing];

  const shakeAnims = useRef<{ [key: number]: Animated.Value }>({});
  const letterScale = useRef(new Animated.Value(0)).current;
  const emojiPulse = useRef(new Animated.Value(1)).current;
  // Пульсация правильной кнопки в подсказке после 2 ошибок (задача 4)
  const hintScale = useRef(new Animated.Value(1)).current;
  // Пружинка нажатия на кнопки вариантов (задача 8)
  const pressScales = useRef<Record<number, Animated.Value>>({});
  // Таймеры очистки искр — снимаются при уходе с экрана (задача 6)
  const sparkTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const navigatingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // ─── Reanimated shared values для новых анимаций ─────
  // Прогресс-бар до следующей звезды (задача 3)
  const progressWidth = useSharedValue(0);
  // Свайп эмодзи (задача 6)
  const swipeTranslateX = useSharedValue(0);
  // Пружинка кнопок вариантов при нажатии (задача 8)
  const buttonScales = useRef<Record<number, ReturnType<typeof useSharedValue>>>({});

  // Анимация модалки (задача 9)
  const modalScale = useSharedValue(0);

  // Таймер бездействия для пульсации кнопки 💡 (задача 7)
  const hintInactivityRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintPulseAnim = useRef(new Animated.Value(1)).current;

  // PanResponder для свайпа по эмодзи-области (задача 6)
  const swipePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 30;
      },
      onPanResponderMove: (_, gestureState) => {
        if (!reduceMotion) {
          swipeTranslateX.value = gestureState.dx;
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > 60) {
          // Свайп достаточно длинный — переходим к следующему пузлу
          if (!navigatingRef.current) {
            playSfx('click');
            goNextPuzzle();
          }
        }
        // Возвращаем эмодзи на место
        swipeTranslateX.value = withSpring(0, { damping: 10, stiffness: 100 });
      },
      onPanResponderTerminate: () => {
        swipeTranslateX.value = withSpring(0, { damping: 10, stiffness: 100 });
      },
    }),
  ).current;

  // ─── Анимированный стиль для свайпа ──────────────────
  const swipeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeTranslateX.value }],
  }));

  const progressWidthStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%` as any,
  }));

  const modalContentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: modalScale.value }],
  }));

  // ─── Инициализация useSafeHaptic ─────────────────────
  const safeHaptic = useSafeHaptic();

  // ─── Видео-реакция: плеер, анимация, эффект воспроизведения ───
  const reactionSource = reactionVideo
    ? (reactionVideo.type === 'success' ? SUCCESS_VIDEO : SAD_VIDEO)
    : null;
  const reactionPlayer = useVideoPlayer(reactionSource, (p) => {
    p.loop = false;
    p.muted = true;
  });
  const reactionSize = r.s(r.isSmall ? 56 : 72);

  // Запуск видео при смене источника или реакции, пауза при отсутствии
  useEffect(() => {
    if (!reactionPlayer) return;
    const t = setTimeout(() => {
      try {
        if (reactionSource) {
          reactionPlayer.play();
        } else {
          reactionPlayer.pause();
        }
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [reactionPlayer, reactionSource, reactionVideo]);

  const reactionStyle = useAnimatedStyle(() => ({
    opacity: reactionOpacity.value,
    transform: [{ scale: reactionScale.value }],
  }));

  // ─── Видео-реакция: функции показа и очистки ───
  const clearReactionTimers = useCallback(() => {
    pendingReactionTimersRef.current.forEach(clearTimeout);
    pendingReactionTimersRef.current = [];
  }, []);

  const showReaction = useCallback(
    (type: 'success' | 'sad') => {
      // Отменяем предыдущие таймеры (если ребёнок быстро отвечает)
      clearReactionTimers();

      setReactionVideo({ type });
      reactionOpacity.value = 0;
      reactionScale.value = 0.8;

      if (reduceMotion) {
        reactionOpacity.value = 1;
        reactionScale.value = 1;
      } else {
        reactionOpacity.value = withTiming(1, { duration: 200 });
        reactionScale.value = withSpring(1, { damping: 12, stiffness: 140 });
      }

      const t1 = setTimeout(() => {
        if (reduceMotion) {
          setReactionVideo(null);
        } else {
          reactionOpacity.value = withTiming(0, { duration: 300 });
          reactionScale.value = withTiming(0.8, { duration: 300 });
          const t2 = setTimeout(() => setReactionVideo(null), 350);
          pendingReactionTimersRef.current.push(t2);
        }
      }, REACTION_SHOW_MS);
      pendingReactionTimersRef.current.push(t1);
    },
    [reduceMotion, reactionOpacity, reactionScale, clearReactionTimers],
  );

  // ─── Таймер бездействия для пульсации 💡 (задача 7) ──
  useEffect(() => {
    // Сбрасываем таймер при смене пузла
    if (hintInactivityRef.current) {
      clearTimeout(hintInactivityRef.current);
    }
    hintPulseAnim.setValue(1);

    // Запускаем пульсацию через 15 секунд бездействия
    if (!solved && !navigatingRef.current) {
      hintInactivityRef.current = setTimeout(() => {
        if (reduceMotion) return;
        Animated.loop(
          Animated.sequence([
            Animated.timing(hintPulseAnim, {
              toValue: 1.08,
              duration: 400,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(hintPulseAnim, {
              toValue: 1,
              duration: 400,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          { iterations: 3 },
        ).start();
      }, 15000);
    }

    return () => {
      if (hintInactivityRef.current) {
        clearTimeout(hintInactivityRef.current);
      }
    };
  }, [puzzleIndex, solved, reduceMotion, hintPulseAnim]);

  // Обновляем прогресс-бар при изменении серии (задача 3)
  useEffect(() => {
    const progress = ((streak % 5) / 5) * 100;
    progressWidth.value = withTiming(progress, { duration: 400 });
  }, [streak, progressWidth]);

  // Анимация модалки при показе (задача 9)
  useEffect(() => {
    if (showSummary) {
      modalScale.value = withSpring(1, { damping: 12, stiffness: 150 });
    } else {
      modalScale.value = 0;
    }
  }, [showSummary, modalScale]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalSolved(b.missingLetters ?? 0));

      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        sparkTimersRef.current.forEach(clearTimeout);
        sparkTimersRef.current = [];
        clearReactionTimers();
        Speech.stop();
      };
    }, [clearReactionTimers]),
  );

  // Отдельный useFocusEffect для видео-плеера реакции:
  // НЕ трогает pendingTimeoutsRef, иначе смена reactionPlayer
  // (при showReaction) будет отменять setTimeout с goNextPuzzle() → игра зависает
  useFocusEffect(
    useCallback(() => {
      return () => {
        try {
          reactionPlayer?.pause();
        } catch {}
      };
    }, [reactionPlayer]),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 26 : 32);

  const emojiSize = r.s(r.isSmall ? 60 : r.isTablet ? 130 : 100);

  const wordLength = puzzle.word.length;
  const availW = r.width - paddingH * 2 - r.s(20);
  const letterGap = r.s(r.isSmall ? 2 : 4);
  const letterByW = (availW - letterGap * (wordLength - 1)) / wordLength;
  const letterByH = r.height * 0.22;
  const wordCharSize = Math.max(28, Math.floor(Math.min(letterByW, letterByH, 110)));

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsAvailW = r.width - paddingH * 2 - optionsGap * 3;
  const buttonByW = optionsAvailW / 4;
  const buttonByH = r.height * 0.24;
  const optionSize = Math.max(56, Math.floor(Math.min(buttonByW, buttonByH, 130)));
  const optionFont = Math.floor(optionSize * 0.55);
  const optionRadius = optionSize * 0.25;
  // На маленьком телефоне — сетка 2×2: две кнопки в ряд через flexBasis.
  // На планшете/вебе остаётся один ряд из четырёх.
  const optionFlexBasis = r.isSmall ? '48%' : undefined;

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreValueSize = r.s(r.isSmall ? 14 : 17); // подпись убрана — значение стало крупнее
  // Крупные круглые кнопки подсказки/пропуска по правому краю (см. sideActions)
  const iconBtnSize = Math.max(56, r.s(r.isSmall ? 52 : 64));
  const iconEmojiSize = r.s(r.isSmall ? 24 : 30);

  const hintTextSize = r.s(r.isSmall ? 12 : 14);

  // Баннер Яндекс-рекламы — только на вебе (см. AdBanner / study.tsx)
  const bannerHeight = r.isWeb ? 56 : 0;

  // ─── Инициализация раунда ─────────────────────────────
  useEffect(() => {
    // Убираем повторы: среди дизтракторов может встретиться сама потерянная
    // буква (например, в «ДОМ» потерялась «О», а «О» есть в вариантах) —
    // тогда две одинаковые кнопки, одна из них «правильная». Оставляем одну,
    // недостающие до трёх варианта добираем случайными уникальными буквами.
    const used = new Set<string>([correctLetter]);
    const wrongLetters: string[] = [];
    for (const d of puzzle.distractors) {
      if (!used.has(d)) {
        used.add(d);
        wrongLetters.push(d);
      }
    }
    if (wrongLetters.length < 3) {
      const pool = shuffle(ALPHABET.filter((l) => !used.has(l)));
      wrongLetters.push(...pool.slice(0, 3 - wrongLetters.length));
    }

    const correctOpt: Option = {
      id: nextId++,
      letter: correctLetter,
      isCorrect: true,
    };
    const wrongOpts: Option[] = wrongLetters.map((d) => ({
      id: nextId++,
      letter: d,
      isCorrect: false,
    }));
    const allOpts = shuffle([correctOpt, ...wrongOpts]);

    allOpts.forEach((o) => {
      shakeAnims.current[o.id] = new Animated.Value(0);
    });

    setOptions(allOpts);
    setSolved(false);
    setWrongStreak(0); // новая буква — счётчик ошибок с нуля
    hintScale.setValue(1); // и сброшенная подсказка-пульс
    letterScale.setValue(0);
    navigatingRef.current = false;
    // убрать искры прошлого пузла
    sparkTimersRef.current.forEach(clearTimeout);
    sparkTimersRef.current = [];
    setSparks([]);
    // сброс видео-реакции при смене пузла
    clearReactionTimers();
    setReactionVideo(null);

    schedule(() => {
      Speech.stop();
      Speech.speak('Какая буква потерялась?', {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, 300);
    // currentMissing в зависимостях: смена пузла задаёт новую случайную позицию,
    // а с ней пересобираются варианты (correctLetter считается от currentMissing).
  }, [puzzleIndex, currentMissing, correctLetter, puzzle.distractors, letterScale, schedule, clearReactionTimers]);

  // Переход к следующему пузлу: вместе со сменой пузла выбираем случайную
  // позицию пропуска, чтобы ребёнок не привыкал к «_» на одном и том же месте.
  // Оба стейта обновляются синхронно — кадр «старая позиция на новом слове» не появится.
  const goNextPuzzle = useCallback(() => {
    const next = (puzzleIndex + 1) % PUZZLES.length;
    setCurrentMissing(Math.floor(Math.random() * PUZZLES[next].word.length));
    setPuzzleIndex(next);
    // сброс видео-реакции при переходе к следующему пузлу
    clearReactionTimers();
    setReactionVideo(null);
  }, [puzzleIndex, clearReactionTimers]);

  // Пульсация правильного варианта scale 1 → 1.15 → 1, три цикла
  // (общая для авто-подсказки после 2 ошибок и для кнопки 💡)
  const pulseCorrectHint = useCallback(() => {
    if (reduceMotion) return;
    hintScale.setValue(1);
    Animated.loop(
      Animated.sequence([
        Animated.timing(hintScale, {
          toValue: 1.15,
          duration: 300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(hintScale, {
          toValue: 1,
          duration: 300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      { iterations: 3 },
    ).start();
  }, [reduceMotion, hintScale]);

  // ─── Искры при верном ответе (задача 6) ────────────────
  // Короткий «взрыв» из 6 эмодзи вокруг картинки: каждый летит под своим углом
  // (по аналогии с искрами в study/LetterCell). reduceMotion — не запускаем.
  const startSparks = useCallback(() => {
    if (reduceMotion) return;
    const burst = Array.from({ length: 6 }, (_, i) => ({
      progress: new Animated.Value(0),
      angle: (Math.PI * 2 * i) / 6 + Math.random() * 0.5, // лёгкий разброс углов
      char: SPARK_CHARS[i % SPARK_CHARS.length],
    }));
    setSparks(burst);
    burst.forEach((sp) => {
      Animated.timing(sp.progress, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    });
    // убрать элементы из дерева после завершения полёта
    const t = setTimeout(() => {
      setSparks([]);
      sparkTimersRef.current = sparkTimersRef.current.filter((x) => x !== t);
    }, 750);
    sparkTimersRef.current.push(t);
  }, [reduceMotion]);

  const handleOptionTap = useCallback(
    (opt: Option) => {
      if (navigatingRef.current) return;
      if (solved) return;

      if (opt.isCorrect) {
        playSfx('correct');
        navigatingRef.current = true;
        setSolved(true);
        setWrongStreak(0);

        // Обновляем серию правильных ответов (задача 2)
        const newStreak = streak + 1;
        setStreak(newStreak);

        // Обновляем рекорд серии
        updateBestScore('missingStreak', newStreak, 'max');

        // Видео-реакция: success над эмодзи-картинкой
        showReaction('success');

        // Озвучка серии при достижениях (задача 2)
        if (newStreak === 3) {
          schedule(() => {
            Speech.speak('Три подряд!', { language: 'ru-RU', pitch: 1.3, rate: 1.0 });
          }, 300);
        } else if (newStreak === 5) {
          schedule(() => {
            Speech.speak('Пять подряд!', { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
            addStars(1);
            setConfettiTrigger((c) => c + 1);
          }, 300);
        } else if (newStreak === 10) {
          schedule(() => {
            Speech.speak('Десять! Ты гений!', { language: 'ru-RU', pitch: 1.5, rate: 1.0 });
            addStars(2);
            setConfettiTrigger((c) => c + 1);
          }, 300);
        }

        letterScale.setValue(0);
        Animated.spring(letterScale, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }).start();

        Animated.sequence([
          Animated.spring(emojiPulse, {
            toValue: 1.25,
            friction: 4,
            tension: 140,
            useNativeDriver: true,
          }),
          Animated.spring(emojiPulse, {
            toValue: 1,
            friction: 4,
            tension: 80,
            useNativeDriver: true,
          }),
        ]).start();

        // взрыв искр вокруг эмодзи (внутри — проверка reduceMotion)
        startSparks();

        schedule(() => {
          Speech.stop();
          Speech.speak('Молодец!', {
            language: 'ru-RU',
            pitch: 1.3,
            rate: 1.0,
          });
        }, 100);

        // Рандомизация слова для озвучки (задача 4)
        const spokenWord = pickWord(correctLetter);

        // по буквам: «д, о, м» — старт в 1100 мс, шаг 350 мс между буквами.
        // Строочными: TTS читает звук буквы, а не её название («к», а не «ка»).
        // Speech.speak ставит реплики в очередь, так что даже для длинных слов
        // произношение идёт последовательно без наложений.
        puzzle.word.split('').forEach((ch, ci) => {
          schedule(() => {
            Speech.speak(ch.toLowerCase(), {
              language: 'ru-RU',
              pitch: 1.2,
              rate: 0.9,
            });
          }, 1100 + ci * 350);
        });

        // затем целиком: «дом!» — с той же задержкой, что была раньше для слова
        schedule(() => {
          Speech.speak(spokenWord, {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.8,
          });
        }, 2200);

        (async () => {
          const total = await addStars(1);
          setStars(total);
          const next = await incrementBestScore('missingLetters', 1);
          setTotalSolved(next);
          const newSessionCount = sessionCount + 1;
          setSessionCount(newSessionCount);

          // Финальная модалка после 10 правильных (задача 9)
          if (newSessionCount === 10) {
            schedule(() => {
              setShowSummary(true);
              Speech.speak('Ура! Ты угадал десять слов!', {
                language: 'ru-RU',
                pitch: 1.4,
                rate: 1.0,
              });
              setConfettiTrigger((c) => c + 1);
            }, 2500);
          }
        })();

        schedule(() => {
          goNextPuzzle();
        }, 2400);
      } else {
        playSfx('wrong');
        Speech.stop();
        Speech.speak('Не так', {
          language: 'ru-RU',
          pitch: 1.0,
          rate: 1.0,
        });

        // Видео-реакция: sad над эмодзи-картинкой
        showReaction('sad');

        // Сбрасываем серию при ошибке (задача 2)
        setStreak(0);

        const anim = shakeAnims.current[opt.id];
        if (anim) {
          anim.setValue(0);
          Animated.sequence([
            Animated.timing(anim, { toValue: 1, duration: 60, useNativeDriver: true }),
            Animated.timing(anim, { toValue: -1, duration: 60, useNativeDriver: true }),
            Animated.timing(anim, { toValue: 1, duration: 60, useNativeDriver: true }),
            Animated.timing(anim, { toValue: 0, duration: 60, useNativeDriver: true }),
          ]).start();
        }

        // ─── Подсказка после 2 ошибок подряд (задача 4) ───
        const wrongStreakCount = wrongStreak + 1;
        setWrongStreak(wrongStreakCount);
        if (wrongStreakCount >= 2) {
          // подсветка правильного варианта (пульс внутри — с проверкой reduceMotion)
          pulseCorrectHint();
          // голосовая подсказка — сразу после «Не так», называем букву звуком
          schedule(() => {
            Speech.speak(`Попробуй ещё раз, потерялась буква ${correctLetter.toLowerCase()}`, {
              language: 'ru-RU',
              pitch: 1.1,
              rate: 0.9,
            });
          }, 600);
        }
      }
    },
    [solved, puzzle.word, correctLetter, letterScale, emojiPulse, schedule, startSparks, goNextPuzzle, wrongStreak, pulseCorrectHint, streak, sessionCount, showReaction],
  );

  // Кнопка 💡 — ребёнок сам просит подсказку: подсветить правильную букву
  // и назвать потерявшуюся букву. Озвучка — строчной буквой, чтобы TTS читал
  // звук («к»), а не название («ка»); точность зависит от голоса платформы.
  const handleHint = useCallback(() => {
    if (solved || navigatingRef.current) return;
    playSfx('click');
    Speech.stop();
    pulseCorrectHint();
    schedule(() => {
      Speech.speak(`Потерялась буква ${correctLetter.toLowerCase()}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, 200);
  }, [solved, correctLetter, pulseCorrectHint, schedule]);

  const handleSkip = useCallback(() => {
    if (navigatingRef.current) return;
    playSfx('click');
    Speech.stop();
    goNextPuzzle();
  }, [goNextPuzzle]);

  const renderWord = () => {
    return puzzle.word.split('').map((ch, i) => {
      // Пропуск — в случайной позиции (currentMissing), не в фиксированной из данных
      const isMissing = i === currentMissing;
      if (isMissing) {
        if (solved) {
          return (
            <Animated.Text
              key={i}
              style={[
                styles.wordChar,
                {
                  fontSize: wordCharSize,
                  lineHeight: wordCharSize + 8,
                  marginHorizontal: letterGap / 2,
                },
                styles.wordCharSolved,
                { transform: [{ scale: letterScale }] },
              ]}
            >
              {ch}
            </Animated.Text>
          );
        }
        return (
          <Text
            key={i}
            style={[
              styles.wordChar,
              {
                fontSize: wordCharSize,
                lineHeight: wordCharSize + 8,
                marginHorizontal: letterGap / 2,
              },
              styles.wordCharMissing,
            ]}
          >
            _
          </Text>
        );
      }
      return (
        <Text
          key={i}
          style={[
            styles.wordChar,
            {
              fontSize: wordCharSize,
              lineHeight: wordCharSize + 8,
              marginHorizontal: letterGap / 2,
            },
          ]}
        >
          {ch}
        </Text>
      );
    });
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: только эмодзи + крупное число — дети 2–7 лет не читают подписи */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize }]}>✅ {sessionCount}</Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              🏅 {totalSolved}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              ⭐ {stars}
            </Text>
          </View>

          {/* Серия правильных ответов (задача 2) */}
          {streak > 0 && (
            <View
              style={[
                styles.scoreBox,
                {
                  minWidth: scoreBoxMinW,
                  paddingHorizontal: r.s(8),
                  paddingVertical: r.s(3),
                  borderRadius: r.s(12),
                  marginHorizontal: r.s(2),
                },
              ]}
            >
              <Text
                style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.accentOrange }]}
              >
                🔥 {streak}
              </Text>
            </View>
          )}
        </View>

        {/* Прогресс-бар до следующей награды (задача 3) */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Reanimated.View
              style={[
                styles.progressFill,
                progressWidthStyle,
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {(streak % 5)}/5 до ⭐
          </Text>
        </View>

        {/* Подсказка */}
        <Text
          style={[
            styles.hint,
            {
              fontSize: hintTextSize,
              height: hintH,
              lineHeight: hintH,
            },
          ]}
        >
          Какая буква потерялась?
        </Text>

        {/* Эмодзи + взрыв искр при верном ответе (задача 6) */}
        <View style={styles.emojiArea} {...swipePanResponder.panHandlers}>
          <Reanimated.View style={[styles.emojiWrapper, swipeAnimatedStyle]}>
            <Animated.Text style={[{ fontSize: emojiSize }, { transform: [{ scale: emojiPulse }] }]}>
              {puzzle.emoji}
            </Animated.Text>
          </Reanimated.View>

          {/* Видео-реакция над эмодзи-картинкой (успех / ошибка) */}
          {reactionVideo && reactionPlayer && (
            <Reanimated.View
              style={[
                styles.reactionWrap,
                {
                  width: reactionSize,
                  height: reactionSize,
                  borderRadius: reactionSize / 2,
                  top: r.s(8),
                  right: r.s(8),
                },
                reactionStyle,
              ]}
              pointerEvents="none"
            >
              <VideoView
                player={reactionPlayer}
                style={{ width: reactionSize, height: reactionSize, borderRadius: reactionSize / 2 }}
                contentFit="cover"
                nativeControls={false}
              />
            </Reanimated.View>
          )}
          {/* тот же приём, что в study/LetterCell: absolute-дочерние элементы
              центрируются flex-родителем, летят только transform-ами */}
          {sparks.map((sp, si) => {
            const travel = r.s(r.isSmall ? 60 : 90);
            const dx = Math.cos(sp.angle) * travel;
            const dy = Math.sin(sp.angle) * travel;
            return (
              <Animated.Text
                key={si}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  fontSize: r.s(r.isSmall ? 20 : 26),
                  opacity: sp.progress.interpolate({
                    inputRange: [0, 0.6, 1],
                    outputRange: [1, 0.9, 0],
                  }),
                  transform: [
                    {
                      translateX: sp.progress.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }),
                    },
                    {
                      translateY: sp.progress.interpolate({ inputRange: [0, 1], outputRange: [0, dy] }),
                    },
                    {
                      scale: sp.progress.interpolate({
                        inputRange: [0, 0.4, 1],
                        outputRange: [0.4, 1.2, 0.6],
                      }),
                    },
                  ],
                }}
              >
                {sp.char}
              </Animated.Text>
            );
          })}

          {/* Две крупные круглые кнопки у правого края по центру экрана:
              💡 подсказка и ⏭ пропустить. Внутри emojiArea, а не на весь экран —
              чтобы на низких телефонах не перекрывать ряд вариантов снизу.
              pointerEvents box-none: пустая зона колонки не перехватывает тапы */}
          <View style={[styles.sideActions, { right: r.s(10) }]} pointerEvents="box-none">
            <Animated.View style={{ transform: [{ scale: hintPulseAnim }] }}>
              <TouchableOpacity
                style={[styles.iconButton, { width: iconBtnSize, height: iconBtnSize, borderRadius: SIZES.radiusRound, marginVertical: r.s(6) }]}
                onPress={handleHint}
                disabled={solved}
                accessibilityRole="button"
                accessibilityLabel="Подсказка"
              >
                <Text style={{ fontSize: iconEmojiSize }}>💡</Text>
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity
              style={[styles.iconButton, { width: iconBtnSize, height: iconBtnSize, borderRadius: SIZES.radiusRound, marginVertical: r.s(6) }]}
              onPress={handleSkip}
              accessibilityRole="button"
              accessibilityLabel="Пропустить слово"
            >
              <Text style={{ fontSize: iconEmojiSize }}>⏭️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Слово с пропуском */}
        <View
          style={[
            styles.wordRow,
            {
              marginBottom: r.s(12),
              minHeight: wordCharSize + r.s(10),
            },
          ]}
        >
          {renderWord()}
        </View>

        {/* Варианты букв */}
        <View
          style={[
            styles.optionsRow,
            {
              paddingBottom: r.s(16),
              minHeight: optionSize + r.s(10),
            },
          ]}
        >
          {options.map((opt) => {
            const shake = shakeAnims.current[opt.id];
            const translateX = shake
              ? shake.interpolate({
                  inputRange: [-1, 1],
                  outputRange: [-8, 8],
                })
              : 0;
            const isCorrect = opt.isCorrect && solved;
            // задача 2: цвет кнопки — из палитры буквы, как в «Алфавите»
            const optColor = LETTER_COLORS[opt.letter] || APP_THEME.accentBlue;

            // Анимация нажатия через ref (задача 8)
            // Используем Animated.Value в ref, т.к. хуки нельзя вызывать внутри map()
            if (!pressScales.current[opt.id]) {
              pressScales.current[opt.id] = new Animated.Value(1);
            }
            const pressScale = pressScales.current[opt.id];
            const handlePressIn = () => {
              if (reduceMotion) return;
              Animated.spring(pressScale, {
                toValue: 0.94,
                friction: 5,
                tension: 160,
                useNativeDriver: true,
              }).start();
            };
            const handlePressOut = () => {
              if (reduceMotion) return;
              Animated.spring(pressScale, {
                toValue: 1,
                friction: 5,
                tension: 160,
                useNativeDriver: true,
              }).start();
            };

            return (
              <Animated.View
                key={opt.id}
                style={[
                  // задача 7: на маленьком телефоне 2 кнопки в ряд (сетка 2×2),
                  // на планшете/вебе flexBasis undefined — остаётся один ряд
                  r.isSmall && { flexGrow: 1, alignItems: 'center', marginVertical: optionsGap / 2 },
                  { flexBasis: optionFlexBasis },
                  { transform: [{ translateX }, ...(opt.isCorrect ? [{ scale: hintScale }] : [])] },
                ]}
              >
                <Animated.View style={{ transform: [{ scale: pressScale }] }}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleOptionTap(opt)}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    disabled={solved}
                    accessibilityRole="button"
                    accessibilityLabel={`Буква ${opt.letter}`}
                    style={[
                      styles.optionButton,
                      {
                        width: optionSize,
                        height: optionSize,
                        marginHorizontal: optionsGap / 2,
                        borderRadius: optionRadius,
                        backgroundColor: optColor,
                      },
                      isCorrect && styles.optionButtonCorrect,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { fontSize: optionFont },
                        isCorrect && styles.optionTextCorrect,
                      ]}
                    >
                      {opt.letter}
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              </Animated.View>
            );
          })}
        </View>

        {/* Рекламный баннер Яндекс Игр — только на вебе */}
        {r.isWeb && <AdBanner height={bannerHeight} />}

        {/* Конфетти для серии и финальной модалки (задача 2, 9) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />

        {/* Финальная модалка после 10 правильных (задача 9) */}
        <Modal
          visible={showSummary}
          transparent
          animationType="none"
          onRequestClose={() => setShowSummary(false)}
        >
          <View style={styles.modalOverlay}>
            <Reanimated.View style={[styles.modalContent, modalContentStyle]}>
              <Text style={styles.modalTitle}>Сессия завершена! 🎉</Text>
              <Text style={styles.modalMessage}>Ты угадал 10 слов!</Text>
              <Text style={styles.modalStars}>⭐⭐⭐</Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary]}
                  onPress={() => {
                    setShowSummary(false);
                    setSessionCount(0);
                    setStreak(0);
                  }}
                >
                  <Text style={styles.modalButtonText}>Продолжить</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => {
                    setShowSummary(false);
                    router.back();
                  }}
                >
                  <Text style={styles.modalButtonTextSecondary}>В меню</Text>
                </TouchableOpacity>
              </View>
            </Reanimated.View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  sideActions: {
    position: 'absolute',
    flexDirection: 'column',
    justifyContent: 'center', // вертикальный центр правого края — «по центру справа»
    top: 0,
    bottom: 0,
    zIndex: 5,
  },

  iconButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  hint: {
    textAlign: 'center',
    color: APP_THEME.textSecondary,
  },

  emojiArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emojiWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  reactionWrap: {
    position: 'absolute',
    zIndex: 100,
    overflow: 'hidden',
    ...SIZES.shadowLg,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },

  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },

  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: APP_THEME.borderWarm,
    borderRadius: 3,
    overflow: 'hidden',
    marginRight: 8,
  },

  progressFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 3,
  },

  progressText: {
    fontSize: 12,
    color: APP_THEME.textSecondary,
    fontWeight: '600',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContent: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 24,
    alignItems: 'center',
    ...SIZES.shadowLg,
    maxWidth: 400,
    width: '100%',
  },

  modalTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },

  modalMessage: {
    fontSize: 18,
    color: APP_THEME.textSecondary,
    marginBottom: 16,
    textAlign: 'center',
  },

  modalStars: {
    fontSize: 48,
    marginBottom: 24,
  },

  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },

  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalButtonPrimary: {
    backgroundColor: APP_THEME.accentBlue,
    ...SIZES.shadowSm,
  },

  modalButtonSecondary: {
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },

  modalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },

  modalButtonTextSecondary: {
    fontSize: 16,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  wordRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wordChar: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  wordCharMissing: {
    color: APP_THEME.borderWarm,
  },
  wordCharSolved: {
    color: APP_THEME.accentGreen,
    textShadowColor: APP_THEME.glowGreen,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },

  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap', // на r.isSmall даёт сетку 2×2, иначе — один ряд из 4
    justifyContent: 'center',
    alignContent: 'center',
    alignItems: 'center',
  },
  optionButton: {
    backgroundColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  optionButtonCorrect: {
    backgroundColor: APP_THEME.accentGreen,
    transform: [{ scale: 1.1 }],
  },
  optionText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  optionTextCorrect: {
    textShadowColor: APP_THEME.surface,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
});
