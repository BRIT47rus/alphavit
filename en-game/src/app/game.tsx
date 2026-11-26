import { Speech } from '../utils/speech';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у видео-реакций
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { isYandexPlatform } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import AnimatedOptionButton from '../components/game/AnimatedOptionButton';
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';
import AmbientEmoji from '../components/game/AmbientEmoji';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import { pickEmojisForLetter } from '../utils/gameCelebration';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  AccessibilityInfo,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { LETTER_COLORS } from '../utils/studyColors';
import { LETTER_WORDS } from '../data/bubbles';
import type { WordEntry } from '../data/bubbles';
import {
  playSfx,
  refreshSoundSettings,
  playLetterSound,
  playWordSound,
  playActionSound,
  playRuWordSound,
  stopLetterSound,
  stopWordSound,
  stopActionSound,
} from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { LETTER_DURATIONS_MS, getWordDuration } from '../utils/letterAudio';
import { getRuTranslationDuration } from '../utils/ruWordAudio';
import { getActionAudioDuration } from '../utils/actionAudio';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import {
  addStars,
  getSettings,
  isLetterInRange,
  LetterRange,
  updateBestScore,
} from '../utils/storage';
import { FULL_ALPHABET } from '../data/gameLetters';
import { shuffle } from '../utils/randomize';

type Round = { target: string; options: string[] };
type Point = { x: number; y: number };

/**
 * Минимальная пауза перед появлением кнопок «Далее»/«Повтор» (задача
 * владельца 2026-11-24): праздник виден, даже если озвучки нет. Раньше
 * здесь был кламп авто-перехода (MIN/MAX) - автопереход убран, к новому
 * раунду ведёт зелёная «Далее» (свайп-замена отсутствует: кнопки явно).
 * «Уменьшить движение» ждёт столько же: озвучка - контент, а не анимация
 * (burst/ambient не рендерятся).
 */
const ROUND_MIN_PAUSE_MS = 1200;
/** Буфер на «хвост» звука и fade после конца озвучки. */
const VOICE_TAIL_BUFFER_MS = 200;

/** Пауза между концом записи имени буквы и словом на неё. */
const WORD_AFTER_LETTER_GAP_MS = 150;
/**
 * Fallback-длительность слова (TTS - слова нет в `WORD_DURATIONS_MS`): пока
 * слово звучит, задание следующего раунда не начинает говорить - иначе
 * Speech.stop() обрезало бы его на середине. Для записанных слов длительность
 * берётся из карты (ffprobe) + пауза ниже.
 */
const WORD_TAIL_MS = 1000;
/** Пауза между EN-словом и его русским переводом (задача владельца
 * 2026-11-24, как в missing-letter: слово → перевод, 150 мс на «вдох»). */
const TRANSLATION_GAP_MS = 150;

// Фолбэк-цвет кнопки по букве (LETTER_COLORS), сам цвет - токен темы
const OPTION_COLOR_NORMAL = APP_THEME.accentYellow;

/** DEV-предупреждение: записи нет - тишина, TTS-подмены нет (политика snake/memory/build-word). */
function reportMissingVoice(kind: 'letter' | 'word' | 'action' | 'ru', key: string): void {
  if (__DEV__) console.warn(`[game] нет mp3: ${kind}/${key}`);
}

// Видео-реакции: кружок над выбранной кнопкой (успех / ошибка)
const SUCCESS_VIDEO = require('../../assets/images/events/success.mp4');
const SAD_VIDEO = require('../../assets/images/events/sad.mp4');
const REACTION_SHOW_MS = 1500;

// Праздничный «диско»-фон (волна B, B3): 5 кругов, оборот 360° за 1200 мс.
// Цвета - токены (accentBlue/accentPurple/accentGold/accentGreen, 5-й повтор).
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
] as const;

export default function GameScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  const [activeAlphabet, setActiveAlphabet] = useState<string[]>(FULL_ALPHABET);
  const [round, setRound] = useState<Round>(() => ({
    target: FULL_ALPHABET[Math.floor(Math.random() * FULL_ALPHABET.length)],
    options: [],
  }));
  // Серия подряд - ЛОГИКА бонуса «звезда за 10-ю подряд» (ребаланс 2026-11-13):
  // UI-бейджи шапки удалены (волна A 2026-11-16), state остался для наград.
  const [streak, setStreak] = useState(0);
  const [pressedWrong, setPressedWrong] = useState<string | null>(null);
  const [pressedRight, setPressedRight] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ emoji: string; text: string } | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  // Ошибки подряд: с 3-й подсвечиваем правильную кнопку (задача 9)
  const [wrongStreak, setWrongStreak] = useState(0);
  const [hintOn, setHintOn] = useState(false);
  // P2-8: эпоха подсказки - инкремент на каждой ошибке ≥ 3, чтобы пульс
  // перезапускался (setHintOn(true) на уже-true стейт React бейлаутит).
  const [hintEpoch, setHintEpoch] = useState(0);
  // P2-3: замок ответа как state - попадает в aria-disabled вариантов
  // (answerLockRef сам по себе в DOM скринридеру не виден).
  const [locked, setLocked] = useState(false);
  // Слово на угаданную букву - эмодзи-бейдж + озвучка «ка - Кот!» (задача 3)
  const [correctWord, setCorrectWord] = useState<WordEntry | null>(null);
  // Кнопки «Далее»/«Повтор» (задача владельца 2026-11-24): появляются, когда
  // договорит цепочка «похвала → буква → слово → перевод». Автоперехода
  // больше нет - к новому раунду ведёт зелёная «Далее». answerLockRef всё
  // это время держит варианты закрытыми.
  const [awaitingNext, setAwaitingNext] = useState(false);
  // P2-4: текст анонса для скринридеров + счётчик (key региона) - одинаковый
  // анонс подряд («Попробуй ещё» дважды) обязан перечитаться.
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  // Праздник угаданной буквы: неправильные гаснут, угаданная остаётся, вокруг
  // летают эмодзи этой буквы (запрос владельца 2026-11-12). Имя letterCele­bration -
  // не конфликтует со старым `celebration` (баннер ⭐/🌟 на 5/10 серии).
  const [letterCelebration, setLetterCelebration] = useState<{
    letter: string;
    emojis: string[];
    origin: Point; // центр угаданной кнопки в координатах окна
  } | null>(null);
  // Ambient-эмодзи задания (волна v2, Фаза 3): одно эмодзи буквы раунда
  // плывёт через экран, пока ребёнок ищет ответ. null - нет подходящего
  // эмодзи (пустой пул LETTER_WORDS) или праздник (не мешать burst'у).
  const [ambientEmoji, setAmbientEmoji] = useState<{
    letter: string;
    emoji: string;
  } | null>(null);
  // Праздничный диско-фон (волна B, B3): монтируется на верный ответ, снимает
  // себя сама по onDone (1200 мс; reduceMotion - статичный слой 400 мс).
  const [discoOn, setDiscoOn] = useState(false);

  // ─── ВИДЕО-РЕАКЦИИ (кружок над кнопкой при ответе) ─────
  const [reactionVideo, setReactionVideo] = useState<{
    letter: string;
    type: 'success' | 'sad';
    layout: { x: number; y: number; width: number; height: number };
  } | null>(null);
  const reactionOpacity = useSharedValue(0);
  const reactionScale = useSharedValue(0.8);
  const buttonLayoutsRef = useRef<Record<string, { x: number; y: number; width: number; height: number }>>({});
  const reactionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Один ответ на раунд: без блокировки второй тап (дети жмут быстро) добавлял
  // очки и стрик, раздувал рекорд «серии» и ставил второй таймер нового раунда.
  const answerLockRef = useRef(false);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeAlphabetRef = useRef(activeAlphabet);
  activeAlphabetRef.current = activeAlphabet;

  // ─── Озвучка буквы и слова (mp3 из assets/audio/bukvi) ───
  // Токен гасит отложенное слово, если экран уже ушёл из фокуса или начался
  // новый ответ: без него таймер договаривал слово на чужом раунде.
  const voiceSeqRef = useRef(0);
  // Докуда занят голос (эпоха мс): пока слово звучит, задание следующего
  // раунда ждёт - иначе Speech.stop() обрезал бы запись на середине.
  const voiceBusyUntilRef = useRef(0);
  // Токен отложенного задания: повторный вызов speakTask отменяет прошлый.
  const taskSeqRef = useRef(0);
  // Обёртки вариантов: measureInWindow даёт центр угаданной кнопки для burst.
  const optionRefs = useRef<Record<string, React.ComponentRef<typeof View> | null>>({});
  // P3-1: таймеры баннера празднования - schedule гасит их при unmount,
  // cleanup фокуса - при уходе с экрана (баннер не должен «доигрывать»).
  const celebrationTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Текущая голосовая последовательность задания («Найди букву» + буква):
  // cleanup экрана её отменяет, чтобы фраза не дочитывалась в меню.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  // Повтор награды (кнопка 🔁 у «Далее»): последовательность
  // «EN слово → перевод». cancel() в blur-клинапе и перед переходом.
  const rewardRepeatRef = useRef<VoiceSequenceHandle | null>(null);

  // ─── Reanimated: celebrationScale ───
  const celebrationScale = useSharedValue(0);
  const celebrationOpacity = useSharedValue(0);

  // Волна B (B1): пружинка нажатия кнопки «Повторить»
  const repeatPress = useSharedValue(1);
  const repeatPressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: repeatPress.value }],
  }));

  const celebrationAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: celebrationScale.value }],
    opacity: celebrationOpacity.value,
    // Тень-свечение больше не анимируется отдельно: общий opacity баннера
    // 0→1 уже «проявляет» boxShadow (старый shadowOpacity в worklet
    // несовместим с boxShadow и давал deprecation-варнинг на web)
  }));

  // ─── ВИДЕО-РЕАКЦИИ: плеер, анимация, эффект воспроизведения ───
  const reactionSource = reactionVideo
    ? (reactionVideo.type === 'success' ? SUCCESS_VIDEO : SAD_VIDEO)
    : null;
  const reactionPlayer = useVideoPlayer(reactionSource, (p) => {
    p.loop = false;
    p.muted = true;
  });
  const reactionSize = r.s(r.isSmall ? 48 : 64);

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

  const generateRound = useCallback((previousTarget?: string): Round => {
    const alphabet = activeAlphabetRef.current;
    const source = alphabet.length > 0 ? alphabet : FULL_ALPHABET;

    let target = source[Math.floor(Math.random() * source.length)];
    let safety = 0;
    while (target === previousTarget && source.length > 1 && safety < 50) {
      target = source[Math.floor(Math.random() * source.length)];
      safety++;
    }

    const wrong = shuffle(source.filter((l) => l !== target)).slice(0, 3);

    while (wrong.length < 3) {
      const extra = FULL_ALPHABET.filter((l) => l !== target && !wrong.includes(l));
      if (extra.length === 0) break;
      wrong.push(extra[Math.floor(Math.random() * extra.length)]);
    }

    return { target, options: shuffle([target, ...wrong]) };
  }, []);

  // Старт раунда = смена задания + ambient-эмодзи его буквы (Фаза 3).
  // Без отдельного эффекта на [round]: setState в эффекте даёт каскадный
  // рендер (react-hooks/set-state-in-effect) - ставим ambient там же, где
  // рождается раунд (фокус экрана и таймер верного ответа).
  const startRound = useCallback((previousTarget?: string) => {
    const next = generateRound(previousTarget);
    const emoji = pickEmojisForLetter(next.target, 1)[0];
    setAmbientEmoji(emoji ? { letter: next.target, emoji } : null);
    setRound(next);
  }, [generateRound]);

  // Случайное слово на букву без повтора подряд (задача 3):
  // храним последний индекс на каждую букву и сдвигаем, если выпал он же.
  const lastWordIdxRef = useRef<Record<string, number>>({});
  const pickRandomWord = useCallback((letter: string): WordEntry | null => {
    const list = LETTER_WORDS[letter];
    if (!list || list.length === 0) return null;
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === lastWordIdxRef.current[letter]) {
      idx = (idx + 1) % list.length;
    }
    lastWordIdxRef.current[letter] = idx;
    return list[idx];
  }, []);

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('game');
      (async () => {
        await refreshSoundSettings();

        const s = await getSettings();
        const range: LetterRange = s.letterRange;
        const filtered = FULL_ALPHABET.filter((l) => isLetterInRange(l, range));
        const alphabet = filtered.length >= 4 ? filtered : FULL_ALPHABET;

        setActiveAlphabet(alphabet);
        activeAlphabetRef.current = alphabet;

        startRound();

        setSettingsLoaded(true);
      })();

      return () => {
        // Очистка таймеров видео-реакций при уходе с экрана
        reactionTimersRef.current.forEach(clearTimeout);
        reactionTimersRef.current = [];
        // Раунд мог не дойти до конца: снимаем блокировку ответа и её таймеры,
        // иначе первый тап после возврата игнорировался бы, а setRound прилетел
        // бы уже на размонтированный/перезапущенный экран
        if (roundTimerRef.current) {
          clearTimeout(roundTimerRef.current);
          roundTimerRef.current = null;
        }
        if (wrongTimerRef.current) {
          clearTimeout(wrongTimerRef.current);
          wrongTimerRef.current = null;
        }
        answerLockRef.current = false;
        setLocked(false); // aria-disabled вариантов снимаем вместе с ref-замком
        setPressedRight(null);
        setPressedWrong(null);
        setCorrectWord(null);
        // Кнопки «Далее»/«Повтор» тоже не «доживают» за экраном
        setAwaitingNext(false);
        rewardRepeatRef.current?.cancel();
        rewardRepeatRef.current = null;
        // P3-1: баннер празднования не «доигрывает» после ухода с экрана
        setCelebration(null);
        // Праздник буквы тоже не доигрывает (эмодзи/фейд) после ухода с экрана
        setLetterCelebration(null);
        // Диско-фон победы тоже не «доигрывает» за экраном
        setDiscoOn(false);
        // Ambient-эмодзи не уплывает на чужой экран
        setAmbientEmoji(null);
        celebrationTimersRef.current.forEach(clearTimeout);
        celebrationTimersRef.current = [];
        // Голос не должен договаривать букву/слово на чужом экране
        voiceSeqRef.current += 1;
        voiceBusyUntilRef.current = 0;
        // Отменяем и голосовую последовательность задания (её таймеры живут
        // вне useTimers, поэтому одних stop*Sound ниже недостаточно).
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        Speech.stop();
      };
    }, [startRound]),
  );

  /** P2-4: анонс результата для VoiceOver/TalkBack. RNW 0.86: announceForAccessibility
   * - noop на вебе (node_modules/react-native-web …/AccessibilityInfo:79), поэтому
   * рядом в DOM живёт скрытый aria-live регион (см. srLive в JSX). */
  const announce = (text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  };

  const speakTask = useCallback(
    (letter: string) => {
      // Задание - склейка двух записей: «Найди букву» (actions/) + имя буквы
      // (bukvi/). Раньше это был один TTS-вызов «Найди букву ка», и записанные
      // фразы в нём не участвовали. Если слово предыдущего раунда ещё звучит
      // файлом, начинаем после него (voiceBusyUntilRef).
      const seq = ++taskSeqRef.current;
      const speakNow = () => {
        if (taskSeqRef.current !== seq) return;
        voiceBusyUntilRef.current = 0;
        // playVoiceSequence сам глушит каналы и TTS - один голосовой поток.
        taskVoiceRef.current = playVoiceSequence([
          { kind: 'action', key: 'naidybukvu' },
          { kind: 'letter', letter },
        ]);
      };
      const wait = voiceBusyUntilRef.current - Date.now();
      if (wait > 0) schedule(speakNow, wait + 50);
      else speakNow();
    },
    [schedule],
  );

  /** Слово на угаданную букву: запись из words/, если есть, иначе TTS. */
  const playWordStep = useCallback((word: string) => {
    void playWordSound(word).then((played) => {
      if (!played) reportMissingVoice('word', word);
    });
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    if (round.options.length === 0) return;
    const t = setTimeout(() => speakTask(round.target), 300);
    return () => clearTimeout(t);
  }, [round, speakTask, settingsLoaded]);

  const showCelebration = (emoji: string, text: string) => {
    setCelebration({ emoji, text });
    celebrationOpacity.value = 0;
    if (reduceMotion) {
      // без движения - баннер сразу в конечном состоянии
      celebrationScale.value = 1;
      celebrationOpacity.value = 1;
    } else {
      // bounce: 0 → 1.1 → 1 (задача 10)
      celebrationScale.value = 0;
      celebrationScale.value = withSequence(
        withTiming(1.1, { duration: 220, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 160 }),
      );
      celebrationOpacity.value = withTiming(1, { duration: 200 });
    }
    // P3-1: таймеры через schedule (useTimers) + ref - cleanup фокуса гасит их
    // при уходе с экрана, а не только unmount.
    const fadeTimer = schedule(() => {
      celebrationOpacity.value = withTiming(0, { duration: 300 });
      const unmountTimer = schedule(() => setCelebration(null), 300);
      celebrationTimersRef.current.push(unmountTimer);
    }, 1500);
    celebrationTimersRef.current.push(fadeTimer);
  };

  const showReaction = useCallback((letter: string, type: 'success' | 'sad') => {
    const layout = buttonLayoutsRef.current[letter];
    if (!layout) return;

    // Очищаем предыдущие таймеры
    reactionTimersRef.current.forEach(clearTimeout);
    reactionTimersRef.current = [];

    setReactionVideo({ letter, type, layout });

    // Сбрасываем анимацию
    reactionOpacity.value = 0;
    reactionScale.value = 0.8;

    if (reduceMotion) {
      reactionOpacity.value = 1;
      reactionScale.value = 1;
    } else {
      reactionOpacity.value = withTiming(1, { duration: 200 });
      reactionScale.value = withSpring(1, { damping: 12, stiffness: 140 });
    }

    // Исчезновение через 1.5 сек
    const hideTimer = setTimeout(() => {
      if (reduceMotion) {
        reactionOpacity.value = 0;
        reactionScale.value = 0.8;
        setReactionVideo(null);
      } else {
        reactionOpacity.value = withTiming(0, { duration: 300 });
        reactionScale.value = withTiming(0.8, { duration: 300 });
        const unmountTimer = setTimeout(() => setReactionVideo(null), 350);
        reactionTimersRef.current.push(unmountTimer);
      }
    }, REACTION_SHOW_MS);
    reactionTimersRef.current.push(hideTimer);
  }, [reduceMotion, reactionOpacity, reactionScale]);

  const handleChoice = async (letter: string) => {
    // Один тап на раунд (см. answerLockRef): второй тап игнорируется.
    if (answerLockRef.current) return;
    answerLockRef.current = true;
    setLocked(true); // P2-3: aria-disabled вариантов видит скринридер

    if (letter === round.target) {
      setPressedRight(letter);
      // Праздничный диско-фон (волна B, B3): за контентом, снимает себя по onDone
      setDiscoOn(true);
      // Ambient-эмодзи задания останавливаем (план 3.2): не мешать burst'у.
      setAmbientEmoji(null);
      // видео-реакция: успех над правильной кнопкой
      showReaction(letter, 'success');
      // вибрация приходит из playSfx('correct'/'star') - P2-7: отдельный
      // safeHaptic убран (было 3-4 вибрации на один тап, паспорт: «playSfx
      // сам вибрирует - не дублировать»).
      // верный ответ - ошибки и подсказка сброшены (задача 9)
      setWrongStreak(0);
      setHintOn(false);
      const newStreak = streak + 1;
      setStreak(newStreak);
      // P2-4: анонс результата скринридеру (веб - скрытый aria-live регион)
      // Ребаланс звёзд (2026-11-13): награды на 5-й серии нет - анонс без звезды.
      announce(
        newStreak === 10
          ? `Правильно, буква ${letter}, ещё звезда!`
          : `Правильно, буква ${letter}`,
      );

      // ─── Голосовая цепочка «похвала → буква → слово → перевод» ───
      // (задача владельца 2026-11-24: после EN-слова звучит русский перевод
      // записью азбуки / TTS ru-RU). Хронометраж считаем ДО планирования
      // таймеров - по нему считается конец цепочки (появление кнопок
      // «Далее»/«Повтор»; автоперехода к новому раунду больше нет).
      const entry = pickRandomWord(letter);
      setCorrectWord(entry);
      const letterMs = LETTER_DURATIONS_MS[letter] ?? 700;
      let praiseMs = 800;
      if (newStreak === 10) {
        praiseMs = (getActionAudioDuration('votetodaesheodnazvezda') ?? 800) + 200;
      } else {
        praiseMs = (getActionAudioDuration('molodec') ?? 800) + 200;
      }
      const wordDurMs = entry ? (getWordDuration(entry.word) ?? WORD_TAIL_MS) : 0;
      const ruDurMs = entry ? getRuTranslationDuration(entry.word) : 0;
      const wordEndMs = entry
        ? praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS + wordDurMs
        : 0;
      const chainEndMs = entry ? wordEndMs + TRANSLATION_GAP_MS + ruDurMs : 0;

      // Кнопки «Далее»/«Повтор» появляются по концу цепочки + буфер (floor -
      // ROUND_MIN_PAUSE_MS: праздник виден, даже если озвучки нет). Варианты
      // остаются заблокированы (answerLockRef/locked) до нажатия «Далее».
      const buttonsDelay = Math.max(ROUND_MIN_PAUSE_MS, chainEndMs + VOICE_TAIL_BUFFER_MS);
      const roundTimer = setTimeout(() => {
        roundTimerRef.current = null;
        setAwaitingNext(true);
      }, buttonsDelay);
      roundTimerRef.current = roundTimer;

      // ─── Праздник угаданной буквы (Фаза 1) ───
      // Эмодзи этой буквы (8 - волна v2, малые пулы повторяются до 8; словарь
      // LETTER_WORDS не дублируем) и центр угаданной кнопки в координатах
      // окна - для FlyingEmojiBurst (Фаза 2).
      const emojis = pickEmojisForLetter(letter, 8);
      // Один burst на раунд: если состояние уже стоит (measureInWindow или
      // фолбэк успели раньше) - не перезаписываем origin, иначе props dx/dy
      // меняются и burst перезапускает анимации посреди праздника.
      const reveal = (origin: Point) =>
        setLetterCelebration((prev) =>
          prev && prev.letter === letter ? prev : { letter, emojis, origin },
        );
      let originMeasured = false;
      const optionView = optionRefs.current[letter];
      if (optionView) {
        optionView.measureInWindow((x, y, w, h) => {
          originMeasured = true;
          reveal({ x: x + w / 2, y: y + h / 2 });
        });
      }
      schedule(() => {
        // measureInWindow не ответил (редко на вебе) - фолбэк: центр экрана
        // (план 1.2; burst с клампингом всё равно остаётся в границах).
        if (originMeasured) return;
        reveal({ x: r.width / 2, y: r.height / 2 });
      }, 80);

      // Рекорд серии пишется в AsyncStorage (волна A 2026-11-16: UI-бейдж
      // рекорда удалён, запись осталась - трофеи/родконтроль читают ключ).
      await updateBestScore('gameStreak', newStreak, 'max');

      // Ребаланс звёзд (2026-11-13, решение владельца): награда на 5-й серии
      // убрана - звезда только за веху 10-й серии (сброс + +1 ⭐).
      if (newStreak === 10) {
        playSfx('star');
        await addStars(1);
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        void playActionSound('votetodaesheodnazvezda').then((played) => {
          if (!played) reportMissingVoice('action', 'votetodaesheodnazvezda');
        });
        showCelebration('🌟', 'Ещё звезда!');
        setStreak(0);
      } else {
        playSfx('correct');
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        void playActionSound('molodec').then((played) => {
          if (!played) reportMissingVoice('action', 'molodec');
        });
      }

      // Слово на эту букву: эмодзи-бейдж у кнопки + озвучка (задача 3).
      // Раньше это была одна TTS-фраза «ка - Кот!»; теперь имя буквы играет
      // записью (assets/audio/bukvi), а слово - записью из words/, если она
      // есть, иначе TTS. Задержка перед словом - из длительности файла буквы.
      // Перед этим играется похвала файлом (actions/) - старт буквы откладываем
      // на конец ПОХВАЛЫ (длительность ffprobe + 200 мс). entry/praiseMs/
      // letterMs/wordTailMs подняты выше - они нужны таймеру раунда (Фаза 1 v2).
      if (entry) {
        const seq = ++voiceSeqRef.current;
        schedule(() => {
          if (voiceSeqRef.current !== seq) return;
          void playLetterSound(letter).then((played) => {
            if (voiceSeqRef.current !== seq) return;
            if (!played) reportMissingVoice('letter', letter);
          });
        }, praiseMs);
        schedule(() => {
          if (voiceSeqRef.current !== seq) return;
          playWordStep(entry.word);
        }, praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS);
        // Русский перевод после EN-слова (задача владельца 2026-11-24):
        // запись азбуки (RU_TRANSLATION_AUDIO) или TTS ru-RU - у 28 слов пула
        // записи перевода пока нет (перечень docs/TRANSLATIONS.md). Канал
        // словесный - на EN-слово не налагается (старт после его конца).
        schedule(() => {
          if (voiceSeqRef.current !== seq) return;
          void playRuWordSound(entry.word).then((played) => {
            if (voiceSeqRef.current !== seq) return;
            if (!played) reportMissingVoice('ru', entry.word);
          });
        }, wordEndMs + TRANSLATION_GAP_MS);
        // Окно busy для speakTask (повтор задания в шапке): накрывает конец
        // перевода, чтобы повторенное задание не наложилось на цепочку.
        voiceBusyUntilRef.current = Date.now() + chainEndMs;
      }
    } else {
      // P1-1/P1-2: ошибка гасит отложенную цепочку «похвала→буква→слово» прошлой
      // награды - не сработавшие шаги молчат по проверке voiceSeqRef !== seq -
      // и сбрасывает busy-окно. Раньше слово прошлого раунда доигрывало поверх
      // нового (каналы word/action друг друга не глушат), а задание нового
      // раунда ждало остаток окна, звук в котором уже заглушен веткой ошибки
      // (запаздывание на 1,5–2,5 с).
      voiceSeqRef.current += 1;
      voiceBusyUntilRef.current = 0;
      playSfx('wrong');
      showReaction(letter, 'sad');
      // вибрация приходит из playSfx('wrong') - P2-7: явный
      // Haptics.notificationAsync дублировал её один-в-один.
      setPressedWrong(letter);
      setStreak(0);
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      stopActionSound();
      // P2-4: анонс результата скринридеру (веб - скрытый aria-live регион)
      announce('Попробуй ещё');
      // ─── Подсказка после 3 ошибок подряд (задача 9) ───
      const ns = wrongStreak + 1;
      setWrongStreak(ns);
      if (ns >= 3) {
        setHintOn(true);
        // P2-8: перезапуск пульса на каждой ошибке ≥ 3 - без инкремента эпохи
        // 4-й и далее неверные тапы не перезапускали затухший пульс.
        setHintEpoch((e) => e + 1);
        // Волна B (B4/Q9): звуковой акцент подсветки - ОДИН раз при переходе
        // в состояние «подсвечена» (ns === 3), не на каждом тапе при серии.
        if (ns === 3) playSfx('bonus');
        // P2-9: играем сразу ПОЛНУЮ фразу - раньше сначала шла «Попробуй ещё»
        // (1.2 с), а через 600 мс подсказка звала stopActionSound и полную
        // фразу: ребёнок слышал обрывок «Попробуй е-».
        void playActionSound('poprobuiwshevotetabukva').then((played) => {
          if (!played) reportMissingVoice('action', 'poprobuiwshevotetabukva');
        });
      } else {
        void playActionSound('poprobuiwshe').then((played) => {
          if (!played) reportMissingVoice('action', 'poprobuiwshe');
        });
      }

      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = setTimeout(() => {
        wrongTimerRef.current = null;
        setPressedWrong(null);
      }, 700);
      // Ошибка раунд не меняет - следующую попытку разрешаем сразу
      answerLockRef.current = false;
      setLocked(false); // P2-3: синхронно с ref-замком
    }
  };

  const repeatTask = () => {
    playSfx('click');
    // P1 (ревью 2026-11-12): инкремент voiceSeqRef/сброс busy здесь НЕ ставим -
    // иначе тап «Повторить» в окне награды резал бы цепочку «Отлично!→буква→слово»
    // текущего верного ответа. Окно busy по построению накрывает конец цепочки,
    // поэтому повторенное задание стартует после слова (R6-03); stale-цепочка
    // прошлых раундов гасится в неверной ветке и в cleanup экрана.
    speakTask(round.target);
  };

  // ─── Кнопки «Далее» / «Повтор» (задача владельца 2026-11-24) ───
  // Появляются после верного ответа, когда договорит цепочка «похвала →
  // буква → слово → перевод». «Далее» - единственный путь к новому раунду
  // (автопереход убран); «Повтор» заново играет EN слово → перевод.
  const handleNext = useCallback(() => {
    playSfx('click');
    // Повторная озвучка не должна перелезть на новый раунд.
    rewardRepeatRef.current?.cancel();
    rewardRepeatRef.current = null;
    voiceSeqRef.current += 1;
    voiceBusyUntilRef.current = 0;
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    answerLockRef.current = false;
    setLocked(false); // P2-3: синхронно с ref-замком
    setAwaitingNext(false);
    setPressedRight(null);
    setCorrectWord(null);
    setLetterCelebration(null); // новый раунд - праздник погашен
    setWrongStreak(0); // счётчик ошибок чистим (задача 9)
    setHintOn(false);
    startRound(round.target);
  }, [round.target, startRound]);

  const handleRepeatReward = useCallback(() => {
    if (!correctWord) return;
    playSfx('click');
    // Один голосовой поток: playVoiceSequence сам глушит каналы и TTS
    // от цепочки награды - наложения нет. Нет записи перевода (asset null)
    // - TTS ru-RU внутри playRuWordSound; нет слова в карте - молчание.
    rewardRepeatRef.current = playVoiceSequence([
      { kind: 'word', word: correctWord.word },
      { kind: 'ru', word: correctWord.word },
    ]);
  }, [correctWord]);

  // История: бейдж рекорда удалён волной A 2026-11-16 вместе с чипами шапки;
  // служебные переменные бейджа тоже удалены. Запись рекорда в AsyncStorage
  // осталась (см. updateBestScore в handleChoice).

  const paddingH = r.padding;
  // Отступы шапки (v2, блок B, паттерн memory-волны): полоса высотой 44/52
  // начиналась с y=0 без внутреннего паддинга, а кнопки «Назад»/«Повторить»/
  // «Музыка» заполняли её целиком - «прилепали» к верхнему краю экрана.
  // Теперь воздух сверху и снизу, кнопки центрированы по вертикали.
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  // Высота круглых кнопок шапки - совпадает с дефолтом BackButton/MusicButton
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsPadding = paddingH * 2;
  const availW = r.width - optionsPadding;
  // Ряд «🔁 Повтор» + «Далее» (задача владельца 2026-11-24): место
  // резервируется всегда - раскладка не прыгает, когда кнопки появляются
  // после верного ответа. Высота кнопки ≈ 46 + зазор.
  const nextRowH = r.s(58);
  // Волна v2 (блок A): ряд «Повторить» удалён из потока - кнопка переехала в
  // шапку; резерв высоты под него сокращён 60 → 20 (воздух под рядом)
  // РСЯ-полоса снизу на всех разрешениях веба вне Яндекс Игр (ландшафт телефона - 320×50).
  const subscriptionActive = useSubscriptionActive();
  const rsyOn = r.isWeb && !subscriptionActive && !isYandexPlatform();
  const rsySize =
    r.height < 500
      ? { width: Math.min(320, r.width), height: 50 }
      : r.width >= 728
        ? { width: 728, height: 90 }
        : r.width >= 468
          ? { width: 468, height: 60 }
          : { width: Math.min(320, r.width), height: 50 };
  const rsyGapTop = rsyOn ? r.s(8) : 0;
  const rsyAreaH = rsyOn ? rsyGapTop + rsySize.height : 0;
  const availH = r.height - topBarH - nextRowH - rsyAreaH - r.s(20);
  const buttonByW = (availW - optionsGap * 3) / 4;
  // Волна D3: варианты - главный контент, занимают больше доступной высоты
  // (было 0.75; на планшетном портрете варианты были 105×105 в пустоте -
  // теперь растут по высоте, ограничение 240 сохранено: «не арбуз»)
  const buttonByH = availH * 0.85;
  const buttonSize = Math.max(60, Math.min(buttonByW, buttonByH, 240));
  const buttonFont = Math.floor(buttonSize * 0.55);

  // «Повторить» icon-only в центре шапки (v2, блок A): размер кнопки ≥ 44
  // (тап-зона), иконка - доля кнопки с lineHeight ≥ fontSize (без «прилипания»)
  const headerRepeatSize = Math.max(44, r.s(r.isSmall ? 44 : 48));
  const headerRepeatIcon = Math.round(headerRepeatSize * 0.45);

  return (
    <ScreenBackground preset="game">
      {/* Диско-фон победы (волна B, B3): первым ребёнком - за контентом,
          pointerEvents none, тапы проходят насквозь. Снимает себя по onDone
          (1200 мс; reduceMotion - статичный слой 400 мс), cleanup фокуса
          тоже гасит. */}
      {discoOn && (
        <DiscoBackdrop
          colors={DISCO_COLORS}
          bounds={{ width: r.width, height: r.height }}
          reduceMotion={reduceMotion}
          onDone={() => setDiscoOn(false)}
        />
      )}
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад · «Повторить» по центру (v2, блок A) · музыка.
            Заголовок игры и иконка-вопрос удалены (v2, блок A - решение
            владельца): механику ребёнок слышит голосом задания.
            Высота фиксированная (topBarH), состояния idle/серия/победа/ошибка
            её не меняют - шапка не «прыгает». */}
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
          <View style={styles.topZone}>
            <BackButton />
          </View>
          {/* «Повторить» - icon-only по центру шапки: тап - послушать задание
              (фраза + имя буквы) ещё раз. Пружинка нажатия - волна B1
              (damping 14/stiffness 320), reduceMotion - прямая запись. */}
          <View style={styles.topZoneCenter}>
            <Animated.View style={repeatPressStyle}>
              <TouchableOpacity
                style={[
                  styles.headerRepeat,
                  {
                    width: headerRepeatSize,
                    height: headerRepeatSize,
                    borderRadius: headerRepeatSize / 2,
                  },
                ]}
                onPress={repeatTask}
                onPressIn={() => {
                  repeatPress.value = reduceMotion
                    ? 0.96
                    : withSpring(0.96, { damping: 14, stiffness: 320 });
                }}
                onPressOut={() => {
                  repeatPress.value = reduceMotion
                    ? 1
                    : withSpring(1, { damping: 14, stiffness: 320 });
                }}
                accessibilityRole="button"
                accessibilityLabel="Повторить задание"
              >
                <Text
                  style={{
                    fontSize: headerRepeatIcon,
                    lineHeight: headerRepeatIcon * 1.1,
                  }}
                >
                  🔊
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton />
          </View>
        </View>

        {/* Ряд «🔁 Повтор» + «Далее» (задача владельца 2026-11-24): появляются
            после верного ответа, когда договорит цепочка озвучки. Автоперехода
            больше нет - к новому раунду ведёт зелёная «Далее». Место занято
            всегда - варианты не сдвигаются. Пока !awaitingNext - ряд пуст. */}
        <View style={[styles.nextRow, { height: nextRowH }]}>
          {awaitingNext && (
            <>
              {correctWord && (
                <TouchableOpacity
                  style={styles.rewardRepeatButton}
                  onPress={handleRepeatReward}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Повторить: английское слово и перевод"
                >
                  <Text style={styles.nextButtonText}>🔁 Повтор</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.nextButton}
                onPress={handleNext}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Дальше, следующее задание"
              >
                <Text style={styles.nextButtonText}>Далее →</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View
          style={[
            styles.optionsRow,
            {
              paddingHorizontal: paddingH,
              paddingVertical: r.s(6),
              overflow: 'visible', // видео-реакция рисуется над кнопками
            },
          ]}
        >
          {round.options.map((letter, index) => {
            // Праздник буквы: угаданная остаётся (correct-revealed), остальные
            // мягко гаснут (wrong-fading); вне праздника - idle.
            const celebrationState: 'idle' | 'wrong-fading' | 'correct-revealed' =
              letterCelebration === null
                ? 'idle'
                : letterCelebration.letter === letter
                  ? 'correct-revealed'
                  : 'wrong-fading';
            return (
              <View
                key={letter}
                ref={(el) => {
                  optionRefs.current[letter] = el;
                }}
                onLayout={(e) => {
                  const l = e.nativeEvent.layout;
                  buttonLayoutsRef.current[letter] = {
                    x: l.x,
                    y: l.y,
                    width: l.width,
                    height: l.height,
                  };
                }}
              >
                <AnimatedOptionButton
                  letter={letter}
                  index={index}
                  isWrong={pressedWrong === letter}
                  isRight={pressedRight === letter}
                  locked={locked}
                  size={buttonSize}
                  font={buttonFont}
                  gap={optionsGap}
                  baseColor={LETTER_COLORS[letter] || OPTION_COLOR_NORMAL /* = APP_THEME.accentYellow */}
                  reduceMotion={reduceMotion}
                  hint={hintOn && letter === round.target}
                  hintEpoch={hintEpoch}
                  word={pressedRight === letter ? correctWord : null}
                  celebrationState={celebrationState}
                  onPress={() => handleChoice(letter)}
                />
              </View>
            );
          })}

          {/* Видео-реакция: кружок над выбранной кнопкой */}
          {reactionVideo && reactionPlayer && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.reactionWrap,
                {
                  width: reactionSize,
                  height: reactionSize,
                  borderRadius: reactionSize / 2,
                  left: reactionVideo.layout.x + reactionVideo.layout.width / 2 - reactionSize / 2,
                  top: reactionVideo.layout.y - reactionSize - r.s(8),
                },
                reactionStyle,
              ]}
            >
              <VideoWithPoster
                player={reactionPlayer}
                poster={reactionVideo.type === 'success' ? EVENT_POSTERS.success : EVENT_POSTERS.sad}
                style={{ width: reactionSize, height: reactionSize }}
                contentFit="cover"
              />
            </Animated.View>
          )}
        </View>

        {rsyOn && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: rsyGapTop }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Ambient-эмодзи задания (Фаза 3): одно эмодзи буквы раунда плывёт
            через экран, пока ребёнок ищет ответ. pointerEvents none - тап
            проходит сквозь него к кнопкам; рендерим ДО burst - праздник
            всегда поверх. reduceMotion - не рендерим (план 3.1). */}
        {ambientEmoji && !reduceMotion && (
          <AmbientEmoji
            emoji={ambientEmoji.emoji}
            bounds={{ width: r.width, height: r.height }}
          />
        )}

        {/* Праздник буквы: эмодзи летят от угаданной кнопки (Фаза 2).
            8 штук (малые пулы повторяются), полёт до краёв экрана, 1800 мс -
            волна v2. reduceMotion - не рендерим (план 4.2). absoluteFill
            поверх ряда - координаты origin уже оконные (measureInWindow),
            SafeAreaView без паддингов (SCREEN_STYLES.safeArea = flex:1). */}
        {letterCelebration && letterCelebration.emojis.length > 0 && !reduceMotion && (
          <FlyingEmojiBurst
            emojis={letterCelebration.emojis}
            origin={letterCelebration.origin}
            bounds={{ width: r.width, height: r.height }}
            size={Math.min(32, Math.max(24, Math.round(r.width / 14)))}
          />
        )}

        {celebration && (
          <View style={styles.celebrationOverlay} pointerEvents="none">
            <Animated.View
              style={[
                styles.celebrationBanner,
                {
                  paddingHorizontal: r.s(30),
                  paddingVertical: r.s(20),
                  borderRadius: r.s(30),
                },
                celebrationAnimStyle,
              ]}
            >
              {/* эмодзи слева, 40% от размера текста (задача 10) */}
              {/* P2-2: на золоте #FFB800 textOnAccent даёт 9.5:1; белый был 1.73:1 */}
              <Text
                style={{
                  fontSize: Math.round(r.s(r.isSmall ? 22 : 28) * 0.4),
                  color: APP_THEME.textOnAccent,
                  marginRight: r.s(8),
                }}
              >
                {celebration.emoji}
              </Text>
              <Text style={[styles.celebrationText, { fontSize: r.s(r.isSmall ? 22 : 28) }]}>
                {celebration.text}
              </Text>
            </Animated.View>
          </View>
        )}

        {/* P2-4: скрытый живой регион для скринридеров. RNW 0.86 -
            announceForAccessibility на вебе noop, анонс обязан быть в DOM
            (aria-live транслируется RNW в атрибут - createDOMProps). */}
        <View style={styles.srLive} aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  // РСЯ-полоса снизу (высота из rsyAreaH)
  rsyArea: { alignItems: 'center', justifyContent: 'center' },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },

  // Шапка: три зоны (BackButton / «Повторить» по центру / MusicButton) - паттерн
  // snake-layout-волны 2026-11-16. Высота фиксированная (topBarH), состояния
  // idle/серия/победа её не меняют - шапка не «прыгает».
  topZone: { flex: 1, alignItems: 'flex-start' },
  topZoneCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },

  // «Повторить» icon-only (v2, блок A): круглая кнопка в центре шапки,
  // контент центрирован, визуал как у MusicButton
  headerRepeat: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },

  // P2-4: скринридер-регион - визуально скрыт, в accessibility-дереве живёт
  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },

  optionsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ─── Ряд «🔁 Повтор» + «Далее» (задача владельца 2026-11-24) ───
  nextRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  nextButton: {
    backgroundColor: APP_THEME.accentGreen,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: SIZES.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 150,
    minHeight: 46,
    ...SIZES.shadowMd,
  },
  // Имя rewardRepeatButton (не repeatButton): имя repeatButton носил
  // удалённый ряд «Повторить» волны A 2026-11-16 - на нём стоит страж
  // gameHeaderClean.test.ts (шапка icon-only).
  rewardRepeatButton: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentGreen,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: SIZES.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 46,
    ...SIZES.shadowSm,
  },
  nextButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },

  celebrationOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationBanner: {
    backgroundColor: APP_THEME.accentGold,
    flexDirection: 'row', // эмодзи слева от текста (задача 10)
    alignItems: 'center',
    justifyContent: 'center',
    // Звёздное свечение вместо чёрной тени shadowXl (токен sparkGlow);
    // «проявляется» общим opacity баннера (см. celebrationAnimStyle)
    boxShadow: [{ offsetX: 0, offsetY: 6, blurRadius: 16, color: APP_THEME.sparkGlow }],
  },
  // P2-2: на золотом баннере белый текст давал 1.73:1 - тёмный textOnAccent
  // (как на пастелях букв) даёт 9.5:1.
  celebrationText: { fontWeight: 'bold', color: APP_THEME.textOnAccent },

  // Видео-реакция: кружок над кнопкой при ответе
  reactionWrap: {
    position: 'absolute',
    zIndex: 100,
    overflow: 'hidden',
    ...SIZES.shadowLg,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
});
