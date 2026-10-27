import { Speech } from '../utils/speech';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  PanResponder,
  LayoutChangeEvent,
  Animated,
} from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';

type Syllable = { text: string; sound: string };
type Word = { syllables: Syllable[]; emoji: string };

const WORDS: Word[] = [
  {
    emoji: '👩',
    syllables: [
      { text: 'МА', sound: 'ма' },
      { text: 'МА', sound: 'ма' },
    ],
  },
  {
    emoji: '👨',
    syllables: [
      { text: 'ПА', sound: 'па' },
      { text: 'ПА', sound: 'па' },
    ],
  },
  {
    emoji: '👵',
    syllables: [
      { text: 'БА', sound: 'ба' },
      { text: 'БА', sound: 'ба' },
    ],
  },
  {
    emoji: '🐟',
    syllables: [
      { text: 'РЫ', sound: 'ры' },
      { text: 'БА', sound: 'ба' },
    ],
  },
  {
    emoji: '🌙',
    syllables: [
      { text: 'ЛУ', sound: 'лу' },
      { text: 'НА', sound: 'на' },
    ],
  },
  {
    emoji: '✋',
    syllables: [
      { text: 'РУ', sound: 'ру' },
      { text: 'КА', sound: 'ка' },
    ],
  },
  {
    emoji: '🦶',
    syllables: [
      { text: 'НО', sound: 'но' },
      { text: 'ГА', sound: 'га' },
    ],
  },
  {
    emoji: '⛰️',
    syllables: [
      { text: 'ГО', sound: 'го' },
      { text: 'РА', sound: 'ра' },
    ],
  },
  {
    emoji: '💧',
    syllables: [
      { text: 'ВО', sound: 'во' },
      { text: 'ДА', sound: 'да' },
    ],
  },
  {
    emoji: '❄️',
    syllables: [
      { text: 'ЗИ', sound: 'зи' },
      { text: 'МА', sound: 'ма' },
    ],
  },
  {
    emoji: '🦊',
    syllables: [
      { text: 'ЛИ', sound: 'ли' },
      { text: 'СА', sound: 'са' },
    ],
  },
  {
    emoji: '🐐',
    syllables: [
      { text: 'КО', sound: 'ко' },
      { text: 'ЗА', sound: 'за' },
    ],
  },
  {
    emoji: '🌹',
    syllables: [
      { text: 'РО', sound: 'ро' },
      { text: 'ЗА', sound: 'за' },
    ],
  },
  {
    emoji: '🦉',
    syllables: [
      { text: 'СО', sound: 'со' },
      { text: 'ВА', sound: 'ва' },
    ],
  },
  {
    emoji: '🎬',
    syllables: [
      { text: 'КИ', sound: 'ки' },
      { text: 'НО', sound: 'но' },
    ],
  },
  {
    emoji: '🏡',
    syllables: [
      { text: 'ДА', sound: 'да' },
      { text: 'ЧА', sound: 'ча' },
    ],
  },
  {
    emoji: '☁️',
    syllables: [
      { text: 'ТУ', sound: 'ту' },
      { text: 'ЧА', sound: 'ча' },
    ],
  },
  {
    emoji: '🕯️',
    syllables: [
      { text: 'СВЕ', sound: 'све' },
      { text: 'ЧА', sound: 'ча' },
    ],
  },
  {
    emoji: '🏞️',
    syllables: [
      { text: 'РЕ', sound: 'ре' },
      { text: 'КА', sound: 'ка' },
    ],
  },
  {
    emoji: '🏘️',
    syllables: [
      { text: 'СЕ', sound: 'се' },
      { text: 'ЛО', sound: 'ло' },
    ],
  },
  {
    emoji: '🌊',
    syllables: [
      { text: 'МО', sound: 'мо' },
      { text: 'РЕ', sound: 'ре' },
    ],
  },
  {
    emoji: '🌌',
    syllables: [
      { text: 'НЕ', sound: 'не' },
      { text: 'БО', sound: 'бо' },
    ],
  },

  {
    emoji: '🚗',
    syllables: [
      { text: 'МА', sound: 'ма' },
      { text: 'ШИ', sound: 'ши' },
      { text: 'НА', sound: 'на' },
    ],
  },
  {
    emoji: '🐶',
    syllables: [
      { text: 'СО', sound: 'со' },
      { text: 'БА', sound: 'ба' },
      { text: 'КА', sound: 'ка' },
    ],
  },
  {
    emoji: '🐄',
    syllables: [
      { text: 'КО', sound: 'ко' },
      { text: 'РО', sound: 'ро' },
      { text: 'ВА', sound: 'ва' },
    ],
  },
  {
    emoji: '🥛',
    syllables: [
      { text: 'МО', sound: 'мо' },
      { text: 'ЛО', sound: 'ло' },
      { text: 'КО', sound: 'ко' },
    ],
  },
  {
    emoji: '🐔',
    syllables: [
      { text: 'КУ', sound: 'ку' },
      { text: 'РИ', sound: 'ри' },
      { text: 'ЦА', sound: 'ца' },
    ],
  },
  {
    emoji: '🥁',
    syllables: [
      { text: 'БА', sound: 'ба' },
      { text: 'РА', sound: 'ра' },
      { text: 'БАН', sound: 'бан' },
    ],
  },
  {
    emoji: '🖼️',
    syllables: [
      { text: 'КАР', sound: 'кар' },
      { text: 'ТИ', sound: 'ти' },
      { text: 'НА', sound: 'на' },
    ],
  },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getLastVowel(s: string): string {
  const vowels = 'аеёиоуыэюя';
  for (let i = s.length - 1; i >= 0; i--) {
    if (vowels.includes(s[i])) return s[i];
  }
  return s;
}

const SYLLABLE_DELAY_MS = 900;
const MAX_SYLLABLES = 6;

type Layout = { x: number; y: number; width: number; height: number };

export default function SyllablesScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const [shuffledWords] = useState<Word[]>(() => shuffle(WORDS));

  const [wordIndex, setWordIndex] = useState(0);
  const [sylLayouts, setSylLayouts] = useState<{ [i: number]: Layout }>({});
  const [rowLayout, setRowLayout] = useState<Layout | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [traced, setTraced] = useState<Set<number>>(new Set());
  const [playbackIdx, setPlaybackIdx] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalRead, setTotalRead] = useState(0);

  const word = shuffledWords[wordIndex];

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 24 : 30);
  const bottomPadding = r.s(r.isSmall ? 16 : 24);

  const wordAreaH = r.height - topBarH - hintH - bottomPadding;
  const baseFont = Math.min(Math.floor(wordAreaH * 0.5), 140);

  const syllableCount = word.syllables.length;
  const syllableFont = syllableCount >= 3 ? Math.floor(baseFont * 0.72) : baseFont;

  const arcDepth = Math.floor(baseFont * 0.4);
  const arcThickness = Math.max(r.isSmall ? 6 : 10, Math.floor(baseFont * 0.1));

  const hitboxPaddingX = r.s(r.isSmall ? 12 : 20);
  const hitboxPaddingY = r.s(r.isSmall ? 40 : 60);

  const emojiSize = r.s(r.isSmall ? 42 : r.isTablet ? 96 : 62);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const topTitleSize = r.s(r.isSmall ? 13 : 16);
  const scoreBoxMinW = r.s(r.isSmall ? 52 : 68);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 11 : 14);
  const starsBadgeTextSize = r.s(r.isSmall ? 12 : 14);

  const hintTextSize = r.s(r.isSmall ? 11 : 15);
  const successTextSize = r.s(r.isSmall ? 16 : 22);

  const syllableScales = useRef<Animated.Value[]>(
    Array.from({ length: MAX_SYLLABLES }, () => new Animated.Value(1)),
  ).current;
  const emojiScale = useRef(new Animated.Value(0)).current;
  const emojiRotate = useRef(new Animated.Value(0)).current;
  const starPulse = useRef(new Animated.Value(1)).current;

  const wordRef = useRef(word);
  wordRef.current = word;
  const sylLayoutsRef = useRef(sylLayouts);
  sylLayoutsRef.current = sylLayouts;
  const rowLayoutRef = useRef(rowLayout);
  rowLayoutRef.current = rowLayout;
  const activeRef = useRef<number | null>(null);
  const navigatingRef = useRef(false);
  const speakingRef = useRef(false);
  const loopRef = useRef(false);
  const speakTokenRef = useRef(0);
  const activationBlockedRef = useRef(false);
  const lastSwitchRef = useRef(0);

  // Настройка «Уменьшить движение» читается через ref: колбэки остаются стабильными,
  // иначе смена настройки перезапускала бы эффект победы и начисляла звезду дважды
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalRead(b.syllablesWords ?? 0));

      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        Speech.stop();
      };
    }, []),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  const pulseSyllable = useCallback(
    (i: number) => {
      const v = syllableScales[i];
      if (!v) return;
      v.stopAnimation();
      v.setValue(1);
      // «Уменьшить движение»: слог всё равно выделяется цветом, но без пружины
      if (reduceMotionRef.current) return;
      Animated.sequence([
        Animated.spring(v, { toValue: 1.45, friction: 3, tension: 120, useNativeDriver: true }),
        Animated.spring(v, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
      ]).start();
    },
    [syllableScales],
  );

  const popSyllable = useCallback(
    (i: number) => {
      const v = syllableScales[i];
      if (!v) return;
      if (reduceMotionRef.current) {
        v.setValue(1);
        return;
      }
      Animated.sequence([
        Animated.timing(v, { toValue: 1.15, duration: 120, useNativeDriver: true }),
        Animated.timing(v, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();
    },
    [syllableScales],
  );

  const pulseStar = useCallback(() => {
    starPulse.stopAnimation();
    starPulse.setValue(1);
    if (reduceMotionRef.current) return;
    Animated.sequence([
      Animated.spring(starPulse, {
        toValue: 1.6,
        friction: 3,
        tension: 150,
        useNativeDriver: true,
      }),
      Animated.spring(starPulse, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
    ]).start();
  }, [starPulse]);

  useEffect(() => {
    if (playbackIdx === null) return;
    pulseSyllable(playbackIdx);
  }, [playbackIdx, pulseSyllable]);

  const speakLoop = useCallback((i: number) => {
    const token = ++speakTokenRef.current;
    Speech.stop();
    speakingRef.current = false;
    loopRef.current = true;

    const w = wordRef.current;
    const fullSound = w.syllables[i].sound;
    const sustainSound = getLastVowel(fullSound);

    const isCurrent = () =>
      token === speakTokenRef.current && loopRef.current && activeRef.current === i;

    const playFull = () => {
      if (!isCurrent()) return;
      speakingRef.current = true;
      Speech.speak(fullSound, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.8,
        onDone: () => {
          speakingRef.current = false;
          if (isCurrent()) playSustain();
        },
        onStopped: () => {
          speakingRef.current = false;
        },
        onError: () => {
          speakingRef.current = false;
        },
      });
    };

    const playSustain = () => {
      if (!isCurrent()) return;
      speakingRef.current = true;
      Speech.speak(sustainSound, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.4,
        onDone: () => {
          speakingRef.current = false;
          if (isCurrent()) playSustain();
        },
        onStopped: () => {
          speakingRef.current = false;
        },
        onError: () => {
          speakingRef.current = false;
        },
      });
    };

    playFull();
  }, []);

  const handleTouch = useCallback(
    (x: number, y: number) => {
      if (navigatingRef.current) return;
      if (activationBlockedRef.current) return;

      const row = rowLayoutRef.current;
      if (!row) return;
      const w = wordRef.current;
      for (let i = 0; i < w.syllables.length; i++) {
        const lay = sylLayoutsRef.current[i];
        if (!lay) continue;
        const absX = row.x + lay.x;
        const absY = row.y + lay.y;
        const inX = x >= absX - hitboxPaddingX && x <= absX + lay.width + hitboxPaddingX;
        const inY =
          y >= absY + lay.height - 20 && y <= absY + lay.height + arcDepth + hitboxPaddingY;
        if (inX && inY) {
          if (activeRef.current !== i) {
            const now = Date.now();
            if (now - lastSwitchRef.current < 400) return;
            lastSwitchRef.current = now;

            playSfx('pop');

            activeRef.current = i;
            setActiveIdx(i);
            speakLoop(i);
            popSyllable(i);
            setTraced((prev) => {
              if (prev.has(i)) return prev;
              const next = new Set(prev);
              next.add(i);
              return next;
            });
          }
          return;
        }
      }
    },
    [speakLoop, popSyllable, hitboxPaddingX, hitboxPaddingY, arcDepth],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          activationBlockedRef.current = false;
          handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
        onPanResponderMove: (evt) => {
          handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
        onPanResponderRelease: () => {
          activeRef.current = null;
          loopRef.current = false;
          setActiveIdx(null);
        },
        onPanResponderTerminate: () => {
          activeRef.current = null;
          loopRef.current = false;
          setActiveIdx(null);
        },
      }),
    [handleTouch],
  );

  const handleSylLayout = (i: number) => (e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    setSylLayouts((prev) => ({ ...prev, [i]: { x, y, width, height } }));
  };

  const handleRowLayout = (e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    setRowLayout({ x, y, width, height });
  };

  const nextWord = useCallback(() => {
    Speech.stop();
    speakTokenRef.current++;
    speakingRef.current = false;
    loopRef.current = false;
    navigatingRef.current = false;
    activationBlockedRef.current = true;
    lastSwitchRef.current = 0;
    setPlaybackIdx(null);
    setSylLayouts({});
    setRowLayout(null);
    setTraced(new Set());
    setActiveIdx(null);
    activeRef.current = null;
    syllableScales.forEach((v) => v.setValue(1));
    emojiScale.setValue(0);
    emojiRotate.setValue(0);
    setWordIndex((i) => (i + 1) % shuffledWords.length);
  }, [syllableScales, emojiScale, emojiRotate, shuffledWords.length]);

  const allTraced = word.syllables.length > 0 && traced.size === word.syllables.length;

  useEffect(() => {
    if (allTraced) {
      emojiScale.setValue(0);
      emojiRotate.setValue(0);
      if (reduceMotionRef.current) {
        // «Уменьшить движение»: картинка появляется сразу, без пружины и поворота
        emojiScale.setValue(1);
        emojiRotate.setValue(1);
      } else {
        Animated.parallel([
          Animated.spring(emojiScale, {
            toValue: 1,
            friction: 4,
            tension: 90,
            useNativeDriver: true,
          }),
          Animated.timing(emojiRotate, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start();
      }

      (async () => {
        const total = await addStars(1);
        setStars(total);
        pulseStar();

        const next = await incrementBestScore('syllablesWords', 1);
        setTotalRead(next);
        setSessionCount((s) => s + 1);
      })();
    } else {
      emojiScale.setValue(0);
      emojiRotate.setValue(0);
    }
  }, [allTraced, emojiScale, emojiRotate, pulseStar]);

  useEffect(() => {
    if (!allTraced) return;
    if (navigatingRef.current) return;
    navigatingRef.current = true;

    let cancelled = false;
    const timeouts: ReturnType<typeof setTimeout>[] = [];

    const scheduleLocal = (fn: () => void, ms: number) => {
      const id = setTimeout(fn, ms);
      timeouts.push(id);
    };

    const waitForRelease = () => {
      if (cancelled) return;
      if (activeRef.current !== null || speakingRef.current) {
        scheduleLocal(waitForRelease, 100);
        return;
      }
      playSfx('win');
      playWholeWord();
    };

    const playWholeWord = () => {
      const w = wordRef.current;
      let delay = 0;

      w.syllables.forEach((syl, i) => {
        scheduleLocal(() => {
          if (cancelled) return;
          setPlaybackIdx(i);
          Speech.speak(syl.sound, {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.8,
          });
        }, delay);
        delay += SYLLABLE_DELAY_MS;
      });

      scheduleLocal(() => {
        if (cancelled) return;
        setPlaybackIdx(null);
        Speech.speak('Молодец!', {
          language: 'ru-RU',
          pitch: 1.3,
          rate: 1.0,
        });
      }, delay + 200);

      scheduleLocal(() => {
        if (cancelled) return;
        nextWord();
      }, delay + 1700);
    };

    scheduleLocal(waitForRelease, 250);

    return () => {
      cancelled = true;
      timeouts.forEach(clearTimeout);
    };
  }, [allTraced, nextWord]);

  const handleSkip = useCallback(() => {
    playSfx('click');
    if (navigatingRef.current) return;
    Speech.stop();
    setWordIndex((i) => (i + 1) % shuffledWords.length);
  }, [shuffledWords.length]);

  const emojiRotation = emojiRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-20deg', '0deg'],
  });

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <Text
            style={[
              styles.topTitle,
              {
                fontSize: topTitleSize,
                marginRight: 'auto',
                marginLeft: r.s(6),
              },
            ]}
          >
            Читаем по слогам
          </Text>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(6),
                paddingVertical: r.s(3),
                borderRadius: r.s(10),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={{ fontSize: scoreLabelSize, color: APP_THEME.textSecondary }}>Сейчас</Text>
            <Text
              style={{
                fontSize: scoreValueSize,
                fontWeight: 'bold',
                color: APP_THEME.accentBlue,
              }}
            >
              {sessionCount}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(6),
                paddingVertical: r.s(3),
                borderRadius: r.s(10),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={{ fontSize: scoreLabelSize, color: APP_THEME.textSecondary }}>Всего</Text>
            <Text
              style={{
                fontSize: scoreValueSize,
                fontWeight: 'bold',
                color: APP_THEME.starDark,
              }}
            >
              🏅 {totalRead}
            </Text>
          </View>

          <Animated.View
            style={[
              styles.starsBox,
              {
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(16),
                marginHorizontal: r.s(2),
                transform: [{ scale: starPulse }],
              },
            ]}
          >
            <Text
              style={{
                fontSize: starsBadgeTextSize,
                fontWeight: 'bold',
                color: APP_THEME.starDark,
              }}
            >
              ⭐ {stars}
            </Text>
          </Animated.View>

          <TouchableOpacity
            style={{
              width: r.s(44),
              height: r.s(44),
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={handleSkip}
            activeOpacity={0.7}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel="Другое слово — пропустить это"
          >
            {/* Иконка, а не текст: ребёнок 2–7 лет не читает. Раньше здесь было
                «Другое →» в 11 px — единственный выход, если слоги не пройдены */}
            <Text style={{ fontSize: r.s(22) }}>🔄</Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          <MusicButton />
        </View>

        {/* Подсказка */}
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
          Веди пальцем по дуге под слогом
        </Text>

        {/* Игровая зона */}
        <View
          {...panResponder.panHandlers}
          style={[styles.wordArea, { paddingBottom: bottomPadding }]}
        >
          <Animated.Text
            pointerEvents="none"
            style={[
              styles.wordEmoji,
              {
                fontSize: emojiSize,
                opacity: emojiScale,
                transform: [{ scale: emojiScale }, { rotate: emojiRotation }],
              },
            ]}
          >
            {word.emoji}
          </Animated.Text>

          <View key={`row-${wordIndex}`} style={styles.syllableRow} onLayout={handleRowLayout}>
            {word.syllables.map((syl, i) => {
              const isTracing = activeIdx === i;
              const isPlaying = playbackIdx === i;
              const isTraced = traced.has(i);

              return (
                <View
                  key={`${wordIndex}-${i}`}
                  style={[
                    styles.syllableWrap,
                    { marginHorizontal: syllableCount >= 3 ? r.s(8) : r.s(14) },
                  ]}
                  onLayout={handleSylLayout(i)}
                >
                  <Animated.View style={{ transform: [{ scale: syllableScales[i] }] }}>
                    <Text
                      style={[
                        styles.syllableText,
                        {
                          fontSize: syllableFont,
                          lineHeight: syllableFont * 1.1,
                        },
                        isTraced && styles.syllableTextTraced,
                        isTracing && styles.syllableTextTracing,
                        isPlaying && styles.syllableTextPlaying,
                      ]}
                    >
                      {syl.text}
                    </Text>
                  </Animated.View>
                </View>
              );
            })}
          </View>

          <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
            {rowLayout &&
              word.syllables.map((_, i) => {
                const lay = sylLayouts[i];
                if (!lay) return null;
                const startX = rowLayout.x + lay.x + r.s(6);
                const endX = rowLayout.x + lay.x + lay.width - r.s(6);
                const y = rowLayout.y + lay.y + lay.height + r.s(6);
                const midX = (startX + endX) / 2;
                const ctrlY = y + arcDepth * 2;
                const isTracing = activeIdx === i;
                const isPlaying = playbackIdx === i;
                const isTraced = traced.has(i);

                let stroke = APP_THEME.accentBlue;
                if (isTraced) stroke = APP_THEME.accentGreen;
                if (isTracing) stroke = APP_THEME.accentOrange;
                if (isPlaying) stroke = APP_THEME.accentGold;

                return (
                  <Path
                    key={`${wordIndex}-arc-${i}`}
                    d={`M ${startX} ${y} Q ${midX} ${ctrlY} ${endX} ${y}`}
                    stroke={stroke}
                    strokeWidth={isPlaying ? arcThickness * 1.5 : arcThickness}
                    fill="none"
                    strokeLinecap="round"
                  />
                );
              })}
          </Svg>

          {allTraced && playbackIdx === null && (
            <Text style={[styles.successText, { fontSize: successTextSize }]}>🎉 Отлично!</Text>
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
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },

  starsBox: {
    backgroundColor: APP_THEME.surfaceLight,
  },

  hint: {
    textAlign: 'center',
    color: APP_THEME.textSecondary,
  },

  wordArea: {
    flex: 1,
    justifyContent: 'center',
  },

  wordEmoji: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
  },

  syllableRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  syllableWrap: {},
  syllableText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  syllableTextTraced: { color: APP_THEME.accentGreen },
  syllableTextTracing: { color: APP_THEME.accentOrange },
  syllableTextPlaying: {
    color: APP_THEME.accentGold,
    ...textShadowStyle(0, 0, 18, APP_THEME.glowYellow),
  },
  successText: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    fontWeight: 'bold',
    color: APP_THEME.accentGreen,
  },
});
