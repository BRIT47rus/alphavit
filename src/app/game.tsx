import { petReward, petWin } from '../utils/petRewards';
import { Speech } from '../utils/speech';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у видео-реакций
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import AnimatedOptionButton from '../components/game/AnimatedOptionButton';
import { bubbleRound, isWordStep, type BubbleMode, type BubbleTurn } from '../components/game/bubbleRounds';
import BubbleBoard from '../components/game/BubbleBoard.web';
import RadialPulse from '../components/RadialPulse';
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';
import { SkiaConfettiOnDemand as SkiaConfetti, SkiaStarBurstOnDemand as SkiaStarBurst } from '../components/skia/SkiaEffects';
import AmbientEmoji from '../components/game/AmbientEmoji';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import { pickEmojisForLetter } from '../utils/gameCelebration';
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { letterWordsFor } from '../data/bubbles';
import { useLang } from '../i18n/language';
import type { WordEntry } from '../data/bubbles';
import {
  playSfx,
  refreshSoundSettings,
  playLetterSound,
  playRuWordSound,
  playWordSound,
  playActionSound,
  stopLetterSound,
  stopWordSound,
  stopActionSound,
} from '../utils/sounds';
import { getRuTranslationDuration } from '../utils/ruWordAudio';
import { preloadForRoute } from '../utils/mediaPreloader';
import { getLetterDuration, getWordDuration } from '../utils/letterAudio';
import { praiseForStreak } from '../utils/praiseLadder';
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
import { fullAlphabetFor } from '../data/gameLetters';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { shuffle } from '../utils/randomize';

type Round = { target: string; options: string[]; bubble?: BubbleTurn };
type Point = { x: number; y: number };

/**
 * Пауза до нового раунда (волна v2, 2026-11-12): конец озвучки цепочки
 * «похвала → буква → слово» (voiceBusyUntilRef) + хвост. Минимум - праздник
 * виден, даже если озвучки нет (Ъ/Ы/Ь без слова); максимум - защита от
 * «вечной паузы», если запись аномально длинная. «Уменьшить движение» ждёт
 * столько же: озвучка - контент, а не анимация (burst/ambient не рендерятся).
 */
const ROUND_MIN_PAUSE_MS = 1200;
const ROUND_MAX_PAUSE_MS = 4000;
/**
 * Пасхалка «золотая буква» (2026-12-07): ~1 раунд из 12 - сюрприз. НЕ
 * подсвечиваем заранее (цель - загадка раунда): праздник включается
 * ПОСЛЕ верного тапа - золотое кольцо волны, «звезда» SFX, баннер и
 * +1 ⭐ к серии обычных наград.
 */
const GOLDEN_ROUND_CHANCE = 1 / 12;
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
/** Пауза после конца записи слова, прежде чем задание следующего раунда заговорит. */
const WORD_TAIL_GAP_MS = 200;
/** EN (как в en-game): пауза между концом EN-слова и русским переводом. */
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
  const router = useRouter();
  // Режим тренажёра (utils/trainer.ts): одна целевая буква, ошибки в раунд,
  // после верного ответа - возврат на экран тренажёра
  const trainerParams = useLocalSearchParams<{
    trainer?: string;
    listen?: string;
    letter?: string;
    daily?: string;
    journey?: string;
    task?: string;
  }>();
  // Буква фиксируется при монтировании: иначе раунд, начатый до прихода параметров, брал бы случайную
  const trainerLetter = trainerLetterFromRoute(trainerParams);
  // Задание дня (2026-12-09): однобуквенный режим как у тренажёра, но после
  // первого верного ответа задание закрывается (+2 звезды) и ведём назад в меню.
  const dailyLetter = dailyLetterFromRoute(trainerParams);
  // Путь Буквоши (2026-12-09): задание «Найди букву» остановки - после
  // первого верного ответа закрываем его (+3⭐ за всю остановку) и на карту.
  const journeyLetter = journeyLetterFromRoute(trainerParams);
  const journeyTask = journeyTaskIdFromRoute(trainerParams) ?? 'find';

  const lang = useLang();
  // EN-режим: награда со переводом + кнопки «Next»/«Repeat» (как в en-game);
  // RU - прежняя механика автоперехода без изменений.
  const en = lang === 'en';
  const soap = r.isWeb && !en;
  const fixedTask = !!(trainerLetter || dailyLetter || journeyLetter);
  const [rainbowSteps, setRainbowSteps] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const lastPictures = useRef<Record<string, string>>({});
  const fullAlphabet = fullAlphabetFor(lang);
  const [activeAlphabet, setActiveAlphabet] = useState<string[]>(fullAlphabet);
  const [round, setRound] = useState<Round>(() => ({
    target: fullAlphabet[Math.floor(Math.random() * fullAlphabet.length)],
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
  // EN (как в en-game): кнопки «Next»/«Repeat» появились по концу цепочки
  // «похвала → буква → слово → перевод»; автоперехода в EN нет.
  const [awaitingNext, setAwaitingNext] = useState(false);
  // P2-4: текст анонса для скринридеров + счётчик (key региона) - одинаковый
  // анонс подряд («Попробуй ещё» дважды) обязан перечитаться.
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  // Радиальная волна от верного ответа (2026-12-07): n растёт на каждый тап
  // (перезапуск анимации), x/y - центр нажатой кнопки в координатах страницы.
  // Пасхалка «золотая буква»: color - золото в раунде-сюрпризе.
  const [pulse, setPulse] = useState({ n: 0, x: 0, y: 0, color: APP_THEME.accentGreen });
  // Раунд-сюрприз (2026-12-07): бросок в startRound, чтение в handleChoice.
  // Ref, не state: рендер от него не зависит (цвет волны едет в pulse.color).
  const goldenRoundRef = useRef(false);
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
  // Skia-праздник (волна 3): взрыв звёзд из точки угаданной кнопки
  // (координаты те же, что у FlyingEmojiBurst) и конфетти-дождь на звёздной
  // серии 10. Оба слоя - pointerEvents none, канвасы снимают себя сами.
  const [skiaBurst, setSkiaBurst] = useState({ tick: 0, x: 0, y: 0 });
  const [skiaConfetti, setSkiaConfetti] = useState(0);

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
  // EN (как в en-game): цепочка «Повторить» (EN слово → перевод) - отменяется
  // кнопкой «Next» и уходом с экрана.
  const rewardRepeatRef = useRef<VoiceSequenceHandle | null>(null);
  // Обёртки вариантов: measureInWindow даёт центр угаданной кнопки для burst.
  const optionRefs = useRef<Record<string, React.ComponentRef<typeof View> | null>>({});
  // P3-1: таймеры баннера празднования - schedule гасит их при unmount,
  // cleanup фокуса - при уходе с экрана (баннер не должен «доигрывать»).
  const celebrationTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Текущая голосовая последовательность задания («Найди букву» + буква):
  // cleanup экрана её отменяет, чтобы фраза не дочитывалась в меню.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);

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
    const source = alphabet.length > 0 ? alphabet : fullAlphabet;

    let target = source[Math.floor(Math.random() * source.length)];
    let safety = 0;
    while (target === previousTarget && source.length > 1 && safety < 50) {
      target = source[Math.floor(Math.random() * source.length)];
      safety++;
    }

    const wrong = shuffle(source.filter((l) => l !== target)).slice(0, 3);

    while (wrong.length < 3) {
      const extra = fullAlphabet.filter((l) => l !== target && !wrong.includes(l));
      if (extra.length === 0) break;
      wrong.push(extra[Math.floor(Math.random() * extra.length)]);
    }

    return { target, options: shuffle([target, ...wrong]) };
  }, [fullAlphabet]);

  // Старт раунда = смена задания + ambient-эмодзи его буквы (Фаза 3).
  // Без отдельного эффекта на [round]: setState в эффекте даёт каскадный
  // рендер (react-hooks/set-state-in-effect) - ставим ambient там же, где
  // рождается раунд (фокус экрана и таймер верного ответа).
  const startRound = useCallback((previous?: Round, mode?: BubbleMode, misses = 0) => {
    const next = soap
      ? bubbleRound(activeAlphabetRef.current, previous, mode, misses, lastPictures.current)
      : generateRound(previous?.target);
    if (!soap) {
      const emoji = pickEmojisForLetter(next.target, 1, lang)[0];
      setAmbientEmoji(emoji ? { letter: next.target, emoji } : null);
    }
    // Пасхалка «золотая буква»: бросок на каждый раунд (2026-12-07)
    goldenRoundRef.current = Math.random() < GOLDEN_ROUND_CHANCE;
    setRound(next);
  }, [generateRound, lang, soap]);

  // Случайное слово на букву без повтора подряд (задача 3):
  // храним последний индекс на каждую букву и сдвигаем, если выпал он же.
  const lastWordIdxRef = useRef<Record<string, number>>({});
  const pickRandomWord = useCallback((letter: string): WordEntry | null => {
    const list = letterWordsFor(lang)[letter];
    if (!list || list.length === 0) return null;
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === lastWordIdxRef.current[letter]) {
      idx = (idx + 1) % list.length;
    }
    lastWordIdxRef.current[letter] = idx;
    return list[idx];
  }, [lang]);

  useFocusEffect(
    useCallback(() => {
      let focused = true;
      preloadForRoute('game');
      (async () => {
        await refreshSoundSettings();

        const s = await getSettings();
        if (!focused) return;
        setSoundOn(s.soundEnabled);
        const range: LetterRange = s.letterRange;
        const filtered = fullAlphabet.filter((l) => isLetterInRange(l, range));
        const rangeAlphabet = filtered.length >= 4 ? filtered : fullAlphabet;
        const focusedLetter = trainerLetter ?? dailyLetter ?? journeyLetter;
        const alphabet = focusedLetter ? [focusedLetter] : rangeAlphabet;

        setActiveAlphabet(alphabet);
        activeAlphabetRef.current = alphabet;

        startRound(undefined, trainerLetter && trainerParams.listen === '1' ? 'listen' : undefined);

        setSettingsLoaded(true);
      })();

      return () => {
        focused = false;
        taskSeqRef.current++;
        setSettingsLoaded(false);
        setHintOn(false);
        setWrongStreak(0);
        setRainbowSteps(0);
        setBonus(0);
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
        // EN: кнопки награды не «доигрывают» за экраном (автоперехода нет)
        // и цепочка «Повтор» (EN слово → перевод) гасится вместе с экраном.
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
    }, [startRound, trainerLetter, trainerParams.listen, dailyLetter, journeyLetter, fullAlphabet]),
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
    // Задание звучит, когда поле с буквами уже видно (оверлей загрузки снят)
    let cancelReady = () => {};
    const pending = taskSeqRef.current;
    const t = setTimeout(() => {
      cancelReady = whenRouteReady('game', () => {
        if (pending === taskSeqRef.current && !answerLockRef.current) speakTask(round.target);
      });
    }, 300);
    return () => {
      clearTimeout(t);
      cancelReady();
    };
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
    const turn = round.bubble;
    if (turn) {
      taskSeqRef.current++;
      taskVoiceRef.current?.cancel();
      taskVoiceRef.current = null;
    }

    if (letter === round.target) {
      // Пасхалка «золотая буква»: читаем ДО сброса - цвет волны сюрприза
      const isGolden = goldenRoundRef.current;
      goldenRoundRef.current = false;
      const dismissGift = en ? undefined : petWin('game', 'letter', letter);
      setPressedRight(letter);
      // Радиальная волна из центра нажатой кнопки (2026-12-07): measure
      // отдаёт pageX/pageY и на вебе, и на нативе; n перезапускает кольцо.
      if (!turn) optionRefs.current[letter]?.measure((_x, _y, w, h, pageX, pageY) => {
        setPulse((p) => ({
          n: p.n + 1,
          x: (pageX ?? 0) + w / 2,
          y: (pageY ?? 0) + h / 2,
          // В раунде-сюрпризе кольцо золотое (2026-12-07)
          color: isGolden ? APP_THEME.accentGold : APP_THEME.accentGreen,
        }));
      });
      // Праздничный диско-фон (волна B, B3): за контентом, снимает себя по onDone
      if (!turn) setDiscoOn(true);
      // Ambient-эмодзи задания останавливаем (план 3.2): не мешать burst'у.
      setAmbientEmoji(null);
      // видео-реакция: успех над правильной кнопкой
      if (!turn) showReaction(letter, 'success');
      // вибрация приходит из playSfx('correct'/'star') - P2-7: отдельный
      // safeHaptic убран (было 3-4 вибрации на один тап, паспорт: «playSfx
      // сам вибрирует - не дублировать»).
      // верный ответ - ошибки и подсказка сброшены (задача 9)
      setWrongStreak(0);
      setHintOn(false);
      const newStreak = streak + 1;
      setStreak(newStreak);
      // Отчёт родителю: верный ответ на букву (fire-and-forget, 2026-12-09)
      void reportLetterAnswer(letter, true);
      // P2-4: анонс результата скринридеру (веб - скрытый aria-live регион)
      // Ребаланс звёзд (2026-11-13): награды на 5-й серии нет - анонс без звезды.
      announce(
        newStreak === 10
          ? `Правильно, буква ${letter}, ещё звезда!`
          : `Правильно, буква ${letter}`,
      );

      // ─── Голосовая цепочка «похвала → буква → слово (→ перевод)» ───
      // Пауза до нового раунда/кнопок = КОНЕЦ озвучки (запрос владельца v2:
      // «выбрали Н, идёт озвучка Н-Нос, пока не закончится - не показывать
      // новое задание»), поэтому хронометраж считаем ДО планирования
      // таймера. EN (как в en-game, задача владельца 2026-11-24): после
      // EN-слова звучит русский перевод - цепочка длиннее на него.
      const entry = turn
        ? (isWordStep(turn) ? null : { word: turn.example.word, emoji: '' })
        : pickRandomWord(letter);
      setCorrectWord(entry);
      const letterMs = getLetterDuration(letter) ?? 700;
      // Лестница похвалы (2026-12-07): серия растёт - голос теплее.
      // 1-2 подряд - «молодец», с 3-й - «супер», на 10-й - звезда (как было).
      // Все три - реальные записи из actions/, длительности - из карты ffprobe.
      const praise = praiseForStreak(newStreak);
      const praiseKey = praise.key;
      const stars = Number(isGolden) + Number(newStreak === 10);
      if (turn) {
        if (entry && turn.mode !== 'word') lastPictures.current[letter] = entry.word;
        setRainbowSteps(value => value % 3 + 1);
        setBonus(stars);
        playSfx(stars ? 'star' : 'pop');
        taskVoiceRef.current = playVoiceSequence([
          { kind: 'action', key: praiseKey },
          { kind: 'letter', letter },
          ...(entry ? [{ kind: 'word' as const, word: entry.word }] : []),
        ]);
      }
      const praiseMs = praise.durationMs + 200;
      const wordDurMs = entry ? (getWordDuration(entry.word) ?? WORD_TAIL_MS) : 0;
      const wordEndMs = entry
        ? praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS + wordDurMs
        : 0;
      // EN: длительность перевода (0 - слова нет в карте, шаг промолчит);
      // RU: цепочка кончается словом (+ хвостовой зазор WORD_TAIL_GAP_MS).
      const ruDurMs = en && entry ? getRuTranslationDuration(entry.word) : 0;
      const voiceChainMs = en
        ? entry
          ? wordEndMs + TRANSLATION_GAP_MS + ruDurMs
          : 0
        : entry
          ? wordEndMs + WORD_TAIL_GAP_MS
          : 0;

      // Новый раунд ставим до await ниже: даже если сохранение звёзд/рекорда
      // упадёт, раунд обязан смениться и снять блокировку ответа.
      // RU: пауза = конец озвучки + буфер (VOICE_TAIL_BUFFER_MS); клампы -
      // см. ROUND_MIN_PAUSE_MS/ROUND_MAX_PAUSE_MS выше; answerLockRef
      // держится всё это время (lock до нового раунда).
      // EN (как в en-game): автоперехода нет - вместо нового раунда
      // появляются кнопки «Next»/«Repeat»; кламп-максимума нет, кнопки
      // ждут конца перевода (тренажёр - только RU, ветка не пересекается).
      const roundDelay = turn
        ? Math.max(entry ? 2200 : 1400, (taskVoiceRef.current?.totalMs ?? 0) + VOICE_TAIL_BUFFER_MS)
        : en
        ? Math.max(ROUND_MIN_PAUSE_MS, voiceChainMs + VOICE_TAIL_BUFFER_MS)
        : Math.min(
            ROUND_MAX_PAUSE_MS,
            Math.max(ROUND_MIN_PAUSE_MS, voiceChainMs + VOICE_TAIL_BUFFER_MS),
          );
      const roundTimer = setTimeout(() => {
        roundTimerRef.current = null;
        if (turn) dismissGift?.();
        if (trainerLetter) {
          trainerFinishStep();
          router.back();
          return;
        }
        // Задание дня: первый верный ответ закрывает задание (+2 звезды) и в
        // меню. Асинхронную запись ждём - иначе меню перечитает звёзды ДО
        // записи и покажет старое значение.
        if (dailyLetter) {
          void markDailyTaskDone(dailyLetter).then(() => router.back());
          return;
        }
        // Путь Буквоши: задание «Найди букву» остановки закрыто (+3⭐ за
        // остановку целиком) - назад на карту (запись ждём, как в daily)
        if (journeyLetter) {
          void markJourneyTask(journeyLetter, journeyTask).then(() => router.back());
          return;
        }
        if (en) {
          setAwaitingNext(true);
          return;
        }
        answerLockRef.current = false;
        setLocked(false); // P2-3: синхронно с ref-замком
        setPressedRight(null);
        setCorrectWord(null);
        setLetterCelebration(null); // Фаза 3: новый раунд - праздник погашен
        setWrongStreak(0); // новый раунд - счётчик ошибок чистим (задача 9)
        setHintOn(false);
        setBonus(0);
        startRound(round, undefined, wrongStreak);
      }, roundDelay);
      roundTimerRef.current = roundTimer;

      if (turn) {
        // Три шага зажигают радугу. Постоянные звёзды начисляются только
        // за прежние события. При совпадении наград сохраняем их вместе.
        if (newStreak === 10) setStreak(0);
        await updateBestScore('gameStreak', newStreak, 'max');
        if (stars) await addStars(stars);
        return;
      }

      // ─── Праздник угаданной буквы (Фаза 1) ───
      // Эмодзи этой буквы (8 - волна v2, малые пулы повторяются до 8; словарь
      // LETTER_WORDS не дублируем) и центр угаданной кнопки в координатах
      // окна - для FlyingEmojiBurst (Фаза 2).
      const emojis = pickEmojisForLetter(letter, 8, lang);
      // Один burst на раунд: если состояние уже стоит (measureInWindow или
      // фолбэк успели раньше) - не перезаписываем origin, иначе props dx/dy
      // меняются и burst перезапускает анимации посреди праздника.
      const reveal = (origin: Point) => {
        setLetterCelebration((prev) =>
          prev && prev.letter === letter ? prev : { letter, emojis, origin },
        );
        // Skia-салют звёзд из той же точки (каждый верный ответ - новый tick).
        setSkiaBurst((prev) => ({ tick: prev.tick + 1, x: origin.x, y: origin.y }));
      };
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
        setSkiaConfetti((c) => c + 1); // Skia-конфетти на звёздной серии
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
        // Лестница похвалы: ключ поднят выше вместе с praiseMs (длительности
        // таймера раунда и проигрываемая запись совпадают).
        void playActionSound(praiseKey).then((played) => {
          if (!played) reportMissingVoice('action', praiseKey);
        });
      }

      // Пасхалка «золотая буква» (2026-12-07): после обычного праздника -
      // сюрприз поверх: звезда SFX, баннер и +1 ⭐. Баннер ставится
      // последним (редкая коллизия с серией-10 - сюрприз важнее).
      if (isGolden) {
        schedule(() => playSfx('star'), 140);
        showCelebration('✨', 'Волшебная буква! +1 ⭐');
        await addStars(1);
      }

      // Слово на эту букву: эмодзи-бейдж у кнопки + озвучка (задача 3).
      // Раньше это была одна TTS-фраза «ка - Кот!»; теперь имя буквы играет
      // записью (assets/audio/bukvi), а слово - записью из words/, если она
      // есть, иначе TTS. Задержка перед словом - из длительности файла буквы.
      // Перед этим играется похвала файлом (actions/) - старт буквы откладываем
      // на конец ПОХВАЛЫ (длительность ffprobe + 200 мс). entry/praiseMs/
      // letterMs/wordEndMs подняты выше - они нужны таймеру раунда (Фаза 1 v2).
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
        if (en) {
          // Русский перевод после EN-слова (задача владельца 2026-11-24):
          // запись азбуки (RU_TRANSLATION_AUDIO) или TTS ru-RU - у 28 слов
          // пула записи перевода пока нет (перечень en-game/docs/TRANSLATIONS.md).
          // Канал словесный - на EN-слово не налагается (старт после его конца).
          schedule(() => {
            if (voiceSeqRef.current !== seq) return;
            void playRuWordSound(entry.word).then((played) => {
              if (voiceSeqRef.current !== seq) return;
              if (!played) reportMissingVoice('ru', entry.word);
            });
          }, wordEndMs + TRANSLATION_GAP_MS);
          // Окно busy для speakTask (повтор задания в шапке): накрывает конец
          // перевода, чтобы повторенное задание не наложилось на цепочку.
          voiceBusyUntilRef.current = Date.now() + voiceChainMs;
        } else {
          // Окно busy для speakTask следующего раунда (Фаза 1.5): пауза раунда
          // уже дотянула до конца цепочки, поэтому остаток при смене раунда ≈ 0
          // и новое задание говорит сразу, а не ждёт «хвост».
          voiceBusyUntilRef.current =
            Date.now() + praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS + wordDurMs + WORD_TAIL_GAP_MS;
        }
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
      if (trainerLetter) trainerReportError();
      // Отчёт родителю: промах по целевой букве (2026-12-09)
      void reportLetterAnswer(turn ? round.target : letter, false);
      playSfx('wrong');
      if (!turn) showReaction(letter, 'sad');
      // вибрация приходит из playSfx('wrong') - P2-7: явный
      // Haptics.notificationAsync дублировал её один-в-один.
      if (!en) petReward('miss', round.target);
      setPressedWrong(letter);
      setStreak(0);
      if (turn) setRainbowSteps(0);
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      stopActionSound();
      // P2-4: анонс результата скринридеру (веб - скрытый aria-live регион)
      announce('Попробуй ещё');
      // ─── Подсказка после 3 ошибок подряд (задача 9) ───
      const ns = wrongStreak + 1;
      setWrongStreak(ns);
      const hintAfter = turn ? 2 : 3;
      if (ns >= hintAfter) {
        setHintOn(true);
        // P2-8: перезапуск пульса на каждой ошибке ≥ 3 - без инкремента эпохи
        // 4-й и далее неверные тапы не перезапускали затухший пульс.
        setHintEpoch((e) => e + 1);
        // Волна B (B4/Q9): звуковой акцент подсветки - ОДИН раз при переходе
        // в состояние «подсвечена» (ns === 3), не на каждом тапе при серии.
        if (ns === hintAfter) playSfx('bonus');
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

  // ─── Кнопки «Next» / «Repeat» (EN-режим, как в en-game) ───
  // Появляются после верного ответа, когда договорит цепочка «похвала →
  // буква → слово → перевод». «Next» - единственный путь к новому раунду
  // (автопереход в EN убран); «Repeat» заново играет EN слово → перевод.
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
    startRound(round);
  }, [round, startRound]);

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
  // Ряд «Repeat»/«Next» (EN, как в en-game): место резервируется всегда.
  const nextRowH = r.s(58);

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsPadding = paddingH * 2;
  const availW = r.width - optionsPadding;
  // Волна v2 (блок A): ряд «Повторить» удалён из потока - кнопка переехала в
  // шапку; резерв высоты под него сокращён 60 → 20 (воздух под рядом)
  // РСЯ-полоса снизу (все вьюпорты): адаптивный слот (портрет телефона - 320×100,
  // ландшафт - 320×50). Варианты (буквы) ужимаются по высоте полосы - не наезжают на баннер.
  const rsySize = adaptiveRsySize(r, r.isMobilePhone && r.height > r.width);
  // Зазор до полосы - безопасный минимум (владелец 2026-12-04: ребёнок не
  // должен кликнуть баннер случайно; было r.s(8)).
  const rsyGapTop = BANNER_SAFE_GAP;
  const rsyShown = isRsySurfaceEnabled();
  const rsyAreaH = rsyShown ? rsyGapTop + rsySize.height : 0;
  const availH = r.height - topBarH - r.s(20) - rsyAreaH;
  const buttonByW = (availW - optionsGap * 3) / 4;
  // Волна D3: варианты - главный контент, занимают больше доступной высоты
  // (было 0.75; на планшетном портрете варианты были 105×105 в пустоте -
  // теперь растут по высоте, ограничение 240 сохранено: «не арбуз»)
  const buttonByH = availH * 0.85;
  // Резина (владелец 2026-12-04): до 1600 px кап 240 («не арбуз»), на широких
  // окнах кнопки растут до 300 - 4K без пустоты по вертикали.
  const buttonCap = r.width >= 1600 ? 300 : 240;
  // Hot-air balloons need height for the basket. Use two rows on portrait phones.
  const stacked = !en && r.height > r.width && round.options.length > 2;
  const columns = stacked ? 2 : Math.max(1, round.options.length);
  const balloonSize = Math.floor(Math.max(60, Math.min(
    (availW / columns - optionsGap - 2) / 0.76,
    (availH - 12) / Math.max(1, Math.ceil(round.options.length / columns)) * 0.9,
    buttonCap * 1.34,
  )));
  const buttonSize = en ? Math.max(60, Math.min(buttonByW, buttonByH, buttonCap)) : balloonSize;
  const buttonFont = Math.floor(buttonSize * 0.55);

  // «Повторить» icon-only в центре шапки (v2, блок A): размер кнопки ≥ 44
  // (тап-зона), иконка - доля кнопки с lineHeight ≥ fontSize (без «прилипания»)
  const headerRepeatSize = Math.max(44, r.s(r.isSmall ? 44 : 48));
  const headerRepeatIcon = Math.round(headerRepeatSize * 0.45);

  if (soap) {
    return (
      <ScreenBackground preset="game">
        <SafeAreaView style={styles.safeArea}>
          {round.bubble && settingsLoaded && (
            <BubbleBoard
              turn={round.bubble} target={round.target} options={round.options}
              alphabet={activeAlphabet} soundOn={soundOn} fixedTask={fixedTask}
              won={locked} wrong={pressedWrong} misses={wrongStreak} hints={hintEpoch} hint={hintOn}
              reduceMotion={reduceMotion} progress={rainbowSteps} bonus={bonus}
              onPick={handleChoice} onRepeat={repeatTask}
              onHint={() => { setHintOn(true); setHintEpoch(n => n + 1); }}
              onMode={mode => {
                if (answerLockRef.current || fixedTask) return;
                taskVoiceRef.current?.cancel();
                taskSeqRef.current++;
                stopActionSound();
                setPressedWrong(null);
                setWrongStreak(0);
                setHintOn(false);
                setRainbowSteps(0);
                startRound(undefined, mode);
              }}
            />
          )}
          {rsyShown && (
            <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: rsyGapTop }]}>
              <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
            </View>
          )}
          <View style={styles.srLive} aria-live="polite">
            <Text key={liveMsg.n}>{liveMsg.text}</Text>
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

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
      {/* Радиальная волна из точки касания (2026-12-07): absolute на весь
          экран, pointerEvents none; гасит себя за 450 мс; в раунде-сюрпризе
          кольцо золотое (цвет едет в pulse.color) */}
      <RadialPulse
        trigger={pulse.n}
        point={pulse.n > 0 ? { x: pulse.x, y: pulse.y } : null}
        color={pulse.color}
        reduceMotion={reduceMotion}
      />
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
          <View style={[styles.topZoneCenter, {flexDirection:'row', gap: 6}]}>
            <TouchableOpacity style={[styles.headerRepeat, {width:44,height:44}]}
              accessibilityLabel={en ? 'Show letter' : 'Показать букву'} accessibilityRole="button"
              onPress={() => {setHintOn(true); setHintEpoch(n=>n+1);}}>
              <Text style={{fontWeight:'900',fontSize:21,color:APP_THEME.textPrimary}}>{hintOn ? round.target : '💡'}</Text>
            </TouchableOpacity>
            <Animated.View style={repeatPressStyle}>
              <TouchableOpacity
                style={[
                  styles.headerRepeat,
                  { width: headerRepeatSize, height: headerRepeatSize },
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
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Ряд «🔁 Repeat» + «Next» (EN-режим, как в en-game): появляются
            после верного ответа, когда договорит цепочка «похвала → буква →
            слово → перевод». Автоперехода в EN нет - к новому раунду ведёт
            зелёная «Next». Место занято всегда - варианты не сдвигаются.
            RU: ряд не монтируется вовсе (прежде). */}
        {en && (
          <View style={[styles.nextRow, { height: nextRowH }]}>
            {awaitingNext && (
              <>
                {correctWord && (
                  <TouchableOpacity
                    style={styles.rewardRepeatButton}
                    onPress={handleRepeatReward}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Repeat: english word and translation"
                  >
                    <Text style={styles.nextButtonText}>🔁 Repeat</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.nextButton}
                  onPress={handleNext}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Next, next task"
                >
                  <Text style={styles.nextButtonText}>Next →</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        <View
          style={[
            styles.optionsRow,
            stacked && { flexWrap: 'wrap', alignContent: 'center', rowGap: optionsGap },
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
                style={stacked ? { width: '50%', alignItems: 'center' } : undefined}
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
                  balloon={!en}
                  balloonOffset={round.options[0].charCodeAt(0)}
                  size={buttonSize}
                  font={buttonFont}
                  gap={optionsGap}
                  baseColor={LETTER_COLORS[letter] || OPTION_COLOR_NORMAL /* = APP_THEME.accentYellow */}
                  reduceMotion={reduceMotion}
                  hint={hintOn && letter === round.target}
                  hintEpoch={hintEpoch}
                  word={pressedRight === letter ? correctWord : null}
                  showWordText={en}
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

        {/* РСЯ-полоса снизу: sibling после ряда букв, место занято всегда. */}
        {rsyShown && (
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

        {/* Skia-салют из точки угаданной кнопки (волна 3): сам снимается
            через ~1.5 с, pointerEvents none. При reduceMotion не монтируется. */}
        {!reduceMotion && (
          <SkiaStarBurst trigger={skiaBurst.tick} x={skiaBurst.x} y={skiaBurst.y} reduceMotion={reduceMotion} />
        )}
        {/* Skia-конфетти на вехе «+1 ⭐» за серию 10 (волна 3). */}
        {!reduceMotion && <SkiaConfetti trigger={skiaConfetti} reduceMotion={reduceMotion} />}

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
    // Круглая, как остальные кнопки шапки (на Android без borderRadius
    // рисовалась белым квадратом - находка аудита RuStore 2026-12-10)
    borderRadius: 999,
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

  // Ряд «🔁 Repeat» + «Next» (EN-режим, как в en-game): место занято
  // всегда, кнопки появляются после конца цепочки озвучки награды.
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
  // «Repeat» - повторить EN слово → перевод (белая с зелёной рамкой).
  rewardRepeatButton: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentGreen,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: SIZES.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  nextButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },

  // РСЯ-полоса снизу (высота из rsyAreaH)
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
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
