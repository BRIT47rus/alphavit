import { Speech } from '../utils/speech';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у видео-реакций
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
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
  stopLetterSound,
  stopWordSound,
  stopActionSound,
} from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { LETTER_DURATIONS_MS, getWordDuration } from '../utils/letterAudio';
import { getActionAudioDuration } from '../utils/actionAudio';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import {
  addStars,
  getStars,
  getSettings,
  isLetterInRange,
  LetterRange,
  getBestScores,
  updateBestScore,
} from '../utils/storage';

const FULL_ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

const LETTER_SOUNDS: { [key: string]: string } = {
  А: 'а',
  Б: 'бэ',
  В: 'вэ',
  Г: 'гэ',
  Д: 'дэ',
  Е: 'е',
  Ё: 'ё',
  Ж: 'жэ',
  З: 'зэ',
  И: 'и',
  Й: 'й',
  К: 'ка',
  Л: 'эль',
  М: 'эм',
  Н: 'эн',
  О: 'о',
  П: 'пэ',
  Р: 'эр',
  С: 'эс',
  Т: 'тэ',
  У: 'у',
  Ф: 'эф',
  Х: 'ха',
  Ц: 'цэ',
  Ч: 'че',
  Ш: 'ша',
  Щ: 'ща',
  Ъ: 'твёрдый знак',
  Ы: 'ы',
  Ь: 'мягкий знак',
  Э: 'э',
  Ю: 'ю',
  Я: 'я',
};

type Round = { target: string; options: string[] };

/** Пауза между концом записи имени буквы и словом на неё. */
const WORD_AFTER_LETTER_GAP_MS = 150;
/**
 * Fallback-длительность слова (TTS — слова нет в `WORD_DURATIONS_MS`): пока
 * слово звучит, задание следующего раунда не начинает говорить — иначе
 * Speech.stop() обрезало бы его на середине. Для записанных слов длительность
 * берётся из карты (ffprobe) + пауза ниже.
 */
const WORD_TAIL_MS = 1000;
/** Пауза после конца записи слова, прежде чем задание следующего раунда заговорит. */
const WORD_TAIL_GAP_MS = 200;
/** Параметры для TTS-фолбэка слова (раньше — общая фраза «ка — Кот!»). */
const WORD_SPEECH = { language: 'ru-RU', pitch: 1.15, rate: 0.95 };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const OPTION_COLOR_NORMAL = APP_THEME.accentYellow;
const OPTION_COLOR_WRONG = APP_THEME.accentRed;
const OPTION_COLOR_RIGHT = APP_THEME.accentGreen;

// Видео-реакции: кружок над выбранной кнопкой (успех / ошибка)
const SUCCESS_VIDEO = require('../../assets/images/events/success.mp4');
const SAD_VIDEO = require('../../assets/images/events/sad.mp4');
const REACTION_SHOW_MS = 1500;

/* ─── Взрыв искр: 6 эмодзи разлетаются от центра кнопки (задача 5) ───
   Монтируется только при верном ответе — старт анимации на mount. */
const BURST_CHARS = ['✨', '⭐', '🎉'];

function SparkFlake({
  progress,
  angle,
  travel,
  char,
  fontSize,
}: {
  progress: SharedValue<number>;
  angle: number;
  travel: number;
  char: string;
  fontSize: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6, 1], [1, 0.9, 0]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, Math.cos(angle) * travel]) },
      { translateY: interpolate(progress.value, [0, 1], [0, Math.sin(angle) * travel]) },
      { scale: interpolate(progress.value, [0, 0.4, 1], [0.4, 1.15, 0.6]) },
    ],
  }));
  return (
    <Animated.Text pointerEvents="none" style={[styles.sparkFlake, { fontSize }, style]}>
      {char}
    </Animated.Text>
  );
}

function SparkBurst({ travel, fontSize }: { travel: number; fontSize: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    // 700 мс, easing.out(quad) — как «полёт» искр в других играх
    progress.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) });
  }, [progress]);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <SparkFlake
          key={i}
          progress={progress}
          angle={(Math.PI * 2 * i) / 6}
          travel={travel}
          char={BURST_CHARS[i % BURST_CHARS.length]}
          fontSize={fontSize}
        />
      ))}
    </>
  );
}

/* ─── Анимированная кнопка варианта (каскад + цвет + тряска + пружинка + искры) ─── */
function AnimatedOptionButton({
  letter,
  index,
  isWrong,
  isRight,
  size,
  font,
  gap,
  onPress,
  baseColor,
  reduceMotion,
  hint,
  word,
}: {
  letter: string;
  index: number;
  isWrong: boolean;
  isRight: boolean;
  size: number;
  font: number;
  gap: number;
  onPress: () => void;
  /** Цвет кнопки по букве (LETTER_COLORS), фолбэк — жёлтый (задача 4) */
  baseColor: string;
  /** «Уменьшить движение» — без тряски, искр и пульса */
  reduceMotion: boolean;
  /** true после 3 ошибок подряд — пульсируем, показывая правильный вариант (задача 9) */
  hint: boolean;
  /** Слово на букву — эмодзи-бейдж у правильной кнопки при верном ответе (задача 3) */
  word: WordEntry | null;
}) {
  const enterScale = useSharedValue(0);
  const enterOpacity = useSharedValue(0);
  const pressScale = useSharedValue(1);
  const colorProgress = useSharedValue(0); // 0 = normal, 1 = wrong, 2 = right
  const shake = useSharedValue(0); // тряска при ошибке (задача 2)
  const hintScale = useSharedValue(1); // пульс подсказки (задача 9)
  const badgeScale = useSharedValue(0); // появление бейджа слова (задача 3)
  const safeHaptic = useSafeHaptic();

  // Каскадное появление при монтировании (key = letter → remount при новом раунде)
  useEffect(() => {
    const delay = index * 80;
    enterScale.value = withDelay(delay, withSpring(1, { damping: 8, stiffness: 200 }));
    enterOpacity.value = withDelay(delay, withTiming(1, { duration: 220 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter]);

  // Плавный переход цвета и масштаба при wrong / right (+ тряска при ошибке)
  useEffect(() => {
    if (isWrong) {
      colorProgress.value = withTiming(1, { duration: 200 });
      pressScale.value = withTiming(0.94, { duration: 150 });
      // тряска влево-вправо; при reduceMotion остаётся только смена цвета
      if (!reduceMotion) {
        shake.value = withSequence(
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(-6, { duration: 50 }),
          withTiming(0, { duration: 50 }),
        );
      }
    } else if (isRight) {
      colorProgress.value = withTiming(2, { duration: 200 });
      pressScale.value = withTiming(1.08, { duration: 150 });
    } else {
      colorProgress.value = withTiming(0, { duration: 200 });
      pressScale.value = withTiming(1, { duration: 150 });
    }
  }, [isWrong, isRight, colorProgress, pressScale, shake, reduceMotion]);

  // Бейдж слова: пружинка 0 → 1 при верном ответе
  useEffect(() => {
    if (isRight && word) {
      badgeScale.value = reduceMotion ? 1 : withSpring(1, { damping: 6, stiffness: 220 });
    } else {
      badgeScale.value = 0;
    }
  }, [isRight, word, badgeScale, reduceMotion]);

  // Пульс подсказки: scale 1 → 1.15 → 1, три цикла
  useEffect(() => {
    if (hint && !reduceMotion) {
      hintScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 300, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 300, easing: Easing.inOut(Easing.quad) }),
        ),
        // первый прогон + 2 повтора = 3 цикла
        2,
        false,
      );
    } else if (!hint) {
      hintScale.value = withTiming(1, { duration: 120 });
    }
  }, [hint, reduceMotion, hintScale]);

  const animStyle = useAnimatedStyle(() => {
    const bg = interpolateColor(
      colorProgress.value,
      [0, 1, 2],
      [baseColor, OPTION_COLOR_WRONG, OPTION_COLOR_RIGHT],
    );
    return {
      width: size,
      height: size,
      borderRadius: size * 0.28,
      marginHorizontal: gap / 2,
      backgroundColor: bg,
      transform: [
        { translateX: shake.value },
        { scale: enterScale.value * pressScale.value * hintScale.value },
      ],
      opacity: enterOpacity.value,
    };
  });

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={() => {
        // отклик на касание: щелчок + лёгкая вибрация + пружинка (задачи 1, 8)
        playSfx('click');
        safeHaptic(Haptics.ImpactFeedbackStyle.Light);
        pressScale.value = withSpring(0.94, { damping: 10, stiffness: 300 });
      }}
      onPressOut={() => {
        // отпускаем — но не в 1, а в масштаб текущего состояния,
        // чтобы не «съедать» ужимание ошибки / увеличение успеха
        const target = isWrong ? 0.94 : isRight ? 1.08 : 1;
        pressScale.value = withSpring(target, { damping: 10, stiffness: 300 });
      }}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Буква ${letter}`}
    >
      <Animated.View style={[styles.optionButtonBase, animStyle]}>
        <Text style={[styles.optionText, { fontSize: font }]}>{letter}</Text>

        {/* эмодзи слова у правильной кнопки (задача 3) */}
        {isRight && word ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.wordBadge,
              {
                top: -font * 0.5,
                right: -font * 0.28,
                width: font * 0.66,
                height: font * 0.66,
                borderRadius: font * 0.33,
              },
              badgeStyle,
            ]}
          >
            <Text style={{ fontSize: font * 0.4 }}>{word.emoji}</Text>
          </Animated.View>
        ) : null}

        {/* взрыв искр (задача 5) */}
        {isRight && !reduceMotion ? (
          <SparkBurst travel={Math.max(44, size * 0.5)} fontSize={font * 0.34} />
        ) : null}
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function GameScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const safeHaptic = useSafeHaptic();
  const { schedule } = useTimers();

  const [activeAlphabet, setActiveAlphabet] = useState<string[]>(FULL_ALPHABET);
  const [round, setRound] = useState<Round>(() => ({
    target: FULL_ALPHABET[Math.floor(Math.random() * FULL_ALPHABET.length)],
    options: [],
  }));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [totalStars, setTotalStars] = useState(0);
  const [pressedWrong, setPressedWrong] = useState<string | null>(null);
  const [pressedRight, setPressedRight] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ emoji: string; text: string } | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [bestStreak, setBestStreak] = useState(0);
  // Ошибки подряд: с 3-й подсвечиваем правильную кнопку (задача 9)
  const [wrongStreak, setWrongStreak] = useState(0);
  const [hintOn, setHintOn] = useState(false);
  // Слово на угаданную букву — эмодзи-бейдж + озвучка «ка — Кот!» (задача 3)
  const [correctWord, setCorrectWord] = useState<WordEntry | null>(null);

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
  // раунда ждёт — иначе Speech.stop() обрезал бы запись на середине.
  const voiceBusyUntilRef = useRef(0);
  // Токен отложенного задания: повторный вызов speakTask отменяет прошлый.
  const taskSeqRef = useRef(0);
  // Текущая голосовая последовательность задания («Найди букву» + буква):
  // cleanup экрана её отменяет, чтобы фраза не дочитывалась в меню.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);

  // ─── Reanimated: celebrationScale / прогресс до звезды ───
  const celebrationScale = useSharedValue(0);
  const celebrationOpacity = useSharedValue(0);

  const celebrationAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: celebrationScale.value }],
    opacity: celebrationOpacity.value,
    // Тень-свечение больше не анимируется отдельно: общий opacity баннера
    // 0→1 уже «проявляет» boxShadow (старый shadowOpacity в worklet
    // несовместим с boxShadow и давал deprecation-варнинг на web)
  }));

  // Прогресс до следующей звезды: 0–5 → ⭐, 5–10 → 🌟 (задача 6)
  const streakGoal = streak < 5 ? 5 : 10;
  const streakFrac = Math.min(streak, streakGoal) / streakGoal;
  const progressTrackW = Math.min(r.width * 0.55, r.s(320));
  const barProgress = useSharedValue(0);

  useEffect(() => {
    const target = streakFrac * progressTrackW;
    barProgress.value = reduceMotion
      ? target
      : withTiming(target, { duration: 350, easing: Easing.out(Easing.quad) });
  }, [streakFrac, progressTrackW, reduceMotion, barProgress]);

  const barStyle = useAnimatedStyle(() => ({ width: barProgress.value }));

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

        setRound(generateRound());

        const st = await getStars();
        setTotalStars(st);

        const best = await getBestScores();
        setBestStreak(best.gameStreak ?? 0);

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
        setPressedRight(null);
        setPressedWrong(null);
        setCorrectWord(null);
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
    }, [generateRound]),
  );

  const speakTask = useCallback(
    (letter: string) => {
      // Задание — склейка двух записей: «Найди букву» (actions/) + имя буквы
      // (bukvi/). Раньше это был один TTS-вызов «Найди букву ка», и записанные
      // фразы в нём не участвовали. Если слово предыдущего раунда ещё звучит
      // файлом, начинаем после него (voiceBusyUntilRef).
      const seq = ++taskSeqRef.current;
      const speakNow = () => {
        if (taskSeqRef.current !== seq) return;
        voiceBusyUntilRef.current = 0;
        // playVoiceSequence сам глушит каналы и TTS — один голосовой поток.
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
      if (!played) Speech.speak(word, WORD_SPEECH);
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
      // без движения — баннер сразу в конечном состоянии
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
    setTimeout(() => {
      celebrationOpacity.value = withTiming(0, { duration: 300 });
      setTimeout(() => setCelebration(null), 300);
    }, 1500);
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

    if (letter === round.target) {
      setPressedRight(letter);
      // видео-реакция: успех над правильной кнопкой
      showReaction(letter, 'success');
      // вибрация «успех» (задача 1)
      safeHaptic(Haptics.ImpactFeedbackStyle.Medium);
      // верный ответ — ошибки и подсказка сброшены (задача 9)
      setWrongStreak(0);
      setHintOn(false);
      const newStreak = streak + 1;
      setStreak(newStreak);
      setScore((s) => s + 1);

      // Новый раунд ставим до await ниже: даже если сохранение звёзд/рекорда
      // упадёт, раунд обязан смениться и снять блокировку ответа.
      const roundTimer = setTimeout(() => {
        roundTimerRef.current = null;
        answerLockRef.current = false;
        setPressedRight(null);
        setCorrectWord(null);
        setWrongStreak(0); // новый раунд — счётчик ошибок чистим (задача 9)
        setHintOn(false);
        setRound(generateRound(round.target));
      }, 1200);
      roundTimerRef.current = roundTimer;

      const result = await updateBestScore('gameStreak', newStreak, 'max');
      if (result.updated) setBestStreak(result.current);

      if (newStreak === 5) {
        playSfx('star');
        const total = await addStars(1);
        setTotalStars(total);
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        void playActionSound('otlichnotypoluchaeshzvezdu').then((played) => {
          if (!played) {
            Speech.speak('Отлично! Ты получаешь звезду!', {
              language: 'ru-RU',
              pitch: 1.3,
              rate: 1.0,
            });
          }
        });
        showCelebration('⭐', '+1 звезда!');
      } else if (newStreak === 10) {
        playSfx('star');
        const total = await addStars(1);
        setTotalStars(total);
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        void playActionSound('votetodaesheodnazvezda').then((played) => {
          if (!played) {
            Speech.speak('Вот это да! Ещё одна звезда!', {
              language: 'ru-RU',
              pitch: 1.3,
              rate: 1.0,
            });
          }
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
          if (!played) {
            Speech.speak('Молодец!', {
              language: 'ru-RU',
              pitch: 1.3,
              rate: 1.0,
            });
          }
        });
      }

      // Слово на эту букву: эмодзи-бейдж у кнопки + озвучка (задача 3).
      // Раньше это была одна TTS-фраза «ка — Кот!»; теперь имя буквы играет
      // записью (assets/audio/bukvi), а слово — записью из words/, если она
      // есть, иначе TTS. Задержка перед словом — из длительности файла буквы.
      // Перед этим играется похвала файлом (actions/) — старт буквы откладываем
      // на конец ПОХВАЛЫ (длительность ffprobe + 200 мс). Раньше старт был
      // фиксированный 800 мс, и файл «Отлично! Ты получаешь звезду!» (2.64 с)
      // перерезался бы буквой.
      const entry = pickRandomWord(letter);
      setCorrectWord(entry);
      if (entry) {
        const seq = ++voiceSeqRef.current;
        const letterMs = LETTER_DURATIONS_MS[letter] ?? 700;
        let praiseMs = 800;
        if (newStreak === 5) {
          praiseMs = (getActionAudioDuration('otlichnotypoluchaeshzvezdu') ?? 800) + 200;
        } else if (newStreak === 10) {
          praiseMs = (getActionAudioDuration('votetodaesheodnazvezda') ?? 800) + 200;
        } else {
          praiseMs = (getActionAudioDuration('molodec') ?? 800) + 200;
        }
        schedule(() => {
          if (voiceSeqRef.current !== seq) return;
          void playLetterSound(letter).then((played) => {
            if (voiceSeqRef.current !== seq) return;
            if (!played) {
              Speech.speak(LETTER_SOUNDS[letter], WORD_SPEECH);
            }
          });
        }, praiseMs);
        schedule(() => {
          if (voiceSeqRef.current !== seq) return;
          playWordStep(entry.word);
        }, praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS);
        // Запас до задания следующего раунда: длительность записи из карты
        // (ffprobe, R6-03) + пауза. Раньше были константные 1000 мс — «голубь»
        // (1.36 с) и «вертолёт» (1.12 с) обрезались бы сейчас, когда записи
        // в пуле (`LETTER_WORDS`) это ловилось впритык (арбуз 1.04 с — минус 40 мс).
        const wordTailMs = (getWordDuration(entry.word) ?? WORD_TAIL_MS) + WORD_TAIL_GAP_MS;
        voiceBusyUntilRef.current =
          Date.now() + praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS + wordTailMs;
      }
    } else {
      playSfx('wrong');
      showReaction(letter, 'sad');
      // вибрация «ошибка» (задача 1)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setPressedWrong(letter);
      setStreak(0);
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      stopActionSound();
      void playActionSound('poprobuiwshe').then((played) => {
        if (!played) {
          Speech.speak('Попробуй ещё', {
            language: 'ru-RU',
            pitch: 1.0,
            rate: 1.0,
          });
        }
      });

      // ─── Подсказка после 3 ошибок подряд (задача 9) ───
      const ns = wrongStreak + 1;
      setWrongStreak(ns);
      if (ns >= 3) {
        setHintOn(true);
        schedule(() => {
          Speech.stop();
          stopActionSound();
          void playActionSound('poprobuiwshevotetabukva').then((played) => {
            if (!played) {
              Speech.speak('Попробуй ещё, вот эта буква', {
                language: 'ru-RU',
                pitch: 1.1,
                rate: 0.9,
              });
            }
          });
        }, 600);
      }

      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = setTimeout(() => {
        wrongTimerRef.current = null;
        setPressedWrong(null);
      }, 700);
      // Ошибка раунд не меняет — следующую попытку разрешаем сразу
      answerLockRef.current = false;
    }
  };

  const repeatTask = () => {
    playSfx('click');
    speakTask(round.target);
  };

  const isOnRecord = streak > 0 && streak >= bestStreak;

  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsPadding = paddingH * 2;
  const availW = r.width - optionsPadding;
  const availH = r.height - topBarH - r.s(60);
  const buttonByW = (availW - optionsGap * 3) / 4;
  const buttonByH = availH * 0.75;
  const buttonSize = Math.max(60, Math.min(buttonByW, buttonByH, 240));
  const buttonFont = Math.floor(buttonSize * 0.55);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 60 : 75);
  const scoreValueSize = r.s(r.isSmall ? 17 : 21); // ×1.3 — подписей нет, числа стали крупнее (задача 7)

  const repeatBtnPaddingH = r.s(r.isSmall ? 10 : 14);
  const repeatBtnPaddingV = r.s(r.isSmall ? 5 : 7);
  const repeatIconSize = r.s(r.isSmall ? 15 : 18);
  const repeatTextSize = r.s(r.isSmall ? 11 : 13);
  const hintSize = r.s(r.isSmall ? 12 : 14);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          {/* Эмодзи + крупное число без подписей — дети 2–7 не читают (задача 7) */}
          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(12),
                marginHorizontal: r.s(3),
                backgroundColor: APP_THEME.accentBlue,
              },
            ]}
          >
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.surface }]}>
              ✅ {score}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(12),
                marginHorizontal: r.s(3),
                backgroundColor: APP_THEME.accentOrange,
              },
            ]}
          >
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textDark }]}
            >
              🔥 {streak}
              {isOnRecord ? ' 🏅' : ''}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(12),
                marginHorizontal: r.s(3),
                backgroundColor: APP_THEME.accentGold,
              },
            ]}
          >
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textDark }]}
            >
              🏅 {bestStreak}
            </Text>
          </View>

          <MusicButton />
        </View>

        <View
          style={[
            styles.taskRow,
            {
              marginTop: r.s(4),
              paddingHorizontal: paddingH,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.repeatButton,
              {
                paddingHorizontal: repeatBtnPaddingH,
                paddingVertical: repeatBtnPaddingV,
                borderRadius: r.s(22),
                marginRight: r.s(12),
              },
            ]}
            onPress={repeatTask}
          >
            <Text style={{ fontSize: repeatIconSize, marginRight: r.s(5) }}>🔊</Text>
            <Text
              style={{
                fontSize: repeatTextSize,
                color: APP_THEME.textPrimary,
                fontWeight: '600',
              }}
            >
              Повторить
            </Text>
          </TouchableOpacity>

          <Text style={[styles.hint, { fontSize: hintSize }]}>Нажми на правильную букву</Text>
        </View>

        {/* Прогресс до следующей звезды (задача 6) */}
        <View style={[styles.progressWrap, { marginTop: r.s(6), paddingHorizontal: paddingH }]}>
          <View
            style={[
              styles.progressTrack,
              { width: progressTrackW, height: r.s(12), borderRadius: r.s(6), marginRight: r.s(10) },
            ]}
          >
            <Animated.View
              style={[styles.progressFill, { borderRadius: r.s(6), height: '100%' }, barStyle]}
            />
          </View>
          <Text style={[styles.progressLabel, { fontSize: hintSize }]}>
            {streak}/{streakGoal} до {streakGoal === 5 ? '⭐' : '🌟'}
          </Text>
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
          {round.options.map((letter, index) => (
            <View
              key={letter}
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
                size={buttonSize}
                font={buttonFont}
                gap={optionsGap}
                baseColor={LETTER_COLORS[letter] || OPTION_COLOR_NORMAL /* = APP_THEME.accentYellow */}
                reduceMotion={reduceMotion}
                hint={hintOn && letter === round.target}
                word={pressedRight === letter ? correctWord : null}
                onPress={() => handleChoice(letter)}
              />
            </View>
          ))}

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
              <Text
                style={{
                  fontSize: Math.round(r.s(r.isSmall ? 22 : 28) * 0.4),
                  color: APP_THEME.surface,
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

  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  hint: { color: APP_THEME.textSecondary },

  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: APP_THEME.accentGold,
  },
  progressLabel: { color: APP_THEME.textSecondary, fontWeight: '600' },

  optionsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionButtonBase: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  // Буква на пастельной плитке: тёмный `textOnAccent` (3.9–9.5:1), белый давал 1.7–4.2:1.
  // На вспышках «верно/неверно» (accentGreen/accentRed) тёмный тоже читается (8.2/5.9:1).
  optionText: { fontWeight: 'bold', color: APP_THEME.textOnAccent },

  // Бейдж эмодзи слова у правильной кнопки (задача 3)
  wordBadge: {
    position: 'absolute',
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  // Искра «взрыва» — летит от центра кнопки transform-ами (задача 5)
  sparkFlake: {
    position: 'absolute',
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
  celebrationText: { fontWeight: 'bold', color: APP_THEME.surface },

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
