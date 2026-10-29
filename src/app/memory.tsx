import { Speech } from '../utils/speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import Confetti from '../components/study/Confetti';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings, playLetterSound, stopLetterSound, stopWordSound, playActionSound, stopActionSound } from '../utils/sounds';
import { addStars, getBestScores, getStars, updateBestScore } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';

import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';

// ─── Режимы игры: эмодзи ↔ буквы ─────────────────────────
type GameMode = 'emoji' | 'letter';

// Ключ AsyncStorage для сохранения выбранного режима (задача 1)
const MODE_KEY = '@alphabet_memory_mode';

// Элемент пула: эмодзи со словом и слогами — или просто буква
type PoolEntry = {
  value: string; // что нарисовано на карточке (эмодзи или буква)
  word?: string; // слово целиком (режим эмодзи — для баннера)
  syllables?: string[]; // слоги слова (режим эмодзи — для баннера)
};

// ─── Пулы значений (задача 2: разнообразие) ──────────────
// Каждый эмодзи знает своё слово и слоги — баннер со слогами
// теперь работает для ЛЮБОЙ выпавшей пары, а не для шести старых.
const EMOJI_POOL: PoolEntry[] = [
  // Животные
  { value: '🐱', word: 'КОТ', syllables: ['КОТ'] },
  { value: '🐶', word: 'ПЁС', syllables: ['ПЁС'] },
  { value: '🐭', word: 'МЫШКА', syllables: ['МЫШ', 'КА'] },
  { value: '🐰', word: 'ЗАЯЦ', syllables: ['ЗА', 'ЯЦ'] },
  { value: '🐻', word: 'МИШКА', syllables: ['МИШ', 'КА'] },
  { value: '🐼', word: 'ПАНДА', syllables: ['ПАН', 'ДА'] },
  { value: '🦊', word: 'ЛИСА', syllables: ['ЛИ', 'СА'] },
  { value: '🐯', word: 'ТИГР', syllables: ['ТИГР'] },
  { value: '🦁', word: 'ЛЕВ', syllables: ['ЛЕВ'] },
  { value: '🐸', word: 'ЖАБА', syllables: ['ЖА', 'БА'] },
  { value: '🐷', word: 'СВИНКА', syllables: ['СВИН', 'КА'] },
  { value: '🐮', word: 'КОРОВА', syllables: ['КО', 'РО', 'ВА'] },
  { value: '🐵', word: 'МАРТЫШКА', syllables: ['МАР', 'ТЫШ', 'КА'] },
  { value: '🐔', word: 'КУРИЦА', syllables: ['КУ', 'РИ', 'ЦА'] },
  { value: '🦉', word: 'СОВА', syllables: ['СО', 'ВА'] },
  { value: '🐧', word: 'ПИНГВИН', syllables: ['ПИН', 'ГВИН'] },
  { value: '🐟', word: 'РЫБА', syllables: ['РЫ', 'БА'] },
  { value: '🐢', word: 'ЧЕРЕПАХА', syllables: ['ЧЕ', 'РЕ', 'ПА', 'ХА'] },
  { value: '🦋', word: 'БАБОЧКА', syllables: ['БА', 'БОЧ', 'КА'] },
  { value: '🐘', word: 'СЛОН', syllables: ['СЛОН'] },
  // Фрукты
  { value: '🍉', word: 'АРБУЗ', syllables: ['АР', 'БУЗ'] },
  { value: '🍌', word: 'БАНАН', syllables: ['БА', 'НАН'] },
  { value: '🍎', word: 'ЯБЛОКО', syllables: ['ЯБ', 'ЛО', 'КО'] },
  { value: '🍇', word: 'ВИНОГРАД', syllables: ['ВИ', 'НО', 'ГРАД'] },
  { value: '🍓', word: 'КЛУБНИКА', syllables: ['КЛУБ', 'НИ', 'КА'] },
  { value: '🍊', word: 'АПЕЛЬСИН', syllables: ['А', 'ПЕЛЬ', 'СИН'] },
  { value: '🍋', word: 'ЛИМОН', syllables: ['ЛИ', 'МОН'] },
  { value: '🍒', word: 'ВИШНЯ', syllables: ['ВИШ', 'НЯ'] },
  { value: '🍑', word: 'ПЕРСИК', syllables: ['ПЕР', 'СИК'] },
  { value: '🥝', word: 'КИВИ', syllables: ['КИ', 'ВИ'] },
  // Природа
  { value: '🌙', word: 'ЛУНА', syllables: ['ЛУ', 'НА'] },
  { value: '☀️', word: 'СОЛНЦЕ', syllables: ['СОЛН', 'ЦЕ'] },
  { value: '🌲', word: 'ЁЛКА', syllables: ['ЁЛ', 'КА'] },
  { value: '🌺', word: 'ЦВЕТОК', syllables: ['ЦВЕ', 'ТОК'] },
  { value: '🌷', word: 'ТЮЛЬПАН', syllables: ['ТЮЛЬ', 'ПАН'] },
  { value: '🍄', word: 'ГРИБ', syllables: ['ГРИБ'] },
  { value: '🌈', word: 'РАДУГА', syllables: ['РА', 'ДУ', 'ГА'] },
  { value: '⭐', word: 'ЗВЕЗДА', syllables: ['ЗВЕЗ', 'ДА'] },
  { value: '☁️', word: 'ОБЛАКО', syllables: ['ОБ', 'ЛА', 'КО'] },
  // Транспорт
  { value: '🚗', word: 'МАШИНА', syllables: ['МА', 'ШИ', 'НА'] },
  { value: '🚌', word: 'АВТОБУС', syllables: ['АВ', 'ТО', 'БУС'] },
  { value: '🚕', word: 'ТАКСИ', syllables: ['ТАК', 'СИ'] },
  { value: '✈️', word: 'САМОЛЁТ', syllables: ['СА', 'МО', 'ЛЁТ'] },
  { value: '🚀', word: 'РАКЕТА', syllables: ['РА', 'КЕ', 'ТА'] },
  { value: '🚂', word: 'ПАРАВОЗ', syllables: ['ПА', 'РА', 'ВОЗ'] },
  { value: '⛵', word: 'ПАРУСНИК', syllables: ['ПА', 'РУС', 'НИК'] },
  { value: '🚁', word: 'ВЕРТОЛЁТ', syllables: ['ВЕР', 'ТО', 'ЛЁТ'] },
  { value: '🏍️', word: 'МОТОЦИКЛ', syllables: ['МО', 'ТО', 'ЦИКЛ'] },
];

// Режим букв — только кириллица (требование задачи 1)
const LETTER_POOL: PoolEntry[] = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('').map((l) => ({
  value: l,
}));

// Сколько уникальных пар в раунде (сетка 4×3 = 12 карточек, по 2 каждой)
const UNIQUE_PAIRS = 6;

// Палитра цветов пар в режиме эмодзи — только токены темы
// (правило дизайн-системы: никаких hex в экранах)
const PAIR_PALETTE = [
  APP_THEME.accentRed,
  APP_THEME.accentGold,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentCyan,
];

// Цвет пары: буквы — из LETTER_COLORS, эмодзи — из палитры по номеру пары
function pairColor(mode: GameMode, item: PoolEntry, pairId: number): string {
  if (mode === 'letter') return LETTER_COLORS[item.value] ?? APP_THEME.accentYellow;
  return PAIR_PALETTE[pairId % PAIR_PALETTE.length];
}

type Card = {
  id: number;
  pairId: number; // индекс пары в раунде (0..5)
  kind: GameMode; // режим карточки — выбирает стиль текста на лице
  value: string; // эмодзи или буква
  color: string; // цвет открытой карточки (токен из APP_THEME)
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Случайно выбрать N уникальных элементов пула (задача 2)
function pickRandomSet<T>(pool: T[], count: number): T[] {
  return shuffle(pool).slice(0, count);
}

// Собрать колоду раунда: 6 случайных значений из пула, каждое дважды,
// перемешать. Возвращает и карточки, и выбранный набор (для панелей/баннера).
function createDeck(mode: GameMode): { deck: Card[]; roundSet: PoolEntry[] } {
  const pool = mode === 'emoji' ? EMOJI_POOL : LETTER_POOL;
  const roundSet = pickRandomSet(pool, UNIQUE_PAIRS);
  const doubled: PoolEntry[] = [...roundSet, ...roundSet];
  const deck: Card[] = shuffle(doubled).map((entry, idx) => {
    const pairId = roundSet.findIndex((e) => e.value === entry.value);
    return {
      id: idx + 1,
      pairId,
      kind: mode,
      value: entry.value,
      color: pairColor(mode, entry, pairId),
    };
  });
  return { deck, roundSet };
}

const COLS = 4;
const ROWS = 3;

// ─── Карточка ────────────────────────────────────────────
type CardViewProps = {
  card: Card;
  isFaceUp: boolean;
  isMatched: boolean;
  isWrong: boolean; // карточка из неверной пары — трясём перед закрытием
  reduceMotion: boolean; // системная настройка «Уменьшить движение»
  entryIndex: number; // позиция карточки — задержка каскадного появления
  roundId: number; // номер раунда — перезапуск каскада на каждой раздаче
  onPress: () => void;
  size: number;
  gap: number;
  emojiSize: number;
  questionSize: number;
  borderRadius: number;
};

function CardView({
  card,
  isFaceUp,
  isMatched,
  isWrong,
  reduceMotion,
  entryIndex,
  roundId,
  onPress,
  size,
  gap,
  emojiSize,
  questionSize,
  borderRadius,
}: CardViewProps) {
  const flipAnim = useRef(new Animated.Value(isFaceUp ? 1 : 0)).current;
  // Каскадное появление (задача 4.6): scale — пружинка, opacity — fade
  const appearScale = useRef(new Animated.Value(1)).current;
  const appearOpacity = useRef(new Animated.Value(1)).current;
  // Пульс совпадения и «поселение» пары (задача 4.4 / 5.10)
  const pulseAnim = useRef(new Animated.Value(1)).current;
  // Тряска при ошибке (задача 4.7)
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // 3D-переворот (rotateY + perspective) — при reduceMotion мгновенный
  useEffect(() => {
    Animated.timing(flipAnim, {
      toValue: isFaceUp ? 1 : 0,
      duration: reduceMotion ? 0 : 320,
      useNativeDriver: true,
    }).start();
  }, [isFaceUp, flipAnim, reduceMotion]);

  // Каскадное появление: каждая карточка с задержкой entryIndex * 45 мс
  useEffect(() => {
    if (reduceMotion) {
      appearScale.setValue(1);
      appearOpacity.setValue(1);
      return;
    }
    appearScale.setValue(0);
    appearOpacity.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.delay(entryIndex * 45),
        Animated.spring(appearScale, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(entryIndex * 45),
        Animated.timing(appearOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]),
    ]).start();
  }, [roundId, entryIndex, reduceMotion, appearScale, appearOpacity]);

  // Совпадение: пружинка 1 → 1.15 → 0.95 (успокоившаяся пара — 5.10)
  useEffect(() => {
    if (isMatched) {
      if (reduceMotion) {
        pulseAnim.setValue(0.95);
        return;
      }
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 140, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.95, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      // Сброс при новом раунде (карточки переиспользуются по id)
      pulseAnim.setValue(1);
    }
  }, [isMatched, reduceMotion, pulseAnim]);

  // Ошибка: тряска translateX ±5px перед закрытием
  useEffect(() => {
    if (!isWrong) return;
    if (reduceMotion) {
      shakeAnim.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -5, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 5, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -5, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  }, [isWrong, reduceMotion, shakeAnim]);

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={onPress}
      disabled={isFaceUp || isMatched}
      style={{ width: size, height: size, margin: gap / 2 }}
      accessibilityRole="button"
      accessibilityLabel={isFaceUp ? `Карточка ${card.value}` : 'Закрытая карточка'}
    >
      {/* Слой 1: каскадное появление */}
      <Animated.View
        style={{
          width: size,
          height: size,
          opacity: appearOpacity,
          transform: [{ scale: appearScale }],
        }}
      >
        {/* Слой 2: пульс совпадения + тряска ошибки */}
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ scale: pulseAnim }, { translateX: shakeAnim }],
          }}
        >
          <View style={{ width: size, height: size, position: 'relative' }}>
            {/* Рубашка — синяя с большим белым «?» (задача 5.1) */}
            <Animated.View
              style={[
                styles.cardFace,
                styles.cardBackFace,
                {
                  width: size,
                  height: size,
                  borderRadius,
                  transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
                },
              ]}
            >
              <Text style={[styles.cardQuestion, { fontSize: questionSize }]}>?</Text>
            </Animated.View>

            {/* Лицо — цвет пары (5.2); у совпавших — зелёная рамка и приглушение (5.10) */}
            <Animated.View
              style={[
                styles.cardFace,
                {
                  width: size,
                  height: size,
                  borderRadius,
                  backgroundColor: card.color,
                  borderWidth: isMatched ? 3 : 0,
                  borderColor: APP_THEME.accentGreen,
                  opacity: isMatched ? 0.85 : 1,
                  transform: [{ perspective: 1000 }, { rotateY: backRotate }],
                },
              ]}
            >
              {card.kind === 'letter' ? (
                <Text style={[styles.cardLetter, { fontSize: emojiSize }]}>{card.value}</Text>
              ) : (
                <Text style={[styles.cardEmoji, { fontSize: emojiSize }]}>{card.value}</Text>
              )}
            </Animated.View>
          </View>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
}

// ─── Основной экран ──────────────────────────────────────
export default function MemoryScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // Колода и набор пар текущего раунда (для панелей и баннера)
  const [board, setBoard] = useState(() => createDeck('emoji'));
  const deck = board.deck;
  const roundSet = board.roundSet;
  const [roundId, setRoundId] = useState(0); // номер раунда — триггер каскада
  const [mode, setMode] = useState<GameMode>('emoji');
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Set<number>>(new Set());
  const [wrongIds, setWrongIds] = useState<number[]>([]); // пара с ошибкой — тряска
  const [stars, setStars] = useState(0);
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState<number | null>(null);
  const [allDone, setAllDone] = useState(false);
  const [bannerItem, setBannerItem] = useState<PoolEntry | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [bonusToast, setBonusToast] = useState(0); // счётчик показа «+1 ⭐»

  const bannerOpacity = useRef(new Animated.Value(0)).current;
  const bannerScale = useRef(new Animated.Value(0.6)).current;
  // Пружинка победной модалки (задача 5.9)
  const winScale = useRef(new Animated.Value(0)).current;
  const winOpacity = useRef(new Animated.Value(0)).current;
  // Всплывающий «+1 ⭐» за серию (задача 3)
  const bonusOpacity = useRef(new Animated.Value(0)).current;
  const bonusRise = useRef(new Animated.Value(0)).current;

  const flippedRef = useRef<number[]>([]);
  flippedRef.current = flipped;
  const modeRef = useRef<GameMode>('emoji');
  modeRef.current = mode;
  const checkingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Счётчики для обработчиков — через ref, чтобы не ловить stale-замыкания
  const movesRef = useRef(0);
  const matchedCountRef = useRef(0);
  const streakRef = useRef(0); // серия верных пар подряд (для бонусных звёзд)

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 14 : 20); // строка-подсказка «Найди пары!» (5.6)

  const panelW = r.isSmall ? r.s(78) : r.isTablet ? r.s(150) : r.s(110);
  const colGap = r.s(8);

  const availW = r.width - panelW * 2 - paddingH * 2 - colGap * 2;
  const availH = r.height - topBarH - hintH - r.s(8);

  // Gap между карточками увеличен, чтобы сетка «дышала» (задача 5.5);
  // на маленьких телефонах — компактнее, чтобы карточки не съёжились
  const gap = r.isSmall ? 6 : 10;
  const cardByW = (availW - gap * (COLS - 1)) / COLS;
  const cardByH = (availH - gap * (ROWS - 1)) / ROWS;
  const cardSize = Math.max(40, Math.floor(Math.min(cardByW, cardByH)));

  const cardEmojiSize = Math.floor(cardSize * 0.6);
  const cardQuestionSize = Math.floor(cardSize * 0.5);
  // Мягкое «детское» скругление ~20% размера карточки (задача 5.3)
  const cardRadius = Math.round(cardSize * 0.2);

  const panelTitleSize = r.s(r.isSmall ? 9 : 12);

  const collectSize = r.isSmall ? (panelW - r.s(10)) / 2 : (panelW - r.s(14)) / 2;
  const collectEmojiSize = r.s(r.isSmall ? 14 : r.isTablet ? 32 : 24);
  const collectQuestionSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 16);

  const pairsCircleSize = r.s(r.isSmall ? 50 : r.isTablet ? 110 : 82);
  const pairsValueSize = r.s(r.isSmall ? 16 : r.isTablet ? 38 : 28);
  const pairsTotalSize = r.s(r.isSmall ? 8 : 11);
  const statH = r.s(r.isSmall ? 18 : r.isTablet ? 30 : 24);
  const statLabelSize = r.s(r.isSmall ? 8 : r.isTablet ? 12 : 10);
  // Счётчики крупнее: меньше текста, больше эмодзи и цифр (задача 5.7)
  const statValueSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 16);
  // Переключатель режима (задача 1) — по образцу match3
  const modeBtnH = r.s(r.isSmall ? 28 : r.isTablet ? 46 : 36);
  const modeIconSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 16);
  const modeLabelSize = r.s(r.isSmall ? 10 : r.isTablet ? 14 : 12);
  const restartIconSize = r.s(r.isSmall ? 14 : 20);
  const restartLabelSize = r.s(r.isSmall ? 8 : 11);
  const restartBtnH = r.s(r.isSmall ? 30 : r.isTablet ? 50 : 40);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const topTitleSize = r.s(r.isSmall ? 15 : 20);

  const bannerValueSize = r.s(r.isSmall ? 40 : r.isTablet ? 80 : 60);
  const bannerWordSize = r.s(r.isSmall ? 16 : r.isTablet ? 32 : 24);
  const bannerSyllSize = r.s(r.isSmall ? 20 : r.isTablet ? 38 : 28);
  const bannerPadding = r.s(r.isSmall ? 20 : r.isTablet ? 36 : 28);
  const bannerRadius = r.s(r.isSmall ? 18 : 24);
  const bannerMinW = r.s(r.isSmall ? 160 : r.isTablet ? 300 : 240);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      // Рекорд «Мемори» — минимум ходов (пишется в таблицу трофеев)
      getBestScores().then((best) => setBestMoves(best.memoryMoves ?? null));
      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
      };
    }, []),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  // Баннер при совпадении: эмодзи → слово → слоги (или просто буква).
  // По окончании речи баннер прячется и разблокирует поле.
  const showMatchBanner = useCallback(
    (item: PoolEntry, onComplete: () => void) => {
      setBannerItem(item);
      bannerOpacity.setValue(0);
      bannerScale.setValue(0.6);

      Animated.parallel([
        Animated.timing(bannerOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(bannerScale, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();

      let hideAt: number;
      if (item.syllables && item.syllables.length > 0) {
        // Эмодзи-режим: «Буква К» (первая буква слова) + слоги по одному
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        Speech.speak(`Буква ${item.word?.[0] ?? ''}`, {
          language: 'ru-RU',
          pitch: 1.1,
          rate: 0.9,
        });

        let delay = 800;
        item.syllables.forEach((syl) => {
          schedule(() => {
            Speech.speak(syl, {
              language: 'ru-RU',
              pitch: 1.1,
              rate: 0.8,
            });
          }, delay);
          delay += 750;
        });
        hideAt = delay + 400;
      } else {
        // Режим букв: просто «Буква М» — баннер заметно короче
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        Speech.speak(`Буква ${item.value}`, {
          language: 'ru-RU',
          pitch: 1.1,
          rate: 0.9,
        });
        hideAt = 1500;
      }

      schedule(() => {
        Animated.parallel([
          Animated.timing(bannerOpacity, {
            toValue: 0,
            duration: 280,
            useNativeDriver: true,
          }),
          Animated.timing(bannerScale, {
            toValue: 0.6,
            duration: 280,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setBannerItem(null);
          onComplete();
        });
      }, hideAt);
    },
    [bannerOpacity, bannerScale, schedule],
  );

  const startNewGame = useCallback(
    (m: GameMode = modeRef.current) => {
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      playSfx('click');
      setBoard(createDeck(m));
      setRoundId((id) => id + 1); // перезапуск каскадного появления
      setFlipped([]);
      setMatchedPairs(new Set());
      setMoves(0);
      movesRef.current = 0;
      matchedCountRef.current = 0;
      streakRef.current = 0;
      setAllDone(false);
      setBannerItem(null);
      setWrongIds([]);
      checkingRef.current = false;
      schedule(() => {
        const actionKey = m === 'letter' ? 'naidiparybukv' : 'naidiparikartinok';
        void playActionSound(actionKey).then((played) => {
          if (!played) {
            Speech.speak(m === 'letter' ? 'Найди пары букв' : 'Найди пары картинок', {
              language: 'ru-RU',
              pitch: 1.1,
              rate: 0.9,
            });
          }
        });
      }, 250);
    },
    [schedule],
  );

  // ─── Переключение режима: эмодзи ↔ буквы (задача 1) ──────
  // Смена режима = новая раздача из соответствующего пула.
  // Выбор сохраняется в AsyncStorage и переживает сессии.
  const handleModeChange = useCallback(
    (newMode: GameMode) => {
      if (newMode === modeRef.current) return;
      // playSfx('click') внутри уже даёт лёгкую вибрацию (см. sounds.ts),
      // отдельный haptic не дублируем
      playSfx('click');
      setMode(newMode);
      modeRef.current = newMode;
      AsyncStorage.setItem(MODE_KEY, newMode).catch(() => {});
      startNewGame(newMode);
    },
    [startNewGame],
  );

  // Загрузка сохранённого режима при монтировании — РОВНО один раз
  // (паттерн match3: защита от повторного запуска в StrictMode на web)
  const boardInitRef = useRef(false);
  useEffect(() => {
    if (boardInitRef.current) return;
    boardInitRef.current = true;
    AsyncStorage.getItem(MODE_KEY)
      .then((saved) => {
        if ((saved === 'letter' || saved === 'emoji') && saved !== modeRef.current) {
          setMode(saved);
          modeRef.current = saved;
          startNewGame(saved);
        }
      })
      .catch(() => {});
  }, [startNewGame]);

  // Пружинка победной модалки: scale 0 → 1.1 → 1 (задача 5.9)
  useEffect(() => {
    if (!allDone) {
      winScale.setValue(0);
      winOpacity.setValue(0);
      return;
    }
    if (reduceMotion) {
      winScale.setValue(1);
      winOpacity.setValue(1);
      return;
    }
    winOpacity.setValue(0);
    winScale.setValue(0);
    Animated.parallel([
      Animated.timing(winOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(winScale, { toValue: 1.1, duration: 200, useNativeDriver: true }),
        Animated.timing(winScale, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]),
    ]).start();
  }, [allDone, reduceMotion, winScale, winOpacity]);

  // Всплывающий «+1 ⭐» за серию из 3 пар подряд (задача 3)
  useEffect(() => {
    if (!bonusToast || reduceMotion) return;
    bonusOpacity.setValue(1);
    bonusRise.setValue(0);
    Animated.parallel([
      Animated.timing(bonusOpacity, {
        toValue: 0,
        duration: 800,
        delay: 600,
        useNativeDriver: true,
      }),
      Animated.timing(bonusRise, { toValue: -26, duration: 1400, useNativeDriver: true }),
    ]).start();
  }, [bonusToast, reduceMotion, bonusOpacity, bonusRise]);

  const handleCardTap = useCallback(
    (card: Card) => {
      if (checkingRef.current) return;
      if (flippedRef.current.includes(card.id)) return;
      if (matchedPairs.has(card.pairId)) return;

      playSfx('click');

      // Режим букв: озвучиваем перевёрнутую букву — обучающий эффект (4.8).
      // Имя буквы («эм») играет записью из assets/audio/bukvi, если она есть,
      // иначе TTS (как раньше).
      if (card.kind === 'letter') {
        Speech.stop();
        stopWordSound();
        void playLetterSound(card.value).then((played) => {
          if (!played) {
            Speech.speak(card.value, { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
          }
        });
      }

      const newFlipped = [...flippedRef.current, card.id];
      setFlipped(newFlipped);

      if (newFlipped.length === 2) {
        checkingRef.current = true;
        const nextMoves = movesRef.current + 1;
        movesRef.current = nextMoves;
        setMoves(nextMoves);

        const [firstId, secondId] = newFlipped;
        const firstCard = deck.find((c) => c.id === firstId);
        const secondCard = deck.find((c) => c.id === secondId);

        if (!firstCard || !secondCard) {
          checkingRef.current = false;
          return;
        }

        const isMatch = firstCard.pairId === secondCard.pairId;

        if (isMatch) {
          const item = roundSet[firstCard.pairId];

          schedule(() => {
            playSfx('correct');
            // Звезда следом, с задержкой 200 мс (задача 4.2)
            schedule(() => playSfx('star'), 200);

            matchedCountRef.current += 1;
            streakRef.current += 1;
            const nextCount = matchedCountRef.current;
            setMatchedPairs((prev) => {
              const next = new Set(prev);
              next.add(firstCard.pairId);
              return next;
            });
            setFlipped([]);

            // Бонус +1 ⭐ за каждые 3 пары подряд без ошибки (задача 3)
            if (streakRef.current % 3 === 0 && nextCount < UNIQUE_PAIRS) {
              addStars(1).then(setStars);
              setBonusToast((n) => n + 1);
            }

            showMatchBanner(item, () => {
              checkingRef.current = false;
              if (nextCount === UNIQUE_PAIRS) {
                // ПОЛНАЯ ПОБЕДА (задача 3): +2 ⭐, конфетти, рекорд ходов
                playSfx('win');
                setAllDone(true);
                setConfettiTrigger((n) => n + 1);
                (async () => {
                  const total = await addStars(2);
                  setStars(total);
                  const record = await updateBestScore('memoryMoves', movesRef.current, 'min');
                  setBestMoves(record.current);
                })();
                schedule(() => {
                  Speech.stop();
                  void playActionSound('molodecvseparynaideny').then((played) => {
                    if (!played) {
                      Speech.speak('Молодец! Все пары найдены!', {
                        language: 'ru-RU',
                        pitch: 1.3,
                        rate: 0.9,
                      });
                    }
                  });
                }, 300);
              }
            });
          }, 500);
        } else {
          // Ошибка: серия сбрасывается, карточки трясутся перед закрытием (4.7)
          streakRef.current = 0;
          playSfx('wrong');
          setWrongIds([firstId, secondId]);
          schedule(() => {
            setWrongIds([]);
            setFlipped([]);
            checkingRef.current = false;
          }, 900);
        }
      }
    },
    [deck, roundSet, matchedPairs, schedule, showMatchBanner],
  );

  // Разбиваем колоду на 3 строки по 4 карточки
  const rowsOfCards: Card[][] = [];
  for (let i = 0; i < deck.length; i += COLS) {
    rowsOfCards.push(deck.slice(i, i + COLS));
  }

  return (
    <GradientBackground>
      <View style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <Text style={[styles.topTitle, { fontSize: topTitleSize }]}>Мемори</Text>

          <MusicButton />
        </View>

        {/* Подсказка под шапкой (5.6). Ребёнок не читает — при старте
            та же фраза дублируется голосом (см. startNewGame) */}
        <View style={[styles.hintRow, { height: hintH }]}>
          <Text style={[styles.hintText, { fontSize: r.s(r.isSmall ? 10 : 14) }]}>
            Найди пары!
          </Text>
        </View>

        {/* Основная зона */}
        <View
          style={[
            styles.mainArea,
            {
              paddingHorizontal: paddingH,
              paddingBottom: r.s(6),
            },
          ]}
        >
          {/* ЛЕВАЯ ПАНЕЛЬ — коллекция пар текущего раунда */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Найдено</Text>
            <View style={[styles.collectGrid, { width: panelW }]}>
              {roundSet.map((item, i) => {
                const found = matchedPairs.has(i);
                return (
                  <View
                    key={`${item.value}-${i}`}
                    style={[
                      styles.collectCard,
                      {
                        width: collectSize,
                        height: collectSize,
                        borderRadius: r.s(8),
                        margin: r.s(2),
                        backgroundColor: found
                          ? pairColor(mode, item, i)
                          : APP_THEME.surfaceMuted,
                      },
                    ]}
                  >
                    {found ? (
                      <Text
                        style={{
                          fontSize: collectEmojiSize,
                          color: APP_THEME.surface,
                          fontWeight: 'bold',
                        }}
                      >
                        {item.value}
                      </Text>
                    ) : (
                      <Text
                        style={{
                          fontSize: collectQuestionSize,
                          fontWeight: 'bold',
                          color: APP_THEME.textMuted,
                        }}
                      >
                        ?
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* ЦЕНТР — сетка 4×3 */}
          <View style={styles.gridArea}>
            <View style={styles.grid}>
              {rowsOfCards.map((row, ri) => (
                <View key={ri} style={styles.gridRow}>
                  {row.map((card) => {
                    const isFaceUp = flipped.includes(card.id);
                    const isMatched = matchedPairs.has(card.pairId);
                    return (
                      <CardView
                        key={card.id}
                        card={card}
                        isFaceUp={isFaceUp || isMatched}
                        isMatched={isMatched}
                        isWrong={wrongIds.includes(card.id)}
                        reduceMotion={reduceMotion}
                        entryIndex={card.id - 1}
                        roundId={roundId}
                        onPress={() => handleCardTap(card)}
                        size={cardSize}
                        gap={gap}
                        emojiSize={cardEmojiSize}
                        questionSize={cardQuestionSize}
                        borderRadius={cardRadius}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>

          {/* ПРАВАЯ ПАНЕЛЬ — прогресс, счётчики, режим */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Прогресс</Text>

            <View
              style={[
                styles.pairsCircle,
                {
                  width: pairsCircleSize,
                  height: pairsCircleSize,
                  borderRadius: pairsCircleSize / 2,
                  borderWidth: r.isSmall ? 3 : 4,
                  marginBottom: r.s(6),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: pairsValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentGreen,
                  lineHeight: pairsValueSize + 2,
                }}
              >
                {matchedPairs.size}
              </Text>
              <Text style={{ fontSize: pairsTotalSize, color: APP_THEME.textSecondary }}>
                из {UNIQUE_PAIRS}
              </Text>
            </View>

            {/* Крупные счётчики с эмодзи: меньше текста, больше цифр (5.7) */}
            <View
              style={[
                styles.statRow,
                {
                  width: panelW - r.s(12),
                  paddingHorizontal: r.s(5),
                  height: statH,
                  borderRadius: r.s(8),
                  marginVertical: r.s(2),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: statLabelSize,
                  color: APP_THEME.textSecondary,
                  fontWeight: '600',
                }}
              >
                Ходы
              </Text>
              <Text
                style={{
                  fontSize: statValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentBlue,
                }}
              >
                🎯 {moves}
              </Text>
            </View>

            <View
              style={[
                styles.statRow,
                {
                  width: panelW - r.s(12),
                  paddingHorizontal: r.s(5),
                  height: statH,
                  borderRadius: r.s(8),
                  marginVertical: r.s(2),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: statLabelSize,
                  color: APP_THEME.textSecondary,
                  fontWeight: '600',
                }}
              >
                Рекорд
              </Text>
              <Text
                style={{
                  fontSize: statValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentGold,
                }}
              >
                🏅 {bestMoves ?? '—'}
              </Text>
            </View>

            <View
              style={[
                styles.statRow,
                {
                  width: panelW - r.s(12),
                  paddingHorizontal: r.s(5),
                  height: statH,
                  borderRadius: r.s(8),
                  marginVertical: r.s(2),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: statLabelSize,
                  color: APP_THEME.textSecondary,
                  fontWeight: '600',
                }}
              >
                Звёзды
              </Text>
              <Text
                style={{
                  fontSize: statValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.starDark,
                }}
              >
                ⭐ {stars}
              </Text>
            </View>

            {/* Всплывающий «+1 ⭐» за серию из 3 пар подряд (задача 3) */}
            {bonusToast > 0 && (
              <Animated.Text
                pointerEvents="none"
                style={[
                  styles.bonusToast,
                  {
                    fontSize: statValueSize + 2,
                    opacity: bonusOpacity,
                    transform: [{ translateY: bonusRise }],
                  },
                ]}
              >
                +1 ⭐
              </Animated.Text>
            )}

            {/* Переключатель режима: эмодзи ↔ буквы (задача 1) — по образцу match3 */}
            <View style={{ gap: r.s(6), width: panelW - r.s(12), marginTop: r.s(6) }}>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  {
                    minHeight: modeBtnH,
                    borderRadius: r.s(12),
                    backgroundColor:
                      mode === 'emoji' ? APP_THEME.accentGreen : APP_THEME.surfaceMuted,
                  },
                ]}
                onPress={() => handleModeChange('emoji')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Играть с картинками"
                disabled={mode === 'emoji'}
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
              >
                <Text style={{ fontSize: modeIconSize }}>🍉</Text>
                <Text
                  style={[
                    styles.modeLabel,
                    {
                      fontSize: modeLabelSize,
                      color: mode === 'emoji' ? APP_THEME.surface : APP_THEME.textSecondary,
                    },
                  ]}
                >
                  Эмодзи
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  {
                    minHeight: modeBtnH,
                    borderRadius: r.s(12),
                    backgroundColor:
                      mode === 'letter' ? APP_THEME.accentPurple : APP_THEME.surfaceMuted,
                  },
                ]}
                onPress={() => handleModeChange('letter')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Играть с буквами"
                disabled={mode === 'letter'}
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
              >
                {/* Эмодзи 🔤 не у всех шрифтов есть — текстовый «АБВ» надёжнее */}
                <Text
                  style={{
                    fontSize: modeLabelSize + 2,
                    fontWeight: 'bold',
                    color: mode === 'letter' ? APP_THEME.surface : APP_THEME.textSecondary,
                  }}
                >
                  АБВ
                </Text>
                <Text
                  style={[
                    styles.modeLabel,
                    {
                      fontSize: modeLabelSize,
                      color: mode === 'letter' ? APP_THEME.surface : APP_THEME.textSecondary,
                    },
                  ]}
                >
                  Буквы
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.restartButton,
                {
                  width: panelW - r.s(12),
                  height: restartBtnH,
                  borderRadius: r.s(12),
                  marginTop: r.s(6),
                },
              ]}
              onPress={() => startNewGame()}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Начать заново"
            >
              <Text style={{ fontSize: restartIconSize }}>🔄</Text>
              <Text
                style={{
                  fontSize: restartLabelSize,
                  fontWeight: 'bold',
                  color: APP_THEME.surface,
                  marginTop: r.s(1),
                }}
              >
                Заново
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Баннер совпадения: значение → слово → слоги (режим эмодзи)
            или просто крупная буква (режим букв) */}
        {bannerItem && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.bannerOverlay,
              {
                opacity: bannerOpacity,
                transform: [{ scale: bannerScale }],
              },
            ]}
          >
            <View
              style={[
                styles.bannerCard,
                {
                  paddingHorizontal: bannerPadding,
                  paddingVertical: bannerPadding * 0.7,
                  borderRadius: bannerRadius,
                  minWidth: bannerMinW,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: bannerValueSize,
                  lineHeight: bannerValueSize + 6,
                }}
              >
                {bannerItem.value}
              </Text>
              {bannerItem.word && (
                <Text
                  style={{
                    fontSize: bannerWordSize,
                    fontWeight: 'bold',
                    color: APP_THEME.textPrimary,
                  }}
                >
                  {bannerItem.word}
                </Text>
              )}
              {!!bannerItem.syllables?.length && (
                <View style={styles.bannerSyllablesRow}>
                  {bannerItem.syllables.map((syl, i) => (
                    <React.Fragment key={i}>
                      <Text
                        style={{
                          fontSize: bannerSyllSize,
                          fontWeight: 'bold',
                          color: APP_THEME.textPrimary,
                          letterSpacing: 1,
                        }}
                      >
                        {syl}
                      </Text>
                      {i < bannerItem.syllables!.length - 1 && (
                        <Text
                          style={{
                            fontSize: bannerSyllSize,
                            fontWeight: 'bold',
                            color: APP_THEME.textMuted,
                            marginHorizontal: r.s(4),
                          }}
                        >
                          ·
                        </Text>
                      )}
                    </React.Fragment>
                  ))}
                </View>
              )}
            </View>
          </Animated.View>
        )}

        {/* Конфетти при полной победе (4.5) — переиспользуем study-компонент */}
        {allDone && <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />}

        {/* Победный экран: пружинная модалка с ходами и наградой (5.9) */}
        {allDone && !bannerItem && (
          <Animated.View
            style={[styles.winOverlay, { opacity: winOpacity }]}
            pointerEvents="box-none"
          >
            <Animated.View
              style={[
                styles.winCard,
                {
                  transform: [{ scale: winScale }],
                  paddingHorizontal: r.s(r.isSmall ? 24 : 36),
                  paddingVertical: r.s(r.isSmall ? 18 : 24),
                  borderRadius: r.s(22),
                  minWidth: r.s(r.isSmall ? 220 : 280),
                },
              ]}
            >
              <Text style={{ fontSize: r.s(r.isSmall ? 42 : 56), marginBottom: r.s(4) }}>🎉</Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 16 : 20),
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  marginBottom: r.s(4),
                  textAlign: 'center',
                }}
              >
                🎉 Молодец! 🎉
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 13 : 16),
                  fontWeight: '600',
                  color: APP_THEME.textSecondary,
                  marginBottom: r.s(6),
                  textAlign: 'center',
                }}
              >
                Все пары найдены за {moves}{' '}
                {moves === 1 ? 'ход' : moves % 10 >= 2 && moves % 10 <= 4 && (moves % 100 < 10 || moves % 100 >= 20) ? 'хода' : 'ходов'}!
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 15 : 19),
                  fontWeight: 'bold',
                  color: APP_THEME.accentGold,
                  marginBottom: r.s(10),
                }}
              >
                +2 ⭐
              </Text>
              <TouchableOpacity
                style={[
                  styles.winButton,
                  {
                    paddingHorizontal: r.s(24),
                    paddingVertical: r.s(10),
                    borderRadius: r.s(18),
                  },
                ]}
                onPress={() => startNewGame()}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Играть ещё раз"
              >
                <Text
                  style={{
                    fontSize: r.s(r.isSmall ? 13 : 16),
                    fontWeight: 'bold',
                    color: APP_THEME.surface,
                  }}
                >
                  Играть ещё
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sidePanel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginBottom: 6,
    textAlign: 'center',
  },

  collectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  collectCard: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  grid: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  pairsCircle: {
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.accentGreen,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  restartButton: {
    backgroundColor: APP_THEME.accentRed,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    ...SIZES.shadowMd,
  },
  // Рубашка карточки — синяя, с большим белым «?» (задача 5.1)
  cardBackFace: {
    backgroundColor: APP_THEME.accentBlue,
  },
  cardQuestion: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
  },
  cardEmoji: {
    textAlign: 'center',
  },
  // Буква на лице карточки — белая с мягкой тенью (читается на любом цвете)
  cardLetter: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
    ...textShadowStyle(0, 1, 2, APP_THEME.inkShadow),
  },

  // Переключатель режима (задача 1)
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...SIZES.shadowSm,
  },
  modeLabel: {
    fontWeight: 'bold',
  },

  // Строка-подсказка под шапкой (задача 5.6)
  hintRow: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: {
    color: APP_THEME.textSecondary,
    fontWeight: '600',
  },

  // Всплывающий «+1 ⭐» за серию (задача 3)
  bonusToast: {
    position: 'absolute',
    top: '38%',
    fontWeight: 'bold',
    color: APP_THEME.starDark,
    ...textShadowStyle(0, 0, 8, APP_THEME.glowYellow),
  },

  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  bannerSyllablesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },

  winOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  winCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  winButton: {
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
});
