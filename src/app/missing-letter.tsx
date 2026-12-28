import { Speech } from '../utils/speech';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у видео-реакций
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import { FoundKey, LetterKey } from '../components/missingLetter/LetterKey';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import AdBanner from '../components/AdBanner';
import { useSubscriptionActive } from '../utils/subscription';
// Заглушка под РСЯ-баннер (волна missing-letter-rsy, 2026-11-17): портрет
// телефона + планшеты. Существующий AdBanner (Яндекс, волна D) на этих
// вьюпортах НЕ рендерится - иначе два баннера и лишний setBannerVisible.
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import AttachedCat from '../components/mascot/AttachedCat';
import PemuchkaButton from '../components/PemuchkaButton';
import { isYandexPlatform } from '../utils/yandex';
import { reportLetterAnswer } from '../utils/letterStats';
import { SkiaConfettiOnDemand as Confetti, SkiaStarBurstOnDemand as SkiaStarBurst } from '../components/skia/SkiaEffects';
// Праздник верного ответа (порт game v2): burst и ambient - переиспользуем
// компоненты из components/game (не дублируем), эмодзи - из LETTER_WORDS.
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';
import AmbientEmoji from '../components/game/AmbientEmoji';
// Диско-фон победы (общий, волна game 2026-11-16): 5 градиентных кругов
// вращаются за контентом при верном ответе.
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import FlowButton from '../components/common/FlowButton';
import { pickEmojisForLetter } from '../utils/gameCelebration';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
// expo-image: плейсхолдер вместо «дыры» в карточке-рамке при загрузке картинки
import { Image } from 'expo-image';
import { useReduceMotion } from '../utils/motion';
import { LETTER_COLORS } from '../utils/studyColors';
import { alphabetFor } from '../data/alphabetByLang';
import { playSfx, refreshSoundSettings, playWordSound, playRuWordSound, stopWordSound, stopLetterSound, playActionSound, stopActionSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { getRuTranslation, getRuTranslationDuration } from '../utils/ruWordAudio';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';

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
  AccessibilityInfo,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { addStars, incrementBestScore, updateBestScore } from '../utils/storage';
import { getWordDuration } from '../utils/letterAudio';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';

// Данные пузлов разнесены 2026-11-09 в src/data/missingLetterPuzzles.ts
// (тип Puzzle + PUZZLES); поведение не изменено. shuffle - общий
// Fisher–Yates из utils/randomize (была локальная копия).
import { puzzlesFor } from '../data/missingLetterPuzzles';
import { useLang } from '../i18n/language';
import { shuffle } from '../utils/randomize';

// PUZZLES - импорт (см. выше)
type Option = { id: number; letter: string; isCorrect: boolean };

let nextId = 1;

// Праздник верного ответа (порт game v2 → missing-letter, 2026-11-13):
// хронометраж цепочки озвучки и клампы паузы до нового пузла.
/** Старт слова-награды после «Молодца» (schedule в handleOptionTap). */
const WORD_START_MS = 1100;
/** Запас длительности TTS-слова (нет в WORD_DURATIONS_MS - сейчас САМОЛЁТ). */
const TTS_WORD_TAIL_MS = 1000;
/** EN (как в en-game): пауза между концом EN-слова и русским переводом. */
const TRANSLATION_GAP_MS = 150;
/** Буфер на «хвост» звука после конца озвучки (VOICE_TAIL_BUFFER_MS в game). */
const VOICE_TAIL_BUFFER_MS = 200;

// Праздничный «диско»-фон (блок E, волна 2026-11-16 - как в game): 5 кругов,
// оборот 360° за 1200 мс. Цвета - токены (accentBlue/Purple/Gold/Green/Yellow).
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentYellow,
] as const;

/** DEV-предупреждение: записи нет - тишина, TTS-подмены нет (политика snake/memory/build-word). */
function reportMissingVoice(kind: 'word' | 'action' | 'ru', key: string): void {
  if (__DEV__) console.warn(`[missing-letter] нет mp3: ${kind}/${key}`);
}

// Видео-реакции: кружок слева от собираемого слова при ответе (успех / ошибка)
const SUCCESS_VIDEO = require('../../assets/images/events/success.mp4');
const SAD_VIDEO = require('../../assets/images/events/sad.mp4');
const REACTION_SHOW_MS = 1500;

// Интерполяция тряски кешируется по самому Animated.Value: значения опций пересоздаются
// при новом наборе, поэтому ключ по id не подходит (иначе узел создавался бы на каждом рендере)
const shakeTranslateCache = new WeakMap<Animated.Value, Animated.AnimatedInterpolation<number>>();

function shakeTranslate(value: Animated.Value): Animated.AnimatedInterpolation<number> {
  let translate = shakeTranslateCache.get(value);
  if (!translate) {
    translate = value.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] });
    shakeTranslateCache.set(value, translate);
  }
  return translate;
}

export default function MissingLetterScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // Случайный порядок пузлов на каждую сессию: первая карточка не всегда КОТ.
  // shuffle - общий из utils/randomize (используется ещё и для вариантов ответа).
  const lang = useLang();
  // EN-режим: перевод после EN-слова + кнопка «🔁 Repeat» (как в en-game).
  const en = lang === 'en';
  const [shuffledPuzzles] = useState(() => shuffle(puzzlesFor(lang)));
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [options, setOptions] = useState<Option[]>([]);
  const [solved, setSolved] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  // Подряд идущие ошибки: с 2-й включаем подсветку правильного варианта + голосовую подсказку
  const [hinted, setHinted] = useState(false);
  const [wrongStreak, setWrongStreak] = useState(0);
  // Серия правильных ответов подряд (задача 2)
  const [streak, setStreak] = useState(0);
  // Праздник верного ответа (порт game v2, Фазы 1–2): эмодзи буквы летят от
  // центра угаданного варианта (FlyingEmojiBurst). null - вне праздника.
  const [letterCelebration, setLetterCelebration] = useState<{
    letter: string;
    emojis: string[];
    origin: { x: number; y: number }; // центр угаданного варианта в координатах окна
  } | null>(null);
  // Ambient-эмодзи пузла (порт game v2, Фаза 3): одно эмодзи буквы плывёт
  // через экран, пока ребёнок ищет ответ. null - нет эмодзи в словаре.
  const [ambientEmoji, setAmbientEmoji] = useState<{
    letter: string;
    emoji: string;
  } | null>(null);
  // Праздничный диско-фон (блок E, волна 2026-11-16): монтируется на верный
  // ответ, снимает себя по onDone (1200 мс; reduceMotion - статичный слой
  // 400 мс). Максимум один: верный ответ блокирует варианты до нового пузла
  // (solved + navigatingRef), повторный запуск внутри праздника невозможен -
  // кулдаун 500 мс покрыт паузой ≥ 2000 мс до следующего пузла.
  const [discoOn, setDiscoOn] = useState(false);
  // Праздничная цепочка озвучки ещё играет («Молодец!» → слово; награды
  // серии). Кнопка «Далее» появляется, когда она договорит: раньше здесь
  // был автопереход к новому пузлу (задача владельца 2026-12-02 - переход
  // только по зелёной «Далее», как в EN-версии).
  const [celebrating, setCelebrating] = useState(false);
  // Анонс результата скринридерам (P2-4 из game): счётчик в key региона -
  // одинаковый анонс подряд («Попробуй ещё» дважды) обязан перечитаться.
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  // Триггер конфетти для серии 5+ и финальной модалки (задача 2, 9)
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  // Skia-салют звёзд из точки верного ответа (волна 3, паттерн game v2).
  const [skiaBurst, setSkiaBurst] = useState({ tick: 0, x: 0, y: 0 });
  // Финальная модалка после 10 правильных (задача 9)
  const [showSummary, setShowSummary] = useState(false);

  // Видео-реакция слева от слова (успех / ошибка)
  const [reactionVideo, setReactionVideo] = useState<{
    type: 'success' | 'sad';
  } | null>(null);
  const reactionOpacity = useSharedValue(0);
  const reactionScale = useSharedValue(0.8);
  const pendingReactionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Индекс пропущенной буквы выбирается случайно при каждом показе пузла -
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
  // Праздник: фейд неправильных вариантов и пружинка угаданного (порт Фазы 1
  // из game). RN Animated - паттерн соседних shakeAnims/pressScales: значения
  // создаются в рендере по opt.id (id уникальны - nextId++), хуки в map нельзя.
  const celebAnimsRef = useRef<Record<number, { fade: Animated.Value; scale: Animated.Value }>>({});
  // Обёртки вариантов: measureInWindow даёт центр угаданного для burst (Фаза 2).
  // Хранится узел как unknown: тайпинги ref Animated.View на web и native
  // расходятся (ReactNativeElement / View | LegacyRef<View>), вызов -
  // по утиному признаку measureInWindow (см. handleOptionTap).
  const correctKeyRef = useRef<View>(null);
  const optionViewRefs = useRef<Record<number, unknown>>({});

  const navigatingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Слово-награда сыграла записью. Побуквенное TTS убрано 2026-11-02, так что
  // флаг больше никем не читается - ref оставлен под Wave 2 (опциональное
  // побуквенное в настройках родителя). Заготовка Wave 2: опция «побуквенно»
  // через Settings. Сейчас не читается (P3-2 ревью 2026-11-02).
  const wordFilePlayedRef = useRef(false);
  // Слово-награда последнего верного ответа (для паузы перед «Какая буква
  // потерялась?» в новом пузле - R6-01). Стирается эффектом при смене пузла
  // и в handleSkip.
  const rewardWordRef = useRef('');
  // Голосовые последовательности (фраза пузла / подсказка «Потерялась буква» +
  // буква): cleanup экрана их отменяет, чтобы фраза не дочитывалась в меню.
  const startVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const hintVersion = useRef(0);
  const hintVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  // Повтор останавливается при смене слова и уходе с экрана.
  const repeatVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  // Живые ссылки для PanResponder (P1-1 ревью 2026-11-02): PanResponder создаётся
  // один раз и замыкает значения первого рендера, поэтому goNextPuzzle / reduceMotion /
  // showSummary читаем из refs - актуальные на момент свайпа.
  const goNextRef = useRef<() => void>(() => {});
  const reduceMotionRef = useRef(reduceMotion);
  const showSummaryRef = useRef(showSummary);
  // Фраза «Потерялась буква» играет только при первом входе в игру
  // (первое открытие экрана в сессии) и по 💡. При смене пузла - нет
  // (запрос владельца 2026-11-02). В blur-модуле не сбрасывается: «один
  // раз за сессию экрана» - поворот по умолчанию, повтор при возврате
  // с других экранов - отдельное решение владельца.
  const firstEntryDoneRef = useRef(false);
  // Экран открыт (useFocusEffect). Монтирование prefetch-ом фокуса не даёт:
  // фраза первого входа не должна звучать из скрытого экрана.
  const screenFocusedRef = useRef(false);

  // ─── Тап по карточке-картинке → слово (запрос владельца 2026-11-13) ───
  // PanResponder создаётся один раз, поэтому обработчик тапа и состояние
  // «сейчас говорит стартовая фраза» живут в refs (паттерн goNextRef).
  const cardTapRef = useRef<() => void>(() => {});
  // Момент старта касания - тап отличается от свайпа по dx/dy/dt.
  const tapStartRef = useRef<{ t: number } | null>(null);
  // «Потерялась буква» ещё звучит (первый вход): тап по карточке молчит,
  // чтобы слово не наложилось на стартовую фразу. 0 - не играет.
  const startVoiceBusyUntilRef = useRef(0);
  // solved в замыкании PanResponder был бы значением первого рендера.
  const solvedRef = useRef(solved);

  // ─── Reanimated shared values для новых анимаций ─────
  // Свайп эмодзи (задача 6)
  const swipeTranslateX = useSharedValue(0);
  // P3-2 (ревью 2026-11-02): мёртвый buttonScales удалён - нажатия кнопок
  // вариантов живут в pressScales (Animated.Value), этот реестр не читался.

  // Анимация модалки (задача 9)
  const modalScale = useSharedValue(0);

  // Таймер бездействия для пульсации кнопки 💡 (задача 7)
  const hintInactivityRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintPulseAnim = useRef(new Animated.Value(1)).current;

  // PanResponder для свайпа по эмодзи-области (задача 6) и тапа по карточке
  // (2026-11-13): касание захватываем сразу (onStartShouldSet), чтобы короткий
  // тап дошёл до onPanResponderRelease, - иначе при onStartShouldSet=false
  // release для тапа не приходит вовсе. Кнопки 💡/⏭ раньше сидели внутри
  // emojiArea (дочерние TouchableOpacity забирали свой тап раньше родителя) -
  // с волны 2026-11-17 они в шапке, конфликтов с жестом больше нет.
  const swipePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 30;
      },
      onPanResponderGrant: () => {
        tapStartRef.current = { t: Date.now() };
      },
      onPanResponderMove: (_, gestureState) => {
        // P1-1: через ref - замыкание PanResponder держит reduceMotion первого рендера.
        // Порог 30 px - прежнее поведение свайпа: до него карточка не «липнет»
        // к пальцу (раньше responder выдавался только на move > 30).
        if (!reduceMotionRef.current && Math.abs(gestureState.dx) > 30) {
          swipeTranslateX.value = gestureState.dx;
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const dx = Math.abs(gestureState.dx);
        const dy = Math.abs(gestureState.dy);
        const dt = tapStartRef.current ? Date.now() - tapStartRef.current.t : Infinity;
        tapStartRef.current = null;
        if (dx < 10 && dy < 10 && dt < 250) {
          // Короткий тап без движения - слово карточки (свои guard'ы внутри)
          cardTapRef.current();
        } else if (dx > 60) {
          // Свайп достаточно длинный - переходим к следующему пузлу
          if (!navigatingRef.current) {
            playSfx('click');
            // P1-1: goNextPuzzle из замыкания первого рендера всегда листал с индекса 0
            goNextRef.current();
          }
        }
        // Возвращаем эмодзи на место
        swipeTranslateX.value = withSpring(0, { damping: 10, stiffness: 100 });
      },
      onPanResponderTerminate: () => {
        tapStartRef.current = null;
        swipeTranslateX.value = withSpring(0, { damping: 10, stiffness: 100 });
      },
    }),
  ).current;

  // ─── Анимированный стиль для свайпа ──────────────────
  const swipeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeTranslateX.value }],
  }));

  const modalContentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: modalScale.value }],
  }));


  // ─── Видео-реакция: плеер, анимация, эффект воспроизведения ───
  const reactionSource = reactionVideo
    ? (reactionVideo.type === 'success' ? SUCCESS_VIDEO : SAD_VIDEO)
    : null;
  const reactionPlayer = useVideoPlayer(reactionSource, (p) => {
    p.loop = false;
    p.muted = true;
  });
  // Компактный размер: видео стоит в одной строке со словом, крупное - вытеснит буквы
  const reactionSize = r.s(r.isSmall ? 48 : 56);

  // Запуск видео при смене источника или реакции, пауза при отсутствии
  useEffect(() => {
    if (!reactionPlayer) return;
    const t = setTimeout(() => {
      try {
        if (reactionSource) {
          // P3-7: тайпинг expo-video - play(): void, но web-имплементация может
          // вернуть промис, и AbortError летит в консоль как unhandled rejection.
          const played = reactionPlayer.play() as unknown as Promise<unknown> | undefined;
          played?.catch(() => {});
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
      screenFocusedRef.current = true;
      preloadForRoute('missing-letter');
      refreshSoundSettings();
      // Счётчики шапки удалены (волна 2026-11-16) - UI больше не показывает;
      // записи в AsyncStorage не тронуты (addStars/incrementBestScore
      // в handleOptionTap). Чтения звёзд/рекорда удалены вместе с UI.

      return () => {
        screenFocusedRef.current = false;
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        clearReactionTimers();
        // Праздник и ambient-эмодзи не «доигрывают» после ухода с экрана
        setLetterCelebration(null);
        setAmbientEmoji(null);
        // Диско-фон тоже не «доигрывает» за экраном
        setDiscoOn(false);
        // Последовательности живут на своих таймерах - их мало заглушить.
        startVoiceRef.current?.cancel();
        startVoiceRef.current = null;
        startVoiceBusyUntilRef.current = 0;
        hintVoiceRef.current?.cancel();
        hintVoiceRef.current = null;
        // EN: цепочка «Repeat» не доигрывает за экраном.
        repeatVoiceRef.current?.cancel();
        repeatVoiceRef.current = null;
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

  // Возврат на экран посреди праздничной цепочки (свайп на другой таб,
  // фон): blur-клинап снял таймеры цепочки - озвучка доигрывать не будет,
  // разблокируем кнопку «Далее», иначе экран зависнет в solved
  // без управления до перезапуска (порт EN-версии, задача 2026-12-02).
  useFocusEffect(
    useCallback(() => {
      if (navigatingRef.current) {
        navigatingRef.current = false;
        setCelebrating(false);
      }
    }, []),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    // P3-1: выполненные id удаляем из реестра - массив не растёт линейно за сессию
    const id = setTimeout(() => {
      pendingTimeoutsRef.current = pendingTimeoutsRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  // Воздух сверху/снизу в шапке (волна 2026-11-16, блок C - паттерн memory и
  // game v2): полоса шапки начиналась с y=0 без внутреннего паддинга, а
  // BackButton/MusicButton заполняли её целиком - «прилепали» к верхнему
  // краю экрана. Диагностика: центрирование и паддинги внутри самих кнопок
  // в порядке (BackButton/MusicButton общие, justifyContent/alignItems
  // 'center') - прижим был СНАРУЖИ, контейнерный. Теперь шапка выше:
  // паддинг сверху/снизу + кнопка, иконки не касаются края.
  const isPhone = r.isSmall || r.isMobilePhone;
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  // «Планшет» по геометрии окна (волна missing-letter-rsy, 2026-11-17): на
  // нативе это deviceType === 'tablet', но на вебе deviceType всегда 'web',
  // поэтому планшет считаем по окну: короткая сторона > 600 (телефоны
  // 320–932 не проходят) и ширина < 1400 (десктоп не в скоупе волны).
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  // Плотная группа «картинка → слово → варианты» (запрос владельца
  // 2026-11-17): портрет телефона + планшеты в любой ориентации. Ландшафт
  // телефона (isMobilePhone && isLandscape) и десктоп остаются как были -
  // их раскладка под пружинку не попадает.
  const tightGroup = portraitPhone || tabletViewport;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // Размер картинки (emojiSize) и рамка - считаются ниже, после wordCharSize
  // и optionSize: для них нужны высоты всех рядов раскладки, чтобы карточка
  // не наезжала на слово снизу и кнопки-варианты.

  const wordLength = puzzle.word.length;
  // Ширина слова: слово в ряд с видео-котом слева и симметричным пустым
  // слотом справа (чтобы слово стояло по центру и не прыгало при ответе).
  // Оба слота вычитаем из доступной ширины - буквы не залезут под видео.
  const reactionSlotW = reactionSize + r.s(12);
  const availW = r.width - paddingH * 2 - r.s(20) - reactionSlotW * 2;
  const letterGap = r.s(r.isSmall ? 2 : 4);
  const letterByW = (availW - letterGap * (wordLength - 1)) / wordLength;
  const shortPhone = !en && isPhone && r.height < 400 && r.width > r.height;
  const letterByH = r.height * (shortPhone ? 0.12 : 0.22);
  const wordCharSize = Math.max(28, Math.floor(Math.min(letterByW, letterByH, 110)));

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsAvailW = r.width - paddingH * 2 - optionsGap * 3;
  const buttonByW = optionsAvailW / 4;
  const buttonByH = r.height * (shortPhone ? 0.18 : 0.24);
  const optionSize = Math.max(56, Math.floor(Math.min(buttonByW, buttonByH, 130)));
  const optionFont = Math.floor(optionSize * 0.55);
  const optionRadius = optionSize * 0.25;
  const socketSize = Math.max(44, Math.min(wordCharSize + 8, optionSize));
  // На маленьком телефоне - сетка 2×2 только при ТЕСНОЙ ШИРИНЕ (портрет или
  // узкий экран): на ландшафтном телефоне (native всегда landscape по
  // orientation-lock) места по горизонтали с избытком - один ряд из четырёх
  // экономит ~75 dp вертикали; раньше 2×2 выталкивал «Далее» за нижний край
  // (аудит QA-3, 2026-12-11).
  const optionsTwoRows = r.isSmall && (portraitPhone || r.width < 640);
  const optionFlexBasis = optionsTwoRows ? '48%' : undefined;

  // Кнопки 💡/⏭ - в центре шапки (волна 2026-11-17, запрос владельца):
  // размер как у «Назад» (BackButton 44/52) и «Музыки» - это уже topBarBtnH.
  // Иконка - доля кнопки с lineHeight ≥ fontSize (паттерн headerRepeat
  // game v2, без «прилипания» эмодзи к краю).
  const headerIconSize = topBarBtnH;
  const headerIconEmoji = Math.round(headerIconSize * 0.45);

  // Баннер Яндекс-рекламы - только на вебе (см. AdBanner / study.tsx).
  // Планшеты исключены (волна missing-letter-rsy 2026-11-17): там снизу
  // стоит заглушка РСЯ (rsyAreaH) - два баннера одному экрану не нужны,
  // а setBannerVisible(true) от AdBanner включил бы ещё и стики-баннер.
  const subscriptionActive = useSubscriptionActive();
  // Десктоп ≥ 1400 вне Яндекс Игр (game.bukwosha.ru): РСЯ-полоса снизу вместо AdBanner.
  const desktopRsy = r.isWeb && !r.isMobilePhone && !tabletViewport && r.width >= 1400 && !isYandexPlatform();
  const bannerHeight =
    r.isWeb && !r.isMobilePhone && !subscriptionActive && !tabletViewport && !desktopRsy ? 56 : 0;

  // ─── Карточка с картинкой: размер + рамка ────────────
  // Картинку увеличили примерно в 1.5–2 раза (было 60/100/130):
  // ребёнок 2–7 лет сначала узнаёт картинку - потом буквы.
  // Волна 2026-11-17 (запрос владельца): на планшете/десктопе картинка
  // ещё чуть крупнее (баз 160→200 веб / 200→230 натив-планшет, капы высоты
  // 28/34→34/40 %), а карточка смещается вниз своей зоны (распорки 3:1,
  // см. emojiSpacer* в JSX) - слово и варианты подтягиваются ближе.
  // Телефоны - без изменений (isPhone-ветки).
  const emojiBase = portraitPhone
    ? r.s(260)
    : r.isSmall
      ? r.s(110)
      : r.isTablet
        ? r.s(230)
        : isPhone
          ? r.s(160)
          : r.s(200);
  // Рамка-карточка: только обводка цветом буквы (запрос владельца
  // 2026-11-17: картинка занимает ВСЮ внутреннюю область рамки - прежний
  // внутренний паддинг r.s(20) убран, картинка выросла на 2·20 px).
  const frameBorder = r.s(4);
  const frameChrome = frameBorder * 2; // наценка рамки по высоте
  // Цвет обводки - цвет потерянной буквы (как кнопки вариантов и «Алфавит»)
  const frameColor = LETTER_COLORS[correctLetter] ?? APP_THEME.accentBlue;

  // Свободная высота emojiArea (flex:1): экран минус ряды раскладки.
  // Считаем по тем же числам, из которых строится экран; 22 - след убранного
  // прогресс-бара (8+8 отступы + 6 бар) - зазор между шапкой и карточкой.
  // Волна 2026-11-16: строка-заголовок задания удалена - её резерв
  // тоже убран из этой формулы.
  const optionsRowH = optionsTwoRows
    ? optionSize * 2 + optionsGap * 2 + r.s(16)
    : optionSize + r.s(10) + r.s(16);
  // Ряд «Далее» (задача владельца 2026-12-02, как в EN-версии): место
  // занято всегда - раскладка не прыгает, когда после верного ответа
  // появляется зелёная кнопка.
  const nextRowH = r.s(56);
  // ─── Заглушка РСЯ внизу (волна missing-letter-rsy, 2026-11-17) ──
  // Те же вьюпорты, что и плотная группа (портрет телефона + планшеты).
  // Место резервируется ВСЕГДА (даже «выключенной» рекламы): когда подключим
  // реальный SDK, контент не прыгнет вниз на высоту баннера.
  const rsyShown = isRsySurfaceEnabled() && (tightGroup || desktopRsy);
  // Размер блока по вьюпорту: адаптивный слот - телефон 320×50/320×100,
  // планшет/десктоп 728×90 → 970×90 на широких окнах (468×60 в узком окне).
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const rsyAreaH = rsyShown ? BANNER_SAFE_GAP + rsySize.height : 0;
  // Ландшафт телефона: зазор между верхней панелью и карточкой (иначе рамка касается кнопок)
  const topGapPx = isPhone && !tightGroup && !shortPhone ? r.s(18) : 0;
  const emojiAreaH =
    r.height -
    (topBarH + 22 + topGapPx + (wordCharSize + r.s(10) + r.s(12)) + optionsRowH + nextRowH + bannerHeight + rsyAreaH) -
    r.s(8); // 8 - страховочный зазор

  // След старой картинки без рамки: на плотных экранах (телефон в landscape -
  // см. orientation.ts, там жёсткий лок) места мало, и эмодзи уже наезжал на ряды.
  // Белая карточка не должна занимать БОЛЬШЕ места, чем занимал эмодзи, - не усугубляем.
  const oldFootprint = r.s(r.isSmall ? 60 : r.isTablet ? 130 : 100);
  // Итог: карточка крупная, но не больше свободного места и капа высоты
  // экрана; картинка = внутренняя область рамки (frameSize минус обводка).
  // Капы высоты на планшете/десктопе подняты (34/40 %) - часть правки
  // «картинка крупнее + ряды ближе» (запрос владельца 2026-11-17).
  const frameSize = Math.max(
    r.s(40),
    Math.min(
      emojiBase,
      r.height * (portraitPhone ? 0.45 : isPhone ? 0.28 : 0.34),
      shortPhone ? r.height * 0.22 : Math.max(oldFootprint, Math.min(emojiAreaH, r.height * (portraitPhone ? 0.45 : isPhone ? 0.34 : 0.4))),
    ),
  );
  const emojiSize = frameSize - frameChrome;

  // ─── Инициализация раунда ─────────────────────────────
  useEffect(() => {
    // Убираем повторы: среди дизтракторов может встретиться сама потерянная
    // буква (например, в «ДОМ» потерялась «О», а «О» есть в вариантах) -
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
      const pool = shuffle(alphabetFor(lang).ALPHABET.filter((l) => !used.has(l)));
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
    setHinted(false);
    setWrongStreak(0); // новая буква - счётчик ошибок с нуля
    hintScale.setValue(1); // и сброшенная подсказка-пульс
    letterScale.setValue(0);
    navigatingRef.current = false;
    wordFilePlayedRef.current = false;
    // Праздник прошлого пузла погашен: burst размонтируется; ambient - новый
    setLetterCelebration(null);
    const ambient = pickEmojisForLetter(correctLetter, 1, lang)[0];
    setAmbientEmoji(ambient ? { letter: correctLetter, emoji: ambient } : null);
    // сброс видео-реакции при смене пузла
    clearReactionTimers();
    setReactionVideo(null);

    // Фраза нового пузла: если слово-награда прозвучало записью (карта
    // WORD_DURATIONS_MS - R6-01), ждём её конца + 200 мс, иначе прежние «+300»
    // обрывали mp3 на ~500 мс (старт слова 2200 → переход 2400 → остановка 2700).
    // Для TTS-слов (нет в WORD_DURATIONS_MS) - прежние 300 мс: TTS-очередь
    // фразу не рвёт. Переход к следующему пузлу (картинка) не двигаем -
    // меняется только пауза до голосовой фразы, аудио-слово успевает договорить.
    // Слово стартует на 1100, переход на 2400 - фраза после конца слова:
    // 1100 + dur + 200 - 2400 = max(300, dur - 1100) (P2-4, rev. 2026-11-02).
    // Для dur 500–1360 → 300; для dur 1500 → 400 (тишина 300–400 мс вместо 1500).
    const rewardMs = rewardWordRef.current ? getWordDuration(rewardWordRef.current) ?? 0 : 0;
    rewardWordRef.current = '';
    // Запрос владельца 2026-11-02: фраза «Потерялась буква» - только при
    // первом входе в игру и по 💡. При смене пузла - тишина. Флаг ставится
    // синхронно в теле эффекта (до schedule): повторный проход эффекта
    // (StrictMode/быстрая смена пузла) не увидит false по второму разу.
    const isFirstEntry = !firstEntryDoneRef.current && screenFocusedRef.current;
    if (isFirstEntry) firstEntryDoneRef.current = true;
    // ТTS-слово-награда (слово без mp3 - сейчас САМОЛЁТ) при rate 0.8
    // доигрывает за переход 2400: глушим сразу при смене пузла, чтобы она
    // не налезала на новую карточку. При первом входе здесь ничего не звучит.
    if (!isFirstEntry && rewardMs === 0) Speech.stop();
    schedule(() => {
      // Запись слова к этому моменту доиграла (она длиннее паузы) - канал
      // слов глушим только после паузы: раньше глушили раньше времени.
      if (rewardMs === 0) stopWordSound();
      // P2-3: финальная модалка открыта (showSummaryRef) - фразу нового пузла
      // не играем, иначе она обрывает «Ура! Ты угадал десять слов!»
      if (showSummaryRef.current) return;
      if (!isFirstEntry) return; // фраза только при первом входе (запрос владельца)
      // Фраза нового пузла - записью из actions/ (playVoiceSequence глушит
      // каналы и TTS сам). TTS-текст передан как fallback: если файла нет
      // или движок недоступен, звучит прежняя реплика. При первом входе
      // rewardMs = 0 (слова-награды ещё нет) - пауза прежние 300 мс.
      // kakayabukvapoteralas НЕ используем: внутри записи слышны две фразы
      // («найди букву» + «какая потерялась», 1.68 с). Диагностика 2026-11-02:
      // второго вызова на экране нет - двойная фраза в самом mp3. Короткая
      // poteryalasbukva («Потерялась буква», 1.6 с) звучит одной фразой.
      const startHandle = playVoiceSequence([
        { kind: 'action', key: 'poteryalasbukva', fallback: 'Потерялась буква' },
      ]);
      startVoiceRef.current = startHandle;
      // Пока фраза звучит - тап по карточке молчит (слово не накладывается).
      // SILENT_HANDLE (prefetch-монтирование) отдаёт totalMs 0 - не блокируем.
      startVoiceBusyUntilRef.current = startHandle.totalMs > 0 ? Date.now() + startHandle.totalMs : 0;
    }, rewardMs > 0 ? Math.max(300, rewardMs - 1100) : 300);
    // currentMissing в зависимостях: смена пузла задаёт новую случайную позицию,
    // а с ней пересобираются варианты (correctLetter считается от currentMissing).
  }, [puzzleIndex, currentMissing, correctLetter, puzzle.distractors, letterScale, hintScale, schedule, clearReactionTimers, lang]);

  // Переход к следующему пузлу: вместе со сменой пузла выбираем случайную
  // позицию пропуска, чтобы ребёнок не привыкал к «_» на одном и том же месте.
  // Оба стейта обновляются синхронно - кадр «старая позиция на новом слове» не появится.
  const goNextPuzzle = useCallback(() => {
    // P3-9: модалка финала открыта - свайп/⏭ не перескакивают через неё.
    // Читаем ref, showSummary в deps не добавляем (P2-3).
    if (showSummaryRef.current) return;
    hintVersion.current++;
    hintVoiceRef.current?.cancel();
    hintVoiceRef.current = null;
    repeatVoiceRef.current?.cancel();
    repeatVoiceRef.current = null;
    const next = (puzzleIndex + 1) % shuffledPuzzles.length;
    setCurrentMissing(Math.floor(Math.random() * shuffledPuzzles[next].word.length));
    setPuzzleIndex(next);
    // сброс видео-реакции при переходе к следующему пузлу
    clearReactionTimers();
    setReactionVideo(null);
  }, [puzzleIndex, clearReactionTimers, shuffledPuzzles]);

  // Синхронизация refs для PanResponder и guard'ов (P1-1, P2-3, P3-9): PanResponder
  // замыкает refs-объекты (стабильные), значения здесь догоняют до актуальных.
  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);
  useEffect(() => {
    showSummaryRef.current = showSummary;
  }, [showSummary]);
  useEffect(() => {
    goNextRef.current = goNextPuzzle;
  }, [goNextPuzzle]);
  useEffect(() => {
    solvedRef.current = solved;
  }, [solved]);

  // ─── Тап по карточке-картинке → слово (2026-11-13) ────
  // Запрос владельца: «если кликать на картинку, то слово картинки
  // произносится». Тап отличается от свайпа в onPanResponderRelease
  // (dx/dy < 10 px, dt < 250 мс) - отдельного Pressable нет: PanResponder
  // уже держит жест, второй обработчик конфликтовал бы (R1 плана).
  const handleCardTap = useCallback(() => {
    // Смена пузла / праздник верного ответа: navigatingRef стоит с верного
    // ответа до init-эффекта нового пузла - всё окно праздника накрыто.
    if (navigatingRef.current) return;
    // Праздник/решённое пузло и финальная модалка - слово не накладываем.
    if (solvedRef.current || showSummaryRef.current) return;
    // «Потерялась буква» (первый вход) ещё звучит - тап молчит.
    if (Date.now() < startVoiceBusyUntilRef.current) return;

    playSfx('click');
    // playWordSound сам останавливает предыдущее слово своего канала
    // («слышна последняя») - stopWordSound() перед вызовом не нужен.
    // false → записи нет: reportMissingVoice + тишина (политика экрана).
    const word = puzzle.word;
    void playWordSound(word).then((played) => {
      if (!played) reportMissingVoice('word', word);
    });

    // Отклик «нажал»: лёгкий пульс карточки 200 мс (1 → 1.03 → 1).
    // reduceMotion - без пульса, слово звучит (аудио - контент).
    if (reduceMotionRef.current) return;
    emojiPulse.stopAnimation();
    emojiPulse.setValue(1);
    Animated.sequence([
      Animated.timing(emojiPulse, {
        toValue: 1.03,
        duration: 100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(emojiPulse, {
        toValue: 1,
        duration: 100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [puzzle.word, emojiPulse]);

  useEffect(() => {
    cardTapRef.current = handleCardTap;
  }, [handleCardTap]);

  // Пульсация правильного варианта scale 1 → 1.15 → 1, три цикла
  // (общая для авто-подсказки после 2 ошибок и для кнопки 💡)
  const pulseCorrectHint = useCallback(() => {
    setHinted(true);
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

  // ─── Праздник верного ответа (порт game v2) ────────────
  // Анимации вариантов (фейд/пружинка) - в handleOptionTap; burst и ambient
  // рендерятся компонентами из components/game (см. JSX ниже).

  const handleOptionTap = useCallback(
    (opt: Option) => {
      if (navigatingRef.current) return;
      if (solved) return;

      const version = ++hintVersion.current;
      // Ответ гасит недозвучавшую подсказку: её второй шаг (буква) не должен
      // звучать поверх похвалы и слова-награды.
      hintVoiceRef.current?.cancel();
      hintVoiceRef.current = null;

      if (opt.isCorrect) {
        playSfx('correct');
        // Отчёт родителю: пропавшая буква найдена (2026-12-09)
        void reportLetterAnswer(correctLetter, true);
        navigatingRef.current = true;
        setSolved(true);
        setWrongStreak(0);
        // Кнопка «Далее» появится, когда договорит праздничная цепочка
        // (конец - schedule unlock ниже). Автоперехода больше нет.
        setCelebrating(true);
        // Диско-фон победы (блок E): за контентом на 1200 мс, снимает себя
        // по onDone. При неправильном выборе - нет (только shake/«Не так»).
        setDiscoOn(true);

        // ─── Праздник верного ответа (порт game v2) ───
        // Анонс скринридеру: RNW 0.86 - announceForAccessibility noop на вебе,
        // рядом живёт скрытый aria-live регион (srLive, как в game P2-4).
        const rightText = lang === 'en' ? `Correct, letter ${correctLetter}` : `Правильно, буква ${correctLetter}`;
        setLiveMsg((m) => ({ n: m.n + 1, text: rightText }));
        AccessibilityInfo.announceForAccessibility(rightText);
        // Ambient-эмодзи пузла останавливаем: не мешать празднику (game v2 3.2)
        setAmbientEmoji(null);

        // Неправильные варианты мягко гаснут (250 мс, out cubic, scale 0.85),
        // угаданная - пружинка 1 → 1.1 + статичный glow (boxShadow в JSX).
        // reduceMotion: фейд мгновенный, угаданная без увеличения (план 4.2).
        options.forEach((o) => {
          const anims = celebAnimsRef.current[o.id];
          if (!anims) return;
          if (o.isCorrect) {
            anims.scale.setValue(1);
            if (!reduceMotion) {
              Animated.spring(anims.scale, {
                toValue: 1.1,
                friction: 9, // ~damping 9 в withSpring game (лёгкий overshoot)
                tension: 170, // ~stiffness 170
                useNativeDriver: true,
              }).start();
            }
          } else if (reduceMotion) {
            anims.fade.setValue(0);
            anims.scale.setValue(0.85);
          } else {
            anims.fade.setValue(1);
            anims.scale.setValue(1);
            Animated.timing(anims.fade, {
              toValue: 0,
              duration: 250,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
            Animated.timing(anims.scale, {
              toValue: 0.85,
              duration: 250,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
          }
        });

        // Burst 8 эмодзи буквы (замена startSparks - не «поверх»): origin -
        // центр угаданного варианта (measureInWindow), фолбэк - центр экрана
        // через 80 мс (паттерн game v2: reveal не перезаписывает уже
        // установленный origin, иначе burst перезапускается посреди полёта).
        if (!reduceMotion) {
          const emojis = pickEmojisForLetter(correctLetter, 8, lang);
          if (emojis.length > 0) {
            const reveal = (origin: { x: number; y: number }) => {
              setLetterCelebration((prev) =>
                prev && prev.letter === correctLetter
                  ? prev
                  : { letter: correctLetter, emojis, origin },
              );
              // Skia-салют звёзд из той же точки (волна 3; каждый верный
              // ответ - новый tick, reveal исполняется раз на раунд).
              setSkiaBurst((prev) => ({ tick: prev.tick + 1, x: origin.x, y: origin.y }));
            };
            let originMeasured = false;
            const optionNode = optionViewRefs.current[opt.id] as
              | { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void }
              | null
              | undefined;
            if (optionNode?.measureInWindow) {
              optionNode.measureInWindow((x, y, w, h) => {
                originMeasured = true;
                reveal({ x: x + w / 2, y: y + h / 2 });
              });
            }
            schedule(() => {
              if (originMeasured) return;
              reveal({ x: r.width / 2, y: r.height / 2 });
            }, 80);
          }
        }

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
              if (!played) reportMissingVoice('action', 'tripodryad');
            });
            // P2-1: похвала серии после конца «Молодца» (molodec, 0.96 с), не поверх него
          }, 100 + (ACTION_DURATIONS_MS['molodec'] ?? 960) + 150);
        } else if (newStreak === 5) {
          schedule(() => {
            void playActionSound('pyatpodryad').then((played) => {
              if (!played) reportMissingVoice('action', 'pyatpodryad');
            });
            addStars(1);
            setConfettiTrigger((c) => c + 1);
            // P2-1: после конца «Молодца»
          }, 100 + (ACTION_DURATIONS_MS['molodec'] ?? 960) + 150);
        } else if (newStreak === 10) {
          schedule(() => {
            void playActionSound('desyattigenii').then((played) => {
              if (!played) reportMissingVoice('action', 'desyattigenii');
            });
            // Ребаланс звёзд (2026-11-13): было +2, стало +1.
            addStars(1);
            setConfettiTrigger((c) => c + 1);
            // P2-1: после конца «Молодца»
          }, 100 + (ACTION_DURATIONS_MS['molodec'] ?? 960) + 150);
        }

        letterScale.setValue(reduceMotion ? 1 : 0);
        if (en && !reduceMotion) Animated.spring(letterScale, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }).start();

        if (!reduceMotion) Animated.sequence([
          Animated.spring(emojiPulse, {
            toValue: en ? 1.25 : 1.04,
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

        // взрыв искр вокруг эмодзи (внутри - проверка reduceMotion) удалён:
        // заменён FlyingEmojiBurst от угаданного варианта (см. выше)

        schedule(() => {
          Speech.stop();
          void playActionSound('molodec').then((played) => {
            if (!played) reportMissingVoice('action', 'molodec');
          });
        }, 100);

        // Слово-награда - слово карточки: картинка показывает «КОТ» →
        // звучит «кот», а не случайное слово на букву «к» (было pickWord).
        // INFO-1 (ревью 2026-11-02): .toLowerCase() избыточен - playWordSound →
        // normalizeWordKey приводит к нижнему регистру сам. Оставлено для явности.
        const spokenWord = puzzle.word.toLowerCase();
        // Слово-награду запоминаем для паузы перед фразой нового пузла
        // (R6-01) - сам этот эффект её стирает
        rewardWordRef.current = spokenWord;
        // Длительность слова-награды: нужна и переводу (старт после конца
        // слова), и концу цепочки (разблокировка «Далее»/«Repeat»).
        const wordDurMs = getWordDuration(spokenWord) ?? TTS_WORD_TAIL_MS;

        // затем целиком: «кот!» - записью из words/ (47/47 слов); если записи
        // нет - TTS (фолбэк). Побуквенное проговаривание («к, о, т») убрано
        // 2026-11-02 по решению владельца: слово играет сразу после
        // «Молодец!» (запись 0.96 с стартует на 100 → доигрывает к ~1060).
        schedule(() => {
          void playWordSound(spokenWord).then((played) => {
            if (!played) {
              reportMissingVoice('word', spokenWord);
              return;
            }
            wordFilePlayedRef.current = true;
            Speech.stop();
          });
        }, 1100);

        // ─── Русский перевод после EN-слова (EN-режим, как в en-game,
        // задача владельца 2026-11-24) ───
        // Запись из русской азбуки (assets/audio/ru/words/, карта
        // RU_TRANSLATION_AUDIO). Старт - после конца слова + 150 мс; канал
        // словесный, новый вызов глушит предыдущее слово - наложения нет.
        // Нет перевода в карте - слово попадает в en-game/docs/TRANSLATIONS.md
        // (раздел «Нужно записать»), экран молчит (перевод не выдумываем).
        if (en) {
          const ruDurMs = getRuTranslationDuration(spokenWord);
          const translationStartMs = WORD_START_MS + wordDurMs + TRANSLATION_GAP_MS;
          if (getRuTranslation(spokenWord) !== null && ruDurMs > 0) {
            schedule(() => {
              void playRuWordSound(spokenWord).then((played) => {
                if (!played) reportMissingVoice('ru', spokenWord);
              });
            }, translationStartMs);
          }
        }

        (async () => {
          // Ребаланс звёзд (2026-11-13): +1 за КАЖДЫЙ верный ответ убран -
          // звёзды только за вехи серии (5 → +1, 10 → +1) и за модалку 10 слов.
          // Счётчики шапки удалены (волна 2026-11-16): запись incrementBestScore
          // сохранена (результат-счётчик больше не читается - UI не показывает).
          await incrementBestScore('missingLetters', 1);
          const newSessionCount = sessionCount + 1;
          setSessionCount(newSessionCount);

          // Финальная модалка после 10 правильных (задача 9)
          if (newSessionCount === 10) {
            // Ребаланс звёзд (2026-11-13): +1 ⭐ за каждые 10 верных ответов -
            // на моменте «Ура!» вместо прежнего +1 за каждый ответ.
            void addStars(1).catch(() => {});
            // P2-3: синхронно ставим ref ДО schedule(goNextPuzzle, 2400) - иначе
            // init-эффект нового пузла (2400) увидит showSummaryRef = false и
            // запустит фразу нового пузла поверх «Ура!» (обрыв через 200 мс).
            showSummaryRef.current = true;
            schedule(() => {
              setShowSummary(true);
              void playActionSound('uratiugadaldesyatslov').then((played) => {
                if (!played) reportMissingVoice('action', 'uratiugadaldesyatslov');
              });
              setConfettiTrigger((c) => c + 1);
              // P2-3: 2200 вместо 2500 - «Ура!» (2.8 с, старт 2500) доигрывает
              // целиком, т.к. фразу нового пузла init-эффект не играет
            }, 2200);
          }
        })();

        // ─── Конец праздничной цепочки = разблокировка «Далее» (запрос
        // владельца 2026-12-02, как в EN-версии; раньше здесь был
        // автопереход goNextPuzzle) ───
        // Цепочка верного ответа: «Молодец!» стартует на 100 (molodec 1000
        // по карте ffprobe), слово - на 1100 (запись WORD_DURATIONS_MS, для
        // TTS - запас); EN - ещё русский перевод (старт = конец слова +
        // 150 мс, запись азбуки). Награды серии 3/5/10 играют после
        // «Молодца» тем же каналом action - берём самый поздний из концов.
        // К следующему пузлу ведёт зелёная «Далее» (а после разблокировки -
        // свайп/⏭).
        const molodecMs = ACTION_DURATIONS_MS['molodec'] ?? 960;
        const wordChainEndMs = WORD_START_MS + wordDurMs;
        const streakKey =
          newStreak === 3
            ? 'tripodryad'
            : newStreak === 5
              ? 'pyatpodryad'
              : newStreak === 10
                ? 'desyattigenii'
                : null;
        const streakChainEndMs = streakKey
          ? 100 + molodecMs + 150 + (ACTION_DURATIONS_MS[streakKey] ?? 0)
          : 0;
        // EN: конец перевода (нет слова в карте - ruDur 0, конец = старт
        // перевода, чуть позже конца слова - не критично).
        const translationEndMs = en
          ? WORD_START_MS + wordDurMs + TRANSLATION_GAP_MS + getRuTranslationDuration(spokenWord)
          : 0;
        const totalMs = Math.max(wordChainEndMs, streakChainEndMs, translationEndMs);
        schedule(() => {
          navigatingRef.current = false;
          setCelebrating(false);
        }, totalMs + VOICE_TAIL_BUFFER_MS);
      } else {
        playSfx('wrong');
        // Отчёт родителю: промах по целевой букве (2026-12-09)
        void reportLetterAnswer(correctLetter, false);
        // Анонс скринридеру (как в game P2-4; веб - скрытый aria-live регион)
        const tryAgainText = lang === 'en' ? 'Try again' : 'Попробуй ещё';
        setLiveMsg((m) => ({ n: m.n + 1, text: tryAgainText }));
        AccessibilityInfo.announceForAccessibility(tryAgainText);
        Speech.stop();
        void playActionSound('netak').then((played) => {
          if (!played) reportMissingVoice('action', 'netak');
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
          // подсветка правильного варианта (пульс внутри - с проверкой reduceMotion)
          pulseCorrectHint();
          // голосовая подсказка - сразу после «Не так»: записанная фраза +
          // имя потерявшейся буквы (склейка). TTS - только если файла нет.
          schedule(() => {
            if (version !== hintVersion.current || navigatingRef.current || solvedRef.current) return;
            hintVoiceRef.current = playVoiceSequence([
              {
                kind: 'action',
                key: 'poprobuiesherazpoteryalasbikva',
                fallback: 'Попробуй ещё раз, потерялась буква',
              },
              { kind: 'letter', letter: correctLetter },
            ]);
            // P2-2: подсказка после конца «Не так» (netak, 1.04 с) - раньше обрывалась на 0.58 с
          }, (ACTION_DURATIONS_MS['netak'] ?? 1040) + 150);
        }
      }
    },
    [solved, puzzle.word, correctLetter, options, reduceMotion, en, lang, letterScale, emojiPulse, schedule, wrongStreak, pulseCorrectHint, streak, sessionCount, showReaction, r],
  );

  // Кнопка 💡 - ребёнок сам просит подсказку: подсветить правильную букву
  // и назвать потерявшуюся букву. Озвучка - строчной буквой, чтобы TTS читал
  // звук («к»), а не название («ка»); точность зависит от голоса платформы.
  const handleHint = useCallback(() => {
    if (solved || navigatingRef.current) return;
    playSfx('click');
    pulseCorrectHint();
    const version = ++hintVersion.current;
    schedule(() => {
      if (version !== hintVersion.current || navigatingRef.current || solvedRef.current) return;
      // Склейка: «Потерялась буква» (actions/) + имя буквы (bukvi/).
      // Раньше это была одна TTS-фраза со строчной буквой - запись буквы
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
    startVoiceBusyUntilRef.current = 0;
    hintVoiceRef.current?.cancel();
    hintVoiceRef.current = null;
    // EN: цепочка «Repeat» тоже не доигрывает на пропущенном пузле.
    repeatVoiceRef.current?.cancel();
    repeatVoiceRef.current = null;
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    // Пропуск без решения: нет слова-награды → фраза нового пузла по старым 300 мс
    rewardWordRef.current = '';
    goNextPuzzle();
  }, [goNextPuzzle]);

  // ─── Кнопка «Далее» (задача владельца 2026-12-02, как в EN-версии) ───
  // Появляется после верного ответа, когда договорит праздничная цепочка
  // (solved && !celebrating). «Далее» - единственный путь к новому пузлу
  // (автопереход убран).
  const handleNext = useCallback(() => {
    if (navigatingRef.current) return;
    playSfx('click');
    // Повторная озвучка не должна перелезть на новый пузл.
    repeatVoiceRef.current?.cancel();
    repeatVoiceRef.current = null;
    Speech.stop();
    goNextPuzzle();
  }, [goNextPuzzle]);

  // Повтор после победы: в RU потерянная буква и слово, в EN слово и перевод.
  // Заново играет EN слово → русский перевод. Один голосовой поток:
  // playVoiceSequence сам глушит каналы и TTS от праздничной цепочки -
  // наложения нет. Нет записи перевода - TTS ru-RU внутри playRuWordSound;
  // нет слова в карте - молчание.
  const handleRepeat = useCallback(() => {
    if (!solved) return;
    playSfx('click');
    repeatVoiceRef.current = playVoiceSequence(en ? [
      { kind: 'word', word: puzzle.word },
      { kind: 'ru', word: puzzle.word },
    ] : [
      { kind: 'letter', letter: correctLetter },
      { kind: 'word', word: puzzle.word },
    ]);
  }, [solved, puzzle.word, correctLetter, en]);

  const renderWord = () => {
    return puzzle.word.split('').map((ch, i) => {
      // Пропуск - в случайной позиции (currentMissing), не в фиксированной из данных
      const isMissing = i === currentMissing;
      if (isMissing && !en) {
        return (
          <TouchableOpacity
            key={i}
            accessibilityRole="button"
            accessibilityLabel={solved ? `Повторить букву ${ch} и слово ${puzzle.word}` : 'Пропущенная буква'}
            accessibilityHint={solved ? 'Послушать ещё раз' : 'Послушать подсказку'}
            disabled={celebrating}
            onPress={solved ? handleRepeat : handleHint}
            style={[styles.socket, { width: socketSize, height: socketSize, marginHorizontal: letterGap / 2 }]}
          >
            {solved ? (
              <FoundKey source={correctKeyRef} letter={ch} color={frameColor} size={socketSize} reduceMotion={reduceMotion} />
            ) : (
              <>
                <Image source={require('../../assets/images/playsets/letter-socket.webp')} style={StyleSheet.absoluteFill} />
                <Text style={{ color: APP_THEME.white, fontSize: socketSize * 0.58, fontWeight: '900' }}>?</Text>
              </>
            )}
          </TouchableOpacity>
        );
      }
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
                minWidth: portraitPhone ? 48 : undefined,
                minHeight: portraitPhone ? 48 : undefined,
                textAlign: 'center',
              },
              styles.wordCharMissing,
            ]}
            accessibilityLabel={lang === 'en' ? 'Missing letter' : 'Пропущенная буква'}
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
    <ScreenBackground preset="missingLetter">
      {/* Диско-фон победы (блок E, волна 2026-11-16 - как в game): первым
          ребёнком - за контентом, pointerEvents none внутри компонента, тапы
          проходят насквозь. Снимает себя по onDone (1200 мс; reduceMotion -
          статичный слой 400 мс), cleanup фокуса тоже гасит. */}
      {discoOn && (
        <DiscoBackdrop
          colors={DISCO_COLORS}
          bounds={{ width: r.width, height: r.height }}
          reduceMotion={reduceMotion}
          onDone={() => setDiscoOn(false)}
        />
      )}
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка (волна 2026-11-17): три зоны - «Назад» слева · 💡/⏭ по
            центру (паттерн game v2 topZoneCenter) · «Музыка» справа.
            Счётчики-чипы удалены ранее (волна 2026-11-16); записи в
            AsyncStorage и логика серии (награды 3/5/10) не тронуты */}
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
          {/* 💡 подсказка и ⏭ пропустить - центр шапки (перенос из правого
              края emojiArea по запросу владельца): ребёнку виднее, тап-зона
              = размеру «Назад»/«Музыки» (≥44). Пульс бездействия 💡 (задача 7)
              и guard'ы handleHint/handleSkip не тронуты */}
          <View style={styles.topZoneCenter}>
            <View style={styles.topActionsRow}>
              <Animated.View style={{ transform: [{ scale: hintPulseAnim }] }}>
                <TouchableOpacity
                  style={[
                    styles.iconButton,
                    { width: headerIconSize, height: headerIconSize, borderRadius: SIZES.radiusRound },
                  ]}
                  onPress={handleHint}
                  disabled={solved}
                  accessibilityRole="button"
                  accessibilityLabel={lang === 'en' ? 'Hint' : 'Подсказка'}
                >
                  <Text style={{ fontSize: headerIconEmoji, lineHeight: headerIconEmoji * 1.1 }}>💡</Text>
                </TouchableOpacity>
              </Animated.View>

              <TouchableOpacity
                style={[
                  styles.iconButton,
                  { width: headerIconSize, height: headerIconSize, borderRadius: SIZES.radiusRound },
                ]}
                onPress={handleSkip}
                accessibilityRole="button"
                accessibilityLabel={lang === 'en' ? 'Skip word' : 'Пропустить слово'}
              >
                <Text style={{ fontSize: headerIconEmoji, lineHeight: headerIconEmoji * 1.1 }}>⏭️</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Группа «карточка → слово → варианты» (волна missing-letter-rsy,
            2026-11-17, A-3): на портрете телефона и на планшетах блок
            центрируется ЦЕЛИКОМ - свободная высота делится поровну вверх и
            вниз, а карточка стоит вплотную к слову (раньше карточка
            центрировалась в своей зоне и между ней и словом оставалось
            полэкрана воздуха, а низ группы был прижат к краю). Ландшафт
            телефона и десктоп - прежняя раскладка (стили без изменений). */}
        <View style={tightGroup ? styles.contentGroupTight : styles.contentGroup}>
        {/* Карточка с картинкой слова (свайп - пропуск; праздник - burst
            над рядом вариантов, см. ниже). Строка-заголовок задания удалена
            (волна 2026-11-16): механику ребёнок слышит голосом при первом
            входе и по лампочке */}
        <View style={[styles.emojiArea, tightGroup && styles.emojiAreaTight, topGapPx > 0 && { paddingTop: topGapPx }]} {...swipePanResponder.panHandlers}>
          {/* Планшет/десктоп: распорки 3:1 смещают карточку к низу зоны -
              слово и варианты визуально ближе к картинке (запрос владельца
              2026-11-17; на телефоне центрирование прежнее). Распорки пустые,
              тапы по ним ловит PanResponder зоны - как раньше по пустому
              месту вокруг карточки. В плотной группе (портрет телефона +
              планшеты) зона карточки сжимается до её размера, распорки не
              нужны и не рендерятся. */}
          {!isPhone && !tightGroup && <View pointerEvents="none" style={styles.emojiSpacerTop} />}
          <Reanimated.View style={[styles.emojiWrapper, swipeAnimatedStyle]}>
            {/* Карточка-рамка: обводка цветом потерянной буквы, мягкая тень,
                светлый фон. Пульс emojiPulse перенесён на карточку - при верном
                ответе «дышит» вся карточка, картинка не вылезает за рамку. */}
            <AttachedCat
              source={require('../../assets/images/mascot-game/cat-peek-right-book-9.webp')}
              ratio={152 / 180}
              side="right"
              offset={40}
              delayMs={1500}
              everyMs={12000}
              showMs={2600}
              style={{ width: frameSize, height: frameSize }}
            >
            <View style={{ width: frameSize, height: frameSize }}>
            <Animated.View
              // Карточка стала интерактивной (тап → слово), поэтому это кнопка:
              // label/hint озвучивают действие, accessibilityActions - активация
              // скринридером (паттерн BubbleView).
              accessible
              accessibilityRole="button"
              accessibilityLabel={`${puzzle.word}, нажми, чтобы услышать слово`}
              accessibilityHint="Нажми, чтобы услышать слово"
              accessibilityActions={[{ name: 'activate', label: lang === 'en' ? 'Listen to the word' : 'Прослушать слово' }]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'activate') handleCardTap();
              }}
              style={[
                styles.puzzleFrame,
                {
                  width: frameSize,
                  height: frameSize,
                  // Волна 2026-11-16 (блок D): скругление рамки/картинки убрано
                  // по запросу владельца - картинка прямоугольная (border-radius
                  // 0). Обводка и тень остались.
                  borderWidth: frameBorder,
                  borderColor: frameColor,
                  transform: [{ scale: emojiPulse }],
                },
              ]}
            >
              {typeof puzzle.emoji === 'string' ? (
                // Fallback: подходящей картинки нет - показываем эмодзи
                <Text style={{ fontSize: emojiSize }}>{puzzle.emoji}</Text>
              ) : (
                // Картинка из assets/images/words (те же, что в «Алфавите»);
                // пульсация - на самой карточке-рамке (см. выше)
                <Image
                  source={puzzle.emoji}
                  style={{
                    width: emojiSize,
                    height: emojiSize,
                    // Подложка цветом в стиле: строка в placeholder ломается в Glide
                    backgroundColor: APP_THEME.surfaceMuted,
                  }}
                  contentFit="contain"
                  transition={200}
                  // Картинка декоративна: слово и действие озвучивает сама
                  // карточка-кнопка (label/hint выше) - без двойного анонса.
                  accessible={false}
                />
              )}
            </Animated.View>
            {typeof puzzle.emoji !== 'string' && (
              <PemuchkaButton word={puzzle.word} accent={frameColor} />
            )}
            </View>
            </AttachedCat>
          </Reanimated.View>
          {!isPhone && !tightGroup && <View pointerEvents="none" style={styles.emojiSpacerBottom} />}
        </View>

        {/* Слово с пропуском; слева - видео-реакция кота (успех / ошибка).
            Слот занят всегда: при показе видео ничего не сдвигается,
            длинное слово не наползает на кота (учтено в availW) */}
        <View style={[styles.wordLine, !en && { zIndex: 1 }, tightGroup && { marginTop: r.s(8) }]}>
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
                <VideoWithPoster
                  player={reactionPlayer}
                  poster={reactionVideo.type === 'success' ? EVENT_POSTERS.success : EVENT_POSTERS.sad}
                  style={{ width: reactionSize, height: reactionSize, borderRadius: reactionSize / 2 }}
                  contentFit="cover"
                />
              </Reanimated.View>
            )}
          </View>

          <View
            style={[
              styles.wordRow,
              {
                marginBottom: r.s(tightGroup ? 8 : 12),
                minHeight: wordCharSize + r.s(10),
              },
            ]}
          >
            {renderWord()}
          </View>

          {/* симметричный пустый слот справа - слово остаётся по центру */}
          <View style={{ width: reactionSlotW }} />
        </View>

        {/* Варианты букв */}
        <View
          style={[
            styles.optionsRow,
            {
              paddingBottom: r.s(tightGroup ? 8 : 16),
              minHeight: optionSize + r.s(10),
            },
          ]}
        >
          {options.map((opt) => {
            const shake = shakeAnims.current[opt.id];
            const translateX = shake ? shakeTranslate(shake) : 0;
            const isCorrect = opt.isCorrect && solved;
            // Праздник верного ответа (порт game v2): угаданная остаётся
            // (correct-revealed), остальные мягко гаснут (wrong-fading);
            // вне праздника - idle.
            const celebrationState: 'idle' | 'wrong-fading' | 'correct-revealed' = isCorrect
              ? 'correct-revealed'
              : solved
                ? 'wrong-fading'
                : 'idle';
            // задача 2: цвет кнопки - из палитры буквы, как в «Алфавите»
            const optColor = LETTER_COLORS[opt.letter] || APP_THEME.accentBlue;

            // Анимация нажатия через ref (задача 8)
            // Используем Animated.Value в ref, т.к. хуки нельзя вызывать внутри map()
            if (!pressScales.current[opt.id]) {
              pressScales.current[opt.id] = new Animated.Value(1);
            }
            const pressScale = pressScales.current[opt.id];
            // Праздник: фейд/пружинка - тоже через ref (паттерн pressScales).
            // id уникальны (nextId++) - на новом пузле значения всегда новые,
            // «зачатки» прошлого праздника не переносятся.
            if (!celebAnimsRef.current[opt.id]) {
              celebAnimsRef.current[opt.id] = {
                fade: new Animated.Value(1),
                scale: new Animated.Value(1),
              };
            }
            const celeb = celebAnimsRef.current[opt.id];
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
                ref={(el) => {
                  optionViewRefs.current[opt.id] = el;
                }}
                style={[
                  // задача 7: на маленьком телефоне 2 кнопки в ряд (сетка 2×2),
                  // на планшете/вебе flexBasis undefined - остаётся один ряд
                  r.isSmall && { flexGrow: 1, alignItems: 'center', marginVertical: optionsGap / 2 },
                  { flexBasis: optionFlexBasis },
                  { transform: [{ translateX }, ...(opt.isCorrect ? [{ scale: hintScale }] : [])] },
                ]}
              >
                {/* Праздник: фейд неправильных (250 мс) и пружинка угаданной
                    (1 → 1.1) - вешаются значениями выше в handleOptionTap */}
                <Animated.View
                  style={{
                    opacity: celeb.fade,
                    transform: [{ scale: celeb.scale }],
                  }}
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
                      aria-disabled={solved}
                      aria-selected={celebrationState === 'correct-revealed'}
                      accessibilityState={{
                        disabled: solved,
                        selected: celebrationState === 'correct-revealed',
                      }}
                      style={[
                        en && styles.optionButton,
                        {
                          width: optionSize,
                          height: optionSize,
                          marginHorizontal: optionsGap / 2,
                          borderRadius: optionRadius,
                          backgroundColor: en ? optColor : undefined,
                        },
                        en && isCorrect && styles.optionButtonCorrect,
                        // Праздник: статичное свечение угаданной (токен
                        // sparkGlow; анимация boxShadow в worklet на web даёт
                        // deprecation-варнинг - как в game)
                        en && celebrationState === 'correct-revealed'
                          ? {
                              boxShadow: [
                                { offsetX: 0, offsetY: 0, blurRadius: 18, color: APP_THEME.sparkGlow },
                              ],
                            }
                          : null,
                      ]}
                    >
                      {!en ? (
                        <View
                          ref={opt.isCorrect ? correctKeyRef : undefined}
                          collapsable={false}
                          style={[isCorrect && { opacity: 0 }, hinted && opt.isCorrect && !solved && styles.keyHint]}
                        >
                          <LetterKey size={optionSize} color={optColor} letter={opt.letter} />
                        </View>
                      ) : (
                        <Text
                          style={[
                            styles.optionText,
                            { fontSize: optionFont },
                            isCorrect && styles.optionTextCorrect,
                          ]}
                        >
                          {opt.letter}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </Animated.View>
                </Animated.View>
              </Animated.View>
            );
          })}
        </View>

        {/* «Далее» (зелёная) - появляется после верного ответа, когда
            договорит праздничная цепочка (задача владельца 2026-12-02,
            как в EN-версии). EN - рядом «🔁 Repeat» (повторить EN слово →
            перевод, как в en-game). Автоперехода больше нет: к новому пузлу
            ведёт только «Далее» (после разблокировки - ещё свайп и ⏭). Место
            ряда занято всегда - раскладка не прыгает. Пока celebrating -
            ряд пуст. */}
        <View style={[styles.nextRow, { height: nextRowH }]}>
          {solved && !celebrating && (
            <>
              <TouchableOpacity
                style={styles.repeatButton}
                onPress={handleRepeat}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={en ? 'Repeat: english word and translation' : 'Повторить букву и слово'}
              >
                <Text style={styles.nextButtonText}>{en ? '🔁 Repeat' : '🔊'}</Text>
              </TouchableOpacity>
              <FlowButton
                title={lang === 'en' ? 'Next →' : 'Далее →'}
                onPress={handleNext}
                reduceMotion={reduceMotion}
                accessibilityLabel={lang === 'en' ? 'Next, next task' : 'Дальше, следующее задание'}
                pillStyle={{ paddingHorizontal: 28 }}
                textStyle={{ fontSize: 19 }}
              />
            </>
          )}
        </View>
        </View>

        {/* Заглушка РСЯ (волна missing-letter-rsy, 2026-11-17): портрет
            телефона + планшеты. Полоса - sibling снизу, не overlay: контент
            выше (contentGroup) занимает screenH − topBarH − rsyAreaH и на
            баннер не наезжает. Место занято всегда - при подключении
            реального SDK контент не прыгнет. */}
        {rsyShown && (
          <View style={[styles.rsyArea, { paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Рекламный баннер Яндекс Игр - только на вебе. На планшетах его
            место заняла заглушка РСЯ (выше), чтобы не было двух баннеров. */}
        {r.isWeb && !r.isMobilePhone && !tabletViewport && !desktopRsy && <AdBanner height={bannerHeight} />}

        {/* Конфетти для серии и финальной модалки (задача 2, 9) - Skia-версия */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        {/* Skia-салют звёзд из точки верного ответа (волна 3), сам снимается */}
        <SkiaStarBurst trigger={skiaBurst.tick} x={skiaBurst.x} y={skiaBurst.y} reduceMotion={reduceMotion} />

        {/* Ambient-эмодзи пузла (порт game v2 Фазы 3): одно эмодзи буквы
            плывёт через экран, пока ребёнок ищет ответ. pointerEvents none -
            тап проходит сквозь него; рендерим ДО burst - праздник всегда
            поверх. reduceMotion - не рендерим. */}
        {ambientEmoji && !reduceMotion && (
          <AmbientEmoji emoji={ambientEmoji.emoji} bounds={{ width: r.width, height: r.height }} />
        )}

        {/* Праздник верного ответа (порт game v2 Фазы 2): 8 эмодзи буквы
            (малые пулы Ъ/Ы/Ь повторяются до 8 внутри pickEmojisForLetter)
            летят радиально от угаданного варианта до краёв экрана, 1800 мс.
            absoluteFill поверх контента - origin уже в оконных координатах
            (measureInWindow); SafeAreaView без паддингов. Заменённый
            startSparks (6 искр у карточки) удалён. reduceMotion - не рендерим. */}
        {letterCelebration && letterCelebration.emojis.length > 0 && !reduceMotion && (
          <FlyingEmojiBurst
            emojis={letterCelebration.emojis}
            origin={letterCelebration.origin}
            bounds={{ width: r.width, height: r.height }}
            size={Math.min(32, Math.max(24, Math.round(r.width / 14)))}
          />
        )}

        {/* Финальная модалка после 10 правильных (задача 9) */}
        <Modal
          visible={showSummary}
          transparent
          animationType="none"
          onRequestClose={() => {
            setShowSummary(false);
            showSummaryRef.current = false; // синхронно, как в «Продолжить» (P2-3/C3)
            navigatingRef.current = false;
          }}
        >
          <View style={styles.modalOverlay}>
            <Reanimated.View style={[styles.modalContent, modalContentStyle]}>
              <Text style={styles.modalTitle}>{lang === 'en' ? 'Session complete! 🎉' : 'Сессия завершена! 🎉'}</Text>
              <Text style={styles.modalMessage}>{lang === 'en' ? 'You guessed 10 words!' : 'Ты угадал 10 слов!'}</Text>
              <Text style={styles.modalStars}>⭐⭐⭐</Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary]}
                  onPress={() => {
                    setShowSummary(false);
                    // P2-3/C3: сбрасываем ref до эффекта - следующая фраза пузла должна играть
                    showSummaryRef.current = false;
                    // И navigatingRef: 10-й ответ не делал переход (goNextPuzzle
                    // заблокирован guard'ом), init-эффект не сбросил его - после
                    // «Продолжить» свайп/⏭ должны работать заново.
                    navigatingRef.current = false;
                    setSessionCount(0);
                    setStreak(0);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={lang === 'en' ? 'Keep playing' : 'Продолжить игру'}
                >
                  <Text style={styles.modalButtonText}>{lang === 'en' ? 'Continue' : 'Продолжить'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => {
                    setShowSummary(false);
                    showSummaryRef.current = false; // синхронно (P2-3/C3)
                    navigatingRef.current = false;
                    router.back();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={lang === 'en' ? 'Back to main menu' : 'Вернуться в главное меню'}
                >
                  <Text style={styles.modalButtonTextSecondary}>{lang === 'en' ? 'Menu' : 'В меню'}</Text>
                </TouchableOpacity>
              </View>
            </Reanimated.View>
          </View>
        </Modal>

        {/* P2-4 (из game): скрытый живой регион для скринридеров. RNW 0.86 -
            announceForAccessibility на вебе noop, анонс обязан быть в DOM
            (aria-live транслируется RNW в атрибут). */}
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

  // Шапка: три зоны (BackButton / 💡·⏭ по центру / MusicButton) - паттерн
  // game v2 / snake-layout-волны 2026-11-16. Высота фиксированная (topBarH).
  topZone: { flex: 1, alignItems: 'flex-start' },
  topZoneCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },

  // Пара кнопок 💡/⏭ в центре шапки: ряд с зазором (тап-зона каждой ≥44 -
  // размер кнопки = topBarBtnH 44/52)
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  iconButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  emojiArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Группа «карточка → слово → варианты». Обычная раскладка - как была:
  // карточка в своей flex-зоне (emojiArea), слово и варианты прижаты к низу.
  // Плотная (портрет телефона + планшеты, волна missing-letter-rsy
  // 2026-11-17): зона карточки сжимается до её размера, а вся группа
  // центрируется по вертикали - свободное место уходит поровну вверх/вниз,
  // карточка стоит вплотную к слову (зазор - marginTop wordLine).
  contentGroup: { flex: 1 },
  contentGroupTight: { flex: 1, justifyContent: 'center' },

  // Плотная зона карточки: высота по содержимому (карточке), не растягивается
  emojiAreaTight: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },

  // Полоса заглушки РСЯ внизу (sibling контента, не overlay)
  rsyArea: { alignItems: 'center', justifyContent: 'center' },

  // Распорки смещения карточки (планшет/десктоп): 3 части воздуха над
  // карточкой, 1 под ней - зазор карточка↔слово = ¼ свободного места зоны
  // (было ½ при центрировании). Телефон: распорки не рендерятся.
  emojiSpacerTop: { flex: 3 },
  emojiSpacerBottom: { flex: 1 },

  emojiWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ─── Карточка-рамка вокруг картинки («Буква потерялась») ───
  // Карточка: светлый фон, мягкая тень, обводка цветом буквы; ширина/высота -
  // инлайном, от раскладки экрана (см. frameSize). Волна 2026-11-16 (блок D):
  // borderRadius и overflow: 'hidden' убраны - картинка прямоугольная
  // (overflow был нужен только для скругления jpg по радиусу карточки)
  puzzleFrame: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  // Мягкое свечение за картинкой удалено (волна 2026-11-17): картинка теперь
  // занимает всю внутреннюю область рамки - свечению негде быть, оно либо
  // полностью пряталось под картинкой, либо торчало за обводку.

  // Ряд: [слот видео] [слово по центру] [пустой слот] - видео на уровне слова
  wordLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Постоянный слот под видео-кота: ширина зарезервирована, пока видео нет - пусто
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
  keyHint: {
    backgroundColor: APP_THEME.accentYellow, borderRadius: SIZES.radiusMd,
    outlineStyle: 'solid', outlineWidth: 3, outlineColor: APP_THEME.accentAmber,
  },
  socket: { alignItems: 'center', justifyContent: 'center' },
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
    flexWrap: 'wrap', // на r.isSmall даёт сетку 2×2, иначе - один ряд из 4
    justifyContent: 'center',
    alignContent: 'center',
    alignItems: 'center',
  },
  // Ряд «Далее» (как в EN-версии): по центру, зелёная крупная кнопка
  // (тап-зона ≥ 44 px). Пока celebrating - ряд пуст (место зарезервировано).
  nextRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // «🔁 Repeat» (EN, как в en-game): белая с зелёной рамкой.
  repeatButton: {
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
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
    fontSize: 19,
  },
  optionButton: {
    backgroundColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  optionButtonCorrect: {
    backgroundColor: APP_THEME.accentGreen,
    // Статичный scale 1.1 убран: увеличением теперь управляет пружинка
    // celebScale праздника (1 → 1.1, port game v2)
  },
  optionText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  optionTextCorrect: {
    ...textShadowStyle(0, 0, 10, APP_THEME.white),
  },

  // P2-4 (из game): скринридер-регион - визуально скрыт, в accessibility-дереве живёт
  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
