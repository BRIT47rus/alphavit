import * as Speech from 'expo-speech';
import AdBanner from '../components/AdBanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useVideoPlayer } from 'expo-video';
import { useResponsive } from '../utils/responsive';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { useReduceMotion } from '../utils/motion';
import { DARK_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { playSparkNote, SPARK_NOTES } from '../utils/sparkSound';
import { useTimers } from '../hooks/useTimers';
import {
  ALPHABET,
  LETTER_VARIANTS,
  RHYMES,
  VIDEO_MAP,
  VOWELS,
  type LetterVariant,
} from '../data/alphabet';
import LetterCell from '../components/study/LetterCell';
import DisplayCard, { type DisplayCardHandle, type DisplayCardSizes } from '../components/study/DisplayCard';
import FilterBar, { type FilterKey } from '../components/study/FilterBar';
import RhymeModal from '../components/study/RhymeModal';
import ExpandedVideo from '../components/study/ExpandedVideo';
import FirstUseHint from '../components/study/FirstUseHint';
import Confetti from '../components/study/Confetti';
import type { BoxLayout, SparkState } from '../components/study/types';

import {
  Animated,
  Easing,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const SPARKS_COUNT = 6;
const STUDIED_KEY = '@alphabet_studied_letters';
const HINT_KEY = '@alphabet_hints_shown';
const MIN_CELL = 40;
const MIN_TAP = 44;
const HINT_SHOW_DELAY = 800;
const HINT_LETTER_DELAY = 600;
const HINT_DURATION = 3500;
const HINT_HALF = 24;
const HINT_OFFSET = 64;
const RHYME_MS_PER_CHAR = 75;
const RHYME_PAUSE_MS = 250;
const WORD_SPEECH = { language: 'ru-RU', pitch: 1.1, rate: 0.85 };
const VOWEL_SET = new Set(VOWELS);

type HintFlags = { letter: boolean; image: boolean };
type Pos = { left: number; top: number };

async function saveJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function measure(node: View | null): Promise<BoxLayout | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

export default function StudyScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  // ─── РАЗМЕРЫ ──────────────────────────────────────────
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const paddingH = r.padding;
  const paddingV = r.padding / 2;
  const contentMaxW = r.contentMaxWidth;
  const contentW = Math.min(r.width, contentMaxW);

  const lettersPerRow = r.isWeb ? 7 : r.isTablet ? 11 : r.isSmall ? 7 : 9;
  const rows = Math.ceil(ALPHABET.length / lettersPerRow);
  const gap = r.isWeb ? 10 : r.isSmall ? 2 : r.s(3);

  const cardRatio = r.isWeb ? 0.3 : 0.25;
  const gridRatio = 1 - cardRatio;
  const gapBetweenCols = r.s(14);
  const rightColW = (contentW - paddingH * 2) * gridRatio - gapBetweenCols;

  const bannerHeight = r.isWeb ? 56 : 0;
  const gridH = r.height - topBarH - paddingV * 2 - bannerHeight - (r.isWeb ? 24 : 0);

  const cellByW = (rightColW - lettersPerRow * gap) / lettersPerRow;
  const cellByH = (gridH - rows * gap) / rows;
  const maxCellSize = r.isWeb ? 150 : r.isTablet ? 100 : 999;
  const cellSize = Math.max(MIN_CELL, Math.min(Math.floor(Math.min(cellByW, cellByH)), maxCellSize));
  const cellFont = Math.floor(cellSize * 0.55);
  const cellRadius = cellSize * 0.28;
  const hitSlop = Math.max(0, Math.ceil((MIN_TAP - cellSize) / 2));
  const sparkSize = Math.max(8, Math.floor(cellSize * 0.18));
  const sparkTravel = cellSize * 0.9;

  const bigLetterSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.09), 120)
    : r.s(r.isSmall ? 50 : r.isTablet ? 90 : 70);
  const bigWordSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.026), 32)
    : r.s(r.isSmall ? 16 : r.isTablet ? 26 : 22);
  const emojiSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.2), 240)
    : r.s(r.isSmall ? 90 : r.isTablet ? 160 : 130);
  const cornerSize = r.isWeb ? 30 : r.s(r.isSmall ? 18 : 24);
  const cornerThickness = r.isWeb ? 4 : r.s(r.isSmall ? 3 : 4);
  const placeholderEmojiSize = r.isWeb ? 140 : r.s(r.isSmall ? 40 : 60);

  const cardSizes: DisplayCardSizes = {
    flex: cardRatio,
    marginRight: gapBetweenCols,
    borderWidth: 2,
    corner: cornerSize,
    cornerThickness,
    emoji: emojiSize,
    bigLetter: bigLetterSize,
    bigWord: bigWordSize,
    dot: r.s(r.isSmall ? 6 : 8),
    dotGap: r.s(6),
    placeholderEmoji: placeholderEmojiSize,
  };

  const expandedSize = Math.min(r.width, r.height) * 0.72;
  const expandedRadius = r.s(24);
  const closeBtnSize = r.s(48);
  const starSize = r.s(r.isSmall ? 28 : 40);

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const rootRef = useRef<View>(null);
  const progressRef = useRef<View>(null);
  const cardRef = useRef<DisplayCardHandle>(null);
  const cellNodesRef = useRef(new Map<string, View | null>());
  const cellLayoutsRef = useRef(new Map<string, BoxLayout>());
  const hintsRef = useRef<HintFlags>({ letter: false, image: false });

  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const activeLetterRef = useRef<string | null>(null);
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const studiedRef = useRef<Set<string>>(studied);
  const [showAll, setShowAll] = useState(false);
  const showAllTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [filterType, setFilterType] = useState<FilterKey>('all');
  const filteredAlphabet = useMemo(
    () =>
      ALPHABET.filter((letter) => {
        if (filterType === 'vowels') return VOWEL_SET.has(letter);
        if (filterType === 'consonants') return !VOWEL_SET.has(letter);
        return true;
      }),
    [filterType],
  );

  const [variantIndices, setVariantIndices] = useState<Record<string, number>>({});
  const variantIndicesRef = useRef<Record<string, number>>({});

  const [wordText, setWordText] = useState('');
  const [wordKey, setWordKey] = useState(0);

  const [playingLetter, setPlayingLetter] = useState<string | null>(null);
  const pendingVideoRef = useRef<string | null>(null);
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null);

  const [showRhymeModal, setShowRhymeModal] = useState(false);
  const [isRhymePlaying, setIsRhymePlaying] = useState(false);
  const [rhymeLetter, setRhymeLetter] = useState('');
  const [currentRhyme, setCurrentRhyme] = useState('');
  const [activeLine, setActiveLine] = useState(-1);
  const rhymeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [hintsLoaded, setHintsLoaded] = useState(false);
  const [cardColumnPos, setCardColumnPos] = useState<BoxLayout | null>(null);
  const [letterHint, setLetterHint] = useState<Pos | null>(null);
  const [letterHintVisible, setLetterHintVisible] = useState(false);
  const [imageHint, setImageHint] = useState<Pos | null>(null);
  const [imageHintVisible, setImageHintVisible] = useState(false);

  const [bgGlowColor, setBgGlowColor] = useState<string>(APP_THEME.accentBlue);
  const bgGlowOpacity = useRef(new Animated.Value(0)).current;

  const [starVisible, setStarVisible] = useState(false);
  const starX = useRef(new Animated.Value(0)).current;
  const starY = useRef(new Animated.Value(0)).current;
  const starOpacity = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(1)).current;

  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressPulse = useRef(new Animated.Value(1)).current;

  const [confettiKey, setConfettiKey] = useState(0);

  const sparks = useMemo<SparkState[]>(
    () =>
      Array.from({ length: SPARKS_COUNT }, () => ({
        progress: new Animated.Value(0),
        angle: 0,
      })),
    [],
  );

  const flipValues = useMemo(() => {
    const map: Record<string, Animated.Value> = {};
    Object.keys(VIDEO_MAP).forEach((letter) => {
      map[letter] = new Animated.Value(0);
    });
    return map;
  }, []);

  // ─── ВИДЕО ────────────────────────────────────────────
  const cellSource = playingLetter ? VIDEO_MAP[playingLetter] ?? null : null;
  const expandedSource = expandedLetter ? VIDEO_MAP[expandedLetter] ?? null : null;

  const cellPlayer = useVideoPlayer(cellSource, (p) => {
    p.loop = true;
  });
  const expandedPlayer = useVideoPlayer(expandedSource, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    if (!cellPlayer) return;
    const t = setTimeout(() => {
      try {
        cellPlayer.loop = true;
        if (cellSource) cellPlayer.play();
        else cellPlayer.pause();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [cellPlayer, cellSource]);

  useEffect(() => {
    if (!cellPlayer) return;
    try {
      cellPlayer.muted = !!expandedLetter;
    } catch {}
  }, [cellPlayer, expandedLetter]);

  useEffect(() => {
    if (!expandedPlayer) return;
    const t = setTimeout(() => {
      try {
        expandedPlayer.loop = true;
        if (expandedSource) expandedPlayer.play();
        else expandedPlayer.pause();
      } catch {}
    }, 200);
    return () => clearTimeout(t);
  }, [expandedPlayer, expandedSource]);

  // ─── ЗАГРУЗКА ПРОГРЕССА И ПОДСКАЗОК ───────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STUDIED_KEY);
        if (raw) {
          const next = new Set(JSON.parse(raw) as string[]);
          studiedRef.current = next;
          setStudied(next);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HINT_KEY);
        if (raw) hintsRef.current = { ...hintsRef.current, ...JSON.parse(raw) };
      } catch {}
      setHintsLoaded(true);
    })();
  }, []);

  // Подсказка на картинку — один раз при первом заходе
  useEffect(() => {
    if (!hintsLoaded || !cardColumnPos || hintsRef.current.image) return;
    hintsRef.current = { ...hintsRef.current, image: true };
    saveJson(HINT_KEY, hintsRef.current);
    const pos = {
      left: cardColumnPos.x + cardColumnPos.width / 2 - HINT_HALF,
      top: cardColumnPos.y - HINT_OFFSET,
    };
    schedule(() => {
      setImageHint(pos);
      setImageHintVisible(true);
      Speech.speak('Нажми на картинку!', { language: 'ru-RU', rate: 0.9 });
      schedule(() => setImageHintVisible(false), HINT_DURATION);
    }, HINT_SHOW_DELAY);
  }, [hintsLoaded, cardColumnPos, schedule]);

  useEffect(() => {
    const progressTo = studied.size / ALPHABET.length;
    Animated.timing(progressAnim, {
      toValue: progressTo,
      duration: reduceMotion ? 0 : 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [studied.size, progressAnim, reduceMotion]);

  // ─── ФОКУС И УХОД С ЭКРАНА ────────────────────────────
  const clearRhymeTimers = useCallback(() => {
    rhymeTimersRef.current.forEach(clearTimeout);
    rhymeTimersRef.current = [];
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      return () => {
        Speech.stop();
        clearRhymeTimers();
        try {
          cellPlayer?.pause();
        } catch {}
        try {
          expandedPlayer?.pause();
        } catch {}
        Animated.timing(bgGlowOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
      };
    }, [cellPlayer, expandedPlayer, bgGlowOpacity, clearRhymeTimers]),
  );

  useEffect(() => {
    return () => {
      if (showAllTimerRef.current) clearTimeout(showAllTimerRef.current);
    };
  }, []);

  // ─── ХЕЛПЕРЫ ОЗВУЧКИ И ПОКАЗА СЛОВА ───────────────────
  const startWord = useCallback((text: string) => {
    setWordText(text);
    setWordKey((k) => k + 1);
  }, []);

  const speakWord = useCallback((letter: string, variantIdx: number): string => {
    const variants = LETTER_VARIANTS[letter] ?? [];
    const data: LetterVariant = variants[variantIdx] ?? {
      sound: letter,
      word: letter,
      emoji: '❓',
    };
    Speech.stop();
    Speech.speak(`${data.sound}, ${data.word}`, WORD_SPEECH);
    return `${letter} — ${data.word}`;
  }, []);

  const updateBgGlow = useCallback(
    (letter: string) => {
      setBgGlowColor(LETTER_COLORS[letter] ?? APP_THEME.accentBlue);
      Animated.timing(bgGlowOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    },
    [bgGlowOpacity],
  );

  const presentLetter = useCallback(
    (letter: string, variantIdx: number) => {
      updateBgGlow(letter);
      startWord(speakWord(letter, variantIdx));
    },
    [updateBgGlow, startWord, speakWord],
  );

  const setVariantIdx = useCallback((letter: string, idx: number) => {
    variantIndicesRef.current = { ...variantIndicesRef.current, [letter]: idx };
    setVariantIndices(variantIndicesRef.current);
  }, []);

  // ─── ЗВЕЗДА И ПРОГРЕСС ────────────────────────────────
  const animateStarFly = useCallback(
    (startX: number, startY: number, endX: number, endY: number) => {
      setStarVisible(true);
      starX.setValue(startX);
      starY.setValue(startY);
      starOpacity.setValue(0);
      starScale.setValue(0.5);

      Animated.parallel([
        Animated.timing(starOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(starScale, { toValue: 1.4, friction: 4, tension: 100, useNativeDriver: true }),
      ]).start(() => {
        Animated.parallel([
          Animated.timing(starX, {
            toValue: endX,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starY, {
            toValue: endY,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starOpacity, {
            toValue: 0,
            duration: 300,
            delay: 550,
            useNativeDriver: true,
          }),
          Animated.timing(starScale, { toValue: 0.6, duration: 800, useNativeDriver: true }),
        ]).start(() => setStarVisible(false));
      });
    },
    [starX, starY, starOpacity, starScale],
  );

  const pulseProgress = useCallback(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.spring(progressPulse, {
        toValue: 1.06,
        friction: 4,
        tension: 160,
        useNativeDriver: true,
      }),
      Animated.spring(progressPulse, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [progressPulse, reduceMotion]);

  const flyStarToProgress = useCallback(
    async (letter: string) => {
      if (reduceMotion) return;
      const [root, from, to] = await Promise.all([
        measure(rootRef.current),
        measure(cellNodesRef.current.get(letter) ?? null),
        measure(progressRef.current),
      ]);
      if (!root || !from || !to) return;
      const sx = from.x - root.x + from.width / 2 - starSize / 2;
      const sy = from.y - root.y + from.height / 2 - starSize / 2;
      const ex = to.x - root.x + to.width - starSize * 0.6;
      const ey = to.y - root.y + to.height / 2 - starSize / 2;
      animateStarFly(sx, sy, ex, ey);
    },
    [reduceMotion, animateStarFly, starSize],
  );

  const markStudied = useCallback((letter: string): Set<string> | null => {
    if (studiedRef.current.has(letter)) return null;
    const next = new Set(studiedRef.current);
    next.add(letter);
    studiedRef.current = next;
    setStudied(next);
    saveJson(STUDIED_KEY, [...next]);
    return next;
  }, []);

  const celebrate = useCallback(() => {
    playSfx('win');
    setConfettiKey((k) => k + 1);
    Speech.stop();
    Speech.speak('Ура! Ты выучил все буквы!', { language: 'ru-RU', pitch: 1.2, rate: 0.9 });
  }, []);

  // ─── ИСКРЫ ────────────────────────────────────────────
  const fireSparks = useCallback(() => {
    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      schedule(() => {
        playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length]);
        if (reduceMotion) return;
        Animated.timing(spark.progress, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, i * 25);
    });
  }, [sparks, schedule, reduceMotion]);

  // ─── ВИДЕО-КЛЕТКИ ─────────────────────────────────────
  const flipBack = useCallback(
    (letter: string) => {
      Animated.timing(flipValues[letter], {
        toValue: 0,
        duration: reduceMotion ? 0 : 400,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(() => setPlayingLetter(pendingVideoRef.current));
    },
    [flipValues, reduceMotion],
  );

  // ─── ПОДСКАЗКА НА БУКВУ ───────────────────────────────
  const showLetterHintOnce = useCallback(
    (letter: string) => {
      if (hintsRef.current.letter) return;
      const layout = cellLayoutsRef.current.get(letter);
      if (!layout) return;
      hintsRef.current = { ...hintsRef.current, letter: true };
      saveJson(HINT_KEY, hintsRef.current);
      setLetterHint({
        left: layout.x + layout.width / 2 - HINT_HALF,
        top: layout.y - HINT_OFFSET,
      });
      setLetterHintVisible(true);
      schedule(() => setLetterHintVisible(false), HINT_DURATION);
    },
    [schedule],
  );

  // ─── ОБРАБОТЧИКИ ──────────────────────────────────────
  const stopShowAll = useCallback(() => {
    if (showAllTimerRef.current) {
      clearTimeout(showAllTimerRef.current);
      showAllTimerRef.current = null;
    }
    setShowAll(false);
    Speech.stop();
    activeLetterRef.current = null;
    setActiveLetter(null);
  }, []);

  const handleLetterPress = useCallback(
    (letter: string) => {
      const hasVideo = !!VIDEO_MAP[letter];

      if (hasVideo && pendingVideoRef.current === letter) {
        playSfx('click');
        setExpandedLetter(letter);
        return;
      }

      if (showAllTimerRef.current) stopShowAll();

      playSfx('click');
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      presentLetter(letter, variantIndicesRef.current[letter] ?? 0);
      cardRef.current?.flash();
      fireSparks();

      const nextStudied = markStudied(letter);
      if (nextStudied) {
        flyStarToProgress(letter);
        schedule(pulseProgress, reduceMotion ? 0 : 780);
        if (nextStudied.size === ALPHABET.length) schedule(celebrate, 900);
      }

      const prev = pendingVideoRef.current;
      pendingVideoRef.current = hasVideo ? letter : null;

      if (hasVideo) {
        const flip = flipValues[letter];
        flip.setValue(0);
        Animated.timing(flip, {
          toValue: 1,
          duration: reduceMotion ? 0 : 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start();
        schedule(() => {
          if (pendingVideoRef.current === letter) showLetterHintOnce(letter);
        }, HINT_LETTER_DELAY);
      }

      if (prev && prev !== letter) {
        flipBack(prev);
      } else {
        setPlayingLetter(pendingVideoRef.current);
      }
    },
    [
      stopShowAll,
      presentLetter,
      fireSparks,
      markStudied,
      flyStarToProgress,
      schedule,
      pulseProgress,
      reduceMotion,
      celebrate,
      flipValues,
      showLetterHintOnce,
      flipBack,
    ],
  );

  const handleRepeatWord = useCallback(() => {
    const letter = activeLetterRef.current;
    if (!letter) return;
    playSfx('click');
    startWord(speakWord(letter, variantIndicesRef.current[letter] ?? 0));
  }, [speakWord, startWord]);

  const handleShowAll = useCallback(() => {
    if (showAll) {
      stopShowAll();
      return;
    }
    playSfx('click');
    setShowAll(true);

    let idx = 0;
    const showNext = () => {
      if (idx >= ALPHABET.length) {
        showAllTimerRef.current = null;
        setShowAll(false);
        activeLetterRef.current = null;
        setActiveLetter(null);
        return;
      }
      const letter = ALPHABET[idx];
      idx++;
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      presentLetter(letter, variantIndicesRef.current[letter] ?? 0);
      showAllTimerRef.current = setTimeout(showNext, 2200);
    };

    showAllTimerRef.current = setTimeout(showNext, 400);
  }, [showAll, stopShowAll, presentLetter]);

  const handleVariantPress = useCallback(() => {
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = LETTER_VARIANTS[letter] ?? [];
    if (variants.length <= 1) return;

    playSfx('click');
    const next = ((variantIndicesRef.current[letter] ?? 0) + 1) % variants.length;

    cardRef.current?.cycle(
      () => setVariantIdx(letter, next),
      () => {
        if (activeLetterRef.current !== letter) return;
        startWord(speakWord(letter, next));
        bgGlowOpacity.setValue(0.7);
        Animated.timing(bgGlowOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      },
    );
  }, [setVariantIdx, startWord, speakWord, bgGlowOpacity]);

  // ─── СТИХ ─────────────────────────────────────────────
  const finishRhyme = useCallback(() => {
    clearRhymeTimers();
    setIsRhymePlaying(false);
    setActiveLine(-1);
  }, [clearRhymeTimers]);

  const playRhyme = useCallback(
    (letter: string) => {
      const rhyme = RHYMES[letter];
      if (!rhyme) return;
      playSfx('click');
      Speech.stop();
      clearRhymeTimers();

      setRhymeLetter(letter);
      setCurrentRhyme(rhyme);
      setShowRhymeModal(true);
      setIsRhymePlaying(true);
      setActiveLine(0);

      let start = 0;
      rhyme.split('\n').forEach((line, i) => {
        if (i > 0) {
          const at = start;
          rhymeTimersRef.current.push(setTimeout(() => setActiveLine(i), at));
        }
        start += line.length * RHYME_MS_PER_CHAR + RHYME_PAUSE_MS;
      });

      Speech.speak(rhyme, {
        language: 'ru-RU',
        pitch: 1.2,
        rate: 0.9,
        onDone: finishRhyme,
        onStopped: finishRhyme,
        onError: finishRhyme,
      });
    },
    [clearRhymeTimers, finishRhyme],
  );

  const closeRhyme = useCallback(() => {
    Speech.stop();
    finishRhyme();
    setShowRhymeModal(false);
  }, [finishRhyme]);

  const closeExpanded = useCallback(() => {
    setExpandedLetter(null);
  }, []);

  // ─── РЕГИСТРАЦИЯ ЯЧЕЕК И РАСКЛАДКА ────────────────────
  const registerCell = useCallback((letter: string, node: View | null) => {
    if (node) cellNodesRef.current.set(letter, node);
    else cellNodesRef.current.delete(letter);
  }, []);

  const handleCellLayout = useCallback((letter: string, layout: BoxLayout) => {
    cellLayoutsRef.current.set(letter, layout);
  }, []);

  const handleCardLayout = useCallback((layout: BoxLayout) => {
    setCardColumnPos(layout);
  }, []);

  const bgGlowAlpha = bgGlowOpacity.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.22],
  });

  const activeVariants = activeLetter ? LETTER_VARIANTS[activeLetter] ?? [] : [];
  const activeVariantIdx = activeLetter ? variantIndices[activeLetter] ?? 0 : 0;
  const activeLetterColor = activeLetter ? LETTER_COLORS[activeLetter] : APP_THEME.accentBlue;
  const hasMultipleVariants = activeVariants.length > 1;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <GradientBackground>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: bgGlowColor,
            opacity: bgGlowAlpha,
          },
        ]}
      />

      <SafeAreaView style={styles.safeArea}>
        <View ref={rootRef} style={styles.root}>
          <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
            <BackButton />
          </View>

          <Animated.View
            ref={progressRef}
            style={[
              styles.progressBarContainer,
              { paddingHorizontal: paddingH, transform: [{ scale: progressPulse }] },
            ]}
          >
            <View style={styles.progressBarTrack}>
              <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
            </View>
            <Text style={styles.progressBarText}>
              Изучено: {studied.size} / {ALPHABET.length}
            </Text>
          </Animated.View>

          <FilterBar
            value={filterType}
            onChange={setFilterType}
            paddingH={paddingH}
            reduceMotion={reduceMotion}
          />

          <View style={[styles.controlButtons, { paddingHorizontal: paddingH }]}>
            <TouchableOpacity
              onPress={handleRepeatWord}
              disabled={!activeLetter}
              style={[
                styles.controlButton,
                styles.repeatButton,
                !activeLetter && styles.controlButtonDisabled,
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Повторить слово"
            >
              <Text style={styles.controlButtonEmoji}>🔄</Text>
              <Text style={styles.controlButtonText}>Повторить</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => activeLetter && playRhyme(activeLetter)}
              disabled={!activeLetter || isRhymePlaying}
              style={[
                styles.controlButton,
                styles.rhymeButton,
                (!activeLetter || isRhymePlaying) && styles.controlButtonDisabled,
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Стих или песенка на букву"
            >
              <Text style={styles.controlButtonEmoji}>🎵</Text>
              <Text style={styles.controlButtonText}>{isRhymePlaying ? 'Играет...' : 'Стих'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShowAll}
              style={[
                styles.controlButton,
                styles.showAllButton,
                showAll && styles.controlButtonActive,
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={showAll ? 'Остановить' : 'Показать все буквы'}
            >
              <Text style={styles.controlButtonEmoji}>{showAll ? '⏹️' : '▶️'}</Text>
              <Text style={styles.controlButtonText}>{showAll ? 'Стоп' : 'Показать все'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.content,
                {
                  maxWidth: contentMaxW,
                  paddingHorizontal: paddingH,
                  paddingBottom: paddingV,
                },
              ]}
            >
              <DisplayCard
                ref={cardRef}
                activeLetter={activeLetter}
                activeColor={activeLetterColor}
                variants={activeVariants}
                variantIdx={activeVariantIdx}
                wordText={wordText}
                wordKey={wordKey}
                reduceMotion={reduceMotion}
                sizes={cardSizes}
                onLayout={handleCardLayout}
                onPress={handleVariantPress}
              />

              <View style={[styles.lettersColumn, { flex: gridRatio }]}>
                <View style={styles.grid}>
                  {filteredAlphabet.map((letter, index) => {
                    const hasVideo = !!VIDEO_MAP[letter];
                    const isActive = activeLetter === letter;
                    const showVideo = hasVideo && playingLetter === letter;
                    return (
                      <LetterCell
                        key={`${filterType}-${letter}`}
                        letter={letter}
                        index={index}
                        perRow={lettersPerRow}
                        size={cellSize}
                        font={cellFont}
                        radius={cellRadius}
                        gap={gap}
                        hitSlop={hitSlop}
                        baseColor={LETTER_COLORS[letter] ?? APP_THEME.accentBlue}
                        darkColor={DARK_LETTER_COLORS[letter] ?? APP_THEME.accentBlue}
                        isActive={isActive}
                        isStudied={studied.has(letter) && !isActive}
                        hasVideo={hasVideo}
                        flip={hasVideo ? flipValues[letter] : null}
                        player={cellPlayer}
                        showVideo={showVideo}
                        showSparks={!reduceMotion && isActive && !showVideo}
                        sparks={sparks}
                        sparkSize={sparkSize}
                        sparkTravel={sparkTravel}
                        reduceMotion={reduceMotion}
                        onPress={handleLetterPress}
                        onCellLayout={handleCellLayout}
                        registerCell={registerCell}
                      />
                    );
                  })}

                  {letterHint && (
                    <FirstUseHint
                      visible={letterHintVisible}
                      left={letterHint.left}
                      top={letterHint.top}
                      reduceMotion={reduceMotion}
                    />
                  )}
                </View>
              </View>

              {imageHint && (
                <FirstUseHint
                  visible={imageHintVisible}
                  left={imageHint.left}
                  top={imageHint.top}
                  reduceMotion={reduceMotion}
                />
              )}
            </View>
          </View>

          {r.isWeb && <AdBanner height={bannerHeight} />}

          {starVisible && (
            <Animated.Text
              pointerEvents="none"
              style={[
                styles.flyingStar,
                {
                  fontSize: starSize,
                  opacity: starOpacity,
                  transform: [{ translateX: starX }, { translateY: starY }, { scale: starScale }],
                },
              ]}
            >
              ⭐
            </Animated.Text>
          )}

          <Confetti trigger={confettiKey} reduceMotion={reduceMotion} />

          <RhymeModal
            visible={showRhymeModal}
            letter={rhymeLetter}
            rhyme={currentRhyme}
            activeLine={activeLine}
            reduceMotion={reduceMotion}
            onClose={closeRhyme}
          />

          {expandedLetter && expandedSource && expandedPlayer && (
            <ExpandedVideo
              player={expandedPlayer}
              size={expandedSize}
              radius={expandedRadius}
              closeSize={closeBtnSize}
              inset={r.s(12)}
              reduceMotion={reduceMotion}
              onClose={closeExpanded}
            />
          )}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
  },
  root: {
    flex: 1,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    position: 'relative',
  },
  lettersColumn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  flyingStar: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1000,
    textShadowColor: APP_THEME.sparkGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },

  progressBarContainer: {
    paddingTop: 6,
    paddingBottom: 6,
  },
  progressBarTrack: {
    height: 14,
    backgroundColor: APP_THEME.glassLight,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 5,
  },
  progressBarText: {
    fontSize: 11,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },

  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 8,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TAP,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowMd,
  },
  repeatButton: {
    backgroundColor: APP_THEME.accentBlue,
  },
  showAllButton: {
    backgroundColor: APP_THEME.accentPurple,
  },
  rhymeButton: {
    backgroundColor: APP_THEME.accentGreen,
  },
  controlButtonActive: {
    backgroundColor: APP_THEME.accentRed,
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlButtonEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  controlButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
});
