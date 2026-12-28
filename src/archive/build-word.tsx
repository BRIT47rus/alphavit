import { petScene } from '../utils/petRewards';
import { Speech } from '../utils/speech';
import { hasUserGesture } from '../utils/firstGesture';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PressButton from '../components/common/PressButton';
import FlowButton from '../components/common/FlowButton';
import ScreenBackground from '../components/ScreenBackground';
import AdBanner from '../components/AdBanner';
import { useSubscriptionActive } from '../utils/subscription';
import { isYandexPlatform } from '../utils/yandex';
import { reportLetterAnswer } from '../utils/letterStats';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { SkiaConfettiOnDemand as Confetti, SkiaMagicTrailOnDemand as SkiaMagicTrail } from '../components/skia/SkiaEffects';
import Mascot, { type MascotPose } from '../components/Mascot';
import BlockRim from './buildWord/BlockRim';
import WordSlot from './buildWord/WordSlot';
import SyllableButton from './buildWord/SyllableButton';
import WordCard from './buildWord/WordCard';
import WordWinBurst from '../components/buildWord/WordWinBurst';
import WordWinDisco from './buildWord/WordWinDisco';
import type { ShuffledSyllable, TouchableOpacityRef } from './buildWord/types';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { playSfx, refreshSoundSettings, playActionSound, stopActionSound, playSyllableSound, stopSyllableSound, playWordSound, stopWordSound, playVerseSound, stopVerseSound } from '../utils/sounds';
import { ymGameWin } from '../utils/metrikaGame';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME } from '../utils/theme';
import { getScreenRole, getGroupLayout } from '../utils/groupLayout';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { shuffle } from '../utils/randomize';
import { syllableColor } from '../utils/buildWordColors';
import { playVoiceSequence } from '../utils/voiceSequence';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { SYLLABLE_DURATIONS_MS } from '../utils/syllableAudio';

import { View, Text, StyleSheet, SafeAreaView, PanResponder } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import {
  addStars,
  incrementBestScore,
  getSettings,
  getCachedSettings,
} from '../utils/storage';
import { BUILD_WORDS, indicesForSyllableCounts, type BuildWord } from '../data/buildWords';
import { getBuildWordImage } from '../data/buildWordImages';

// ─── Тайминги победной реплики ─────────────────────────────
// «Молодец! Ты собрал слово!» → слоги по очереди → СЛОВО ЦЕЛИКОМ.
// АВТО-ПЕРЕХОДА больше нет: стих («🎵 Стих») можно дослушать без спешки.
// Дальше ведёт зелёная кнопка «Далее ➡» либо 30-секундная страховка (1.1).
//
// Паузы победной цепочки считаются из ДЛИТЕЛЬНОСТЕЙ записей (ffprobe-карты
// ACTION/SYLLABLE_DURATIONS_MS), а не из фиксированных констант: прежние
// 600/1700/650/550 мс давали наложения - «Молодец!» играет 2250 мс и слоги
// по SYL_SPEECH_DELAY=1700 начинались до его конца, слог «руш» (1200 мс)
// перехлёстывал шаг SYL_STEP=650, «Молодец!» запускался по 600 мс раньше
// конца длинного слога («руш» 1200, «жи́к»/«боч»/«буз» 1000–1050).
// Задержка после похвалы и между слогами - 200 мс, перед словом - 100 мс.
const PRAISE_GAP_MS = 200; // после похвалы перед первым слогом цепочки
const SYL_GAP_MS = 200; // между слогами победной цепочки
const WIN_DELAY_FLOOR_MS = 300; // нижняя граница «последний слог договорён»
const NEXT_WORD_FALLBACK_MS = 30000; // страховка: ребёнок «залип» в празднике - тихий переход

/** Длительность записи фразы-действия (мс); нет ключа - оценка 800 мс. */
const actionDur = (k: string) => ACTION_DURATIONS_MS[k] ?? 800;

/** Длительность записи слога (мс); нет ключа - оценка 700 мс (та же конвенция в zaitsev-cubes). */
const sylDur = (s: string) => SYLLABLE_DURATIONS_MS[s.toLowerCase()] ?? 700;

const HINT_AFTER = 2; // ошибок подряд → пульс правильного слога
const AUTO_PLACE_AFTER = 4; // ошибок подряд → ставим правильный слог сами
const IDLE_HINT_MS = 8000; // бездействие → авто-подсказка
const FLIGHT_MS = 420; // полёт слога от кнопки к слоту
const FLY_BADGE_W = 96;
const FLY_BADGE_H = 64;
/** Праздник победы: сколько эмодзи разлетается (ТЗ Q5 - 10, источник word.emoji) */
const WIN_BURST_COUNT = 10;

/**
 * Заглушка РСЯ (волна build-word-rsy, 2026-11-18): показывать ли полосу
 * ещё и на планшетах в портрете (728×90 / 468×60). По умолчанию false -
 * как в build-sentence (планшет там вне скоупа по решению владельца);
 * включается одной правкой, если решат добавить планшеты.
 */
const INCLUDE_TABLET_PORTRAIT = false;

/** Состояние раунда одним объектом - placed и shuffled всегда согласованы */
type RoundState = {
  shuffled: ShuffledSyllable[];
  placed: (ShuffledSyllable | null)[];
};

let nextId = 1;

function makeRound(word: BuildWord): RoundState {
  const shuffled: ShuffledSyllable[] = shuffle(
    word.syllables.map((s, i) => ({
      id: nextId++,
      text: s.text,
      sound: s.sound,
      originalIndex: i,
      used: false,
    })),
  );
  return { shuffled, placed: Array(word.syllables.length).fill(null) };
}

// ─── Кнопка слога - вынесена в src/components/buildWord/SyllableButton.tsx ──

// ─── Карточка с эмодзи - вынесена в src/components/buildWord/WordCard.tsx ───

// ─── Чип счётчика - вынесен в src/components/buildWord/ScoreChip.tsx ────────

// ─── Слот для слога - вынесен в src/components/buildWord/WordSlot.tsx ──────

// ─── Экран ─────────────────────────────────────────────────
export default function BuildWordScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // ─── Портретные роли (волна build-word-portrait, 2026-11-18) ───
  // «Планшет» на вебе нельзя брать из `r.isTablet` (там deviceType всегда
  // 'web') - по геометрии окна, как в match3/memory/missing-letter.
  // Скоуп волны: портрет телефона + портрет планшета (portraitScope).
  // Ландшафт телефона и десктоп - формулы без изменений.
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  const tabletPortrait = tabletViewport && r.height > r.width;
  const portraitScope = portraitPhone || tabletPortrait;


  // «Сложность слов» (родзона): из какого пула раздавать слова. Кэш настроек
  // греется на старте (`loadSoundSettings` → `getSettings`), поэтому первое слово
  // выбирается уже из разрешённого пула - слово не подменяется в первом кадре.
  const poolRef = useRef<number[]>(indicesForSyllableCounts(getCachedSettings()?.syllableCounts));
  const [wordIndex, setWordIndex] = useState(() => {
    const pool = poolRef.current;
    return pool[Math.floor(Math.random() * pool.length)] ?? 0;
  });
  const [round, setRound] = useState<RoundState>(() => makeRound(BUILD_WORDS[wordIndex]));
  const [celebrating, setCelebrating] = useState(false);
  const [hintSyllableId, setHintSyllableId] = useState<number | null>(null);
  const [wrong, setWrong] = useState({ id: 0, token: 0 });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  /** Слог в полёте - кнопка приглушена, слот ждёт приземления */
  const [flying, setFlying] = useState<{ id: number; text: string; color: string } | null>(null);
  const [slotPulseToken, setSlotPulseToken] = useState(0);
  /** Бейдж праздника: серия 🔥 (золотое слово - только рамка, волна v2 блок B) */
  const [comboBadge, setComboBadge] = useState<{ text: string } | null>(null);
  /** Праздник победы: эмодзи слова разлетаются из центра карточки (блок E) */
  const [winBurst, setWinBurst] = useState<{ origin: { x: number; y: number }; emojis: string[] } | null>(null);
  /** Маскот: кратко грустит после 2 ошибок подряд / задумывается при простое (2.6) */
  const [mascotSad, setMascotSad] = useState(false);
  const [mascotThinking, setMascotThinking] = useState(false);

  // Синхронное зеркало раунда: обработчики тапов читают его, а не стейт из замыкания -
  // быстрый второй тап никогда не видит устаревший placed/shuffled
  const roundRef = useRef<RoundState>(round);

  const setRoundSync = useCallback((next: RoundState) => {
    roundRef.current = next;
    setRound(next);
  }, []);

  const word = BUILD_WORDS[wordIndex];
  const totalSlots = word.syllables.length;
  const nextEmpty = round.placed.findIndex((p) => p === null);
  // Картинка слова: выделенный webp (buildWordImages) или вариант алфавита
  // (LETTER_VARIANTS через findWordImage); нет - эмодзи-фолбэк на карточке.
  const wordImage = useMemo(() => getBuildWordImage(word.text), [word.text]);

  const wordIndexRef = useRef(wordIndex);
  const celebratingRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const queueRef = useRef<number[]>([]);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** Победная речь («Молодец!» → слоги → слово) - отменяется отдельно от прочих таймеров */
  const victorySpeechTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** Задание раунда («Собери слово X») - handle playVoiceSequence, отменяется при раздаче/уходе */
  const taskVoiceRef = useRef<ReturnType<typeof playVoiceSequence> | null>(null);
  const [reading, setReading] = useState<number | 'whole' | null>(null);
  const flyingRef = useRef<ShuffledSyllable | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Страховка «залип в празднике» - отдельно, чтобы её мог снять тап «🎵 Стих» (3) */
  const nextWordFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Единственный таймер «маскот грустит» - иначе новый промах гасит грусть прошлым таймером (10) */
  const mascotSadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonRefs = useRef<Record<number, View | null>>({});
  const slotRefs = useRef<Record<number, TouchableOpacityRef | null>>({});
  const comboRef = useRef(0); // серия слов подряд без единой ошибки
  const hadErrorRef = useRef(false); // в текущем слове была ошибка (для сброса серии)
  const cardRef = useRef<TouchableOpacityRef | null>(null); // центр карточки (старт праздника)

  // Полёт слога: позиция через transform (правило проекта - не left/top)
  const flyX = useSharedValue(0);
  const flyY = useSharedValue(0);
  const flyScale = useSharedValue(1);
  const flyOpacity = useSharedValue(0);

  const flyStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: 0,
    top: 0,
    opacity: flyOpacity.value,
    transform: [
      { translateX: flyX.value - FLY_BADGE_W / 2 },
      { translateY: flyY.value - FLY_BADGE_H / 2 },
      { scale: flyScale.value },
    ],
  }));

  // Праздник: вспышка экрана (полёт звезды к счётчику ⭐ убран вместе со счётчиками)
  const flashOpacity = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flashOpacity.value }));

  // Бейдж золотого слова над карточкой удалён (волна v2, блок B - решение
  // владельца по §8.2 отчёта v1); бейдж серии «🔥 ×N» - пружинное появление
  const comboEnter = useSharedValue(0);
  useEffect(() => {
    if (!comboBadge) {
      comboEnter.value = 0;
      return;
    }
    if (reduceMotion) {
      comboEnter.value = 1;
      return;
    }
    comboEnter.value = 0;
    comboEnter.value = withSpring(1, { damping: 9, stiffness: 170 });
  }, [comboBadge, reduceMotion, comboEnter]);
  const comboStyle = useAnimatedStyle(() => ({
    opacity: comboEnter.value,
    transform: [{ scale: comboEnter.value }],
  }));

  // Кнопка «🎵 Стих» после победы делает 3 пульса, чтобы её заметили (2.2)
  const versePulse = useSharedValue(1);
  useEffect(() => {
    if (!celebrating || reduceMotion || !word.verse) {
      cancelAnimation(versePulse);
      versePulse.value = 1;
      return;
    }
    versePulse.value = withRepeat(
      withSequence(withTiming(1.06, { duration: 400 }), withTiming(1, { duration: 400 })),
      3,
      false,
    );
    return () => cancelAnimation(versePulse);
  }, [celebrating, reduceMotion, word.verse, versePulse]);
  const versePulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: versePulse.value }],
  }));

  // Появление блока кнопок победы: справа (выезд по X), на узком экране - снизу (по Y).
  // Breakpoint: с 360 px карточка + колонка кнопок влезают в строку (iPhone SE 320 - нет).
  // Волна build-word-portrait (2026-11-18): на портрете телефона И планшета
  // кнопки всегда под карточкой (stacked) - иначе пара «карточка + колонка
  // кнопок» центрируется как группа и карточка уезжает от центра экрана
  // (замер «до» 768×1024: карточка cx=304 вместо 384). Теперь карточка всегда
  // по центру X = r.width/2, кнопки - по центру под ней.
  const canFitSide = r.width >= 360 && !portraitScope;
  const sideButtonsEnter = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (!celebrating) {
      cancelAnimation(sideButtonsEnter);
      sideButtonsEnter.value = reduceMotion ? 1 : 0;
      return;
    }
    if (reduceMotion) {
      cancelAnimation(sideButtonsEnter);
      sideButtonsEnter.value = 1;
      return;
    }
    sideButtonsEnter.value = 0;
    sideButtonsEnter.value = withSpring(1, { damping: 10, stiffness: 160 });
  }, [celebrating, reduceMotion, sideButtonsEnter]);
  const sideButtonsStyle = useAnimatedStyle(() => ({
    opacity: sideButtonsEnter.value,
    transform: canFitSide
      ? [{ translateX: (1 - sideButtonsEnter.value) * 20 }]
      : [{ translateY: (1 - sideButtonsEnter.value) * 12 }],
  }));

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  const clearScheduled = useCallback(() => {
    pendingTimeoutsRef.current.forEach(clearTimeout);
    pendingTimeoutsRef.current = [];
    // Победная речь - подмножество pending; чистим и её список, чтобы id не копились
    victorySpeechTimersRef.current = [];
    if (nextWordFallbackRef.current) {
      clearTimeout(nextWordFallbackRef.current);
      nextWordFallbackRef.current = null;
    }
  }, []);

  /**
   * Таймер победной речи. Отменяется целиком при тапе «🎵 Стих» (2): иначе «Молодец!»
   * и слоги, запланированные до тапа, вызовут Speech.stop() и оборвут стих.
   */
  const scheduleVictorySpeech = useCallback(
    (fn: () => void, ms: number) => {
      const id = schedule(fn, ms);
      victorySpeechTimersRef.current.push(id);
    },
    [schedule],
  );

  const cancelVictorySpeech = useCallback(() => {
    victorySpeechTimersRef.current.forEach(clearTimeout);
    victorySpeechTimersRef.current = [];
  }, []);

  /** Сообщить об отсутствующей mp3 (без TTS-подмены - решение владельца; врёт при выключенной озвучке). */
  const reportMissingVoice = useCallback(
    (kind: 'letter' | 'word' | 'syllable' | 'action' | 'verse', key: string) => {
      if (__DEV__) console.warn(`[build-word] нет mp3: ${kind}/${key}`);
    },
    [],
  );

  /**
   * Задание раунда: «Собери слово!» + слово - обе записи mp3, без TTS.
   * Перед запуском глушим все голосовые каналы: новый раунд не должен
   * начинаться поверх доигрывающей победной речи (слоги/похвала/слово).
   */
  const speakRoundTask = useCallback(() => {
    taskVoiceRef.current?.cancel();
    Speech.stop();
    stopActionSound();
    stopSyllableSound();
    stopWordSound();
    taskVoiceRef.current = playVoiceSequence([
      { kind: 'action', key: 'soberislovo' },
      // Слово файлом из bukvi/words/. Все 89 слов пула есть в WORD_AUDIO
      // (6 дозаписаны владельцем 2026-11-03, docs/build-word-audit-… §2.2);
      // TTS-фолбэк внутри playVoiceSequence остаётся страховкой на
      // выключенный тумблер/недоступный движок.
      { kind: 'word', word: word.text },
    ]);
  }, [word.text]);

  /** Следующее слово - случайное, без повтора текущего и трёх предыдущих (1.4) */
  const recentWordsRef = useRef<string[]>([]);
  const pickNextWord = useCallback((current: number): number => {
    if (queueRef.current.length === 0) {
      const allowed = poolRef.current;
      const pool = allowed.filter(
        (i) => i !== current && !recentWordsRef.current.includes(BUILD_WORDS[i].text),
      );
      const others = allowed.filter((i) => i !== current);
      // fallback на случай единственного слова: повторяем текущее, чтобы не остаться без хода
      queueRef.current =
        pool.length > 0 ? shuffle(pool) : others.length > 0 ? shuffle(others) : [current];
    }
    const idx = queueRef.current.shift() as number;
    recentWordsRef.current = [BUILD_WORDS[idx].text, ...recentWordsRef.current].slice(0, 3);
    return idx;
  }, []);

  /** Авто-подсказка: подсветить и озвучить нужный слог (после ошибок или бездействия) */
  const triggerHint = useCallback(() => {
    if (celebratingRef.current) return;
    const state = roundRef.current;
    const nextEmpty = state.placed.findIndex((p) => p === null);
    if (nextEmpty === -1) return;
    const correct = state.shuffled.find((x) => !x.used && x.originalIndex === nextEmpty);
    if (!correct) return;
    setHintSyllableId(correct.id);
    Speech.stop();
    void playActionSound('poprobuietotslog').then((played) => {
      if (!played) reportMissingVoice('action', 'poprobuietotslog');
    });
  }, [reportMissingVoice]);

  /** Таймер бездействия: 8 секунд без тапов - авто-подсказка */
  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = null;
    // Любое действие ребёнка снимает «задумчивость» маскота (2.6)
    setMascotThinking(false);
    if (celebratingRef.current) return;
    idleTimerRef.current = setTimeout(() => {
      idleTimerRef.current = null;
      // Бездействие: маскот задумывается, подсказка подсвечивает нужный слог
      setMascotThinking(true);
      triggerHint();
    }, IDLE_HINT_MS);
  }, [triggerHint]);

  /** Раздать новое слово: гасим голос, отменяет все таймеры (в т.ч. хвост победной реплики) и сбрасывает раунд */
  const dealWord = useCallback(
    (index: number) => {
      // Голос гасим ДО чистки таймеров: победная речь mp3 (похвала 2250 мс,
      // слоги, слово) живёт дольше своих setTimeout - clearScheduled снимает
      // только будущие срабатывания, а играющую запись без явных стопов
      // доигрывала поверх нового задания.
      taskVoiceRef.current?.cancel();
      taskVoiceRef.current = null;
      Speech.stop();
      stopActionSound();
      stopSyllableSound();
      stopWordSound();
      stopVerseSound();
      clearScheduled();
      wordIndexRef.current = index;
      celebratingRef.current = false;
      wrongStreakRef.current = 0;
      const fresh = makeRound(BUILD_WORDS[index]);
      roundRef.current = fresh;
      setWordIndex(index);
      setRound(fresh);
      setCelebrating(false);
      setReading(null);
      setHintSyllableId(null);
      // Сброс трясочного стейта - на новом слове не должно остаться «залипшей» тряски
      setWrong({ id: 0, token: 0 });
      // Полёт и таймер бездействия не переживают раздачу
      flyingRef.current = null;
      setFlying(null);
      setWinBurst(null);
      setComboBadge(null);
      hadErrorRef.current = false;
      setMascotSad(false);
      setMascotThinking(false);
      resetIdleTimer();
    },
    [clearScheduled, resetIdleTimer],
  );

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('build-word');
      refreshSoundSettings();

      // «Сложность слов» из родзоны. Читаем на фокусе: вернулись из родзоны -
      // пул сменился, очередь и «недавние» слова от старого пула больше не годятся.
      let cancelled = false;
      getSettings().then((s) => {
        if (cancelled) return;
        const nextPool = indicesForSyllableCounts(s.syllableCounts);
        const samePool =
          nextPool.length === poolRef.current.length &&
          nextPool.every((i, k) => i === poolRef.current[k]);
        poolRef.current = nextPool;
        if (samePool) return;
        queueRef.current = [];
        recentWordsRef.current = [];
        // Текущее слово вне нового фильтра - сразу раздать подходящее
        if (!nextPool.includes(wordIndexRef.current)) {
          dealWord(pickNextWord(wordIndexRef.current));
        }
      });

      // Если ушли с экрана посреди празднования - при возврате раздать слово заново
      if (celebratingRef.current) {
        dealWord(pickNextWord(wordIndexRef.current));
      }
      resetIdleTimer();

      return () => {
        cancelled = true;
        clearScheduled();
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        flyingRef.current = null;
        setFlying(null);
        Speech.stop();
        stopActionSound();
        stopSyllableSound();
        stopWordSound();
        stopVerseSound();
      };
    }, [dealWord, pickNextWord, clearScheduled, resetIdleTimer]),
  );

  // Озвучка задания в начале раунда: «Собери слово МАШИНА» - записями mp3
  // (actions/soberislovo + bukvi/words/<слово>), без TTS (A2)
  useEffect(() => {
    schedule(() => {
      // prefetch-монтирование (web, догрев из меню) - старт молча; настоящий
      // вход монтирует экран заново, сообщение звучит как раньше.
      if (!hasUserGesture()) return;
      speakRoundTask();
    }, 300);
  }, [wordIndex, schedule, speakRoundTask]);

  /**
   * Праздник победы (блок E): 10 эмодзи слова разлетаются из центра карточки
   * (WordWinBurst → FlyingEmojiBurst, полёт 1200 мс). measureInWindow с
   * фолбэком в центр экрана - как в missing-letter: если измерение не пришло
   * (размонтирование/веб-глюк), burst всё равно стартует.
   */
  const launchWinBurst = useCallback(() => {
    const emojis = Array<string>(WIN_BURST_COUNT).fill(word.emoji);
    const fallback = { x: r.width / 2, y: r.height / 2 };
    const set = (origin: { x: number; y: number }) => setWinBurst({ origin, emojis });
    const card = cardRef.current;
    if (!card) {
      set(fallback);
      return;
    }
    const flightWord = wordIndexRef.current;
    card.measureInWindow((bx, by, bw, bh) => {
      if (wordIndexRef.current !== flightWord) return;
      set(bw > 0 || bh > 0 ? { x: bx + bw / 2, y: by + bh / 2 } : fallback);
    });
    // Страховка: измерение не пришло - центр экрана
    schedule(() => setWinBurst((cur) => cur ?? { origin: fallback, emojis }), 120);
  }, [word.emoji, r.width, r.height, schedule]);

  // Автоматическое чтение и повтор используют одни записи и одни тайминги.
  const readSyllables = useCallback((delay: number) => {
    let t = delay;
    word.syllables.forEach((s, index) => {
      const at = t;
      scheduleVictorySpeech(() => {
        setReading(index);
        Speech.stop();
        stopSyllableSound();
        void playSyllableSound(s.sound).then((played) => {
          if (!played) reportMissingVoice('syllable', s.sound);
        });
      }, at);
      t += sylDur(s.sound) + SYL_GAP_MS;
    });
    scheduleVictorySpeech(() => {
      setReading('whole');
      Speech.stop();
      stopWordSound();
      void playWordSound(word.text.toLowerCase()).then((played) => {
        if (!played) reportMissingVoice('word', word.text.toLowerCase());
      });
    }, t + 100);
  }, [word, scheduleVictorySpeech, reportMissingVoice]);

  /** Поставить слог в слот (общее для верного тапа и авто-подсказки) */
  const placeSyllable = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      wrongStreakRef.current = 0;
      setHintSyllableId(null);
      playSfx('correct');
      Speech.stop();
      // Слог файлом из slogi/ (одинарная гласная - из bukvi/). Хвост прошлого
      // слога гасим явным стопом: каналы независимы, доигравший mp3 звучал бы
      // поверх нового слога (C3). TTS-подмены нет - только DEV-репорт (A).
      stopSyllableSound();
      void playSyllableSound(syl.sound).then((played) => {
        if (!played) reportMissingVoice('syllable', syl.sound);
      });
      setRoundSync({
        placed: roundRef.current.placed.map((p, i) => (i === slotIndex ? { ...syl, used: true } : p)),
        shuffled: roundRef.current.shuffled.map((x) => (x.id === syl.id ? { ...x, used: true } : x)),
      });
      if (slotIndex === totalSlots - 1) {
        ymGameWin();
        // Победа - празднуем сразу здесь, а не в useEffect по форме placed
        celebratingRef.current = true;
        setCelebrating(true);

        playSfx('win');
        // Отчёт родителю: слово собрано - засчитываем первую букву слова (2026-12-09)
        void reportLetterAnswer(word.text.charAt(0), true);
        setConfettiTrigger((c) => c + 1);
        // Эмодзи слова разлетаются из центра карточки (reduceMotion - статично)
        launchWinBurst();

        // Зелёная вспышка экрана (reduceMotion - без вспышек)
        if (!reduceMotion) {
          flashOpacity.value = withSequence(
            withTiming(0.3, { duration: 120 }),
            withTiming(0, { duration: 250 }),
          );
        }

        // Комбо: слово собрано без единой ошибки → серия растёт, иначе сброс
        if (!hadErrorRef.current) comboRef.current += 1;
        else comboRef.current = 0;
        const combo = comboRef.current;
        let bonusStars = 0;
        // Ребаланс звёзд (2026-11-13): комбо ×3 - без звезды (бейдж остаётся
        // похвалой серии), ×5 - +1 ⭐ (было +2). Слово (+1) и золотое (+2) -
        // не тронуты: награда-момент победы.
        if (combo === 3) {
          setComboBadge({ text: '🔥 ×3' });
        } else if (combo === 5) {
          bonusStars = 1;
          setComboBadge({ text: '🔥 ×5' });
          playSfx('star');
        } else {
          setComboBadge(null);
        }
        schedule(() => setComboBadge(null), 1500);

        // Каждое 5-е слово - золотое: двойная награда в storage (UI-бейджа
        // больше нет - волна v2 блок B) и свой перезвон поверх win
        const isGolden = (wordIndexRef.current + 1) % 5 === 0;
        if (isGolden) {
          // Золотое слово - свой перезвон поверх win (600 мс позже, чтобы
          // не сливаться с фанфарой; файл появился 2026-10-30).
          schedule(() => playSfx('bonus'), 600);
        }

        // Звезда летит от карточки к счётчику ⭐ - счётчики убраны из шапки
        // (волна 2026-11-16), награда пишется в AsyncStorage без UI-полёта.

        // Победная цепочка (B2) - тайминги из длительностей записей, а не из
        // фиксированных констант (наложения см. комментарий у PRAISE_GAP_MS).
        // Похвалу начинаем, когда запись последнего слога точно договорена.
        const lastSylSound = word.syllables[totalSlots - 1]?.sound ?? '';
        const winDelay = Math.max(WIN_DELAY_FLOOR_MS, sylDur(lastSylSound) + 100);

        scheduleVictorySpeech(() => {
          Speech.stop();
          stopActionSound();
          void playActionSound('molodectusobralslovo').then((played) => {
            if (!played) reportMissingVoice('action', 'molodectusobralslovo');
          });
        }, winDelay);

        readSyllables(winDelay + actionDur('molodectusobralslovo') + PRAISE_GAP_MS);

        // Страховка (1.1): если ребёнок «залип» в празднике - через 30 с тихо идём дальше.
        // Отдельный таймер (а не общий schedule): тап «🎵 Стих» снимает его - ребёнок активен,
        // и стих не должен обрываться переходом к новому слову (3).
        if (nextWordFallbackRef.current) clearTimeout(nextWordFallbackRef.current);
        nextWordFallbackRef.current = schedule(() => {
          nextWordFallbackRef.current = null;
          dealWord(pickNextWord(wordIndexRef.current));
        }, NEXT_WORD_FALLBACK_MS);

        (async () => {
          // Запись награды в AsyncStorage сохранена (звёзды/рекорд живут в
          // «Трофеях»); UI-счётчиков в шапке больше нет - возвращаемые
          // значения не читаем.
          await addStars((isGolden ? 2 : 1) + bonusStars).catch(() => {});
          petScene('build-word', word.text);
          await incrementBestScore('buildWords', 1).catch(() => {});
        })();
      }
    },
    [dealWord, pickNextWord, schedule, scheduleVictorySpeech, readSyllables, totalSlots, word, setRoundSync, reduceMotion, flashOpacity, launchWinBurst, reportMissingVoice],
  );

  /** Коммит слога в слот после приземления (или сразу, если полёт не нужен) */
  const commitPlacement = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      flyingRef.current = null;
      setFlying(null);
      placeSyllable(syl, slotIndex);
    },
    [placeSyllable],
  );

  /** Полёт слога от кнопки к слоту; без измерений/reduceMotion - кладём сразу */
  const startFlight = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      if (flyingRef.current) return;
      const btn = buttonRefs.current[syl.id];
      const slot = slotRefs.current[slotIndex];
      if (!btn || !slot || reduceMotion) {
        commitPlacement(syl, slotIndex);
        return;
      }
      flyingRef.current = syl;
      // Каждый таймер завершает только свой полёт. При возврате слога в лоток
      // создаётся новый объект, даже если его id остался прежним.
      const land = () => {
        if (flyingRef.current === syl) commitPlacement(syl, slotIndex);
      };
      setFlying({ id: syl.id, text: syl.text, color: syllableColor(syl.sound) });
      playSfx('whoosh'); // короткий «свист» полёта (три варианта, без вибрации)
      // Страховка (1.6): если measureInWindow не вызовется (размонтирование, веб-глюк),
      // flyingRef «залипнет» и все тапы заблокируются - добиваем placement принудительно
      schedule(land, FLIGHT_MS + 500);
      btn.measureInWindow((bx, by, bw, bh) => {
        slot.measureInWindow((sx, sy, sw, sh) => {
          if (flyingRef.current !== syl) return;
          if (!bw || !bh || !sw || !sh) {
            land();
            return;
          }
          flyX.value = bx + bw / 2;
          flyY.value = by + bh / 2;
          flyScale.value = 1;
          flyOpacity.value = 1;
          flyX.value = withTiming(sx + sw / 2, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) });
          flyY.value = withTiming(sy + sh / 2, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) });
          flyScale.value = withSequence(
            withTiming(1.25, { duration: 180, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 240 }),
          );
          flyOpacity.value = withDelay(FLIGHT_MS - 80, withTiming(0, { duration: 80 }));
          // Приземление - через общий планировщик (чистится при уходе/раздаче)
          schedule(land, FLIGHT_MS + 20);
        });
      });
    },
    [commitPlacement, reduceMotion, schedule, flyX, flyY, flyScale, flyOpacity],
  );

  const handleSyllableTap = useCallback(
    (s: ShuffledSyllable) => {
      if (celebratingRef.current) return;
      if (flyingRef.current) return;

      // Читаем актуальное состояние раунда из зеркала, а не из замыкания:
      // быстрый второй тап по той же кнопке или по следующей не получает стейл
      const state = roundRef.current;
      const live = state.shuffled.find((x) => x.id === s.id);
      if (!live || live.used) return;
      const nextEmpty = state.placed.findIndex((p) => p === null);
      if (nextEmpty === -1) return;

      if (s.originalIndex === nextEmpty) {
        resetIdleTimer();
        startFlight(live, nextEmpty);
        return;
      }

      // Промах: мягкая реакция без словесного «Не так»
      const misses = wrongStreakRef.current + 1;
      resetIdleTimer();

      if (misses >= AUTO_PLACE_AFTER) {
        // Не наказываем - ставим правильный слог сами с той же анимацией
        const correct = state.shuffled.find((x) => !x.used && x.originalIndex === nextEmpty);
        if (correct) {
          startFlight(correct, nextEmpty);
        }
        return;
      }

      wrongStreakRef.current = misses;
      hadErrorRef.current = true;
      playSfx('wrong');
      setWrong((prev) => ({ id: s.id, token: prev.token + 1 }));

      if (misses >= HINT_AFTER) {
        // Маскот коротко грустит (800 мс) и подсвечивает правильный слог (2.6).
        // Таймер один: новый промах продлевает грусть, а не гасит её старым таймером.
        if (mascotSadTimerRef.current) clearTimeout(mascotSadTimerRef.current);
        setMascotSad(true);
        mascotSadTimerRef.current = schedule(() => {
          mascotSadTimerRef.current = null;
          setMascotSad(false);
        }, 800);
        triggerHint();
      }
    },
    [startFlight, triggerHint, resetIdleTimer, schedule],
  );

  /** Long press на слоге - повтор слога записью (обычный темп; медленных записей нет, не выдумываем - A5) */
  const handleSyllableLongPress = useCallback(
    (s: ShuffledSyllable) => {
      if (celebratingRef.current || flyingRef.current) return;
      const live = roundRef.current.shuffled.find((x) => x.id === s.id);
      if (!live || live.used) return;
      Speech.stop();
      void playSyllableSound(live.sound).then((played) => {
        if (!played) reportMissingVoice('syllable', live.sound);
      });
      resetIdleTimer();
    },
    [resetIdleTimer, reportMissingVoice],
  );

  /** Тап по заполненному слоту - вернуть слог в ряд (undo); по пустому - озвучить номер слота */
  const handleSlotPress = useCallback(
    (slotIndex: number) => {
      if (celebratingRef.current || flyingRef.current) return;
      const p = roundRef.current.placed[slotIndex];
      resetIdleTimer();
      if (!p) {
        // Пустой слот: только озвучка номера записи (slot1..3, 2026-11-10),
        // ничего не заполняет. Нет записи - тишина + DEV-репорт (A6).
        Speech.stop();
        void playActionSound(`slot${slotIndex + 1}`).then((played) => {
          if (!played) reportMissingVoice('action', `slot${slotIndex + 1}`);
        });
        return;
      }
      playSfx('click');
      setHintSyllableId(null);
      setRoundSync({
        placed: roundRef.current.placed.map((x, i) => (i === slotIndex ? null : x)),
        shuffled: roundRef.current.shuffled.map((x) => (x.id === p.id ? { ...x, used: false } : x)),
      });
    },
    [setRoundSync, resetIdleTimer, reportMissingVoice],
  );

  /** «Другое слово» - во время празднования заблокирована (переход идёт сам, по таймеру реплики) */
  const handleSkip = useCallback(() => {
    if (celebratingRef.current) return;
    playSfx('click');
    // Гасим голос ДО раздачи: победная/заданийая речь и стих mp3 не должны
    // доигрывать поверх нового слова (C2)
    Speech.stop();
    stopActionSound();
    stopSyllableSound();
    stopWordSound();
    stopVerseSound();
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
    dealWord(pickNextWord(wordIndexRef.current));
  }, [dealWord, pickNextWord]);

  /** На победе повторяем все слоги с подсветкой, затем слово целиком. */
  const handleWordPress = useCallback(() => {
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
    Speech.stop();
    stopWordSound();
    stopActionSound();
    stopSyllableSound();
    stopVerseSound();
    if (celebratingRef.current) {
      cancelVictorySpeech();
      if (nextWordFallbackRef.current) clearTimeout(nextWordFallbackRef.current);
      nextWordFallbackRef.current = null;
      readSyllables(0);
      return;
    }
    void playWordSound(word.text).then((played) => {
      if (!played) reportMissingVoice('word', word.text);
    });
    resetIdleTimer();
  }, [word, resetIdleTimer, reportMissingVoice, cancelVictorySpeech, readSyllables]);

  /** Кнопка 💡: озвучить нужный слог записью (обычный темп; медленной записи нет)
   *  + тройной пульс его слота - визуальная подсказка остаётся главной (A4) */
  const handleHintButton = useCallback(() => {
    if (celebratingRef.current || flyingRef.current) return;
    const state = roundRef.current;
    const nextEmpty = state.placed.findIndex((p) => p === null);
    if (nextEmpty === -1) return;
    const correct = state.shuffled.find((x) => !x.used && x.originalIndex === nextEmpty);
    if (!correct) return;
    Speech.stop();
    void playSyllableSound(correct.sound).then((played) => {
      if (!played) reportMissingVoice('syllable', correct.sound);
    });
    setHintSyllableId(correct.id);
    setSlotPulseToken((t) => t + 1);
    Haptics.selectionAsync().catch(() => {});
    resetIdleTimer();
  }, [resetIdleTimer, reportMissingVoice]);

  /** Кнопка «🎵 Стих» - прочитать стих про собранное слово */
  const handleVersePress = useCallback(() => {
    if (!word.verse) return;
    // Мгновенная отдача на тап: пока TTS «просыпается», ребёнок слышит клик (9)
    playSfx('click');
    // Победная речь ещё в очереди - снимаем её, иначе «Молодец!»/слоги оборвут стих (2)
    cancelVictorySpeech();
    setReading(null);
    // Пульс «заметьте кнопку» больше не нужен - стих уже играет (6)
    cancelAnimation(versePulse);
    versePulse.value = 1;
    // Ребёнок активен - 30-секундная страховка «залип» больше не нужна (3)
    if (nextWordFallbackRef.current) {
      clearTimeout(nextWordFallbackRef.current);
      nextWordFallbackRef.current = null;
    }
    Speech.stop();
    // Стих записью из styhi_words/ (карта VERSE_AUDIO, verseAudio.ts -
    // набор 2026-11-03, все 89 слов). Хвосты других голосов гасим
    // («стих - один голосовой поток»), poemu stop перед mp3 обязателен.
    stopActionSound();
    stopSyllableSound();
    stopWordSound();
    stopVerseSound();
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
    void playVerseSound(word.text).then((played) => {
      if (!played) reportMissingVoice('verse', word.text);
    });
  }, [word, cancelVictorySpeech, versePulse, reportMissingVoice]);

  /** Кнопка «Далее ➡» - забрать звёзды-таймеры и раздать следующее слово (доступна только на празднике) */
  const handleNextWord = useCallback(() => {
    playSfx('click');
    // Гасим голос ДО раздачи: победная речь и стих mp3 не должны доигрывать
    // поверх нового слова (C2)
    Speech.stop();
    stopActionSound();
    stopSyllableSound();
    stopWordSound();
    stopVerseSound();
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
    dealWord(pickNextWord(wordIndexRef.current));
  }, [dealWord, pickNextWord]);

  // Свайп влево по области карточки - следующее слово (порог 60px, угол < 30°)
  const swipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderRelease: (_, g) => {
          if (g.dx < -60 && Math.abs(g.dy) < Math.abs(g.dx) * 0.577) {
            if (!celebratingRef.current) {
              handleSkip();
            }
          }
        },
      }),
    [handleSkip],
  );

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;

  const availW = r.width - paddingH * 2;
  const maxSlots = Math.max(totalSlots, 3);
  // Ширина слота: минимум 56 (детская тап-зона), потолок 120 (1.5); зазор = margin × 2 на слот
  const slotMargin = 5;
  const slotW = Math.max(56, Math.min(Math.floor((availW - slotMargin * 2 * maxSlots) / maxSlots), 120));
  // Защита от переполнения: если ряд не влезает - зазор между слотами 3px, ширину слота не трогаем
  const rowOverflow = slotW * maxSlots + slotMargin * 2 * maxSlots > availW;
  const slotGap = rowOverflow ? 3 : slotMargin;
  const slotH = Math.max(60, Math.floor(Math.min(r.height * 0.24, portraitPhone ? 96 : 130)));
  const slotFont = Math.floor(slotH * 0.52);

  const buttonH = Math.max(56, Math.floor(Math.min(r.height * 0.22, portraitPhone ? 96 : 120)));
  // Портрет телефона: высота слога (тап-зона) не меняется, шрифт ограничен -
  // при 62 px «ВЕДЬ» шире ряда, два слога вылезали за края (320 px)

  // ─── Заглушка РСЯ внизу (волна build-word-rsy, 2026-11-18) ───
  // ТОЛЬКО портрет телефона (INCLUDE_TABLET_PORTRAIT - выключатель планшетов,
  // по умолчанию false как в build-sentence). Ландшафт (и телефона, и
  // планшета) и десктоп исключены. Полоса - sibling снизу, место занято
  // всегда: при подключении реального SDK контент не прыгнет.
  // portraitPhone/tabletPortrait определены в начале компонента (портретные
  // роли волны build-word-portrait 2026-11-18).
  const subscriptionActive = useSubscriptionActive();
  // Планшеты и десктоп вне Яндекс Игр: РСЯ-полоса снизу (телефоны - только портрет).
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsyShown = isRsySurfaceEnabled() && ((INCLUDE_TABLET_PORTRAIT ? portraitPhone || tabletPortrait : portraitPhone) || desktopRsy);
  // Размеры блока: адаптивный слот - телефон 320×50/320×100,
  // планшет/десктоп 728×90 → 970×90 на широких окнах (468×60 в узком окне).
  const rsySize = adaptiveRsySize(r, portraitPhone);
  // Воздух между игровым рядом и баннером (замер 2026-11-26: слог был в 4 px от РСЯ на 320×568).
  const rsyGapTop = rsyShown ? BANNER_SAFE_GAP : 0;
  const rsyAreaH = rsyShown ? rsyGapTop + rsySize.height : 0;

      // ─── Лоток слогов: ширина ряда по построению ─────────────
      // Хром кнопки слога: trayPadH×2 + рамка 3×2 (SyllableButton); на портрете
      // паддинг компактный r.s(12) (дефолт 22) - вместе с шрифтом-капом даёт
      // однорядный лоток на 320 px даже для 4-сложных (Е|ДИ|НО|РОГ).
      const compactTray = portraitPhone && totalSlots === 4;
      const trayPadH = compactTray ? 5 : portraitPhone ? r.s(12) : 22;
      const trayChromeW = trayPadH * 2 + 6;
      const trayRowW = availW;
      // Шрифт слогов: кап из условия «ряд гарантированно влезает» (0.95em/буква -
      // запас над live-метриками жирного кириллического текста, максимум 0.894
      // у Roboto/Android; canvas-замер всех 89 слов пула, 2026-11-18). Высота
      // тап-зоны (buttonH) не меняется - ужимается только шрифт.
      const trayFontFit = Math.max(
        18,
        Math.floor(
          (trayRowW - slotGap * 2 * totalSlots - trayChromeW * totalSlots) /
            (0.95 * word.syllables.reduce((n, s) => n + s.text.length, 0)),
        ),
      );
      const buttonFont = Math.floor(
        Math.min(buttonH * 0.52, 44, trayFontFit),
      );
      // Оценка ширины ряда и числа рядов (страховка на сверхузких окнах, где
      // шрифт упёрся в минимум 18): недо-резерв накрыл бы лоток РСЯ-полосой,
      // пере-резерв лишь ужимает карточку - наезд невозможен по построению.
      const trayNeedW =
        word.syllables.reduce(
          (sum, s) => sum + trayChromeW + buttonFont * 0.95 * s.text.length,
          0,
        ) + slotGap * 2 * totalSlots;
      const trayRows = compactTray ? 1 : Math.max(1, Math.ceil(trayNeedW / trayRowW));
  const slotRadius = r.isSmall ? SIZES.radiusSm : SIZES.radiusLg;
  const buttonRadius = slotRadius;

  const skipSize = r.isSmall ? 48 : 52;
  const mascotSize = r.s(r.isSmall ? 40 : 56);
  const bannerHeight = r.isWeb && !r.isMobilePhone && !subscriptionActive && !rsyShown ? 56 : 0;
  const hintBtnSize = 44; // кнопка 💡 по ТЗ - 44px

  // ─── Воздух в шапке (волна v3, блок C) ───────────────────
  // Полоса с внутренними паддингами: кнопки «Назад»/«Музыка» больше не
  // прилепают к верхнему краю (5-й прецедент симптома: memory → game v2 →
  // missing-letter → bubbles → build-sentence; причина контейнерная -
  // полоса начиналась с y=0, а кнопки заполняли её целиком). Внутри общих
  // BackButton/MusicButton всё в порядке - их не трогаем (нулевой риск для
  // 19 экранов). Полоса вмещает самую высокую кнопку: 💡 44 и 🔄 48/52 -
  // сырые размеры (без r.s), на телефоне они выше r.s(44/52).
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = Math.max(r.s(r.isSmall ? 44 : 52), hintBtnSize, skipSize);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // ─── Приоритет «контент - первый» (образец build-sentence layout-v2) ──
  // Группа «карточка → слоты → слоги» - один контейнер (блок C layout-v2):
  // зазоры фиксированные (gapCardSlots/gapSlotsTray), вертикальная позиция по роли
  // (getScreenRole/getGroupLayout - общий хелпер utils/groupLayout):
  // портреты - flex-start (прижата к шапке), десктоп/ландшафты - center.
  // justifyContent НЕ зависит от состояния (idle/победа) - группа не «прыгает».
  const groupLayout = getGroupLayout(
    getScreenRole({ isMobilePhone: r.isMobilePhone, isLandscape: r.isLandscape, tabletViewport }),
  );
  // Зазоры группы (волна spacing 2026-11-18): просьба владельца - больше
  // воздуха между карточкой, слотами и слогами. Раньше была одна щель
  // groupGap (портрет телефона s(2) - «слоги вплотную» по образцу
  // build-sentence, остальные роли SIZES.paddingSm). Теперь две независимые
  // щели: карточка↔слоты (главный воздух) и слоты↔слоги. Ландшафт телефона
  // аккуратно +2 px на щель - запас под группой там ~16 px; десктоп/планшет -
  // место есть. Бюджет slotsWordsH учитывает обе щели (карточка пересчитана).
  const landscapePhone = r.isMobilePhone && r.isLandscape;
  const gapCardSlots = portraitPhone ? r.s(12) : tabletPortrait ? r.s(16) : landscapePhone ? r.s(10) : r.s(14);
  const gapSlotsTray = portraitPhone ? r.s(8) : tabletPortrait ? r.s(12) : landscapePhone ? r.s(10) : r.s(12);
  // Нижний воздух лотка слогов: на портрете ужат до s(2) - лоток сидит у
  // РСЯ-полосы, тап-зоны слогов (buttonH ≥ 56) не уменьшены.
  const trayBottomPad = portraitPhone ? r.s(2) : r.s(16);
  // Слоты + слоги (с резервом на перенос ряда на сверхузких окнах) + зазоры
  // группы - игровой штат (худший случай бюджета карточки; на победе слоты/
  // слоги исчезают, места только больше). trayMinH - фактическая minHeight
  // ряда слогов (buttonH×рядов + s(10) воздуха) - бюджет совпадает с фактом.
  const trayMinH = buttonH * trayRows + r.s(10);
  const slotsWordsH = slotH + trayMinH + gapCardSlots + gapSlotsTray + trayBottomPad;
  // Резерв РСЯ-полосы (портрет телефона) и нижних sibling-полос вычтен из
  // бюджета карточки - по образцу build-sentence (этап C, 2026-11-18):
  // rsyAreaH - полоса РСЯ, bannerHeight - AdBanner (планшет/десктоп web),
  // paddingTop группы - воздух над карточкой (портретные роли: s(8)).
  // Для ландшафта/десктопа вычитаемые не меняют итог: там кап r.s(110/150)
  // связывает раньше высоты (проверено замерами «до/после» до px).
  const cardSpaceH =
    r.height - topBarH - slotsWordsH - rsyAreaH - bannerHeight - groupLayout.paddingTop;
  const emojiAvailH = cardSpaceH - 26; // 26 - вертикальный хром карточки (padV 20 + рамка 6)

  // Ширина карточки - от РЕАЛЬНЫХ ширин (урок 650f833 в build-sentence: web
  // r.padding = 24, карточка 270 была шире контейнера 252 → вылет на победе).
  // winRowPadH - паддинг строки «карточка + кнопки», cardPadH прокидывается
  // в WordCard (портрет s(10) vs 18 - как SentenceCard.padH).
  const winRowPadH = portraitPhone ? r.s(4) : r.s(12);
  const cardMaxW = Math.min(r.width, r.contentMaxWidth) - winRowPadH * 2;
  const cardPadH = portraitPhone ? r.s(10) : 18;
  // Хром карточки по ширине: cardPadH×2 + рамка 3×2 (WordCard.styles.wordCard)
  const wordCardChromeW = cardPadH * 2 + 6;
  // Эмодзи на победе: на маленьких экранах рост умереннее, чтобы не переполнить высоту (2.3).
  // Волна build-word-portrait (2026-11-18): на портрете телефона И планшета
  // картинка/видео - герой экрана; прежний кап r.s(110) связывал раньше
  // высоты/ширины (320×568: 94 px, 768×1024: 110 px при сотнях px воздуха).
  // Новый фикс-кап портрета = ×2 прежнего (r.s(220)); высотный кап - весь
  // emojiAvailH без страховочного /1.15 (победный рост учтён reservedEmojiBox,
  // а не запасом высоты карточки в игре). Ландшафт/десктоп - прежние капы и
  // /1.15 (замеры до px не меняются: кап 110/150 связывает там раньше).
  const winEmojiScale = r.isSmall ? 1.3 : 1.5;
  const emojiSize = Math.max(
    52, // минимум (детская тап-зона) - на сверхузких окнах может перевесить ширинный кап
    Math.min(
      portraitScope ? r.s(220) : r.s(r.isSmall ? 72 : r.isTablet ? 150 : 110),
      portraitScope ? emojiAvailH : Math.floor(emojiAvailH / 1.15),
      // Вылет невозможен по построению: победный резерв-контейнер картинки
      // (emojiSize × winEmojiScale + 8 - EMOJI_BOX_PAD в WordCard) вместе с
      // хромом карточки обязан влезать в cardMaxW.
      Math.floor((cardMaxW - wordCardChromeW - 8) / winEmojiScale),
    ),
  );
  // Слово на победе (AnimatedWord): портрет - крупнее (ТЗ: s(32) телефон,
  // s(48) планшет - «подобрать по факту»; проверено live: «ЕДИНОРОГ» влезает
  // в карточку победы с запасом). Ландшафт/десктоп - без изменений.
  const cardFont = portraitScope ? r.s(portraitPhone ? 32 : 48) : r.s(r.isSmall ? 18 : 26);

  // Кнопки победы справа от карточки: на планшете/вебе - крупнее (3.5).
  // Волна build-word-portrait (2026-11-18): на портрете кнопки НЕ мельче 48 px
  // по высоте (тап-зона) и крупнее шрифтом; на планшете - 52/22 как было.
  const sideBtnMinWidth = r.s(r.isTablet || r.isWeb ? 150 : 112);
  const sideBtnMinHeight = portraitScope
    ? Math.max(48, portraitPhone ? 48 : 52)
    : Math.max(44, r.s(r.isTablet ? 52 : 48)); // тап-зона не меньше 44
  const sideBtnFont = portraitScope
    ? r.s(portraitPhone ? 20 : 22)
    : r.s(r.isSmall ? 17 : r.isTablet ? 20 : 16);
  const sideBtnPadH = r.s(14);
  // Маскот живёт ВЫШЕ ряда кнопок слогов (не перекрывает их даже на маленьких
  // экранах); на портрете телефона - ещё и над РСЯ-полосой (как в build-sentence)
  const mascotBottom = (r.isSmall ? 16 : 24) + buttonH + bannerHeight + rsyAreaH;

  // Маскот: happy → sad → thinking → hint → idle (2.6)
  const mascotPose: MascotPose = celebrating
    ? 'happy'
    : mascotSad
      ? 'sad'
      : mascotThinking
        ? 'thinking'
        : hintSyllableId !== null
          ? 'hint'
          : 'idle';
  // Каждое 5-е слово - золотое (двойная награда; бейдж убран - v2 блок B)
  const isGolden = (wordIndex + 1) % 5 === 0;
  // Обводка следующего слота - цветом правильного слога (2.7)
  const nextCorrect = nextEmpty === -1 ? null : round.shuffled.find((s) => !s.used && s.originalIndex === nextEmpty) ?? null;
  const nextCorrectColor = nextCorrect ? syllableColor(nextCorrect.sound) : null;

  return (
    <ScreenBackground preset="buildWord">
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад · 💡/🔄/музыка справа, центр пуст. Счётчики (рекорд/✅/⭐)
            убраны (волна 2026-11-16), название «Собери слово» убрано (волна v3,
            блок B - прежнее решение §8.4 отменено владельцем): данные продолжают
            писаться в AsyncStorage, UI их больше не показывает. */}
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH },
          ]}
        >
          <BackButton />

          <View style={styles.headerButtons}>
            <PressButton
              onPress={handleHintButton}
              disabled={celebrating || flying !== null}
              reduceMotion={reduceMotion}
              style={[
                styles.skipButton,
                {
                  width: hintBtnSize,
                  height: hintBtnSize,
                  borderRadius: SIZES.radiusRound,
                  marginRight: 6,
                  // disabled - приглушена (ТЗ блока E): на празднике/в полёте 💡 недоступна
                  opacity: celebrating || flying !== null ? 0.5 : 1,
                },
              ]}
              accessibilityLabel="Подсказка"
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 18 : 22) }}>💡</Text>
            </PressButton>

            <PressButton
              onPress={handleSkip}
              disabled={celebrating}
              reduceMotion={reduceMotion}
              style={[
                styles.skipButton,
                {
                  width: skipSize,
                  height: skipSize,
                  borderRadius: SIZES.radiusRound,
                  // disabled - приглушена: во время праздника переход идёт сам
                  opacity: celebrating ? 0.5 : 1,
                },
              ]}
              accessibilityLabel="Другое слово"
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 20 : 24) }}>🔄</Text>
            </PressButton>

            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Группа «карточка → слоты → слоги» (образец build-sentence layout-v2,
            блоки C+D): один flex-контейнер; зазоры фиксированные (gapCardSlots/
            SIZES.paddingSm) - компактный кластер; вертикальная позиция по роли
            (getGroupLayout): портреты телефона/планшета - flex-start (прижата
            к шапке), десктоп и ландшафты - center. justifyContent НЕ зависит
            от состояния (idle/победа) - группа не «прыгает» правилом. */}
        <View
          style={[
            styles.gameGroup,
            { justifyContent: groupLayout.justifyContent, paddingTop: groupLayout.paddingTop },
          ]}
        >
          {/* Эмодзи-карточка: тап - услышать слово ещё раз; свайп влево - другое слово */}
          <View style={styles.emojiArea} {...swipeResponder.panHandlers}>
            {/* Победа: карточка слева, кнопки справа колонкой.
                Узкий экран (< 360) - кнопки под карточкой в одну строку (canFitSide) */}
            <View
              style={[
                styles.winRow,
                { maxWidth: r.contentMaxWidth, paddingHorizontal: winRowPadH },
                canFitSide ? { gap: r.s(10) } : [styles.winRowStacked, { gap: r.s(8) }],
              ]}
            >
              <View style={styles.winCardColumn}>
                <WordCard
                  word={word}
                  runKey={wordIndex}
                  reading={reading}
                  emojiSize={emojiSize}
                  font={cardFont}
                  celebrating={celebrating}
                  golden={isGolden}
                  winEmojiScale={winEmojiScale}
                  image={wordImage}
                  padH={cardPadH}
                  reduceMotion={reduceMotion}
                  onPress={handleWordPress}
                  innerRef={(el) => {
                    cardRef.current = el;
                  }}
                />
              </View>

              {/* «🎵 Стих» сверху, «Далее ➡» снизу (в узком варианте - в ряд) - только на празднике */}
              {celebrating && (
                <Reanimated.View
                  style={[
                    styles.winButtonsColumn,
                    canFitSide
                      ? { minWidth: sideBtnMinWidth, gap: r.s(8) }
                      : [styles.winButtonsRowCompact, { gap: r.s(8) }],
                    sideButtonsStyle,
                  ]}
                >
                  {word.verse && (
                    <Reanimated.View style={versePulseStyle}>
                      <PressButton
                        onPress={handleVersePress}
                        reduceMotion={reduceMotion}
                        style={[styles.sideButton, { minHeight: sideBtnMinHeight, paddingHorizontal: sideBtnPadH }]}
                        accessibilityLabel="Послушать стих про слово"
                      >
                        <Text
                          style={[styles.sideButtonText, { fontSize: sideBtnFont }]}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          🎵 Стих
                        </Text>
                      </PressButton>
                    </Reanimated.View>
                  )}
                  <FlowButton
                    title="Далее ➡"
                    onPress={handleNextWord}
                    reduceMotion={reduceMotion}
                    accessibilityLabel="Следующее слово"
                    pillStyle={{ minHeight: sideBtnMinHeight, paddingHorizontal: sideBtnPadH, paddingVertical: 8 }}
                    textStyle={{ fontSize: sideBtnFont }}
                  />
                </Reanimated.View>
              )}
            </View>
          </View>

          {/* Слоты и лоток слогов - только в игре: на победе карточка уже показывает
              собранное слово, а пустой лоток (все слоги использованы) вместе со слотами
              съедал ~160 px высоты. Зазоры рядов - gapCardSlots/gapSlotsTray
              кластер «карточка → слоты → слоги», образец build-sentence). */}
          {!celebrating && (
            <>
              <View style={[styles.slotsRow, { marginTop: gapCardSlots, minHeight: slotH }]}>
                {round.placed.map((p, i) => (
                  <WordSlot
                    key={i}
                    index={i}
                    syllable={p}
                    isNext={i === nextEmpty}
                    celebrating={celebrating}
                    width={slotW}
                    height={slotH}
                    radius={slotRadius}
                    margin={slotGap}
                    font={slotFont}
                    pulseToken={slotPulseToken}
                    correctColor={nextCorrectColor}
                    reduceMotion={reduceMotion}
                    onPress={() => handleSlotPress(i)}
                    slotRef={(el) => {
                      slotRefs.current[i] = el;
                    }}
                  />
                ))}
              </View>

              {/* Доступные слоги. flexWrap - страховка на сверхузких окнах
                  (шрифт-кап trayFontFit гарантирует один ряд на ≥ 320 px);
                  minHeight по оценке рядов - бюджет карточки совпадает с фактом. */}
              <View
                style={[
                  styles.syllablesRow,
                  { flexWrap: 'wrap' },
                  {
                    marginTop: gapSlotsTray,
                    paddingBottom: trayBottomPad,
                    minHeight: trayMinH,
                  },
                ]}
              >
                {round.shuffled.map((s, i) => (
                  <SyllableButton
                    key={s.id}
                    syl={s}
                    index={i}
                    color={syllableColor(s.sound)}
                    height={buttonH}
                    radius={buttonRadius}
                    margin={slotGap}
                    width={compactTray ? slotW : undefined}
                    font={compactTray ? Math.min(buttonFont, (slotW - trayChromeW) / (s.text.length * 0.94)) : buttonFont}
                    padH={trayPadH}
                    wrong={wrong}
                    hintId={hintSyllableId}
                    celebrating={celebrating}
                    dimmed={flying?.id === s.id}
                    reduceMotion={reduceMotion}
                    onPress={() => handleSyllableTap(s)}
                    onLongPress={() => handleSyllableLongPress(s)}
                    buttonRef={(el) => {
                      buttonRefs.current[s.id] = el;
                    }}
                  />
                ))}
              </View>
            </>
          )}
        </View>

        {/* Зелёная вспышка при победе - под маскотом и конфетти */}
        <Reanimated.View pointerEvents="none" style={[styles.winFlash, flashStyle]} />

        {/* Фон-«дискотека» победы (v2, блок C) - ПОД карточкой: рендерится
            до emojiArea, pointerEvents="none". Живёт столько же, сколько burst
            (единый winBurst-стейт), fade-out встроен в компонент. */}
        {winBurst && (
          <WordWinDisco
            bounds={{ width: r.width, height: r.height }}
            reduceMotion={reduceMotion}
          />
        )}

        {/* «Летящий» слог - поверх всего, приземляется в слот (этап 3) */}
        {flying && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.flyBadge, flyStyle]}
          >
            <BlockRim color={flying.color} />
            <Text style={styles.flyText}>{flying.text}</Text>
          </Reanimated.View>
        )}

        {/* Бейдж серии 🔥 - по центру под шапкой (счётчика ⭐ больше нет -
            привязка к чипу убрана вместе с ним) */}
        {comboBadge && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.comboBadge, comboStyle, { top: topBarH + 6 }]}
          >
            <View style={styles.comboBadgePill}>
              <Text style={styles.comboBadgeText}>{comboBadge.text}</Text>
            </View>
          </Reanimated.View>
        )}

        {/* Котёнок-маскот: радуется победе, подсказывает при затруднении */}
        <View pointerEvents="none" style={[
          { position: 'absolute', left: r.s(8) },
          portraitPhone ? { top: topBarPadTop, left: paddingH + topBarBtnH + 8 } : { bottom: mascotBottom },
        ]}>
          <Mascot pose={mascotPose} size={mascotSize} reduceMotion={reduceMotion} />
        </View>

        {/* Баннер Яндекс-рекламы - только на вебе (как в других играх);
            на портрете с РСЯ-полосой не рисуется - дублей нет */}
        {r.isWeb && !r.isMobilePhone && !rsyShown && <AdBanner height={bannerHeight} />}

        {/* РСЯ-заглушка (портрет телефона): полоса - sibling снизу (не overlay),
            высота rsyAreaH вычтена из cardSpaceH - при подключении реального
            SDK контент не прыгнет. Как в build-sentence/match3/memory. */}
        {rsyShown && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: rsyGapTop }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Конфетти при победе (общий компонент из study) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        {/* Skia-шлейф «волшебной пыли» за пальцем при перетаскивании (волна 3):
            только веб - на нативе слушателей window нет; pointerEvents none. */}
        {r.isWeb && <SkiaMagicTrail enabled={r.isWeb} />}

        {/* Праздник победы: эмодзи слова разлетаются из центра карточки.
            Поверх всего, pointerEvents="none" - не блокирует кнопки победы. */}
        {winBurst && (
          <WordWinBurst
            emojis={winBurst.emojis}
            origin={winBurst.origin}
            bounds={{ width: r.width, height: r.height }}
            size={r.s(r.isSmall ? 24 : 30)}
            reduceMotion={reduceMotion}
            onDone={() => setWinBurst(null)}
          />
        )}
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

  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // chip / chipEmoji / chipValue - компонент ScoreChip.tsx удалён вместе со
  // счётчиками шапки (волна 2026-11-16, блок A); flex-блок с названием из
  // центра шапки удалён (волна v3, блок B)

  skipButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    marginLeft: 4,
    ...SIZES.shadowMd,
  },

  // Группа «карточка → слоты → слоги» (образец build-sentence layout-v2):
  // один flex-контейнер; зазоры - marginTop gapCardSlots/gapSlotsTray у рядов; позиция по роли.
  gameGroup: {
    flex: 1,
    alignItems: 'center',
  },
  emojiArea: {
    alignItems: 'center',
  },
  // Победа: карточка + кнопки. В сторону (row) по умолчанию, на узком экране - column.
  winRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  winRowStacked: {
    flexDirection: 'column',
  },
  winCardColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 1,
  },
  winButtonsColumn: {
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'center',
  },
  // Узкий экран (< 360): кнопки под карточкой в одну строку, компактно (3.3)
  winButtonsRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Вторичная кнопка («🎵 Стих») - светлая с золотой обводкой
  sideButton: {
    minHeight: 44,
    paddingVertical: 8,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  // Главная кнопка («Далее ➡») - FlowButton (градиент букв, см. winEl выше)
  sideButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  // wordCard / wordCardGolden / emojiBox / emojiScaleAnchor / goldBorderOverlay -
  // src/components/buildWord/WordCard.tsx (медаль и бейдж золотого слова
  // удалены - волна 2026-11-16 блок D и волна v2 блок B)

  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // slot / slotEmpty / slotFilled / slotText / slotInner / slotNumber / slotDot /
  // slotUndo / slotFlash - src/components/buildWord/WordSlot.tsx

  syllablesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // syllableButton / syllableHint / syllableText / syllableUsedCheck -
  // src/components/buildWord/SyllableButton.tsx

  flyBadge: {
    width: FLY_BADGE_W,
    height: FLY_BADGE_H,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  // Полоса РСЯ-заглушки (портрет телефона): высота из rsyAreaH
  // (блок 320×50 + s(8)); как в build-sentence/match3/memory.
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flyText: {
    fontWeight: 'bold',
    fontSize: 20,
    color: APP_THEME.textOnAccent,
  },
  winFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.winFlash,
  },
  comboBadge: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  comboBadgePill: {
    backgroundColor: APP_THEME.accentOrange,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: APP_THEME.surface,
    ...SIZES.shadowMd,
  },
  comboBadgeText: {
    fontWeight: 'bold',
    fontSize: 18,
    // Белый на оранжевом - 1.94:1; тёмный - 6.5:1
    color: APP_THEME.textDark,
  },
});
