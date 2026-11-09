/**
 * «Собери предложение» (build-sentence).
 *
 * Прямое продолжение «Собери слово» (build-word.tsx), но строительный блок —
 * слово, а не слог: ребёнок тапает слова по порядку и собирает короткую фразу.
 * Паттерны взяты из build-word, файл отдельный (build-word не трогаем):
 * слоты, полёт через `measureInWindow`, `useTimers`, `playSfx`,
 * голос — записями mp3 (`bukvi/words/`, `actions/`, `sentences/`;
 * `Speech.stop()` — только защитный, TTS в этой игре нет),
 * Mascot, Confetti, AnimatedWord.
 *
 * Что важно не сломать:
 *  1. Победа проверяется в обработчике тапа (момент установки последнего слова),
 *     а НЕ в useEffect по форме `placed` — иначе праздник срабатывает дважды.
 *  2. `celebrating` — стейт: ушли с экрана во время праздника → при возврате
 *     раздаём новое предложение (`useFocusEffect`), а не застреваем в победе.
 *  3. Летящее слово: позиция только через `transform`, коммит — через `schedule`
 *     с защитой по id предложения + страховочный таймер `FLIGHT_MS + 500`.
 *  4. Победная цепочка (похвала → слова → фраза целиком) идёт по РЕАЛЬНЫМ
 *     длительностям mp3 (WORD_/ACTION_/SENTENCE_DURATIONS_MS) на ТРЁХ каналах
 *     (word/action/sentence): фиксированные 600/1700/650 мс обрезали записи
 *     до 1.2 с (аудит 2026-11-03, F1/F2). Нет записи → reportMissingVoice,
 *     БЕЗ TTS-подмены (робота в этой игре нет).
 */
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View, Pressable } from 'react-native';
// expo-image: летящая звезда — картинка без мерцания при полёте
import { Image } from 'expo-image';
import Reanimated, {
  cancelAnimation,
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import Mascot, { type MascotPose } from '../components/Mascot';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import AnimatedWord from '../components/study/AnimatedWord';
import Confetti from '../components/study/Confetti';
import CelebrateIcon from '../components/CelebrateIcon';
import { useTimers } from '../hooks/useTimers';
import { reportError } from '../utils/errors';
import { useReduceMotion } from '../utils/motion';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings, playWordSound, stopWordSound, stopLetterSound, playActionSound, stopActionSound, playSentenceSound, stopSentenceSound, stopSyllableSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { Speech } from '../utils/speech';
import { hasUserGesture } from '../utils/firstGesture';
import { addStars, getCachedBestScores, getBestScores, getStars, incrementBestScore } from '../utils/storage';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { WORD_DURATIONS_MS } from '../utils/letterAudio';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { APP_THEME } from '../utils/theme';
import { WEATHER_ICONS } from '../utils/weatherIcons';
import { pickPrimary } from '../utils/pickVariant';
import { LETTER_COLORS, hexToRgba } from '../utils/studyColors';
import { sentencesForLevel, type Sentence, type SentenceWord } from '../data/buildSentences';

// ─── Тайминги ──────────────────────────────────────────────
// Победная цепочка («Молодец!» → пауза 350 мс → предложение целиком, 2026-11-05).
// Похвала стартует ПОСЛЕ конца последнего поставленного слова — по РЕАЛЬНОЙ
// длительности mp3 из карты WORD_DURATIONS_MS (ffprobe; находка F1/F2 аудита
// 2026-11-03: прежняя фиксированная 600 мс обрезала длинные записи —
// «бабушка» 1.20 с). `Speech.stop()` внутри шага — по образцу build-word:
// гасит хвост чужого канала, сам TTS в этой игре больше не звучит.
const WIN_DELAY_FLOOR_MS = 300; // похвала не раньше (страховка от нулевой длительности)
const NEXT_FALLBACK_MS = 30000; // «залип» в празднике — тихий переход к следующему
const HINT_AFTER = 2; // промахов подряд → кольцо и пульс правильного слова
const AUTO_PLACE_AFTER = 4; // промахов подряд → ставим правильное слово сами
const IDLE_HINT_MS = 6000; // бездействие → авто-подсказка (6 с: 2–3 года, помощь раньше аудита P3-11)
const FLIGHT_MS = 420; // полёт слова от кнопки к слоту
const FLY_W = 110; // размер «летящего» бейджа
const FLY_H = 56;
const GOLD_EVERY = 5; // каждое 5-е предложение — золотое (+2 ⭐)
const LEVEL_UP_WINS = 5; // первые 5 побед — по 2 слова, дальше — по 3
const COMBO_BADGE_MS = 1500;

/** Цвет слова и его слота — палитра букв из study, по первой букве */
function wordColor(w: SentenceWord): string {
  return LETTER_COLORS[w.text[0]?.toUpperCase() ?? ''] ?? APP_THEME.accentBlue;
}

/** «первое/второе/третье» — порядок слота; 4-сложных предложений нет (данных нет). */
const SLOT_ORDINALS = ['первое', 'второе', 'третье'] as const;

function slotOrdinal(index: number): string {
  return SLOT_ORDINALS[index] ?? `${index + 1}-е`;
}

/**
 * DEV-предупреждение: записи для {kind}/{key} нет (a11y-паттерн memory/snake/
 * build-word). Место помечено для следующей волны записи; TTS-подмены нет.
 */
function reportMissingVoice(
  kind: 'word' | 'action' | 'sentence' | 'slow_word',
  key: string,
): void {
  if (__DEV__) console.warn(`[build-sentence] нет mp3: ${kind}/${key}`);
}

type ShuffledWord = {
  id: number;
  text: string;
  sound: string;
  originalIndex: number;
  used: boolean;
};

/** Состояние раунда одним объектом — placed и shuffled всегда согласованы */
type RoundState = {
  shuffled: ShuffledWord[];
  placed: (ShuffledWord | null)[];
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let nextWordId = 1;

function makeRound(sentence: Sentence): RoundState {
  const shuffled: ShuffledWord[] = shuffle(
    sentence.words.map((w, i) => ({
      id: nextWordId++,
      text: w.text,
      sound: w.sound,
      originalIndex: i,
      used: false,
    })),
  );
  return { shuffled, placed: Array(sentence.words.length).fill(null) };
}

type TouchableOpacityRef = React.ComponentRef<typeof TouchableOpacity>;

// ─── Слот предложения ──────────────────────────────────────
type SentenceSlotProps = {
  index: number;
  word: ShuffledWord | null;
  isNext: boolean;
  celebrating: boolean;
  width: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  /** Токен кнопки 💡 — инкремент запускает тройной пульс следующего слота */
  pulseToken: number;
  /** Цвет обводки «следующего» слота = цвет нужного слова; null → accentBlue */
  correctColor: string | null;
  reduceMotion: boolean;
  onPress: () => void;
  slotRef: (el: TouchableOpacityRef | null) => void;
};

function SentenceSlot({
  index,
  word,
  isNext,
  celebrating,
  width,
  height,
  radius,
  margin,
  font,
  pulseToken,
  correctColor,
  reduceMotion,
  onPress,
  slotRef,
}: SentenceSlotProps) {
  const fill = useSharedValue(1);
  const flash = useSharedValue(0);
  const pulse = useSharedValue(1);
  const prevIdRef = useRef<number | null>(word ? word.id : null);

  // Слово встало: пружинка + вспышка
  useEffect(() => {
    const id = word ? word.id : null;
    const appeared = id !== null && prevIdRef.current !== id;
    prevIdRef.current = id;
    if (!appeared) return;
    if (reduceMotion) {
      fill.value = 1;
      flash.value = 0;
      return;
    }
    fill.value = 0;
    fill.value = withSpring(1, { damping: 9, stiffness: 220 });
    flash.value = withSequence(withTiming(0.65, { duration: 90 }), withTiming(0, { duration: 260 }));
  }, [word, fill, flash, reduceMotion]);

  // Пульс «следующего» пустого слота — куда класть
  useEffect(() => {
    if (!isNext || celebrating || word || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 650, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [isNext, celebrating, word, reduceMotion, pulse]);

  // Победный «хоровод» заполненных слотов
  useEffect(() => {
    if (!celebrating || !word) return;
    if (reduceMotion) {
      fill.value = 1;
      return;
    }
    fill.value = withSequence(
      withTiming(1.14, { duration: 260 }),
      withTiming(1, { duration: 260 }),
      withDelay(140, withTiming(1.14, { duration: 260 })),
      withTiming(1, { duration: 260 }),
    );
  }, [celebrating, word, reduceMotion, fill]);

  // 💡 Подсказка: тройной пульс следующего слота (по токену)
  useEffect(() => {
    if (!pulseToken || !isNext || word || reduceMotion) return;
    fill.value = withSequence(
      withTiming(1.16, { duration: 220 }),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.16, { duration: 220 })),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.16, { duration: 220 })),
      withTiming(1, { duration: 220 }),
    );
    // Намеренно только pulseToken: реагируем на каждый инкремент кнопки 💡
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseToken]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.62 + 0.38 * fill.value }, { scale: pulse.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  return (
    <Reanimated.View style={fillStyle}>
      <TouchableOpacity
        ref={slotRef}
        activeOpacity={0.8}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          word
            ? `Слово ${word.text}, ${slotOrdinal(index)} в предложении. Нажми, чтобы вернуть`
            : `${slotOrdinal(index)} место в предложении, пустое`
        }
        accessibilityHint={word ? undefined : 'Сюда нужно поставить слово'}
        style={[
          styles.slot,
          {
            minWidth: width,
            minHeight: height,
            borderRadius: radius,
            marginHorizontal: margin,
            paddingHorizontal: SIZES.paddingSm,
          },
          word
            ? [styles.slotFilled, { backgroundColor: wordColor(word), borderColor: wordColor(word) }]
            : [
                styles.slotEmpty,
                isNext && !celebrating && { borderColor: correctColor ?? APP_THEME.accentBlue },
              ],
        ]}
      >
        {word ? (
          <>
            <Text
              style={[styles.slotText, { fontSize: font }]}
              numberOfLines={1}
              allowFontScaling={false}
            >
              {word.text}
            </Text>
            {!celebrating && (
              <Text style={[styles.slotUndo, { fontSize: Math.max(12, font * 0.4) }]}>↩️</Text>
            )}
          </>
        ) : (
          <>
            <Text style={styles.slotNumber}>{index + 1}</Text>
            <Text style={styles.slotDot}>•</Text>
          </>
        )}
        {word && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.slotFlash, { borderRadius: radius }, flashStyle]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

// ─── Кнопка слова ──────────────────────────────────────────
type SentenceWordButtonProps = {
  word: ShuffledWord;
  color: string;
  index: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  paddingH: number;
  wrong: { id: number; token: number };
  hintId: number | null;
  celebrating: boolean;
  /** Слово летит в слот — кнопка приглушена и заблокирована */
  dimmed: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
  buttonRef: (el: View | null) => void;
};

function SentenceWordButton({
  word,
  color,
  index,
  height,
  radius,
  margin,
  font,
  paddingH,
  wrong,
  hintId,
  celebrating,
  dimmed,
  reduceMotion,
  onPress,
  onLongPress,
  buttonRef,
}: SentenceWordButtonProps) {
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const press = useSharedValue(1);
  const used = useSharedValue(word.used ? 1 : 0);
  const shake = useSharedValue(0);
  const hintPulse = useSharedValue(1);
  const longPressedRef = useRef(false);

  // Каскадное появление при новой раздаче (key = word.id → remount)
  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withDelay(index * 70, withSpring(1, { damping: 10, stiffness: 180 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  // «Использованное» слово плавно тает, но остаётся на месте (ряд не прыгает)
  useEffect(() => {
    used.value = withTiming(word.used ? 1 : 0, { duration: word.used ? 260 : 120 });
  }, [word.used, used]);

  // Тряска при промахе (по токену — повторный промах по той же кнопке тоже трясётся)
  useEffect(() => {
    if (wrong.token === 0 || wrong.id !== word.id || reduceMotion) return;
    shake.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-5, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  }, [wrong, word.id, reduceMotion, shake]);

  // Подсказка: пульс правильного слова, пока его не поставили
  const isHint = hintId === word.id && !word.used;
  useEffect(() => {
    if (!isHint || reduceMotion) {
      cancelAnimation(hintPulse);
      hintPulse.value = 1;
      return;
    }
    hintPulse.value = withRepeat(
      withSequence(withTiming(1.08, { duration: 340 }), withTiming(1, { duration: 340 })),
      -1,
      false,
    );
    return () => cancelAnimation(hintPulse);
  }, [isHint, reduceMotion, hintPulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: enter.value * (dimmed ? 0.3 : 1),
    transform: [
      { scale: enter.value * press.value * hintPulse.value },
      { translateX: shake.value },
    ],
  }));
  const textFadeStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.6 * used.value }));

  const disabled = word.used || celebrating || dimmed;

  return (
    <Reanimated.View style={animStyle}>
      <Pressable
        ref={buttonRef}
        disabled={disabled}
        onPress={() => {
          if (longPressedRef.current) return;
          onPress();
        }}
        onLongPress={() => {
          longPressedRef.current = true;
          onLongPress();
        }}
        delayLongPress={500}
        onPressIn={() => {
          longPressedRef.current = false;
          press.value = withTiming(0.93, { duration: 70 });
        }}
        onPressOut={() => {
          press.value = withSpring(1, { damping: 8, stiffness: 160 });
        }}
        accessibilityRole="button"
        accessibilityLabel={`Слово ${word.text}`}
        accessibilityHint="Нажми, чтобы поставить в предложение. Удерживай — услышишь медленно"
        accessibilityState={{ disabled }}
        style={[
          styles.wordButton,
          {
            minHeight: height,
            marginHorizontal: margin,
            paddingHorizontal: paddingH,
            borderRadius: radius,
            backgroundColor: word.used ? hexToRgba(color, 0.35) : color,
          },
          isHint && styles.wordButtonHint,
        ]}
      >
        <Reanimated.Text
          style={[styles.wordButtonText, { fontSize: font }, textFadeStyle]}
          numberOfLines={1}
          allowFontScaling={false}
        >
          {word.text}
        </Reanimated.Text>
        {word.used && (
          <Text style={[styles.wordUsedCheck, { fontSize: Math.max(14, font * 0.7) }]}>✅</Text>
        )}
      </Pressable>
    </Reanimated.View>
  );
}

// ─── Карточка с эмодзи-сценой ──────────────────────────────
type SentenceCardProps = {
  sentence: Sentence;
  runKey: number;
  emojiSize: number;
  font: number;
  celebrating: boolean;
  golden: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  innerRef: (el: TouchableOpacityRef | null) => void;
};

function SentenceCard({
  sentence,
  runKey,
  emojiSize,
  font,
  celebrating,
  golden,
  reduceMotion,
  onPress,
  innerRef,
}: SentenceCardProps) {
  const r = useResponsive();
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const pulse = useSharedValue(1);
  const goldPulse = useSharedValue(0);

  // Пружинное появление при смене предложения
  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withSpring(1, { damping: 9, stiffness: 150 });
  }, [runKey, reduceMotion, enter]);

  // Победный пульс карточки
  useEffect(() => {
    if (!celebrating || reduceMotion) return;
    pulse.value = withSequence(
      withTiming(1.1, { duration: 300 }),
      withTiming(1, { duration: 300 }),
      withTiming(1.1, { duration: 300 }),
      withTiming(1, { duration: 300 }),
    );
  }, [celebrating, reduceMotion, pulse]);

  // Золотое предложение: рамка «дышит» до победы
  useEffect(() => {
    if (!golden || reduceMotion) {
      cancelAnimation(goldPulse);
      goldPulse.value = 0;
      return;
    }
    goldPulse.value = 0;
    goldPulse.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
    return () => cancelAnimation(goldPulse);
  }, [golden, reduceMotion, goldPulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ scale: enter.value * pulse.value }],
  }));
  const goldBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(goldPulse.value, [0, 1], [APP_THEME.accentGold, APP_THEME.goldBright]),
  }));

  return (
    <Reanimated.View style={animStyle}>
      <TouchableOpacity
        ref={innerRef}
        activeOpacity={0.85}
        disabled={celebrating}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          celebrating
            ? `Предложение ${sentence.text}`
            : `Картинка: ${sentence.text}. Нажми, чтобы услышать предложение`
        }
        accessibilityHint={celebrating ? undefined : 'Нажми, чтобы услышать предложение ещё раз'}
        style={[styles.card, golden && styles.cardGolden]}
      >
        <Text
          style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.15 }}
          allowFontScaling={false}
        >
          {sentence.emoji}
        </Text>
        {celebrating && (
          <AnimatedWord text={sentence.text} runKey={runKey} fontSize={font} reduceMotion={reduceMotion} />
        )}
        {/* Золотой бейдж — картинка медали вместо эмодзи (часть G) */}
        {golden && (
          <View style={styles.goldTrophy} pointerEvents="none">
            <CelebrateIcon
              kind="medal"
              size={r.s(r.isSmall ? 28 : 36)}
              reduceMotion={reduceMotion}
              animate="bounce"
            />
          </View>
        )}
        {golden && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.goldBorderOverlay, { borderRadius: SIZES.radiusXl }, goldBorderStyle]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

// ─── Чип счётчика ──────────────────────────────────────────
function ScoreChip({
  emoji,
  value,
  minWidth,
  valueSize,
  label,
  innerRef,
}: {
  emoji: string;
  value: number;
  minWidth: number;
  valueSize: number;
  label: string;
  innerRef?: (el: View | null) => void;
}) {
  return (
    <View
      ref={innerRef}
      style={[styles.chip, { minWidth }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{value}</Text>
    </View>
  );
}

// ─── Экран ─────────────────────────────────────────────────
export default function BuildSentenceScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const [sentence, setSentence] = useState<Sentence>(() => {
    // Стартовый уровень — по рекорду прошлых сессий (кэш прогрет в _layout):
    // ребёнок, освоивший 3-словные, не начинает каждую сессию с 2-словных.
    const startLevel: 2 | 3 = (getCachedBestScores().buildSentences ?? 0) >= LEVEL_UP_WINS ? 3 : 2;
    const pool = sentencesForLevel(startLevel);
    return pool[Math.floor(Math.random() * pool.length)];
  });
  const sentenceId = sentence.id;
  const [round, setRound] = useState<RoundState>(() => makeRound(sentence));
  const [celebrating, setCelebrating] = useState(false);
  const [hintWordId, setHintWordId] = useState<number | null>(null);
  const [wrong, setWrong] = useState({ id: 0, token: 0 });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [stars, setStars] = useState(0);
  const [sessionSolved, setSessionSolved] = useState(0);
  /** Числовой ключ раздачи — `AnimatedWord` ждёт number в runKey */
  const [dealToken, setDealToken] = useState(0);
  const [totalSolved, setTotalSolved] = useState(0);
  /** Слово в полёте — кнопка приглушена, слот ждёт приземления */
  const [flying, setFlying] = useState<{ id: number; text: string; color: string } | null>(null);
  const [slotPulseToken, setSlotPulseToken] = useState(0);
  const [starFlying, setStarFlying] = useState(false);
  const [goldenBadge, setGoldenBadge] = useState(false);
  const [comboBadge, setComboBadge] = useState<{ text: string } | null>(null);
  const [mascotSad, setMascotSad] = useState(false);
  const [mascotThinking, setMascotThinking] = useState(false);
  /** Золотое ли ТЕКУЩЕЕ предложение — единое значение для placeWord и рендера:
   *  раньше считалось в двух местах по-разному, и на празднике 5-го
   *  обводка с 🏆 пропадали, а бейдж «+2 ⭐» оставался */
  const [currentIsGolden, setCurrentIsGolden] = useState(false);

  // Синхронное зеркало раунда: обработчики читают его, а не стейт из замыкания
  const roundRef = useRef<RoundState>(round);
  const setRoundSync = useCallback((next: RoundState) => {
    roundRef.current = next;
    setRound(next);
  }, []);

  const totalSlots = sentence.words.length;
  const nextEmpty = round.placed.findIndex((p) => p === null);

  const sentenceIdRef = useRef(sentence.id);
  const celebratingRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const hadErrorRef = useRef(false);
  const comboRef = useRef(0);
  /** Счётчик побед для уровня: стартует с рекорда прошлых сессий (но не выше
   *  LEVEL_UP_WINS) — первая же победа новой сессии уже знает уровень
   *  (pickNext читает его). Не useState — лишний рендер не нужен. */
  const solvedRef = useRef(Math.min(getCachedBestScores().buildSentences ?? 0, LEVEL_UP_WINS));
  /** «Теперь по три слова!» — один раз за сессию, при переходе после 5-й победы */
  const levelUpAnnouncedRef = useRef(false);
  const recentIdsRef = useRef<string[]>([]);
  const flyingRef = useRef(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonRefs = useRef<Record<number, View | null>>({});
  const slotRefs = useRef<Record<number, TouchableOpacityRef | null>>({});
  const cardRef = useRef<TouchableOpacityRef | null>(null);
  const starChipRef = useRef<View | null>(null);

  // Полёт слова: позиция через transform (не left/top)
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
      { translateX: flyX.value - FLY_W / 2 },
      { translateY: flyY.value - FLY_H / 2 },
      { scale: flyScale.value },
    ],
  }));

  // Праздник: вспышка и полёт звезды к чипу ⭐
  const flashOpacity = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flashOpacity.value }));
  const starX = useSharedValue(0);
  const starY = useSharedValue(0);
  const starScale = useSharedValue(1);
  const starOpacity = useSharedValue(0);
  const starStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: 0,
    top: 0,
    opacity: starOpacity.value,
    transform: [
      { translateX: starX.value - 16 },
      { translateY: starY.value - 16 },
      { scale: starScale.value },
    ],
  }));

  // Бейджи «🏆 +2 ⭐» и «🔥 ×N» — пружинное появление
  const goldEnter = useSharedValue(0);
  useEffect(() => {
    if (!goldenBadge) {
      goldEnter.value = 0;
      return;
    }
    if (reduceMotion) {
      goldEnter.value = 1;
      return;
    }
    goldEnter.value = 0;
    goldEnter.value = withSpring(1, { damping: 9, stiffness: 170 });
  }, [goldenBadge, reduceMotion, goldEnter]);
  const goldStyle = useAnimatedStyle(() => ({
    opacity: goldEnter.value,
    transform: [{ scale: goldEnter.value }],
  }));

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

  // Кнопка «Далее ➡»: справа от карточки, на узком экране (< 360) — строкой ниже
  const canFitSide = r.width >= 360;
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

  /** Следующее предложение: уровень по числу побед (5 → переходим на 3 слова) */
  const pickNext = useCallback((currentId: string): Sentence => {
    const level: 2 | 3 = solvedRef.current >= LEVEL_UP_WINS ? 3 : 2;
    const pool = sentencesForLevel(level);
    const fresh = pool.filter(
      (s) => s.id !== currentId && !recentIdsRef.current.includes(s.id),
    );
    const others = pool.filter((s) => s.id !== currentId);
    const source = fresh.length > 0 ? fresh : others.length > 0 ? others : pool;
    const next = source[Math.floor(Math.random() * source.length)];
    recentIdsRef.current = [next.id, ...recentIdsRef.current].slice(0, 4);
    return next;
  }, []);

  /** Авто-подсказка: подсветить и озвучить нужное слово */
  const triggerHint = useCallback(() => {
    if (celebratingRef.current) return;
    const state = roundRef.current;
    const empty = state.placed.findIndex((p) => p === null);
    if (empty === -1) return;
    const correct = state.shuffled.find((x) => !x.used && x.originalIndex === empty);
    if (!correct) return;
    setHintWordId(correct.id);
    setSlotPulseToken((t) => t + 1);
    Speech.stop();
    stopActionSound();
    // «Попробуй это слово» — записью (actions/poprobuietoslovo), без TTS
    void playActionSound('poprobuietoslovo').then((played) => {
      if (!played) reportMissingVoice('action', 'poprobuietoslovo');
    });
  }, []);

  /** Таймер бездействия: 8 секунд без тапов — авто-подсказка */
  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = null;
    setMascotThinking(false);
    if (celebratingRef.current) return;
    idleTimerRef.current = schedule(() => {
      idleTimerRef.current = null;
      setMascotThinking(true);
      triggerHint();
    }, IDLE_HINT_MS);
  }, [schedule, triggerHint]);

  /** Звезда ⭐ летит от карточки к счётчику звёзд (400 мс, transform) */
  const launchStarFlight = useCallback(() => {
    if (reduceMotion) return;
    const card = cardRef.current;
    const chip = starChipRef.current;
    if (!card || !chip) return;
    const flightSentence = sentenceIdRef.current;
    card.measureInWindow((bx, by, bw, bh) => {
      chip.measureInWindow((cx, cy, cw, ch) => {
        if (sentenceIdRef.current !== flightSentence) return;
        starX.value = bx + bw / 2;
        starY.value = by + bh / 2;
        starScale.value = 1;
        starOpacity.value = 1;
        setStarFlying(true);
        starX.value = withTiming(cx + cw / 2, { duration: 400, easing: Easing.out(Easing.cubic) });
        starY.value = withTiming(cy + ch / 2, { duration: 400, easing: Easing.out(Easing.cubic) });
        starScale.value = withTiming(0.4, { duration: 400, easing: Easing.out(Easing.cubic) });
        starOpacity.value = withDelay(320, withTiming(0, { duration: 80 }));
        schedule(() => setStarFlying(false), 430);
      });
    });
  }, [reduceMotion, schedule, starX, starY, starScale, starOpacity]);

  /** Раздать новое предложение: снять все таймеры и сбросить раунд */
  const dealSentence = useCallback(
    (next: Sentence) => {
      // Новый раунд — глушим всё голосовое: похвала / слово / фраза с победного
      // праздника не должны доигрывать поверх задания нового предложения.
      Speech.stop();
      stopActionSound();
      stopSyllableSound();
      stopWordSound();
      stopSentenceSound();
      clearAll();
      sentenceIdRef.current = next.id;
      celebratingRef.current = false;
      wrongStreakRef.current = 0;
      hadErrorRef.current = false;
      flyingRef.current = false;

      const fresh = makeRound(next);
      roundRef.current = fresh;
      setSentence(next);
      setRound(fresh);
      setDealToken((t) => t + 1);
      setCelebrating(false);
      setHintWordId(null);
      setSlotPulseToken(0); // токен 💡 монотонный — новый слот не должен пульсировать «сам»
      setWrong({ id: 0, token: 0 });
      setFlying(null);
      setStarFlying(false);
      setGoldenBadge(false);
      setComboBadge(null);
      // Золотость РАЗДАВАЕМОГО предложения: (solved + 1) — его номер
      // (после 4-й победы раздаётся 5-е, золотое)
      setCurrentIsGolden((solvedRef.current + 1) % GOLD_EVERY === 0);
      setMascotSad(false);
      setMascotThinking(false);
      resetIdleTimer();
    },
    [clearAll, resetIdleTimer],
  );

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('build-sentence');
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => {
        setTotalSolved(b.buildSentences ?? 0);
        // Страховка прогрессии: если кэш при mount ещё не был прогрет (данные
        // привезло облако позже первого кадра) — уровень догоняем на фокусе.
        if (
          (b.buildSentences ?? 0) >= LEVEL_UP_WINS &&
          solvedRef.current < LEVEL_UP_WINS
        ) {
          solvedRef.current = LEVEL_UP_WINS;
          if (!celebratingRef.current) {
            // Пока праздник не идёт — пере-раздать сразу (pickNext увидит
            // поднятый solvedRef и возьмёт 3-словный пул).
            dealSentence(pickNext(sentenceIdRef.current));
          }
        }
      });

      // Ушли с экрана во время праздника — при возврате раздаём новое предложение
      if (celebratingRef.current) {
        dealSentence(pickNext(sentenceIdRef.current));
      } else {
        resetIdleTimer();
      }

      return () => {
        clearAll();
        if (idleTimerRef.current) {
          clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }
        flyingRef.current = false;
        setFlying(null);
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        stopSyllableSound();
        stopSentenceSound();
      };
    }, [dealSentence, pickNext, resetIdleTimer, clearAll]),
  );

  // Задание в начале раунда — записью (actions/soberipredlozhenie): текст фразы
  // не подсказываем — его можно услышать по карточке
  useEffect(() => {
    schedule(() => {
      // prefetch-монтирование (web, догрев из меню) — старт молча; настоящий
      // вход монтирует экран заново, задание звучит как раньше.
      if (!hasUserGesture()) return;
      Speech.stop();
      stopActionSound();
      void playActionSound('soberipredlozhenie').then((played) => {
        if (!played) reportMissingVoice('action', 'soberipredlozhenie');
      });
    }, 300);
  }, [sentenceId, schedule]);

  /** Поставить слово в слот (общее для верного тапа и авто-подсказки) */
  const placeWord = useCallback(
    (w: ShuffledWord, slotIndex: number) => {
      wrongStreakRef.current = 0;
      setMascotSad(false); // слово поставлено верно — грусть от промахов больше не нужна
      setHintWordId(null);
      playSfx('correct');
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      stopSentenceSound();
      // Слово — записью из words/ (49/49 покрытие): нет записи → DEV-warn, без TTS
      void playWordSound(w.sound).then((played) => {
        if (!played) reportMissingVoice('word', w.sound);
      });

      setRoundSync({
        placed: roundRef.current.placed.map((p, i) => (i === slotIndex ? { ...w, used: true } : p)),
        shuffled: roundRef.current.shuffled.map((x) =>
          x.id === w.id ? { ...x, used: true } : x,
        ),
      });

      if (slotIndex !== totalSlots - 1) return;

      // Победа — празднуем здесь, а не в useEffect по форме placed (иначе дважды)
      celebratingRef.current = true;
      setCelebrating(true);

      playSfx('win');
      setConfettiTrigger((c) => c + 1);

      if (!reduceMotion) {
        flashOpacity.value = withSequence(
          withTiming(0.3, { duration: 120 }),
          withTiming(0, { duration: 250 }),
        );
      }

      // Серия: собрали без единой ошибки — растёт, иначе сбрасывается
      if (!hadErrorRef.current) comboRef.current += 1;
      else comboRef.current = 0;
      const combo = comboRef.current;
      let bonusStars = 0;
      if (combo === 3) {
        bonusStars = 1;
        setComboBadge({ text: '🔥 ×3' });
        playSfx('star');
      } else if (combo === 5) {
        bonusStars = 2;
        setComboBadge({ text: '🔥 ×5' });
        playSfx('star');
      } else {
        setComboBadge(null);
      }
      schedule(() => setComboBadge(null), COMBO_BADGE_MS);

      // Каждое 5-е предложение — золотое: +2 ⭐ и бейдж.
      // Значение — из state (решается в dealSentence): локальная формула
      // расходилась с рендером на празднике 5-го предложения.
      const isGolden = currentIsGolden;
      solvedRef.current += 1;
      // sessionSolved — только победы ЭТОЙ сессии (чип «за игру»), solvedRef —
      // накопленный со старым рекордом (уровень): они расходятся, когда сессия
      // началась с прогресса прошлых сессий.
      setSessionSolved((s) => s + 1);
      setGoldenBadge(isGolden);

      launchStarFlight();

      // «Молодец!» → пауза → предложение целиком — mp3 на отдельных каналах
      // (action/sentence), старт похвалы — по реальной длительности последнего
      // поставленного слова, а не фиксированные 600 мс: «бабушка» (1.20 с)
      // раньше обрывалась похвалой (F1/F2 аудита 2026-11-03).
      // На 5-й победе (переход на 3 слова) — один раз «Теперь по три слова!»,
      // в составе победной цепочки: отдельный таймер обрезался бы «Молодец!»
      // или отменялся dealSentence при быстром «Далее».
      // Диктовка по словам из цепочки убрана (2026-11-05): собрал → похвала →
      // предложение целиком; слова звучат только при постановке в слот.
      let praiseKey = 'molodecpredlozheniesobrano';
      if (solvedRef.current === LEVEL_UP_WINS && !levelUpAnnouncedRef.current) {
        levelUpAnnouncedRef.current = true;
        praiseKey = 'molodecteppotrislova';
      }
      const praiseDur = ACTION_DURATIONS_MS[praiseKey] ?? 800;

      // F2: похвала стартует ПОСЛЕ конца последнего слова (последнее слово
      // играет mp3 до 1.2 с), а не через фиксированные 600 мс.
      const lastWord = sentence.words[sentence.words.length - 1];
      const winDelay = Math.max(
        WIN_DELAY_FLOOR_MS,
        (WORD_DURATIONS_MS[lastWord.text.toLowerCase()] ?? 700) + 100,
      );
      schedule(() => {
        Speech.stop();
        stopActionSound();
        void playActionSound(praiseKey).then((played) => {
          if (!played) reportMissingVoice('action', praiseKey);
        });
      }, winDelay);

      // Предложение целиком — записью из sentences/ (одной фразой, не склейка):
      // конец похвалы + 350 мс «вдоха», чтобы не слипалось с последним слогом.
      schedule(() => {
        Speech.stop();
        stopActionSound();
        stopWordSound();
        stopSentenceSound();
        void playSentenceSound(sentenceIdRef.current).then((played) => {
          if (!played) reportMissingVoice('sentence', sentenceIdRef.current);
        });
      }, winDelay + praiseDur + 350);

      // Страховка: «залип» в празднике — через 30 с тихо идём дальше
      schedule(() => dealSentence(pickNext(sentenceIdRef.current)), NEXT_FALLBACK_MS);

      // Награды асинхронные: сбой AsyncStorage не должен уронить экран —
      // ошибка уходит в reportError, раунд продолжается без звёзд.
      (async () => {
        try {
          const total = await addStars((isGolden ? 2 : 1) + bonusStars);
          setStars(total);
          const next = await incrementBestScore('buildSentences', 1);
          setTotalSolved(next);
        } catch (e) {
          reportError({
            message: e instanceof Error ? e.message : String(e),
            severity: 'error',
            context: { context: 'build-sentence:placeWord' },
          });
        }
      })();
    },
    [
      currentIsGolden,
      dealSentence,
      flashOpacity,
      launchStarFlight,
      pickNext,
      reduceMotion,
      schedule,
      sentence,
      setRoundSync,
      totalSlots,
    ],
  );

  /** Коммит слова в слот после приземления (или сразу, если полёт не нужен) */
  const commitPlacement = useCallback(
    (w: ShuffledWord, slotIndex: number) => {
      flyingRef.current = false;
      setFlying(null);
      placeWord(w, slotIndex);
    },
    [placeWord],
  );

  /** Полёт слова от кнопки к слоту; без измерений/reduceMotion — кладём сразу */
  const startFlight = useCallback(
    (w: ShuffledWord, slotIndex: number) => {
      if (flyingRef.current) return;
      const btn = buttonRefs.current[w.id];
      const slot = slotRefs.current[slotIndex];
      if (!btn || !slot || reduceMotion) {
        commitPlacement(w, slotIndex);
        return;
      }
      flyingRef.current = true;
      setFlying({ id: w.id, text: w.text, color: wordColor(w) });
      playSfx('whoosh'); // короткий «свист» полёта (три варианта, без вибрации)
      // Страховка: если measureInWindow не вызовется, flyingRef «залипнет» и тапы
      // заблокируются — добиваем placement принудительно
      schedule(() => {
        if (flyingRef.current) commitPlacement(w, slotIndex);
      }, FLIGHT_MS + 500);

      const flightSentence = sentenceIdRef.current;
      btn.measureInWindow((bx, by, bw, bh) => {
        slot.measureInWindow((sx, sy, sw, sh) => {
          // Предложение сменилось, пока шли измерения — полёт отменяется
          if (sentenceIdRef.current !== flightSentence) {
            flyingRef.current = false;
            setFlying(null);
            return;
          }
          // Полёт уже добит страховкой (или отменён раздачей) — не ставим слово дважды
          if (!flyingRef.current) return;
          if (bw <= 0 && bh <= 0) {
            commitPlacement(w, slotIndex);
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
          schedule(() => commitPlacement(w, slotIndex), FLIGHT_MS + 20);
        });
      });
    },
    [commitPlacement, reduceMotion, schedule, flyX, flyY, flyScale, flyOpacity],
  );

  const handleWordTap = useCallback(
    (tapped: ShuffledWord) => {
      if (celebratingRef.current || flyingRef.current) return;

      const state = roundRef.current;
      const live = state.shuffled.find((x) => x.id === tapped.id);
      if (!live || live.used) return;
      const empty = state.placed.findIndex((p) => p === null);
      if (empty === -1) return;

      if (live.originalIndex === empty) {
        resetIdleTimer();
        startFlight(live, empty);
        return;
      }

      // Промах: мягкая реакция без словесного «Не так» — только звук и тряска
      const misses = wrongStreakRef.current + 1;
      resetIdleTimer();

      if (misses >= AUTO_PLACE_AFTER) {
        // Не наказываем — ставим правильное слово сами той же анимацией
        const correct = state.shuffled.find((x) => !x.used && x.originalIndex === empty);
        if (correct) startFlight(correct, empty);
        return;
      }

      wrongStreakRef.current = misses;
      hadErrorRef.current = true;
      playSfx('wrong');
      setWrong((prev) => ({ id: tapped.id, token: prev.token + 1 }));

      if (misses >= HINT_AFTER) {
        // Грусть держится до верного слова (placeWord сбрасывает) или до новой
        // раздачи — 800 мс ребёнок не успевал считать (P2-1 аудита 2026-11-03)
        setMascotSad(true);
        triggerHint();
      }
    },
    [startFlight, triggerHint, resetIdleTimer],
  );

  /** Long press на слове — произнести слово ещё раз записью
   *  (медленных версий нет — см. отчёт 2026-11-05; без TTS) */
  const handleWordLongPress = useCallback(
    (tapped: ShuffledWord) => {
      if (celebratingRef.current || flyingRef.current) return;
      const live = roundRef.current.shuffled.find((x) => x.id === tapped.id);
      if (!live || live.used) return;
      playSfx('click'); // щелчок + вибрация Light уже внутри playSfx
      Speech.stop();
      stopWordSound();
      void playWordSound(live.sound).then((played) => {
        if (!played) reportMissingVoice('word', live.sound);
      });
      resetIdleTimer();
    },
    [resetIdleTimer],
  );

  /** Тап по заполненному слоту — вернуть слово в ряд; по пустому — озвучить номер */
  const handleSlotPress = useCallback(
    (slotIndex: number) => {
      if (celebratingRef.current) return;
      const placedWord = roundRef.current.placed[slotIndex];
      resetIdleTimer();
      if (!placedWord) {
        // Ребёнок не читает: номер слота ничего ему не говорит — озвучиваем
        // назначение (4-сложных предложений нет → ровно три записи,
        // «четвёртое» из прежних ordinals убрано как недостижимое)
        const key =
          slotIndex === 0
            ? 'zdesbudetpervoeslovo'
            : slotIndex === 1
              ? 'zdesbudetvtoroeslovo'
              : 'zdesbudettretieslovo';
        Speech.stop();
        stopActionSound();
        void playActionSound(key).then((played) => {
          if (!played) reportMissingVoice('action', key);
        });
        return;
      }
      playSfx('click');
      setHintWordId(null);
      setRoundSync({
        placed: roundRef.current.placed.map((x, i) => (i === slotIndex ? null : x)),
        shuffled: roundRef.current.shuffled.map((x) =>
          x.id === placedWord.id ? { ...x, used: false } : x,
        ),
      });
    },
    [setRoundSync, resetIdleTimer],
  );

  /** «Другое предложение» — во время празднования заблокировано */
  const handleSkip = useCallback(() => {
    if (celebratingRef.current) return;
    playSfx('click');
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    stopSyllableSound();
    stopSentenceSound();
    dealSentence(pickNext(sentenceIdRef.current));
  }, [dealSentence, pickNext]);

  /** Тап по карточке — услышать предложение ещё раз (запись из sentences/) */
  const handleCardPress = useCallback(() => {
    if (celebratingRef.current) return;
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopSentenceSound();
    void playSentenceSound(sentence.id).then((played) => {
      if (!played) reportMissingVoice('sentence', sentence.id);
    });
    resetIdleTimer();
  }, [sentence, resetIdleTimer]);

  /** Кнопка 💡: озвучить нужное слово + тройной пульс его слота.
   *  Медленных записей нет (см. отчёт 2026-11-05) — обычный темп вместо TTS rate 0.6 */
  const handleHintButton = useCallback(() => {
    if (celebratingRef.current || flyingRef.current) return;
    const state = roundRef.current;
    const empty = state.placed.findIndex((p) => p === null);
    if (empty === -1) return;
    const correct = state.shuffled.find((x) => !x.used && x.originalIndex === empty);
    if (!correct) return;
    Speech.stop();
    stopWordSound();
    void playWordSound(correct.sound).then((played) => {
      if (!played) reportMissingVoice('word', correct.sound);
    });
    setHintWordId(correct.id);
    setSlotPulseToken((t) => t + 1);
    // Вибрация отдаётся только здесь: playSfx рядом нет, двойного «гула» не будет
    Haptics.selectionAsync().catch(() => {});
    resetIdleTimer();
  }, [resetIdleTimer]);

  /** Кнопка «Далее ➡» — раздать следующее предложение (доступна только на празднике) */
  const handleNext = useCallback(() => {
    playSfx('click');
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    stopSyllableSound();
    stopSentenceSound();
    dealSentence(pickNext(sentenceIdRef.current));
  }, [dealSentence, pickNext]);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const bannerHeight = r.isWeb ? 56 : 0;
  const hintBtnSize = 44;

  const availW = r.width - paddingH * 2;
  const slotMargin = 5;
  const maxSlots = Math.max(totalSlots, 2);
  const slotW = Math.max(
    72,
    Math.min(Math.floor((availW - slotMargin * 2 * maxSlots) / maxSlots), 200),
  );
  const slotH = Math.max(56, Math.floor(Math.min(r.height * 0.18, 110)));
  const slotRadius = r.isSmall ? SIZES.radiusSm : SIZES.radiusMd;

  // Самое длинное слово диктует шрифт в ряду: иначе «МАЛЬЧИК» не влезает в слот
  const longestWord = Math.max(...sentence.words.map((w) => w.text.length), 4);
  const widthFont = (boxW: number, padH: number) =>
    Math.floor((boxW - padH) * 0.88 / (longestWord * 0.62));
  const slotFont = Math.max(14, Math.min(Math.floor(slotH * 0.48), widthFont(slotW, SIZES.paddingSm * 2)));

  const buttonH = Math.max(56, Math.floor(Math.min(r.height * 0.18, 100)));
  const buttonPadH = r.s(20);
  const buttonFont = Math.max(
    14,
    Math.min(Math.floor(buttonH * 0.42), widthFont(slotW, buttonPadH * 2 + 4)),
  );

  const emojiSize = r.s(r.isSmall ? 52 : r.isTablet ? 96 : 72);
  const cardFont = r.s(r.isSmall ? 15 : r.isTablet ? 24 : 20);
  const chipMinW = r.s(r.isSmall ? 52 : 68);
  const chipValueSize = r.isSmall ? 16 : 18;
  const skipSize = r.isSmall ? 48 : 52;
  const mascotSize = r.s(r.isSmall ? 40 : 56);
  const mascotBottom = (r.isSmall ? 16 : 24) + buttonH + bannerHeight;
  const sideBtnMinWidth = r.s(r.isTablet || r.isWeb ? 150 : 112);
  const sideBtnMinHeight = Math.max(44, r.s(r.isTablet ? 52 : 48));
  const sideBtnFont = r.s(r.isSmall ? 17 : r.isTablet ? 20 : 16);

  // Маскот: happy → sad → thinking → hint → idle
  const mascotPose: MascotPose = celebrating
    ? 'happy'
    : mascotSad
      ? 'sad'
      : mascotThinking
        ? 'thinking'
        : hintWordId !== null
          ? 'hint'
          : 'idle';

  // Золотое предложение — то же значение из state, что и в placeWord:
  // формула по sessionSolved на празднике 5-го давала false и прятала обводку/🏆
  const isGolden = currentIsGolden;
  // Обводка следующего слота — цветом нужного слова
  const nextCorrect =
    nextEmpty === -1 ? null : round.shuffled.find((s) => !s.used && s.originalIndex === nextEmpty) ?? null;
  const nextCorrectColor = nextCorrect ? wordColor(nextCorrect) : null;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад · счётчики · подсказка · другое · музыка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <View style={styles.chipsRow}>
            <ScoreChip
              emoji="✅"
              value={sessionSolved}
              minWidth={chipMinW}
              valueSize={chipValueSize}
              label="Собрано предложений за игру"
            />
            {/* Прогресс до 3-словных: «0/5» на старте не показываем (не демотивирует) —
                бейдж появляется после первой победы. Когда уровень уже 3 (solvedRef
                достиг LEVEL_UP_WINS, в т.ч. со стартовым рекордом) — скрыт навсегда. */}
            {sessionSolved > 0 && sessionSolved < LEVEL_UP_WINS && solvedRef.current < LEVEL_UP_WINS && (
              <Text
                style={[styles.levelUpBadge, { fontSize: r.s(r.isSmall ? 11 : 13) }]}
                allowFontScaling={false}
              >
                {`${sessionSolved % LEVEL_UP_WINS}/${LEVEL_UP_WINS}`}
              </Text>
            )}
            <ScoreChip
              emoji="🏅"
              value={totalSolved}
              minWidth={chipMinW}
              valueSize={chipValueSize}
              label="Всего собрано предложений"
            />
            <ScoreChip
              emoji="⭐"
              value={stars}
              minWidth={chipMinW}
              valueSize={chipValueSize}
              label="Звёзды"
              innerRef={(el) => {
                starChipRef.current = el;
              }}
            />
          </View>

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={[
                styles.roundButton,
                { width: hintBtnSize, height: hintBtnSize, marginRight: 6 },
              ]}
              onPress={handleHintButton}
              accessibilityRole="button"
              accessibilityLabel="Подсказка"
              accessibilityHint="Услышать нужное слово"
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 18 : 22) }}>💡</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roundButton, { width: skipSize, height: skipSize }]}
              onPress={handleSkip}
              accessibilityRole="button"
              accessibilityLabel="Другое предложение"
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 20 : 24) }}>🔄</Text>
            </TouchableOpacity>
          </View>

          <MusicButton />
        </View>

        <Text
          style={[styles.caption, { fontSize: r.s(r.isSmall ? 11 : 13) }]}
          numberOfLines={1}
        >
          Собери предложение: тапай слова по порядку
        </Text>

        {/* Карточка: слева, кнопка «Далее ➡» справа; на узком экране — ниже */}
        <View style={styles.cardArea}>
          <View
            style={[
              styles.winRow,
              { maxWidth: r.contentMaxWidth, paddingHorizontal: r.s(12) },
              canFitSide ? { gap: r.s(10) } : [styles.winRowStacked, { gap: r.s(8) }],
            ]}
          >
            <View style={styles.winCardColumn}>
              <SentenceCard
                sentence={sentence}
                runKey={dealToken}
                emojiSize={emojiSize}
                font={cardFont}
                celebrating={celebrating}
                golden={isGolden}
                reduceMotion={reduceMotion}
                onPress={handleCardPress}
                innerRef={(el) => {
                  cardRef.current = el;
                }}
              />
              {goldenBadge && (
                <View pointerEvents="none" style={styles.goldBadgeRow}>
                  <Reanimated.View style={[styles.goldBadge, goldStyle]}>
                    <Text style={styles.goldBadgeText}>🏆 +2 ⭐</Text>
                  </Reanimated.View>
                </View>
              )}
            </View>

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
                <TouchableOpacity
                  style={[
                    styles.sideButton,
                    { minHeight: sideBtnMinHeight, paddingHorizontal: r.s(14) },
                  ]}
                  onPress={handleNext}
                  accessibilityRole="button"
                  accessibilityLabel="Следующее предложение"
                >
                  <Text style={[styles.sideButtonText, { fontSize: sideBtnFont }]}>Далее ➡</Text>
                </TouchableOpacity>
              </Reanimated.View>
            )}
          </View>
        </View>

        {/* Слоты и слова — только в игре: на победе карточка показывает фразу */}
        {!celebrating && (
          <>
            <View style={[styles.slotsRow, { marginBottom: r.s(10), minHeight: slotH }]}>
              {round.placed.map((p, i) => (
                <SentenceSlot
                  key={`slot-${i}`}
                  index={i}
                  word={p}
                  isNext={i === nextEmpty}
                  celebrating={celebrating}
                  width={slotW}
                  height={slotH}
                  radius={slotRadius}
                  margin={slotMargin}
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

            <View style={[styles.wordsRow, { paddingBottom: r.s(16), minHeight: buttonH + r.s(10) }]}>
              {round.shuffled.map((w, i) => (
                <SentenceWordButton
                  key={w.id}
                  word={w}
                  color={wordColor(w)}
                  index={i}
                  height={buttonH}
                  radius={slotRadius}
                  margin={slotMargin}
                  font={buttonFont}
                  paddingH={buttonPadH}
                  wrong={wrong}
                  hintId={hintWordId}
                  celebrating={celebrating}
                  dimmed={flying?.id === w.id}
                  reduceMotion={reduceMotion}
                  onPress={() => handleWordTap(w)}
                  onLongPress={() => handleWordLongPress(w)}
                  buttonRef={(el) => {
                    buttonRefs.current[w.id] = el;
                  }}
                />
              ))}
            </View>
          </>
        )}

        {/* Зелёная вспышка при победе — под маскотом и конфетти */}
        <Reanimated.View pointerEvents="none" style={[styles.winFlash, flashStyle]} />

        {/* «Летящее» слово — поверх всего, приземляется в слот */}
        {flying && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.flyBadge, flyStyle, { backgroundColor: flying.color }]}
          >
            <Text style={styles.flyText} numberOfLines={1}>
              {flying.text}
            </Text>
          </Reanimated.View>
        )}

        {/* Звезда летит от карточки к счётчику ⭐ — картинка вместо эмодзи
            (праздничный элемент, pickPrimary: стабильно один вариант) */}
        {starFlying && (
          <Reanimated.View pointerEvents="none" style={[styles.flyStar, starStyle]}>
            <Image
              source={pickPrimary(WEATHER_ICONS.star)}
              style={{ width: 24, height: 24 }}
              contentFit="contain"
              // Полёт ведёт opacity — fade картинки дал бы мерцание
              transition={0}
            />
          </Reanimated.View>
        )}

        {/* Бейдж серии 🔥 — рядом со счётчиком ⭐ */}
        {comboBadge && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.comboBadge,
              comboStyle,
              { right: paddingH + hintBtnSize + skipSize + 12, top: topBarH + 6 },
            ]}
          >
            <Text style={styles.comboBadgeText}>{comboBadge.text}</Text>
            <Text style={styles.comboBadgeArrow}>⬇</Text>
          </Reanimated.View>
        )}

        {/* Котёнок-маскот: радуется победе, подсказывает при затруднении */}
        <View pointerEvents="none" style={{ position: 'absolute', left: r.s(8), bottom: mascotBottom }}>
          <Mascot pose={mascotPose} size={mascotSize} reduceMotion={reduceMotion} />
        </View>

        {/* Баннер Яндекс-рекламы — только на вебе */}
        {r.isWeb && <AdBanner height={bannerHeight} />}

        {/* Конфетти при победе (общий компонент из study) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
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
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
    marginHorizontal: 2,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  chipEmoji: { fontSize: 14 },
  chipValue: {
    fontWeight: 'bold',
    fontSize: 16,
    color: APP_THEME.textPrimary,
  },
  // «N/5» у чипа ✅ — подпись, не чип: шапка и так плотная. Без анимации (reduceMotion не нужен)
  levelUpBadge: {
    marginLeft: 4,
    color: APP_THEME.textSecondary,
  },
  roundButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    marginLeft: 4,
    ...SIZES.shadowMd,
  },
  caption: {
    textAlign: 'center',
    color: APP_THEME.textSecondary,
    paddingHorizontal: 12,
    marginTop: 2,
  },

  cardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
  winButtonsRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Главная кнопка «Далее ➡» — зелёная, как в «Собери слово» / «Мозаике»
  sideButton: {
    minHeight: 44,
    paddingVertical: 8,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.accentGreen,
    borderWidth: 2,
    borderColor: APP_THEME.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  sideButtonText: {
    fontWeight: 'bold',
    // Тёмный текст на accentGreen: 6.28:1 (белый давал 2.01:1)
    color: APP_THEME.textDark,
  },

  card: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowMd,
  },
  cardGolden: {
    borderColor: APP_THEME.goldBright,
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 10, color: APP_THEME.shadowGoldColor }],
  },
  goldTrophy: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  goldBorderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 3,
  },
  goldBadgeRow: {
    position: 'absolute',
    top: -30,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  goldBadge: {
    backgroundColor: APP_THEME.goldBright,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 12,
    paddingVertical: 5,
    boxShadow: [{ offsetX: 0, offsetY: 3, blurRadius: 8, color: APP_THEME.shadowGoldColor }],
  },
  goldBadgeText: {
    fontWeight: 'bold',
    fontSize: 14,
    color: APP_THEME.textDark,
  },

  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slot: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
  },
  slotEmpty: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderColor: APP_THEME.borderWarm,
    borderStyle: 'dashed',
  },
  slotFilled: {
    borderStyle: 'solid',
    ...SIZES.shadowMd,
  },
  slotText: {
    fontWeight: 'bold',
    // Пастельная подложка LETTER_COLORS → тёмный текст (textOnAccent 3.9–9.5:1)
    color: APP_THEME.textOnAccent,
    textAlign: 'center',
  },
  slotUndo: {
    position: 'absolute',
    right: 3,
    top: 2,
  },
  slotNumber: {
    position: 'absolute',
    top: 3,
    left: 6,
    fontWeight: 'bold',
    fontSize: 12,
    color: APP_THEME.slotNumberText,
  },
  slotDot: {
    fontSize: 18,
    color: APP_THEME.borderWarm,
  },
  slotFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.flashWhite,
  },

  wordsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  wordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
    ...SIZES.shadowMd,
  },
  wordButtonHint: {
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
  },
  wordButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
    textAlign: 'center',
  },
  wordUsedCheck: {
    position: 'absolute',
    right: 2,
    top: 0,
  },

  winFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.winFlash,
  },
  flyBadge: {
    width: FLY_W,
    height: FLY_H,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowLg,
  },
  flyText: {
    fontWeight: 'bold',
    fontSize: 20,
    color: APP_THEME.textOnAccent,
  },
  flyStar: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comboBadge: {
    position: 'absolute',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  comboBadgeText: {
    fontWeight: 'bold',
    fontSize: 13,
    color: APP_THEME.accentRed,
  },
  comboBadgeArrow: {
    fontSize: 9,
    color: APP_THEME.textMuted,
  },
});
