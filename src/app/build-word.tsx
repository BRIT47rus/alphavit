import { Speech } from '../utils/speech';
import { hasUserGesture } from '../utils/firstGesture';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import AdBanner from '../components/AdBanner';
import Confetti from '../components/study/Confetti';
import Mascot, { type MascotPose } from '../components/Mascot';
import AnimatedWord from '../components/study/AnimatedWord';
import CelebrateIcon from '../components/CelebrateIcon';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { playSfx, refreshSoundSettings, playActionSound, stopActionSound, playSyllableSound, stopSyllableSound, playWordSound, stopWordSound, playVerseSound, stopVerseSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME } from '../utils/theme';
import { WEATHER_ICONS } from '../utils/weatherIcons';
import { pickPrimary } from '../utils/pickVariant';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { LETTER_COLORS, hexToRgba } from '../utils/studyColors';
import { playVoiceSequence } from '../utils/voiceSequence';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { SYLLABLE_DURATIONS_MS } from '../utils/syllableAudio';

import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Pressable, PanResponder } from 'react-native';
// expo-image: летящая звезда — картинка без мерцания при полёте
import { Image } from 'expo-image';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  cancelAnimation,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';
import {
  addStars,
  getStars,
  getBestScores,
  incrementBestScore,
  getSettings,
  getCachedSettings,
} from '../utils/storage';
import { BUILD_WORDS, indicesForSyllableCounts, type BuildWord } from '../data/buildWords';

// ─── Тайминги победной реплики ─────────────────────────────
// «Молодец! Ты собрал слово!» → слоги по очереди → СЛОВО ЦЕЛИКОМ.
// АВТО-ПЕРЕХОДА больше нет: стих («🎵 Стих») можно дослушать без спешки.
// Дальше ведёт зелёная кнопка «Далее ➡» либо 30-секундная страховка (1.1).
//
// Паузы победной цепочки считаются из ДЛИТЕЛЬНОСТЕЙ записей (ffprobe-карты
// ACTION/SYLLABLE_DURATIONS_MS), а не из фиксированных констант: прежние
// 600/1700/650/550 мс давали наложения — «Молодец!» играет 2250 мс и слоги
// по SYL_SPEECH_DELAY=1700 начинались до его конца, слог «руш» (1200 мс)
// перехлёстывал шаг SYL_STEP=650, «Молодец!» запускался по 600 мс раньше
// конца длинного слога («руш» 1200, «жи́к»/«боч»/«буз» 1000–1050).
// Задержка после похвалы и между слогами — 200 мс, перед словом — 100 мс.
const PRAISE_GAP_MS = 200; // после похвалы перед первым слогом цепочки
const SYL_GAP_MS = 200; // между слогами победной цепочки
const WIN_DELAY_FLOOR_MS = 300; // нижняя граница «последний слог договорён»
const NEXT_WORD_FALLBACK_MS = 30000; // страховка: ребёнок «залип» в празднике — тихий переход

/** Длительность записи фразы-действия (мс); нет ключа — оценка 800 мс. */
const actionDur = (k: string) => ACTION_DURATIONS_MS[k] ?? 800;

/** Длительность записи слога (мс); нет ключа — оценка 700 мс (та же конвенция в zaitsev-cubes). */
const sylDur = (s: string) => SYLLABLE_DURATIONS_MS[s.toLowerCase()] ?? 700;

const HINT_AFTER = 2; // ошибок подряд → пульс правильного слога
const AUTO_PLACE_AFTER = 4; // ошибок подряд → ставим правильный слог сами
const IDLE_HINT_MS = 8000; // бездействие → авто-подсказка
const FLIGHT_MS = 420; // полёт слога от кнопки к слоту
const FLY_BADGE_W = 60; // размер «летящего» бейджа
const FLY_BADGE_H = 44;

/** Цвет слога (и его будущего слота) — палитра букв из study, по первой букве звука */
function syllableColor(sound: string): string {
  return LETTER_COLORS[sound[0]?.toUpperCase() ?? ''] ?? APP_THEME.accentBlue;
}

type ShuffledSyllable = {
  id: number;
  text: string;
  sound: string;
  originalIndex: number;
  used: boolean;
};

/** Состояние раунда одним объектом — placed и shuffled всегда согласованы */
type RoundState = {
  shuffled: ShuffledSyllable[];
  placed: (ShuffledSyllable | null)[];
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let nextId = 1;

type TouchableOpacityRef = React.ComponentRef<typeof TouchableOpacity>;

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

// ─── Слот для слога ────────────────────────────────────────
type WordSlotProps = {
  index: number;
  syllable: ShuffledSyllable | null;
  isNext: boolean;
  celebrating: boolean;
  width: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  /** Токен кнопки 💡 — инкремент запускает тройной пульс следующего слота */
  pulseToken: number;
  /** Цвет обводки «следующего» слота = цвет правильного слога (2.7); null → accentBlue */
  correctColor: string | null;
  reduceMotion: boolean;
  onPress: () => void;
  /** Для measureInWindow — цель полёта слога */
  slotRef: (el: TouchableOpacityRef | null) => void;
};

function WordSlot({
  index,
  syllable,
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
}: WordSlotProps) {
  // Заполнение: entrance scale 0.6 → 1 (fill 0 → 1); в победном пульсе fill уходит выше 1
  const fill = useSharedValue(1);
  const flash = useSharedValue(0);
  // Пульс «следующего» слота — подсказка «сюда кладём» (не пульсирует, когда слово собрано)
  const pulse = useSharedValue(1);
  const prevIdRef = useRef<number | null>(syllable ? syllable.id : null);

  // Слог встал: пружинка + вспышка
  useEffect(() => {
    const id = syllable ? syllable.id : null;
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
  }, [syllable, fill, flash, reduceMotion]);

  // Пульс следующего пустого слота — только пока есть куда класть
  useEffect(() => {
    if (!isNext || celebrating || syllable || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 650, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [isNext, celebrating, syllable, reduceMotion, pulse]);

  // Победный «хоровод» заполненных слотов
  useEffect(() => {
    if (!celebrating || !syllable) return;
    if (reduceMotion) {
      fill.value = 1;
      return;
    }
    fill.value = withSequence(
      withTiming(1.18, { duration: 260 }),
      withTiming(1, { duration: 260 }),
      withDelay(140, withTiming(1.18, { duration: 260 })),
      withTiming(1, { duration: 260 }),
    );
  }, [celebrating, syllable, reduceMotion, fill]);

  // 💡 Подсказка: тройной пульс следующего слота (по токену)
  useEffect(() => {
    if (!pulseToken || !isNext || syllable || reduceMotion) return;
    fill.value = withSequence(
      withTiming(1.18, { duration: 220 }),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.18, { duration: 220 })),
      withTiming(1, { duration: 220 }),
      withDelay(100, withTiming(1.18, { duration: 220 })),
      withTiming(1, { duration: 220 }),
    );
    // Намеренно только pulseToken: реагируем на каждый инкремент кнопки 💡
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseToken]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.6 + 0.4 * fill.value }, { scale: pulse.value }],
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
          syllable
            ? `Слот ${index + 1}, слог ${syllable.text}. Нажми, чтобы вернуть`
            : `Слот ${index + 1}, пустой`
        }
        style={[
          styles.slot,
          {
            minWidth: width,
            height,
            borderRadius: radius,
            marginHorizontal: margin,
            backgroundColor: syllable ? syllableColor(syllable.sound) : APP_THEME.surfaceMuted,
          },
          syllable
            ? styles.slotFilled
            : [
                styles.slotEmpty,
                // Обводка следующего слота — цветом правильного слога (2.7)
                isNext && !celebrating && { borderColor: correctColor ?? APP_THEME.accentBlue },
              ],
        ]}
      >
        {syllable ? (
          <>
            <Text style={[styles.slotText, { fontSize: font }]}>{syllable.text}</Text>
            {!celebrating && <Text style={[styles.slotUndo, { fontSize: Math.max(12, font * 0.4) }]}>↩️</Text>}
          </>
        ) : (
          <View style={styles.slotInner}>
            <Text style={styles.slotNumber}>{index + 1}</Text>
            <Text style={styles.slotDot}>•</Text>
          </View>
        )}
        {syllable && !reduceMotion && (
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.slotFlash,
              { borderRadius: radius },
              flashStyle,
            ]}
          />
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

// ─── Кнопка слога ──────────────────────────────────────────
type SyllableButtonProps = {
  syl: ShuffledSyllable;
  color: string;
  index: number;
  height: number;
  radius: number;
  margin: number;
  font: number;
  wrong: { id: number; token: number };
  hintId: number | null;
  celebrating: boolean;
  /** Слог летит в слот — кнопка приглушена и заблокирована */
  dimmed: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
  /** Для measureInWindow — стартовая точка полёта слога */
  buttonRef: (el: View | null) => void;
};

function SyllableButton({
  syl,
  color,
  index,
  height,
  radius,
  margin,
  font,
  wrong,
  hintId,
  celebrating,
  dimmed,
  reduceMotion,
  onPress,
  onLongPress,
  buttonRef,
}: SyllableButtonProps) {
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const press = useSharedValue(1);
  const used = useSharedValue(syl.used ? 1 : 0);
  const shake = useSharedValue(0);
  const hintPulse = useSharedValue(1);
  // Long press (медленное произношение) — отменяет обычный тап
  const longPressedRef = useRef(false);

  // Каскадное появление при новой раздаче (key = syl.id → remount)
  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withDelay(index * 70, withSpring(1, { damping: 10, stiffness: 180 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  // «Использованная» кнопка плавно тает (остаётся призраком, чтобы ряд не прыгал)
  useEffect(() => {
    used.value = withTiming(syl.used ? 1 : 0, { duration: syl.used ? 260 : 120 });
  }, [syl.used, used]);

  // Тряска при промахе (по токену — повторные промахи по той же кнопке тоже трясутся)
  useEffect(() => {
    if (wrong.token === 0 || wrong.id !== syl.id || reduceMotion) return;
    shake.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-5, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  }, [wrong, syl.id, reduceMotion, shake]);

  // Подсказка: пульс правильной кнопки, пока её не поставили
  const isHint = hintId === syl.id && !syl.used;
  useEffect(() => {
    if (!isHint || reduceMotion) {
      cancelAnimation(hintPulse);
      hintPulse.value = 1;
      return;
    }
    hintPulse.value = withRepeat(
      withSequence(withTiming(1.1, { duration: 340 }), withTiming(1, { duration: 340 })),
      -1,
      false,
    );
    return () => cancelAnimation(hintPulse);
  }, [isHint, reduceMotion, hintPulse]);

  const animStyle = useAnimatedStyle(() => ({
    // Использованный слог остаётся на месте (без уменьшения) — «призрак» с галочкой ✅
    opacity: enter.value * (dimmed ? 0.3 : 1),
    transform: [
      { scale: enter.value * press.value * hintPulse.value },
      { translateX: shake.value },
    ],
  }));
  // Текст «тает», но не исчезает полностью: 1 → 0.35
  const textFadeStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.65 * used.value }));

  return (
    <Reanimated.View style={animStyle}>
      <Pressable
        ref={buttonRef}
        disabled={syl.used || celebrating || dimmed}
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
          press.value = withTiming(0.92, { duration: 70 });
        }}
        onPressOut={() => {
          press.value = withSpring(1, { damping: 8, stiffness: 160 });
        }}
        accessibilityRole="button"
        accessibilityLabel={`Слог ${syl.text}`}
        style={[
          styles.syllableButton,
          {
            height,
            marginHorizontal: margin,
            // Кнопка по содержимому: «МА» уже, чем «МАШ» (крупнее — 1.5)
            minWidth: 72,
            paddingHorizontal: 22,
            borderRadius: radius,
            // Использованная — бледная подложка (2.1), текст гасится анимацией
            backgroundColor: syl.used ? hexToRgba(color, 0.35) : color,
          },
          isHint && styles.syllableHint,
        ]}
      >
        <Reanimated.Text style={[styles.syllableText, { fontSize: font }, textFadeStyle]}>
          {syl.text}
        </Reanimated.Text>
        {/* Галочка у использованного слога — яркая, ребёнку понятно «уже взяли» (2.1) */}
        {syl.used && <Text style={styles.syllableUsedCheck}>✅</Text>}
      </Pressable>
    </Reanimated.View>
  );
}

// ─── Карточка с эмодзи (тап — услышать слово ещё раз) ─────
type WordCardProps = {
  word: BuildWord;
  runKey: number;
  emojiSize: number;
  font: number;
  celebrating: boolean;
  /** Каждое 5-е слово — золотое (обводка + свечение) */
  golden: boolean;
  /** Во сколько раз растёт эмодзи на победе (2.3; на маленьких экранах меньше) */
  winEmojiScale: number;
  reduceMotion: boolean;
  onPress: () => void;
  /** Для measureInWindow — стартовая точка полёта звезды */
  innerRef?: (el: TouchableOpacityRef | null) => void;
};

function WordCard({ word, runKey, emojiSize, font, celebrating, golden, winEmojiScale, reduceMotion, onPress, innerRef }: WordCardProps) {
  const r = useResponsive();
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const pulse = useSharedValue(1);
  // Эмодзи на победе плавно растёт (2.3)
  const emojiScale = useSharedValue(1);
  // Золотая рамка «дышит» ещё ДО победы (2.4)
  const goldPulse = useSharedValue(0);

  // Пружинное появление при смене слова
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
      withTiming(1.18, { duration: 300 }),
      withTiming(1, { duration: 300 }),
      withTiming(1.18, { duration: 300 }),
      withTiming(1, { duration: 300 }),
    );
  }, [celebrating, reduceMotion, pulse]);

  // Эмодзи: 1 → winEmojiScale на победе; reduceMotion — сразу статично 1.15 (2.3)
  useEffect(() => {
    if (!celebrating) {
      emojiScale.value = withTiming(1, { duration: 180 });
      return;
    }
    if (reduceMotion) {
      emojiScale.value = 1.15;
      return;
    }
    emojiScale.value = withSpring(winEmojiScale, { damping: 8, stiffness: 140 });
  }, [celebrating, reduceMotion, winEmojiScale, emojiScale]);

  // Золотое слово: рамка пульсирует ДО победы (2.4); reduceMotion — статичная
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
  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emojiScale.value }],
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
        accessibilityLabel={`Слово ${word.text}. Нажми, чтобы услышать ещё раз`}
        style={[styles.wordCard, golden && styles.wordCardGolden]}
      >
        {/* Точка роста — низ эмодзи: на победе он тянется вверх, не заезжая на слово */}
        <Reanimated.View style={[emojiStyle, styles.emojiScaleAnchor]}>
          <Text style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.15 }}>{word.emoji}</Text>
        </Reanimated.View>
        {celebrating && (
          <AnimatedWord
            text={word.text}
            runKey={runKey}
            fontSize={font}
            reduceMotion={reduceMotion}
          />
        )}
        {/* Золотой бейдж — картинка медали вместо эмодзи (часть G); виден
            ЗАРАНЕЕ — ребёнок понимает, что слово особенное (2.4) */}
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
        {/* Пульс золотой рамки — поверх статичной золотой обводки */}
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

// ─── Чип счётчика «эмодзи + число» ─────────────────────────
type ScoreChipProps = {
  emoji: string;
  value: number;
  minWidth: number;
  valueSize: number;
  label: string;
  /** Для measureInWindow — цель полёта звезды (нужен только у чипа ⭐) */
  innerRef?: (el: View | null) => void;
};

function ScoreChip({ emoji, value, minWidth, valueSize, label, innerRef }: ScoreChipProps) {
  return (
    <View
      ref={innerRef}
      style={[styles.chip, { minWidth }]}
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{value}</Text>
    </View>
  );
}

// ─── Экран ─────────────────────────────────────────────────
export default function BuildWordScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // «Сложность слов» (родзона): из какого пула раздавать слова. Кэш настроек
  // греется на старте (`loadSoundSettings` → `getSettings`), поэтому первое слово
  // выбирается уже из разрешённого пула — слово не подменяется в первом кадре.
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
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalBuilt, setTotalBuilt] = useState(0);
  /** Слог в полёте — кнопка приглушена, слот ждёт приземления */
  const [flying, setFlying] = useState<{ id: number; text: string; color: string } | null>(null);
  const [slotPulseToken, setSlotPulseToken] = useState(0);
  /** Праздник: звезда летит к счётчику ⭐, бейджи золота и серии */
  const [starFlying, setStarFlying] = useState(false);
  const [goldenBadge, setGoldenBadge] = useState(false);
  const [comboBadge, setComboBadge] = useState<{ text: string } | null>(null);
  /** Маскот: кратко грустит после 2 ошибок подряд / задумывается при простое (2.6) */
  const [mascotSad, setMascotSad] = useState(false);
  const [mascotThinking, setMascotThinking] = useState(false);

  // Синхронное зеркало раунда: обработчики тапов читают его, а не стейт из замыкания —
  // быстрый второй тап никогда не видит устаревший placed/shuffled
  const roundRef = useRef<RoundState>(round);

  const setRoundSync = useCallback((next: RoundState) => {
    roundRef.current = next;
    setRound(next);
  }, []);

  const word = BUILD_WORDS[wordIndex];
  const totalSlots = word.syllables.length;
  const nextEmpty = round.placed.findIndex((p) => p === null);

  const wordIndexRef = useRef(wordIndex);
  const celebratingRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const queueRef = useRef<number[]>([]);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** Победная речь («Молодец!» → слоги → слово) — отменяется отдельно от прочих таймеров */
  const victorySpeechTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** Задание раунда («Собери слово X») — handle playVoiceSequence, отменяется при раздаче/уходе */
  const taskVoiceRef = useRef<ReturnType<typeof playVoiceSequence> | null>(null);
  const flyingRef = useRef(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Страховка «залип в празднике» — отдельно, чтобы её мог снять тап «🎵 Стих» (3) */
  const nextWordFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Единственный таймер «маскот грустит» — иначе новый промах гасит грусть прошлым таймером (10) */
  const mascotSadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonRefs = useRef<Record<number, View | null>>({});
  const slotRefs = useRef<Record<number, TouchableOpacityRef | null>>({});
  const comboRef = useRef(0); // серия слов подряд без единой ошибки
  const hadErrorRef = useRef(false); // в текущем слове была ошибка (для сброса серии)
  const cardRef = useRef<TouchableOpacityRef | null>(null); // эмодзи-карточка (старт звезды)
  const starChipRef = useRef<View | null>(null); // чип ⭐ (цель звезды)

  // Полёт слога: позиция через transform (правило проекта — не left/top)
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

  // Праздник: вспышка экрана и полёт звезды к счётчику ⭐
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

  // Появление блока кнопок победы: справа (выезд по X), на узком экране — снизу (по Y).
  // Breakpoint: с 360 px карточка + колонка кнопок влезают в строку (iPhone SE 320 — нет).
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

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  const clearScheduled = useCallback(() => {
    pendingTimeoutsRef.current.forEach(clearTimeout);
    pendingTimeoutsRef.current = [];
    // Победная речь — подмножество pending; чистим и её список, чтобы id не копились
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

  /** Сообщить об отсутствующей mp3 (без TTS-подмены — решение владельца; врёт при выключенной озвучке). */
  const reportMissingVoice = useCallback(
    (kind: 'letter' | 'word' | 'syllable' | 'action' | 'verse', key: string) => {
      if (__DEV__) console.warn(`[build-word] нет mp3: ${kind}/${key}`);
    },
    [],
  );

  /**
   * Задание раунда: «Собери слово!» + слово — обе записи mp3, без TTS.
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

  /** Следующее слово — случайное, без повтора текущего и трёх предыдущих (1.4) */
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

  /** Таймер бездействия: 8 секунд без тапов — авто-подсказка */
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

  /** Звезда ⭐ летит от эмодзи-карточки к счётчику звёзд (400 мс, transform) */
  const launchStarFlight = useCallback(() => {
    if (reduceMotion) return;
    const card = cardRef.current;
    const chip = starChipRef.current;
    if (!card || !chip) return;
    const flightWord = wordIndexRef.current;
    card.measureInWindow((bx, by, bw, bh) => {
      chip.measureInWindow((cx, cy, cw, ch) => {
        if (wordIndexRef.current !== flightWord) return;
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

  /** Раздать новое слово: гасим голос, отменяет все таймеры (в т.ч. хвост победной реплики) и сбрасывает раунд */
  const dealWord = useCallback(
    (index: number) => {
      // Голос гасим ДО чистки таймеров: победная речь mp3 (похвала 2250 мс,
      // слоги, слово) живёт дольше своих setTimeout — clearScheduled снимает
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
      setHintSyllableId(null);
      // Сброс трясочного стейта — на новом слове не должно остаться «залипшей» тряски
      setWrong({ id: 0, token: 0 });
      // Полёт и таймер бездействия не переживают раздачу
      flyingRef.current = false;
      setFlying(null);
      setStarFlying(false);
      setGoldenBadge(false);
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
      getStars().then(setStars);
      getBestScores().then((b) => setTotalBuilt(b.buildWords ?? 0));

      // «Сложность слов» из родзоны. Читаем на фокусе: вернулись из родзоны —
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
        // Текущее слово вне нового фильтра — сразу раздать подходящее
        if (!nextPool.includes(wordIndexRef.current)) {
          dealWord(pickNextWord(wordIndexRef.current));
        }
      });

      // Если ушли с экрана посреди празднования — при возврате раздать слово заново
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
        flyingRef.current = false;
        setFlying(null);
        Speech.stop();
        stopActionSound();
        stopSyllableSound();
        stopWordSound();
        stopVerseSound();
      };
    }, [dealWord, pickNextWord, clearScheduled, resetIdleTimer]),
  );

  // Озвучка задания в начале раунда: «Собери слово МАШИНА» — записями mp3
  // (actions/soberislovo + bukvi/words/<слово>), без TTS (A2)
  useEffect(() => {
    schedule(() => {
      // prefetch-монтирование (web, догрев из меню) — старт молча; настоящий
      // вход монтирует экран заново, сообщение звучит как раньше.
      if (!hasUserGesture()) return;
      speakRoundTask();
    }, 300);
  }, [wordIndex, schedule, speakRoundTask]);

  // Подсказка «Слушай слово…» — появляется заново с каждым словом и через 5 сек тает (5.1)
  const [hintGone, setHintGone] = useState(false);
  const hintOpacity = useSharedValue(1);
  const hintStyle = useAnimatedStyle(() => ({ opacity: hintOpacity.value }));
  useEffect(() => {
    setHintGone(false);
    hintOpacity.value = 1;
    if (reduceMotion) {
      // без анимации: просто исчезает через 5 сек
      schedule(() => {
        hintOpacity.value = 0;
        setHintGone(true);
      }, 5000);
      return;
    }
    schedule(() => {
      hintOpacity.value = withTiming(0, { duration: 400 });
    }, 5000);
    schedule(() => setHintGone(true), 5500);
  }, [wordIndex, schedule, reduceMotion, hintOpacity]);

  /** Поставить слог в слот (общее для верного тапа и авто-подсказки) */
  const placeSyllable = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      wrongStreakRef.current = 0;
      setHintSyllableId(null);
      playSfx('correct');
      Speech.stop();
      // Слог файлом из slogi/ (одинарная гласная — из bukvi/). Хвост прошлого
      // слога гасим явным стопом: каналы независимы, доигравший mp3 звучал бы
      // поверх нового слога (C3). TTS-подмены нет — только DEV-репорт (A).
      stopSyllableSound();
      void playSyllableSound(syl.sound).then((played) => {
        if (!played) reportMissingVoice('syllable', syl.sound);
      });
      setRoundSync({
        placed: roundRef.current.placed.map((p, i) => (i === slotIndex ? { ...syl, used: true } : p)),
        shuffled: roundRef.current.shuffled.map((x) => (x.id === syl.id ? { ...x, used: true } : x)),
      });
      if (slotIndex === totalSlots - 1) {
        // Победа — празднуем сразу здесь, а не в useEffect по форме placed
        celebratingRef.current = true;
        setCelebrating(true);

        playSfx('win');
        setConfettiTrigger((c) => c + 1);

        // Зелёная вспышка экрана (reduceMotion — без вспышек)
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
        schedule(() => setComboBadge(null), 1500);

        // Каждое 5-е слово — золотое: +2 ⭐ и бейдж «🏆 +2 ⭐»
        const isGolden = (wordIndexRef.current + 1) % 5 === 0;
        setGoldenBadge(isGolden);
        if (isGolden) {
          // Золотое слово — свой перезвон поверх win (600 мс позже, чтобы
          // не сливаться с фанфарой; файл появился 2026-10-30).
          schedule(() => playSfx('bonus'), 600);
        }

        // Звезда летит от карточки к счётчику ⭐
        launchStarFlight();

        // Победная цепочка (B2) — тайминги из длительностей записей, а не из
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

        // Похвала → 200 мс → слог1 → 200 мс → слог2 → … → 100 мс → слово целиком.
        // Перед каждым шагом глушим его канал, чтобы хвост предыдущей записи
        // не наложился (B2).
        let t = winDelay + actionDur('molodectusobralslovo') + PRAISE_GAP_MS;
        word.syllables.forEach((s) => {
          const at = t;
          scheduleVictorySpeech(() => {
            Speech.stop();
            stopSyllableSound();
            void playSyllableSound(s.sound).then((played) => {
              if (!played) reportMissingVoice('syllable', s.sound);
            });
          }, at);
          t += sylDur(s.sound) + SYL_GAP_MS;
        });
        scheduleVictorySpeech(() => {
          Speech.stop();
          stopWordSound();
          void playWordSound(word.text.toLowerCase()).then((played) => {
            if (!played) reportMissingVoice('word', word.text.toLowerCase());
          });
        }, t + 100);

        // Страховка (1.1): если ребёнок «залип» в празднике — через 30 с тихо идём дальше.
        // Отдельный таймер (а не общий schedule): тап «🎵 Стих» снимает его — ребёнок активен,
        // и стих не должен обрываться переходом к новому слову (3).
        if (nextWordFallbackRef.current) clearTimeout(nextWordFallbackRef.current);
        nextWordFallbackRef.current = schedule(() => {
          nextWordFallbackRef.current = null;
          dealWord(pickNextWord(wordIndexRef.current));
        }, NEXT_WORD_FALLBACK_MS);

        (async () => {
          const total = await addStars((isGolden ? 2 : 1) + bonusStars);
          setStars(total);
          const next = await incrementBestScore('buildWords', 1);
          setTotalBuilt(next);
          setSessionCount((s) => s + 1);
        })();
      }
    },
    [dealWord, pickNextWord, schedule, scheduleVictorySpeech, totalSlots, word, setRoundSync, reduceMotion, flashOpacity, launchStarFlight, reportMissingVoice],
  );

  /** Коммит слога в слот после приземления (или сразу, если полёт не нужен) */
  const commitPlacement = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      flyingRef.current = false;
      setFlying(null);
      placeSyllable(syl, slotIndex);
    },
    [placeSyllable],
  );

  /** Полёт слога от кнопки к слоту; без измерений/reduceMotion — кладём сразу */
  const startFlight = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      if (flyingRef.current) return;
      const btn = buttonRefs.current[syl.id];
      const slot = slotRefs.current[slotIndex];
      if (!btn || !slot || reduceMotion) {
        commitPlacement(syl, slotIndex);
        return;
      }
      flyingRef.current = true;
      setFlying({ id: syl.id, text: syl.text, color: syllableColor(syl.sound) });
      playSfx('whoosh'); // короткий «свист» полёта (три варианта, без вибрации)
      // Страховка (1.6): если measureInWindow не вызовется (размонтирование, веб-глюк),
      // flyingRef «залипнет» и все тапы заблокируются — добиваем placement принудительно
      schedule(() => {
        if (flyingRef.current) commitPlacement(syl, slotIndex);
      }, FLIGHT_MS + 500);
      const flightWord = wordIndexRef.current; // защита от раздачи слова посреди полёта
      btn.measureInWindow((bx, by, bw, bh) => {
        slot.measureInWindow((sx, sy, sw, sh) => {
          // Слово сменилось, пока шли измерения — полёт отменяется
          if (wordIndexRef.current !== flightWord) {
            flyingRef.current = false;
            setFlying(null);
            return;
          }
          // Полёт уже добит страховкой (или отменён раздачей) — не ставим слог второй раз
          if (!flyingRef.current) return;
          if (bw <= 0 && bh <= 0) {
            commitPlacement(syl, slotIndex);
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
          // Приземление — через общий планировщик (чистится при уходе/раздаче)
          schedule(() => commitPlacement(syl, slotIndex), FLIGHT_MS + 20);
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
        // Не наказываем — ставим правильный слог сами с той же анимацией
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

  /** Long press на слоге — повтор слога записью (обычный темп; медленных записей нет, не выдумываем — A5) */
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

  /** Тап по заполненному слоту — вернуть слог в ряд (undo); по пустому — озвучить номер слота */
  const handleSlotPress = useCallback(
    (slotIndex: number) => {
      if (celebratingRef.current) return;
      const p = roundRef.current.placed[slotIndex];
      resetIdleTimer();
      if (!p) {
        // Пустой слот: только озвучка, ничего не заполняет.
        // Записей с номерами слотов нет — тишина + DEV-репорт (A6), не выдумываем.
        Speech.stop();
        reportMissingVoice('action', `slot${slotIndex + 1}`);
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

  /** «Другое слово» — во время празднования заблокирована (переход идёт сам, по таймеру реплики) */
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

  /** Тап по картинке — услышать слово ещё раз (mp3 из bukvi/words/, A3) */
  const handleWordPress = useCallback(() => {
    if (celebratingRef.current) return;
    Speech.stop();
    void playWordSound(word.text).then((played) => {
      if (!played) reportMissingVoice('word', word.text);
    });
    resetIdleTimer();
  }, [word, resetIdleTimer, reportMissingVoice]);

  /** Кнопка 💡: озвучить нужный слог записью (обычный темп; медленной записи нет)
   *  + тройной пульс его слота — визуальная подсказка остаётся главной (A4) */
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

  /** Кнопка «🎵 Стих» — прочитать стих про собранное слово */
  const handleVersePress = useCallback(() => {
    if (!word.verse) return;
    // Мгновенная отдача на тап: пока TTS «просыпается», ребёнок слышит клик (9)
    playSfx('click');
    // Победная речь ещё в очереди — снимаем её, иначе «Молодец!»/слоги оборвут стих (2)
    cancelVictorySpeech();
    // Пульс «заметьте кнопку» больше не нужен — стих уже играет (6)
    cancelAnimation(versePulse);
    versePulse.value = 1;
    // Ребёнок активен — 30-секундная страховка «залип» больше не нужна (3)
    if (nextWordFallbackRef.current) {
      clearTimeout(nextWordFallbackRef.current);
      nextWordFallbackRef.current = null;
    }
    Speech.stop();
    // Стих записью из styhi_words/ (карта VERSE_AUDIO, verseAudio.ts —
    // набор 2026-11-03, все 89 слов). Хвосты других голосов гасим
    // («стих — один голосовой поток»), poemu stop перед mp3 обязателен.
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

  /** Кнопка «Далее ➡» — забрать звёзды-таймеры и раздать следующее слово (доступна только на празднике) */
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

  // Свайп влево по области карточки — следующее слово (порог 60px, угол < 30°)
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
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 26 : 32);

  const emojiSize = r.s(r.isSmall ? 72 : r.isTablet ? 150 : 110);
  const cardFont = r.s(r.isSmall ? 18 : 26);

  const availW = r.width - paddingH * 2;
  const maxSlots = Math.max(totalSlots, 3);
  // Ширина слота: минимум 56 (детская тап-зона), потолок 120 (1.5); зазор = margin × 2 на слот
  const slotMargin = 5;
  const slotW = Math.max(56, Math.min(Math.floor((availW - slotMargin * 2 * maxSlots) / maxSlots), 120));
  // Защита от переполнения: если ряд не влезает — зазор между слотами 3px, ширину слота не трогаем
  const rowOverflow = slotW * maxSlots + slotMargin * 2 * maxSlots > availW;
  const slotGap = rowOverflow ? 3 : slotMargin;
  const slotH = Math.max(60, Math.floor(Math.min(r.height * 0.24, 130)));
  const slotFont = Math.floor(slotH * 0.52);

  const buttonH = Math.max(56, Math.floor(Math.min(r.height * 0.22, 120)));
  const buttonFont = Math.floor(buttonH * 0.52);
  const slotRadius = r.isSmall ? SIZES.radiusSm : SIZES.radiusLg;
  const buttonRadius = slotRadius;

  const chipMinW = r.s(r.isSmall ? 52 : 68);
  // Значения счётчиков крупные: 18 (обычный), 16 (small) — не мельче
  const chipValueSize = r.isSmall ? 16 : 18;
  const skipSize = r.isSmall ? 48 : 52;

  const hintTextSize = r.s(r.isSmall ? 12 : 14);
  const mascotSize = r.s(r.isSmall ? 40 : 56);
  const bannerHeight = r.isWeb ? 56 : 0;
  const hintBtnSize = 44; // кнопка 💡 по ТЗ — 44px

  // Кнопки победы справа от карточки: на планшете/вебе — крупнее (3.5)
  const sideBtnMinWidth = r.s(r.isTablet || r.isWeb ? 150 : 112);
  const sideBtnMinHeight = Math.max(44, r.s(r.isTablet ? 52 : 48)); // тап-зона не меньше 44
  const sideBtnFont = r.s(r.isSmall ? 17 : r.isTablet ? 20 : 16);
  const sideBtnPadH = r.s(14);
  // Маскот живёт ВЫШЕ ряда кнопок слогов (не перекрывает их даже на маленьких экранах)
  const mascotBottom = (r.isSmall ? 16 : 24) + buttonH + bannerHeight;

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
  // Каждое 5-е слово — золотое (+2 ⭐ и бейдж)
  const isGolden = (wordIndex + 1) % 5 === 0;
  // Обводка следующего слота — цветом правильного слога (2.7)
  const nextCorrect = nextEmpty === -1 ? null : round.shuffled.find((s) => !s.used && s.originalIndex === nextEmpty) ?? null;
  const nextCorrectColor = nextCorrect ? syllableColor(nextCorrect.sound) : null;
  // Эмодзи на победе: на маленьких экранах рост умереннее, чтобы не переполнить высоту (2.3)
  const winEmojiScale = r.isSmall ? 1.3 : 1.5;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад · счётчики · другое слово */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <View style={styles.chipsRow}>
            <ScoreChip
              emoji="✅"
              value={sessionCount}
              minWidth={chipMinW}
              valueSize={chipValueSize}
              label="Собрано слов за игру"
            />
            <ScoreChip
              emoji="🏅"
              value={totalBuilt}
              minWidth={chipMinW}
              valueSize={chipValueSize}
              label="Всего собрано слов"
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
                styles.skipButton,
                { width: hintBtnSize, height: hintBtnSize, borderRadius: SIZES.radiusRound, marginRight: 6 },
              ]}
              onPress={handleHintButton}
              accessibilityRole="button"
              accessibilityLabel="Подсказка"
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 18 : 22) }}>💡</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.skipButton, { width: skipSize, height: skipSize, borderRadius: SIZES.radiusRound }]}
              onPress={handleSkip}
              accessibilityRole="button"
              accessibilityLabel="Другое слово"
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 20 : 24) }}>🔄</Text>
            </TouchableOpacity>
          </View>

          <MusicButton />
        </View>

        {/* Подсказка (для родителей — дети не читают, задание озвучено); через 5 сек тает; скрыта на празднике */}
        {!hintGone && !celebrating && (
          <Reanimated.View style={hintStyle} pointerEvents="none">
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
              Слушай слово и тапай слоги по порядку
            </Text>
          </Reanimated.View>
        )}

        {/* Эмодзи-карточка: тап — услышать слово ещё раз; свайп влево — другое слово */}
        <View style={styles.emojiArea} {...swipeResponder.panHandlers}>
          {/* Победа: карточка слева, кнопки справа колонкой.
              Узкий экран (< 360) — кнопки под карточкой в одну строку (canFitSide) */}
          <View
            style={[
              styles.winRow,
              { maxWidth: r.contentMaxWidth, paddingHorizontal: r.s(12) },
              canFitSide ? { gap: r.s(10) } : [styles.winRowStacked, { gap: r.s(8) }],
            ]}
          >
            <View style={styles.winCardColumn}>
              <WordCard
                word={word}
                runKey={wordIndex}
                emojiSize={emojiSize}
                font={cardFont}
                celebrating={celebrating}
                golden={isGolden}
                winEmojiScale={winEmojiScale}
                reduceMotion={reduceMotion}
                onPress={handleWordPress}
                innerRef={(el) => {
                  cardRef.current = el;
                }}
              />
              {/* Бейдж «золотого» слова — над карточкой (движется вместе с ней) */}
              {goldenBadge && (
                <View pointerEvents="none" style={styles.goldBadgeRow}>
                  <Reanimated.View style={[styles.goldBadge, goldStyle]}>
                    <Text style={styles.goldBadgeText}>🏆 +2 ⭐</Text>
                  </Reanimated.View>
                </View>
              )}
            </View>

            {/* «🎵 Стих» сверху, «Далее ➡» снизу (в узком варианте — в ряд) — только на празднике */}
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
                    <TouchableOpacity
                      style={[
                        styles.sideButton,
                        { minHeight: sideBtnMinHeight, paddingHorizontal: sideBtnPadH },
                      ]}
                      onPress={handleVersePress}
                      accessibilityRole="button"
                      accessibilityLabel="Послушать стих про слово"
                    >
                      <Text style={[styles.sideButtonText, { fontSize: sideBtnFont }]}>🎵 Стих</Text>
                    </TouchableOpacity>
                  </Reanimated.View>
                )}
                <TouchableOpacity
                  style={[
                    styles.sideButton,
                    styles.sideButtonPrimary,
                    { minHeight: sideBtnMinHeight, paddingHorizontal: sideBtnPadH },
                  ]}
                  onPress={handleNextWord}
                  accessibilityRole="button"
                  accessibilityLabel="Следующее слово"
                >
                  <Text
                    style={[
                      styles.sideButtonText,
                      styles.sideButtonPrimaryText,
                      { fontSize: sideBtnFont },
                    ]}
                  >
                    Далее ➡
                  </Text>
                </TouchableOpacity>
              </Reanimated.View>
            )}
          </View>
        </View>

        {/* Слоты и лоток слогов — только в игре: на победе карточка уже показывает
            собранное слово, а пустой лоток (все слоги использованы) вместе со слотами
            съедал ~160 px высоты. Замер в веб-сборке 568×320: в emojiArea оставалось
            51 px против карточки 172 px — она наезжала на шапку и повисала над лотком */}
        {!celebrating && (
          <>
            <View style={[styles.slotsRow, { marginBottom: r.s(10), minHeight: slotH }]}>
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

            {/* Доступные слоги */}
            <View
              style={[
                styles.syllablesRow,
                {
                  paddingBottom: r.s(16),
                  minHeight: buttonH + r.s(10),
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
                  font={buttonFont}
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

        {/* Зелёная вспышка при победе — под маскотом и конфетти */}
        <Reanimated.View pointerEvents="none" style={[styles.winFlash, flashStyle]} />

        {/* «Летящий» слог — поверх всего, приземляется в слот (этап 3) */}
        {flying && (
          <Reanimated.View
            pointerEvents="none"
            style={[styles.flyBadge, flyStyle, { backgroundColor: flying.color }]}
          >
            <Text style={styles.flyText}>{flying.text}</Text>
          </Reanimated.View>
        )}

        {/* Звезда летит от карточки к счётчику ⭐ — картинка вместо эмодзи
            (праздничный элемент, pickPrimary: стабильно один вариант) */}
        {starFlying && (
          <Reanimated.View pointerEvents="none" style={[styles.flyStar, starStyle]}>
            <Image
              source={pickPrimary(WEATHER_ICONS.star)}
              style={{ width: 30, height: 30 }}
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
            {/* Маленькая стрелка вниз — визуальная связь с чипом ⭐ (2.5) */}
            <Text style={styles.comboBadgeArrow}>⬇</Text>
          </Reanimated.View>
        )}

        {/* Котёнок-маскот: радуется победе, подсказывает при затруднении */}
        <View pointerEvents="none" style={{ position: 'absolute', left: r.s(8), bottom: mascotBottom }}>
          <Mascot pose={mascotPose} size={mascotSize} reduceMotion={reduceMotion} />
        </View>

        {/* Баннер Яндекс-рекламы — только на вебе (как в других играх) */}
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

  skipButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    marginLeft: 4,
    ...SIZES.shadowMd,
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
  // Победа: карточка + кнопки. В сторону (row) по умолчанию, на узком экране — column.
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
  // Вторичная кнопка («🎵 Стих») — светлая с золотой обводкой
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
  // Главная кнопка («Далее ➡») — зелёная, как «Далее» в «Мозаике»
  sideButtonPrimary: {
    backgroundColor: APP_THEME.accentGreen,
    borderColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  sideButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  sideButtonPrimaryText: {
    // Тёмный текст на accentGreen: 6.28:1 (белый давал 2.01:1 — ниже AA)
    color: APP_THEME.textDark,
  },
  wordCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowMd,
  },
  wordCardGolden: {
    borderColor: APP_THEME.goldBright,
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 10, color: APP_THEME.shadowGoldColor }],
  },
  // Точка роста эмодзи — низ: раздувается вверх (2.3)
  emojiScaleAnchor: {
    transformOrigin: 'center bottom',
  },
  // Бейдж-слот золотого слова: картинка медали (CelebrateIcon, часть G)
  goldTrophy: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  // Пульсирующая золотая обводка поверх статичной (2.4)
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
    top: -30, // над карточкой: бейдж привязан к карточке, а не к области экрана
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
    // Белый на золоте — 1.63:1; тёмный — 7.75:1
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
  },
  slotEmpty: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    borderStyle: 'dashed',
  },
  slotFilled: {
    ...SIZES.shadowMd,
  },
  slotText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  slotInner: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotNumber: {
    position: 'absolute',
    top: 4,
    left: 6,
    fontSize: 14,
    fontWeight: '600',
    color: APP_THEME.slotNumberText,
  },
  slotDot: {
    color: APP_THEME.borderWarm,
  },
  slotUndo: {
    position: 'absolute',
    top: 2,
    right: 4,
    opacity: 0.7,
  },
  slotFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.flashWhite,
  },

  syllablesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  syllableButton: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    ...SIZES.shadowMd,
  },
  syllableHint: {
    borderColor: APP_THEME.accentGold,
  },
  syllableText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  syllableUsedCheck: {
    position: 'absolute',
    top: 2,
    right: 4,
    fontSize: 12,
  },
  flyBadge: {
    width: FLY_BADGE_W,
    height: FLY_BADGE_H,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  flyText: {
    fontWeight: 'bold',
    fontSize: 20,
    color: APP_THEME.surface,
  },
  winFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.winFlash,
  },
  flyStar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 32,
    height: 32,
  },
  comboBadge: {
    position: 'absolute',
    alignItems: 'center',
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
    // Белый на оранжевом — 1.94:1; тёмный — 6.5:1
    color: APP_THEME.textDark,
  },
  comboBadgeArrow: {
    position: 'absolute',
    bottom: -14,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: 'bold',
    color: APP_THEME.accentOrange,
  },
});
