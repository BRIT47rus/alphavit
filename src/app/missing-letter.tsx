import { Speech } from '../utils/speech';
import { useVideoPlayer, VideoView } from 'expo-video';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import AdBanner from '../components/AdBanner';
import Confetti from '../components/study/Confetti';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { LETTER_COLORS, hexToRgba } from '../utils/studyColors';
import { ALPHABET } from '../data/alphabet';
import { playSfx, refreshSoundSettings, playWordSound, stopWordSound, stopLetterSound, playActionSound, stopActionSound } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';

import {
  View,
  Text,
  Image,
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
import { getWordDuration } from '../utils/letterAudio';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';

// ─── Слова: пропущена одна буква ────────────────────────
// emoji — картинка require(...) из assets/images/words (те же, что в «Алфавите»),
// либо строка-эмодзи как fallback, пока подходящей картинки нет.
type Puzzle = {
  emoji: string | number;
  word: string;
  missingIndex: number;
  distractors: string[];
};

// Картинки те же, что в «Алфавите» (data/alphabet.ts → LETTER_VARIANTS).
// Если подходящей картинки в assets/images/words нет — остаётся строка-эмодзи
// как fallback (рендер выбран по typeof). Помечены TODO.
const PUZZLES: Puzzle[] = [
  // ─── Животные ────────────────────────────────────────
  { emoji: require('../../assets/images/words/k2.jpg'), word: 'КОТ', missingIndex: 0, distractors: ['Р', 'М', 'Т'] }, // Кот
  { emoji: '🦊', word: 'ЛИСА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Лиса»
  { emoji: require('../../assets/images/words/v2.jpg'), word: 'ВОЛК', missingIndex: 0, distractors: ['М', 'Н', 'Р'] }, // Волк
  { emoji: require('../../assets/images/words/z2.jpg'), word: 'ЗАЯЦ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Заяц
  { emoji: require('../../assets/images/words/m2.jpg'), word: 'МЕДВЕДЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Медведь
  { emoji: require('../../assets/images/words/t1.jpg'), word: 'ТИГР', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Тигр
  { emoji: require('../../assets/images/words/c1.jpg'), word: 'СЛОН', missingIndex: 0, distractors: ['М', 'Н', 'Р'] }, // Слон
  { emoji: require('../../assets/images/words/je1.jpeg'), word: 'ЖИРАФ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Жираф
  { emoji: require('../../assets/images/words/z1.jpg'), word: 'ЗЕБРА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Зебра
  { emoji: '🐼', word: 'ПАНДА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Панда»
  { emoji: '🐒', word: 'ОБЕЗЬЯНА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Обезьяна»

  // ─── Еда ─────────────────────────────────────────────
  { emoji: '🧀', word: 'СЫР', missingIndex: 0, distractors: ['М', 'Н', 'Р'] }, // TODO: нет картинки «Сыр»
  { emoji: require('../../assets/images/words/h1.jpg'), word: 'ХЛЕБ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Хлеб
  { emoji: require('../../assets/images/words/t2.jpg'), word: 'ТОРТ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Торт
  { emoji: '🍕', word: 'ПИЦЦА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Пицца»
  { emoji: require('../../assets/images/words/ya1.jpg'), word: 'ЯБЛОКО', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Яблоко
  { emoji: require('../../assets/images/words/b1.jpg'), word: 'БАНАН', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Банан
  { emoji: '🥕', word: 'МОРКОВЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Морковь»
  { emoji: require('../../assets/images/words/a1.jpg'), word: 'АРБУЗ', missingIndex: 0, distractors: ['О', 'У', 'И'] }, // Арбуз

  // ─── Природа ─────────────────────────────────────────
  { emoji: '🌲', word: 'ЛЕС', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Лес» (d3.jpeg — «Дерево», не подходит)
  { emoji: '⛰️', word: 'ГОРА', missingIndex: 0, distractors: ['О', 'У', 'И'] }, // TODO: нет картинки «Гора»
  { emoji: '🏞️', word: 'РЕКА', missingIndex: 0, distractors: ['Н', 'М', 'Т'] }, // TODO: нет картинки «Река»
  { emoji: '☀️', word: 'СОЛНЦЕ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Солнце»
  { emoji: '🌙', word: 'ЛУНА', missingIndex: 0, distractors: ['М', 'Н', 'Р'] }, // TODO: нет картинки «Луна»
  { emoji: '⭐', word: 'ЗВЕЗДА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Звезда»
  { emoji: require('../../assets/images/words/o1.jpg'), word: 'ОБЛАКО', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Облако
  { emoji: '❄️', word: 'СНЕГ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Снег»

  // ─── Техника ─────────────────────────────────────────
  { emoji: '🚗', word: 'МАШИНА', missingIndex: 0, distractors: ['О', 'У', 'Е'] }, // TODO: нет картинки «Машина»
  { emoji: '🚂', word: 'ПОЕЗД', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Поезд»
  { emoji: require('../../assets/images/words/c4.jpg'), word: 'САМОЛЁТ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Самолёт
  { emoji: require('../../assets/images/words/r3.jpg'), word: 'РАКЕТА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // Ракета
  { emoji: '🤖', word: 'РОБОТ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Робот»
  { emoji: '📱', word: 'ТЕЛЕФОН', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Телефон»

  // ─── Дом ─────────────────────────────────────────────
  { emoji: require('../../assets/images/words/d1.jpeg'), word: 'ДОМ', missingIndex: 0, distractors: ['О', 'М', 'К'] }, // Дом
  { emoji: '🪑', word: 'СТУЛ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Стул»
  { emoji: '🛏️', word: 'КРОВАТЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Кровать»
  { emoji: '🪟', word: 'ОКНО', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Окно»
  { emoji: '🚪', word: 'ДВЕРЬ', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Дверь»

  // ─── Разное ──────────────────────────────────────────
  { emoji: require('../../assets/images/words/ye2.jpg'), word: 'ЕЛЬ', missingIndex: 0, distractors: ['Э', 'И', 'Ю'] }, // Ёлка — та же хвойная ёлочка
  { emoji: require('../../assets/images/words/r1.jpg'), word: 'РЫБА', missingIndex: 0, distractors: ['Л', 'М', 'С'] }, // Рыба
  { emoji: require('../../assets/images/words/k1.jpg'), word: 'КОРОВА', missingIndex: 0, distractors: ['Л', 'М', 'Н'] }, // Корова
  { emoji: '🥛', word: 'МОЛОКО', missingIndex: 0, distractors: ['А', 'У', 'Ы'] }, // TODO: нет картинки «Молоко»
  { emoji: '🐔', word: 'КУРИЦА', missingIndex: 0, distractors: ['Л', 'М', 'Н'] }, // TODO: p2.jpg — «Петух», не подходит для «Курица»
  { emoji: require('../../assets/images/words/c3.jpg'), word: 'СОБАКА', missingIndex: 0, distractors: ['Р', 'М', 'Т'] }, // Собака
  { emoji: '🖼️', word: 'КАРТИНА', missingIndex: 0, distractors: ['Л', 'М', 'Н'] }, // TODO: нет картинки «Картина»
  { emoji: '🌊', word: 'МОРЕ', missingIndex: 0, distractors: ['А', 'У', 'Ы'] }, // TODO: нет картинки «Море»
  { emoji: '🐐', word: 'КОЗА', missingIndex: 0, distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Коза»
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

// Видео-реакции: кружок слева от собираемого слова при ответе (успех / ошибка)
const SUCCESS_VIDEO = require('../../assets/images/events/success.mp4');
const SAD_VIDEO = require('../../assets/images/events/sad.mp4');
const REACTION_SHOW_MS = 1500;

export default function MissingLetterScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // Случайный порядок пузлов на каждую сессию: первая карточка не всегда КОТ.
  // shuffle живёт здесь же (используется ещё и для вариантов ответа).
  const [shuffledPuzzles] = useState(() => shuffle(PUZZLES));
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

  // Видео-реакция слева от слова (успех / ошибка)
  const [reactionVideo, setReactionVideo] = useState<{
    type: 'success' | 'sad';
  } | null>(null);
  const reactionOpacity = useSharedValue(0);
  const reactionScale = useSharedValue(0.8);
  const pendingReactionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Индекс пропущенной буквы выбирается случайно при каждом показе пузла —
  // иначе ребёнок запоминает, что пропуск всегда в одном месте.
  const [currentMissing, setCurrentMissing] = useState(() =>
    Math.floor(Math.random() * shuffledPuzzles[0].word.length),
  );

  const puzzle = shuffledPuzzles[puzzleIndex];
  // correctLetter зависит от случайного currentMissing (пропуск каждый раз в новом месте).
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
  // Слово ответа сыграло записью: остальные буквы в очереди TTS уже не нужны
  const wordFilePlayedRef = useRef(false);
  // Слово-награда последнего верного ответа (для паузы перед «Какая буква
  // потерялась?» в новом пузле — R6-01). Стирается эффектом при смене пузла
  // и в handleSkip.
  const rewardWordRef = useRef('');
  // Голосовые последовательности (фраза пузла / подсказка «Потерялась буква» +
  // буква): cleanup экрана их отменяет, чтобы фраза не дочитывалась в меню.
  const startVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const hintVoiceRef = useRef<VoiceSequenceHandle | null>(null);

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
  // Компактный размер: видео стоит в одной строке со словом, крупное — вытеснит буквы
  const reactionSize = r.s(r.isSmall ? 48 : 56);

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
        // Последовательности живут на своих таймерах — их мало заглушить.
        startVoiceRef.current?.cancel();
        startVoiceRef.current = null;
        hintVoiceRef.current?.cancel();
        hintVoiceRef.current = null;
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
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

  // Размер картинки (emojiSize) и рамка — считаются ниже, после wordCharSize
  // и optionSize: для них нужны высоты всех рядов раскладки, чтобы карточка
  // не наезжала на слово снизу и кнопки-варианты.

  const wordLength = puzzle.word.length;
  // Ширина слова: слово в ряд с видео-котом слева и симметричным пустым
  // слотом справа (чтобы слово стояло по центру и не прыгало при ответе).
  // Оба слота вычитаем из доступной ширины — буквы не залезут под видео.
  const reactionSlotW = reactionSize + r.s(12);
  const availW = r.width - paddingH * 2 - r.s(20) - reactionSlotW * 2;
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

  // ─── Карточка с картинкой: размер + рамка ────────────
  // Картинку увеличили примерно в 1.5–2 раза (было 60/100/130):
  // ребёнок 2–7 лет сначала узнаёт картинку — потом буквы.
  const emojiBase = r.s(r.isSmall ? 110 : r.isTablet ? 200 : 160);
  // Рамка-карточка: обводка цветом буквы + «воздух» по бокам
  const frameBorder = r.s(4);
  const framePad = r.s(20);
  const frameChrome = framePad * 2 + frameBorder * 2; // наценка рамки по высоте
  // Цвет обводки — цвет потерянной буквы (как кнопки вариантов и «Алфавит»)
  const frameColor = LETTER_COLORS[correctLetter] ?? APP_THEME.accentBlue;

  // Свободная высота emojiArea (flex:1): экран минус ряды раскладки.
  // Считаем по тем же числам, из которых строится экран; 22 — прогресс-бар
  // (8+8 отступы + 6 бар); на isSmall варианты переносятся сеткой 2×2 — ряд выше.
  const optionsRowH = r.isSmall
    ? optionSize * 2 + optionsGap * 2 + r.s(16)
    : optionSize + r.s(10) + r.s(16);
  const emojiAreaH =
    r.height -
    (topBarH + 22 + hintH + (wordCharSize + r.s(10) + r.s(12)) + optionsRowH + bannerHeight) -
    r.s(8); // 8 — страховочный зазор

  // След старой картинки без рамки: на плотных экранах (телефон в landscape —
  // см. orientation.ts, там жёсткий лок) места мало, и эмодзи уже наезжал на ряды.
  // Белая карточка не должна занимать БОЛЬШЕ места, чем занимал эмодзи, — не усугубляем.
  const oldFootprint = r.s(r.isSmall ? 60 : r.isTablet ? 130 : 100);
  // Итог: картинка крупная, но не больше свободного места и 28% высоты экрана
  const emojiSize = Math.max(
    r.s(40),
    Math.min(
      emojiBase,
      r.height * 0.28,
      Math.max(oldFootprint, Math.min(emojiAreaH, r.height * 0.34)) - frameChrome,
    ),
  );
  const frameSize = emojiSize + frameChrome;

  // L-уголки по углам рамки (как на карточках «Алфавита»): позиция + бортики
  const cornerInset = r.s(10);
  const cornerLen = r.s(18);
  const cornerW = r.s(3);
  const frameCorners = [
    { top: cornerInset, left: cornerInset, borderTopWidth: cornerW, borderLeftWidth: cornerW },
    { top: cornerInset, right: cornerInset, borderTopWidth: cornerW, borderRightWidth: cornerW },
    { bottom: cornerInset, left: cornerInset, borderBottomWidth: cornerW, borderLeftWidth: cornerW },
    { bottom: cornerInset, right: cornerInset, borderBottomWidth: cornerW, borderRightWidth: cornerW },
  ];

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
    wordFilePlayedRef.current = false;
    // убрать искры прошлого пузла
    sparkTimersRef.current.forEach(clearTimeout);
    sparkTimersRef.current = [];
    setSparks([]);
    // сброс видео-реакции при смене пузла
    clearReactionTimers();
    setReactionVideo(null);

    // Фраза нового пузла: если слово-награда прозвучало записью (карта
    // WORD_DURATIONS_MS — R6-01), ждём её конца + 200 мс, иначе прежние «+300»
    // обрывали mp3 на ~500 мс (старт слова 2200 → переход 2400 → остановка 2700).
    // Для TTS-слов (нет в WORD_DURATIONS_MS) — прежние 300 мс: TTS-очередь
    // фразу не рвёт. Переход к следующему пузлу (картинка) не двигаем —
    // меняется только пауза до голосовой фразы, аудио-слово успевает договорить.
    const rewardMs = rewardWordRef.current ? getWordDuration(rewardWordRef.current) ?? 0 : 0;
    rewardWordRef.current = '';
    schedule(() => {
      // Запись слова к этому моменту доиграла (она длиннее паузы) — канал
      // слов глушим только после паузы: раньше глушили раньше времени.
      if (rewardMs === 0) stopWordSound();
      // Фраза нового пузла — записью из actions/ (playVoiceSequence глушит
      // каналы и TTS сам). TTS-текст передан как fallback: если файла нет
      // или движок недоступен, звучит прежняя реплика.
      startVoiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'kakayabukvapoteralas', fallback: 'Какая буква потерялась?' },
      ]);
    }, rewardMs > 0 ? Math.max(300, rewardMs + 200) : 300);
    // currentMissing в зависимостях: смена пузла задаёт новую случайную позицию,
    // а с ней пересобираются варианты (correctLetter считается от currentMissing).
  }, [puzzleIndex, currentMissing, correctLetter, puzzle.distractors, letterScale, schedule, clearReactionTimers]);

  // Переход к следующему пузлу: вместе со сменой пузла выбираем случайную
  // позицию пропуска, чтобы ребёнок не привыкал к «_» на одном и том же месте.
  // Оба стейта обновляются синхронно — кадр «старая позиция на новом слове» не появится.
  const goNextPuzzle = useCallback(() => {
    const next = (puzzleIndex + 1) % shuffledPuzzles.length;
    setCurrentMissing(Math.floor(Math.random() * shuffledPuzzles[next].word.length));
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

      // Ответ гасит недозвучавшую подсказку: её второй шаг (буква) не должен
      // звучать поверх похвалы и слова-награды.
      hintVoiceRef.current?.cancel();
      hintVoiceRef.current = null;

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

        // Видео-реакция: success слева от слова
        showReaction('success');

        // Озвучка серии при достижениях (задача 2)
        if (newStreak === 3) {
          schedule(() => {
            void playActionSound('tripodryad').then((played) => {
              if (!played) {
                Speech.speak('Три подряд!', { language: 'ru-RU', pitch: 1.3, rate: 1.0 });
              }
            });
          }, 300);
        } else if (newStreak === 5) {
          schedule(() => {
            void playActionSound('pyatpodryad').then((played) => {
              if (!played) {
                Speech.speak('Пять подряд!', { language: 'ru-RU', pitch: 1.4, rate: 1.0 });
              }
            });
            addStars(1);
            setConfettiTrigger((c) => c + 1);
          }, 300);
        } else if (newStreak === 10) {
          schedule(() => {
            void playActionSound('desyattigenii').then((played) => {
              if (!played) {
                Speech.speak('Десять! Ты гений!', { language: 'ru-RU', pitch: 1.5, rate: 1.0 });
              }
            });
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
          void playActionSound('molodec').then((played) => {
            if (!played) {
              Speech.speak('Молодец!', {
                language: 'ru-RU',
                pitch: 1.3,
                rate: 1.0,
              });
            }
          });
        }, 100);

        // Рандомизация слова для озвучки (задача 4)
        const spokenWord = pickWord(correctLetter);
        // Слово-награду запоминаем для паузы перед «Какая буква потерялась?»
        // в следующем пузле (R6-01) — сам этот эффект её стирает
        rewardWordRef.current = spokenWord;

        // по буквам: «д, о, м» — старт в 1100 мс, шаг 350 мс между буквами.
        // Строочными: TTS читает звук буквы, а не её название («к», а не «ка»).
        // Speech.speak ставит реплики в очередь, так что даже для длинных слов
        // произношение идёт последовательно без наложений.
        puzzle.word.split('').forEach((ch, ci) => {
          schedule(() => {
            // Слово уже сыграло записью — буквы после него не договариваем
            if (wordFilePlayedRef.current) return;
            Speech.speak(ch.toLowerCase(), {
              language: 'ru-RU',
              pitch: 1.2,
              rate: 0.9,
            });
          }, 1100 + ci * 350);
        });

        // затем целиком: «дом!» — с той же задержкой, что была раньше для слова.
        // Теперь — записью из words/, если она есть; иначе TTS (как раньше,
        // в общей очереди после побуквенного проговаривания). Файл в очередь
        // TTS не встаёт, поэтому остаток букв гасим — иначе слово звучало бы
        // поверх них (длины слов в мс в проекте нет).
        schedule(() => {
          void playWordSound(spokenWord).then((played) => {
            if (!played) {
              Speech.speak(spokenWord, {
                language: 'ru-RU',
                pitch: 1.1,
                rate: 0.8,
              });
              return;
            }
            wordFilePlayedRef.current = true;
            Speech.stop();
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
              void playActionSound('uratiugadaldesyatslov').then((played) => {
                if (!played) {
                  Speech.speak('Ура! Ты угадал десять слов!', {
                    language: 'ru-RU',
                    pitch: 1.4,
                    rate: 1.0,
                  });
                }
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
        void playActionSound('netak').then((played) => {
          if (!played) {
            Speech.speak('Не так', {
              language: 'ru-RU',
              pitch: 1.0,
              rate: 1.0,
            });
          }
        });

        // Видео-реакция: sad слева от слова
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
          // голосовая подсказка — сразу после «Не так»: записанная фраза +
          // имя потерявшейся буквы (склейка). TTS — только если файла нет.
          schedule(() => {
            hintVoiceRef.current = playVoiceSequence([
              {
                kind: 'action',
                key: 'poprobuiesherazpoteryalasbikva',
                fallback: 'Попробуй ещё раз, потерялась буква',
              },
              { kind: 'letter', letter: correctLetter },
            ]);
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
    pulseCorrectHint();
    schedule(() => {
      // Склейка: «Потерялась буква» (actions/) + имя буквы (bukvi/).
      // Раньше это была одна TTS-фраза со строчной буквой — запись буквы
      // в ней не участвовала.
      hintVoiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'poteryalasbukva', fallback: 'Потерялась буква' },
        { kind: 'letter', letter: correctLetter },
      ]);
    }, 200);
  }, [solved, correctLetter, pulseCorrectHint, schedule]);

  const handleSkip = useCallback(() => {
    if (navigatingRef.current) return;
    playSfx('click');
    // Пропуск отменяет и фразу пузла, и подсказку: на новом пузле они не нужны.
    startVoiceRef.current?.cancel();
    startVoiceRef.current = null;
    hintVoiceRef.current?.cancel();
    hintVoiceRef.current = null;
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    // Пропуск без решения: нет слова-награды → фраза нового пузла по старым 300 мс
    rewardWordRef.current = '';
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

          <MusicButton />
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

        {/* Карточка с картинкой слова + взрыв искр при верном ответе (задача 6) */}
        <View style={styles.emojiArea} {...swipePanResponder.panHandlers}>
          <Reanimated.View style={[styles.emojiWrapper, swipeAnimatedStyle]}>
            {/* Карточка-рамка: обводка цветом потерянной буквы, мягкая тень,
                светлый фон. Пульс emojiPulse перенесён на карточку — при верном
                ответе «дышит» вся карточка, картинка не вылезает за рамку. */}
            <Animated.View
              style={[
                styles.puzzleFrame,
                {
                  width: frameSize,
                  height: frameSize,
                  borderRadius: r.s(r.isSmall ? 24 : 32),
                  borderWidth: frameBorder,
                  borderColor: frameColor,
                  transform: [{ scale: emojiPulse }],
                },
              ]}
            >
              {/* мягкое свечение за картинкой — в тон буквы (приём DisplayCard) */}
              <View
                style={[
                  styles.frameGlow,
                  {
                    width: emojiSize + r.s(12),
                    height: emojiSize + r.s(12),
                    borderRadius: r.s(20),
                    backgroundColor: hexToRgba(frameColor, 0.12),
                  },
                ]}
              />
              {typeof puzzle.emoji === 'string' ? (
                // Fallback: подходящей картинки нет — показываем эмодзи
                <Text style={{ fontSize: emojiSize }}>{puzzle.emoji}</Text>
              ) : (
                // Картинка из assets/images/words (те же, что в «Алфавите»);
                // пульсация — на самой карточке-рамке (см. выше)
                <Image
                  source={puzzle.emoji}
                  style={{ width: emojiSize, height: emojiSize }}
                  resizeMode="contain"
                  accessibilityLabel={puzzle.word}
                />
              )}
              {/* декоративные L-уголки по углам рамки */}
              {frameCorners.map((pos, i) => (
                <View
                  key={i}
                  pointerEvents="none"
                  style={[
                    styles.frameCorner,
                    { width: cornerLen, height: cornerLen, borderColor: frameColor },
                    pos,
                  ]}
                />
              ))}
            </Animated.View>
          </Reanimated.View>

          {/* тот же приём, что в study/LetterCell: absolute-дочерние элементы
              центрируются flex-родителем, летят только transform-ами */}
          {sparks.map((sp, si) => {
            // дальность полёта — не меньше 0.7 рамки: искры вылетают за края
            // карточки, а не «тлеют» под ней (карточка стала крупнее)
            const travel = Math.max(r.s(r.isSmall ? 60 : 90), frameSize * 0.7);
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

        {/* Слово с пропуском; слева — видео-реакция кота (успех / ошибка).
            Слот занят всегда: при показе видео ничего не сдвигается,
            длинное слово не наползает на кота (учтено в availW) */}
        <View style={styles.wordLine}>
          <View style={[styles.reactionSlot, { width: reactionSlotW, height: reactionSize }]}>
            {reactionVideo && reactionPlayer && (
              <Reanimated.View
                style={[
                  styles.reactionWrap,
                  {
                    width: reactionSize,
                    height: reactionSize,
                    borderRadius: reactionSize / 2,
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
          </View>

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

          {/* симметричный пустый слот справа — слово остаётся по центру */}
          <View style={{ width: reactionSlotW }} />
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

  // ─── Карточка-рамка вокруг картинки («Буква потерялась») ───
  // Карточка: светлый фон, мягкая тень, скругление; обводка цветом буквы,
  // ширина/высота/радиус — инлайном, от раскладки экрана (см. frameSize)
  puzzleFrame: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowLg,
    overflow: 'hidden', // скругляет jpg-картинку по радиусу карточки
  },
  // Мягкое свечение за картинкой — тон буквы (цвет — инлайном)
  frameGlow: {
    position: 'absolute', // центрируется flex-родителем (приём как у искр)
  },
  // L-уголок рамки: позиция и бортики — инлайном (frameCorners)
  frameCorner: {
    position: 'absolute',
  },

  // Ряд: [слот видео] [слово по центру] [пустой слот] — видео на уровне слова
  wordLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Постоянный слот под видео-кота: ширина зарезервирована, пока видео нет — пусто
  reactionSlot: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  reactionWrap: {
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
    color: APP_THEME.textDark,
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
    ...textShadowStyle(0, 0, 16, APP_THEME.glowGreen),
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
    color: APP_THEME.textDark,
  },
  optionTextCorrect: {
    ...textShadowStyle(0, 0, 10, APP_THEME.surface),
  },
});
