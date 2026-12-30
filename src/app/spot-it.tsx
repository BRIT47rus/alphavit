import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { InspectObject } from '../components/spotIt/InspectObject';
import { SpotAlbum } from '../components/spotIt/SpotAlbum.web';
import { Image } from 'expo-image';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { trainerFinishStep, trainerLetterFromRoute, trainerReportError } from '../utils/trainer';
import { ymGameWin } from '../utils/metrikaGame';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { Speech } from '../utils/speech';
import {
  playSfx,
  refreshSoundSettings,
  playWordSound,
  playActionSound,
  stopLetterSound,
  stopWordSound,
  stopActionSound,
} from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { praiseForStreak } from '../utils/praiseLadder';
import { preloadForRoute } from '../utils/mediaPreloader';
import { whenRouteReady } from '../utils/routeGate';
import { addStars, incrementBestScore } from '../utils/storage';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import WordWinBurst from '../components/buildWord/WordWinBurst';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';
import SpotObject from '../components/spotIt/SpotObject';
import SpotTaskBar from '../components/spotIt/SpotTaskBar';
import { buildNextSpotRound, buildRoundFor, buildSpotTrainerRound, type SpotRound, type SpotObject as SpotObjectType } from '../data/spotItData';
import { useLang, type Lang } from '../i18n/language';
import { getRuTranslation } from '../utils/ruWordAudio';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { computeGridLayout } from '../utils/spotItLayout';
import { buildBurstEmojis } from '../utils/spotItCelebration';

/** Обычная пауза после верного тапа (без удлинения праздника). */
const ANSWER_LOCK_MS = 1200;
/** Подсказка после 3 ошибок подряд. */
const HINT_AFTER_ERRORS = 3;
const web = Platform.OS === 'web';

// Праздничный «диско»-фон (блок E - как в game/build-word): 5 кругов,
// оборот 360° за 1200 мс; цвета - токены (accentBlue/Purple/Gold/Green).
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
] as const;

/** DEV-предупреждение: записи нет - тишина, без TTS-подмены. */
function reportMissingVoice(kind: 'letter' | 'word' | 'action', key: string): void {
  if (__DEV__) console.warn(`[spot-it] нет mp3: ${kind}/${key}`);
}

export default function SpotItScreen() {
  const params = useLocalSearchParams<{ trainer?: string; letter?: string }>();
  const lang = useLang();
  const letter = web && lang === 'ru' ? trainerLetterFromRoute(params) : null;
  const trainerRound = useMemo(() => letter ? buildSpotTrainerRound(letter) : null, [letter]);
  // Если параметры пришли после предзагрузки, сбрасываем и поле, и таймеры старой буквы.
  if (letter && !trainerRound) return <Redirect href="/trainer" />;
  return <SpotItGame key={letter} lang={lang} trainerRound={trainerRound} />;
}

function SpotItGame({ lang, trainerRound }: { lang: Lang; trainerRound: SpotRound | null }) {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  // EN-режим: подписи «EN слово · русский перевод» на карточках
  // (механика из en-game, задача владельца 2026-11-24). RU: подписей нет.
  const en = lang === 'en';
  const [round, setRound] = useState<SpotRound>(() => trainerRound ?? buildRoundFor(lang, 0));
  const [foundIds, setFoundIds] = useState<Set<string>>(new Set());
  // Лёгкий режим 🧸 (EN): по умолчанию ВЫКЛЮЧЕН - подпись появляется после
  // тапа по карточке; включается тумблером в шапке. Настройка сессионная:
  // каждый вход - обычный режим.
  const [easyMode, setEasyMode] = useState(false);
  // Тапнутые карточки (верно или неверно - неважно): подпись остаётся
  // до конца раунда; раунд завершён - подписи на ВСЕХ карточках.
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  // Неверно тапнутые (в раунде): их подпись полупрозрачная.
  const [wrongTappedIds, setWrongTappedIds] = useState<Set<string>>(new Set());
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [inspect, setInspect] = useState(false);
  const [detail, setDetail] = useState<SpotObjectType | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);
  const [sessionRound, setSessionRound] = useState(0);
  const [celebration, setCelebration] = useState<{ text: string } | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  // Праздник верного тапа (блок E): диско-фон + эмодзи-взрыв из карточки.
  const [discoOn, setDiscoOn] = useState(false);
  const [burst, setBurst] = useState<{ emojis: string[]; origin: { x: number; y: number } } | null>(
    null,
  );

  const answerLockRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const noErrorStreakRef = useRef(0);
  const hadErrorInRoundRef = useRef(false);
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  /** Счётчик раундов сессии для озвучки задания (не state - не перерисовывает). */
  const roundCountRef = useRef(0);
  /** Полная фраза «Найди картинку на букву» в текущем раунде (1-й и каждый 4-й). */
  const fullTaskRef = useRef(true);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTask = useRef<(() => void) | null>(null);
  const cancelPendingTask = useCallback(() => {
    pendingTask.current?.();
    pendingTask.current = null;
  }, []);

  const celebrateScale = useRef(new Animated.Value(0)).current;
  const celebrateOpacity = useRef(new Animated.Value(0)).current;
  /** Обёртки карточек: measureInWindow даёт центр найденной для burst. */
  const cardRefs = useRef<Map<string, InstanceType<typeof View>>>(new Map());

  // «Повторить» в центре шапки (блок C): пружинка нажатия 0.96
  // (damping 14/stiffness 320 - волна B1 game), reduceMotion - прямая запись.
  const repeatPress = useSharedValue(1);
  const repeatPressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: repeatPress.value }],
  }));

  const announce = (text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  };

  const beginTaskRound = useCallback(() => {
    roundCountRef.current += 1;
    fullTaskRef.current = roundCountRef.current % 4 === 1;
  }, []);

  /** Полная фраза - «Найди картинку на букву» + буква; иначе только буква. */
  const speakTask = useCallback((letter: string, full: boolean) => {
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = playVoiceSequence(
      full
        ? [
            { kind: 'action', key: 'naydikarinkunabukvu' },
            { kind: 'letter', letter },
          ]
        : [{ kind: 'letter', letter }],
    );
  }, []);

  const startRound = useCallback(
    (nextIndex: number) => {
      const next = web ? buildNextSpotRound(lang, nextIndex, round) : buildRoundFor(lang, nextIndex);
      setRound(next);
      setInspect(false);
      setDetail(null);
      setFoundIds(new Set());
      setRevealedIds(new Set());
      setWrongTappedIds(new Set());
      setWrongId(null);
      setHintId(null);
      setCelebration(null);
      wrongStreakRef.current = 0;
      hadErrorInRoundRef.current = false;
      answerLockRef.current = false;
      beginTaskRound();
      // На вебе задание запускает один эффект по объекту раунда, в том числе
      // при выпадении одной и той же буквы два раза подряд.
      if (web) return;
      const full = fullTaskRef.current;
      const t = setTimeout(() => speakTask(next.targetLetter, full), 300);
      roundTimerRef.current = t;
    },
    [lang, round, speakTask, beginTaskRound],
  );

  const taskRound = web ? round : round.targetLetter;
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('spot-it');
      refreshSoundSettings();

      // Озвучка задания при входе / возврате на экран. Первый раунд сессии
      // считается здесь; возврат на экран повторяет форму текущего раунда.
      // playVoiceSequence сам гейтит prefetch-монтирование (web), поэтому
      // звук не звучит без настоящего жеста.
      if (roundCountRef.current === 0) beginTaskRound();
      const letter = typeof taskRound === 'string' ? taskRound : taskRound.targetLetter;
      const t = setTimeout(() => {
        const play = () => speakTask(letter, fullTaskRef.current);
        if (web) pendingTask.current = whenRouteReady('spot-it', play);
        else play();
      }, 300);
      pendingTask.current = () => clearTimeout(t);

      return () => {
        cancelPendingTask();
        clearAll();
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        cancelVoiceSequence();
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        setDiscoOn(false);
        setBurst(null);
        // Баннер победы не «доживает» за экраном: с «Next» (EN) автоперехода
        // нет, а таймер автоперехода (RU) гасится clearAll() - без сброса
        // баннер вернулся бы висящим (как в en-game).
        setCelebration(null);
        if (roundTimerRef.current) {
          clearTimeout(roundTimerRef.current);
          roundTimerRef.current = null;
        }
        if (wrongTimerRef.current) {
          clearTimeout(wrongTimerRef.current);
          wrongTimerRef.current = null;
        }
        answerLockRef.current = false;
      };
    }, [clearAll, taskRound, speakTask, beginTaskRound, cancelPendingTask]),
  );

  const showCelebration = useCallback(
    (text: string) => {
      setCelebration({ text });
      if (web) {
        if (en) schedule(() => setCelebration(null), 1500);
        return;
      }
      if (reduceMotion) {
        celebrateScale.setValue(1);
        celebrateOpacity.setValue(1);
        return;
      }
      celebrateScale.setValue(0);
      celebrateOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(celebrateOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(celebrateScale, { toValue: 1.1, duration: 220, useNativeDriver: true }),
          Animated.timing(celebrateScale, { toValue: 1, duration: 160, useNativeDriver: true }),
        ]),
      ]).start();
      // EN: баннер не «висит» до следующего раунда (автоперехода нет) -
      // гаснет через 1500 мс, не перекрывает сетку, пока ребёнок ищет «Next».
      if (en) {
        schedule(() => {
          Animated.timing(celebrateOpacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }).start();
          schedule(() => setCelebration(null), 300);
        }, 1500);
      }
    },
    [en, reduceMotion, celebrateScale, celebrateOpacity, schedule],
  );

  /** Эмодзи-взрыв из центра найденной карточки (блок E). Один burst
   *  одновременно: если предыдущий ещё летит - не перезаписываем origin,
   *  иначе анимации перезапустятся посреди праздника (паттерн game). */
  const showBurst = useCallback(
    (object: SpotObjectType) => {
      const emojis = buildBurstEmojis(object.emoji);
      const reveal = (origin: { x: number; y: number }) =>
        setBurst((prev) => (prev ? prev : { emojis, origin }));
      let measured = false;
      const cardView = cardRefs.current.get(object.id);
      if (cardView) {
        cardView.measureInWindow((x, y, w, h) => {
          measured = true;
          reveal({ x: x + w / 2, y: y + h / 2 });
        });
      }
      schedule(() => {
        // measureInWindow не ответил (редко на вебе) - фолбэк: центр экрана;
        // burst с клампингом всё равно остаётся в границах.
        if (measured) return;
        reveal({ x: r.width / 2, y: r.height / 2 });
      }, 80);
    },
    [schedule, r.width, r.height],
  );

  const handleWin = useCallback(
    (lastObject: SpotObjectType) => {
      ymGameWin();
      answerLockRef.current = true;
      playSfx('win');
      // Голос победы: «Молодец!» → слово картинки (решение владельца
      // 2026-11-12: буква на верном тапе не звучит; в конце раунда сначала
      // «Молодец!», дожидаемся, потом слово, потом следующий раунд).
      // playVoiceSequence гасит предыдущий голосовой поток (задание) сам.
      // Лестница похвалы (2026-12-08): серия раундов без ошибок - голос теплее
      // (как «Найди букву»: 3+ подряд - «супер»). Серия считается ниже, здесь - та же.
      const praise = praiseForStreak(hadErrorInRoundRef.current ? 0 : noErrorStreakRef.current + 1);
      const winVoice = playVoiceSequence([
        { kind: 'action', key: praise.key },
        { kind: 'word', word: lastObject.word },
      ]);
      taskVoiceRef.current = winVoice;
      setConfettiTrigger((c) => c + 1);

      // Ребаланс звёзд (2026-11-13): звезда - за каждый второй раунд (+1 за 2
      // раунда, было за каждый); серия без ошибок ×5 - +1 ⭐ (было ×3 → +1,
      // ×5 → +2). В раунде без награды праздник остаётся, но без «+N ⭐».
      let roundStars = (sessionRound + 1) % 2 === 0 ? 1 : 0;
      let bonusStars = 0;
      if (!hadErrorInRoundRef.current) {
        const streak = noErrorStreakRef.current + 1;
        noErrorStreakRef.current = streak;
        if (streak === 5) {
          bonusStars = 1;
          playSfx('star');
          noErrorStreakRef.current = 0;
        }
      } else {
        noErrorStreakRef.current = 0;
      }
      const totalStars = roundStars + bonusStars;

      showCelebration(totalStars > 0 ? `Молодец! +${totalStars} ⭐` : 'Молодец! 🔥');
      announce(
        totalStars > 0
          ? `Правильно, ${lastObject.word}, +${totalStars} звезда!`
          : `Правильно, ${lastObject.word}`,
      );

      (async () => {
        // Запись в AsyncStorage сохранена (UI-счётчики рекорда и звёзд
        // удалены из шапки, ключи и трофеи не тронуты - волна 2026-11-16).
        await addStars(totalStars);
        await incrementBestScore('spotItRounds', 1);
      })();

      // Новый раунд: RU - автопереход после конца цепочки «Молодец!→слово»
      // (+200 мс буфер, cap 5000 мс - прежнее поведение). EN - автоперехода
      // НЕТ (как в en-game): к следующему заданию ведёт кнопка «Next»,
      // answerLockRef держится до нажатия.
      if (en) return;
      const nextRoundMs = Math.min(5000, Math.max(1200, winVoice.totalMs + 200));
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      roundTimerRef.current = schedule(() => {
        roundTimerRef.current = null;
        if (trainerRound) {
          trainerFinishStep();
          if (router.canGoBack()) router.back();
          else router.replace('/trainer');
          return;
        }
        const nextIndex = sessionRound + 1;
        setSessionRound(nextIndex);
        startRound(nextIndex);
      }, nextRoundMs);
    },
    [en, schedule, sessionRound, startRound, showCelebration, trainerRound, router],
  );

  // Кнопка «Далее» (EN-режим, как в en-game): единственный путь к
  // следующему заданию после завершённого раунда.
  const goNextRound = useCallback(() => {
    playSfx('click');
    const nextIndex = sessionRound + 1;
    setSessionRound(nextIndex);
    startRound(nextIndex);
  }, [sessionRound, startRound]);

  // Лупа и повтор слова не влияют на счёт и серию ответов.
  const listen = (item: SpotObjectType) => {
    cancelPendingTask();
    taskVoiceRef.current = playVoiceSequence([{ kind: 'word', word: item.word }]);
  };
  const browse = (item: SpotObjectType) => {
    setInspect(false);
    setDetail(item);
    listen(item);
  };
  const toggleLens = () => {
    if (answerLockRef.current) return;
    cancelPendingTask();
    setInspect(!inspect);
    setHintId(null);
    setWrongId(null);
    if (inspect) taskVoiceRef.current?.cancel();
    else taskVoiceRef.current = playVoiceSequence([{ kind: 'action', key: 'najminakartinu' }]);
  };
  const requestHint = () => {
    if (answerLockRef.current) return;
    const next = round.targetObjects.find(item => !foundIds.has(item.id));
    if (!next) return;
    cancelPendingTask();
    setInspect(false);
    setWrongId(null);
    setHintId(next.id);
    playSfx('click');
    speakTask(round.targetLetter, true);
  };
  const dismissDetail = () => {
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
    setDetail(null);
  };
  const handlePress = useCallback(
    (object: SpotObjectType) => {
      // Раунд завершён (EN-режим, как в en-game): тап по ЛЮБОЙ карточке
      // озвучивает её слово - только английский. До lock-гвардов:
      // answerLockRef стоит с победы. Повторный тап глушит предыдущее
      // слово (канал словесный).
      if (en && foundIds.size >= round.targetCount) {
        void playWordSound(object.word).then((played) => {
          if (!played) reportMissingVoice('word', object.word);
        });
        announce(object.word);
        return;
      }
      if (answerLockRef.current) return;
      if (foundIds.has(object.id)) return;
      cancelPendingTask();
      if (web) taskVoiceRef.current?.cancel();

      const isTarget = round.targetObjects.some((o) => o.id === object.id);

      if (isTarget) {
        answerLockRef.current = true;
        setFoundIds((prev) => new Set([...prev, object.id]));
        // EN: подпись карточки появилась после тапа - и не исчезает
        // до конца раунда.
        if (en) setRevealedIds((prev) => new Set([...prev, object.id]));
        wrongStreakRef.current = 0;
        setWrongId(null);
        setHintId(null);

        // На вебе SpotAlbum сам запускает перелёт и искры на карточке.
        if (!web) {
          setDiscoOn(true);
          showBurst(object);
        }

        playSfx('correct');
        // Только название предмета (решение владельца 2026-11-12): буква
        // на верном тапе не произносится. Записи есть у всех слов пула;
        // если записи нет - тишина + DEV-предупреждение (политика проекта).
        const newFoundCount = foundIds.size + 1;
        // Последнее слово произносит цепочка победы после похвалы.
        if (newFoundCount < round.targetCount || !web) {
          void playWordSound(object.word).then((played) => {
            if (!played) reportMissingVoice('word', object.word);
          });
          announce(object.word);
        }
        if (newFoundCount >= round.targetCount) {
          handleWin(object);
        } else {
          const t = setTimeout(() => {
            answerLockRef.current = false;
          }, web ? 600 : ANSWER_LOCK_MS);
          roundTimerRef.current = t;
        }
        return true;
      } else {
        if (trainerRound) trainerReportError();
        playSfx('wrong');
        setWrongId(object.id);
        // EN: тапнули (неверно) - показали подпись, она полупрозрачная.
        if (en) {
          setRevealedIds((prev) => new Set([...prev, object.id]));
          setWrongTappedIds((prev) => new Set([...prev, object.id]));
        }
        wrongStreakRef.current += 1;
        hadErrorInRoundRef.current = true;
        noErrorStreakRef.current = 0;

        if (wrongStreakRef.current >= HINT_AFTER_ERRORS) {
          const undiscovered = round.targetObjects.find((o) => !foundIds.has(o.id));
          if (undiscovered) {
            setHintId(undiscovered.id);
          }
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
          setWrongId(null);
          wrongTimerRef.current = null;
        }, web ? 1150 : 700);
      }
    },
    [en, foundIds, round, handleWin, showBurst, cancelPendingTask, trainerRound],
  );

  const repeatTask = useCallback(() => {
    cancelPendingTask();
    if (web) setInspect(false);
    playSfx('click');
    speakTask(round.targetLetter, true);
  }, [round.targetLetter, speakTask, cancelPendingTask]);

  const paddingH = r.padding;
  const isPhoneLike = r.isSmall || r.isMobilePhone || r.width < 768;
  // Шапка - 3 зоны (паттерн game v2 / snake-layout): назад · «Повторить»
  // по центру · музыка. Воздух сверху/снизу (паттерн memory-волны): кнопки
  // не прилепают к верхнему краю - иконки не обрезаются, тап-зоны целы.
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const headerRepeatSize = Math.max(44, r.s(isPhone ? 44 : 48));
  const headerRepeatIcon = Math.round(headerRepeatSize * 0.45);
  // taskBar - только бейдж-буква (блок B): высота по содержимому бейджа
  // (та же формула, что в SpotTaskBar), освобождённое место достаётся
  // сетке карточек (блок D).
  const badgeFont = r.s(isPhoneLike ? 32 : 44);
  const taskBarH = Math.ceil(badgeFont * 1.15) + r.s(12) + r.s(6);

  // РСЯ-полоса снизу (волна баннеров 2026-12-04, паттерн game.tsx):
  // место резервируется ВСЕГДА (sibling) - при живом SDK контент не прыгнет;
  // сам RsyPlaceholder решает, показывать ли блок (домен/подписка/VK).
  // Зазор BANNER_SAFE_GAP держит тап-зоны карточек от баннера.
  const rsySize = adaptiveRsySize(r, r.isMobilePhone && r.height > r.width);
  const rsyAreaH = isRsySurfaceEnabled() ? BANNER_SAFE_GAP + rsySize.height : 0;
  const bottomPadding = r.s(8);

  const availW = r.width - paddingH * 2;
  const availH = r.height - topBarH - taskBarH - rsyAreaH - bottomPadding;

  const { cols, rows, cellSize, gap } = useMemo(
    () => computeGridLayout(round.totalCount, availW, availH, SIZES.paddingSm),
    [round.totalCount, availW, availH],
  );
  // Подписи под объектом нет (решение владельца 2026-11-12) - эмодзи
  // занимает ~3/4 ячейки; размер ячейки - из computeGridLayout.
  const emojiSize = Math.floor(cellSize * 0.75);

  const scoreBoxMinW = r.s(isPhoneLike ? 60 : 75);
  const scoreValueSize = r.s(isPhoneLike ? 17 : 21);
  // Раунд завершён (все цели найдены): в EN подписи на ВСЕХ карточках +
  // кнопка «Next» у целевой буквы (автоперехода нет, как в en-game).
  const roundComplete = foundIds.size >= round.targetCount;
  // Ширина кнопки «Next» справа от буквы (EN; место резервируется всегда,
  // буква не сдвигается при победе).
  const nextBtnW = r.s(isPhoneLike ? 120 : 150);
  const rowsArray: SpotObjectType[][] = [];
  for (let i = 0; i < rows; i++) {
    rowsArray.push(round.allObjects.slice(i * cols, (i + 1) * cols));
  }

  /** Подпись карточки (EN): EN слово (строка 1), русский перевод (строка 2). */
  const captionFor = (obj: SpotObjectType): { en: string; ru: string } => ({
    en: obj.word,
    ru: getRuTranslation(obj.word)?.ru ?? '',
  });

  /** Прозрачность подписи: найденная и раунд завершён - полная; неверно
   *  нажатая - полупрозрачная; остальные (лёгкий режим, ещё не тапнули) -
   *  чуть прозрачнее полной. */
  const captionOpacityFor = (obj: SpotObjectType): number => {
    if (foundIds.has(obj.id) || roundComplete) return 1;
    if (wrongTappedIds.has(obj.id)) return 0.45;
    return 0.8;
  };

  const screen = (
    <ScreenBackground preset="spotIt" style={web ? { overflow: 'visible' } : undefined}>
      {/* Диско-фон верного тапа (блок E): первым ребёнком - за контентом,
          pointerEvents none (внутри компонента), тапы проходят насквозь.
          Снимает себя по onDone (1200 мс; reduceMotion - статичный слой
          400 мс), cleanup фокуса тоже гасит. */}
      {discoOn && (
        <DiscoBackdrop
          colors={DISCO_COLORS}
          bounds={{ width: r.width, height: r.height }}
          reduceMotion={reduceMotion}
          onDone={() => setDiscoOn(false)}
        />
      )}
      <SafeAreaView style={styles.safeArea}>
        {web ? (
          <SpotAlbum key={sessionRound} width={r.width} height={r.height - rsyAreaH} still={reduceMotion}
            round={round} found={foundIds} wrong={wrongId} hint={hintId} praise={celebration?.text}
            english={en} easy={easyMode} revealed={revealedIds} inspect={inspect} detail={detail}
            onRepeat={repeatTask} onHint={requestHint} onLens={toggleLens} onNext={goNextRound}
            onEasy={() => { playSfx('toggle'); setEasyMode(v => !v); }}
            onClose={dismissDetail} onRead={item => { if (!answerLockRef.current) listen(item); }} onBrowse={browse}
            onSelect={item => inspect ? browse(item) : handlePress(item)}
          />
        ) : (
          <>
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
            <View
              style={[
                styles.scoreBox,
                {
                  minWidth: scoreBoxMinW,
                  marginLeft: r.s(8),
                  paddingHorizontal: r.s(10),
                  paddingVertical: r.s(4),
                  borderRadius: r.s(12),
                  backgroundColor: APP_THEME.accentBlue,
                },
              ]}
            >
              <Text
                style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textOnAccent }]}
              >
                ✅ {foundIds.size}/{round.targetCount}
              </Text>
            </View>
          </View>

          {/* «Повторить» - icon-only в центре шапки (блок C): тап - послушать
              задание ещё раз. Пружинка 0.96, disabled-состояния нет (кнопка
              всегда активна); focus-visible - глобальный CSS из +html.tsx. */}
          <View style={[styles.topZoneCenter, en && styles.topActionsRow]}>
            <Reanimated.View style={repeatPressStyle}>
              <TouchableOpacity
                style={[styles.headerRepeat, { width: headerRepeatSize, height: headerRepeatSize }]}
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
                accessibilityLabel="Повторить"
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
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
            </Reanimated.View>
            {/* Лёгкий режим (EN, как в en-game): тумблер 🧸 рядом с «Повторить»;
                жёлтый = включён (подписи «EN / RU» на всех карточках), белый
                с жёлтой рамкой = выключен (подпись после тапа). */}
            {en && (
              <TouchableOpacity
                style={[
                  styles.easyPill,
                  {
                    width: headerRepeatSize,
                    height: headerRepeatSize,
                    marginLeft: r.s(8),
                    borderRadius: headerRepeatSize / 2,
                    backgroundColor: easyMode ? APP_THEME.accentYellow : APP_THEME.surface,
                    borderWidth: easyMode ? 0 : 2,
                    borderColor: APP_THEME.accentYellow,
                  },
                ]}
                onPress={() => {
                  playSfx('toggle');
                  setEasyMode((v) => !v);
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  easyMode
                    ? 'Easy mode: on, word captions on cards'
                    : 'Easy mode: off, captions appear after tap'
                }
                accessibilityState={{ selected: easyMode }}
                aria-selected={easyMode}
              >
                <Text style={{ fontSize: headerRepeatIcon, lineHeight: headerRepeatIcon * 1.1 }}>🧸</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* taskBar: целевая буква; в EN рядом - кнопка «Next» (как в en-game):
            появляется ТОЛЬКО когда раунд завершён, автоперехода нет. Кнопка
            зелёная (accentGreen), крупная - рядом с бейджем буквы. Место под
            неё резервируется всегда - буква не сдвигается при победе. RU:
            только буква (прежде). */}
        <View style={[styles.taskBar, { height: taskBarH, gap: r.s(12) }]}>
          <SpotTaskBar letter={round.targetLetter} />
          {!en && !roundComplete && (
            <TouchableOpacity accessibilityRole="button"
              accessibilityLabel={inspect ? 'Выключить лупу' : 'Рассмотреть картинку под лупой'}
              accessibilityState={{ selected: inspect }} aria-pressed={inspect}
              onPress={() => {
                if (!inspect) {
                  if (answerLockRef.current) return;
                  if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
                  taskVoiceRef.current = playVoiceSequence([{ kind: 'tts', text: 'Нажми на картинку, чтобы рассмотреть её.' }]);
                } else taskVoiceRef.current?.cancel();
                setInspect(!inspect);
              }}
              style={{ width: 48, height: 44, alignItems: 'center', justifyContent: 'center',
                borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: APP_THEME.accentGold,
                backgroundColor: inspect ? APP_THEME.accentGold : APP_THEME.surface, ...SIZES.shadowSm }}>
              <Image source={require('../../assets/images/playsets/lens.webp')} style={{ width: 39, height: 39 }} />
            </TouchableOpacity>
          )}
          {en ? (
            roundComplete ? (
              <TouchableOpacity
                style={[
                  styles.nextButton,
                  {
                    width: nextBtnW,
                    height: Math.round(badgeFont * 1.15),
                    borderRadius: SIZES.radiusMd,
                  },
                ]}
                onPress={goNextRound}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Next, next task"
              >
                <Text style={[styles.nextButtonText, { fontSize: r.s(isPhoneLike ? 18 : 22) }]}>
                  Next →
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={{ width: nextBtnW, height: Math.round(badgeFont * 1.15) }} />
            )
          ) : null}
        </View>

        <View
          style={[
            styles.grid,
            {
              paddingHorizontal: paddingH,
              paddingBottom: bottomPadding,
            },
          ]}
        >
          {rowsArray.map((row, ri) => (
            <View key={ri} style={[styles.row, { gap, marginBottom: gap }]}>
              {row.map((obj) => (
                <View
                  key={obj.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(obj.id, el);
                    else cardRefs.current.delete(obj.id);
                  }}
                >
                  <SpotObject
                    object={obj}
                    found={foundIds.has(obj.id)}
                    wrong={wrongId === obj.id}
                    hint={hintId === obj.id}
                    reduceMotion={reduceMotion}
                    onPress={() => {
                      if (!inspect || en) return handlePress(obj);
                      setInspect(false);
                      setDetail(obj);
                      listen(obj);
                    }}
                    containerStyle={{ width: cellSize, height: cellSize }}
                    emojiSize={emojiSize}
                    // Подпись «EN · перевод» (EN-режим): лёгкий режим - всегда;
                    // обычный - после тапа по карточке; раунд завершён - на всех.
                    caption={en ? captionFor(obj) : null}
                    showCaption={en && (easyMode || roundComplete || revealedIds.has(obj.id))}
                    captionOpacity={en ? captionOpacityFor(obj) : 1}
                    // EN: раунд завершён - найденные карточки снова нажимаются
                    // (тап озвучивает слово, см. handlePress).
                    tapFound={inspect || (en && roundComplete)}
                  />
                </View>
              ))}
            </View>
          ))}
        </View>

          </>
        )}
        {/* РСЯ-полоса снизу (2026-12-04): sibling после сетки, место занято
            всегда; RsyPlaceholder сам решает по среде (домен/подписка/VK). */}
        {rsyAreaH > 0 && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Эмодзи-взрыв верного тапа (блок E): 10 глифов объекта из центра
            карточки (координаты оконные - measureInWindow), полёт 1200 мс,
            радиус 0.4 меньшей стороны, стаггер 40 мс, клампинг в экран;
            pointerEvents="none" внутри - следующий тап не заблокирован.
            reduceMotion - один статичный эмодзи 400 мс (внутри WordWinBurst). */}
        {burst && (
          <WordWinBurst
            emojis={burst.emojis}
            origin={burst.origin}
            bounds={{ width: r.width, height: r.height }}
            size={r.s(r.isSmall ? 24 : 30)}
            reduceMotion={reduceMotion}
            onDone={() => setBurst(null)}
          />
        )}

        {!web && celebration && (
          <View style={styles.celebrationOverlay} pointerEvents="none">
            <Animated.View
              style={[
                styles.celebrationBanner,
                {
                  paddingHorizontal: r.s(30),
                  paddingVertical: r.s(20),
                  borderRadius: r.s(30),
                  opacity: celebrateOpacity,
                  transform: [{ scale: celebrateScale }],
                },
              ]}
            >
              <Text style={[styles.celebrationText, { fontSize: r.s(isPhoneLike ? 22 : 28) }]}>
                {celebration.text}
              </Text>
            </Animated.View>
          </View>
        )}

        {!web && !reduceMotion && foundIds.size >= round.targetCount && (
          <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        )}

        <View style={styles.srLive} aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>
      </SafeAreaView>
      {!web && detail && <InspectObject item={detail} reduced={reduceMotion} close={dismissDetail} repeat={() => listen(detail)} />}
    </ScreenBackground>
  );
  return web ? (
    <div style={{ display:'flex', flex:1, flexDirection:'column', minHeight:0, overflow:'clip' }}>
      {screen}
    </div>
  ) : screen;
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
  },
  topZone: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topZoneCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  scoreBox: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  scoreValue: {
    fontWeight: 'bold',
  },
  headerRepeat: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  // Ряд кнопок центра шапки (EN): «Повторить» и тумблер лёгкого режима.
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Тумблер лёгкого режима (EN, как в en-game): круг рядом с «Повторить»;
  // жёлтый - включён, белый с жёлтой рамкой - выключен.
  easyPill: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  // Кнопка «Next» справа от целевой буквы (EN, как в en-game): зелёная,
  // ширина и высота заданы инлайном по размеру бейджа.
  nextButton: {
    backgroundColor: APP_THEME.accentGreen,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  nextButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  taskBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Низ РСЯ (2026-12-04): полоса центрируется, высота/зазор - инлайном.
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationBanner: {
    backgroundColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  celebrationText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
