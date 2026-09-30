import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { playSfx, refreshSoundSettings } from '../utils/sounds';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  PanResponder,
  LayoutChangeEvent,
  Dimensions,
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

const COLOR_DEFAULT = '#4D96FF';
const COLOR_TRACING = '#FFA726';
const COLOR_TRACED = '#6BCB77';
const COLOR_PLAYING = '#FFB800';

const { height: SCREEN_H } = Dimensions.get('window');

const TOP_BAR_HEIGHT = 60;
const HINT_HEIGHT = 30;
const BOTTOM_PADDING = 36;

const WORD_AREA_H = SCREEN_H - TOP_BAR_HEIGHT - HINT_HEIGHT - BOTTOM_PADDING;
const BASE_FONT = Math.floor(WORD_AREA_H * 0.5);
const ARC_DEPTH = Math.floor(BASE_FONT * 0.4);
const ARC_THICKNESS = Math.max(10, Math.floor(BASE_FONT * 0.1));

const HITBOX_PADDING_X = 20;
const HITBOX_PADDING_Y = 60;

const SYLLABLE_DELAY_MS = 900;

const MAX_SYLLABLES = 6;

type Layout = { x: number; y: number; width: number; height: number };

export default function SyllablesScreen() {
  const router = useRouter();

  const [shuffledWords] = useState<Word[]>(() => shuffle(WORDS));

  const [wordIndex, setWordIndex] = useState(0);
  const [sylLayouts, setSylLayouts] = useState<{ [i: number]: Layout }>({});
  const [rowLayout, setRowLayout] = useState<Layout | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [traced, setTraced] = useState<Set<number>>(new Set());
  const [playbackIdx, setPlaybackIdx] = useState<number | null>(null);
  const [stars, setStars] = useState(0);

  // Счётчики
  const [sessionCount, setSessionCount] = useState(0); // за текущую сессию
  const [totalRead, setTotalRead] = useState(0); // всего за всё время

  const word = shuffledWords[wordIndex];

  const syllableCount = word.syllables.length;
  const SYLLABLE_FONT = syllableCount >= 3 ? Math.floor(BASE_FONT * 0.72) : BASE_FONT;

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

  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);

      // Загружаем рекорд — всего прочитано слов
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

  // ─── Зацикленная озвучка ────────────────────────────────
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
        const inX = x >= absX - HITBOX_PADDING_X && x <= absX + lay.width + HITBOX_PADDING_X;
        const inY =
          y >= absY + lay.height - 20 && y <= absY + lay.height + ARC_DEPTH + HITBOX_PADDING_Y;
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
    [speakLoop, popSyllable],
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

      (async () => {
        const total = await addStars(1);
        setStars(total);
        pulseStar();

        // ─── УВЕЛИЧИВАЕМ СЧЁТЧИК ПРОЧИТАННЫХ СЛОВ ────────
        const next = await incrementBestScore('syllablesWords', 1);
        setTotalRead(next);
        setSessionCount((s) => s + 1);
        // ──────────────────────────────────────────────
      })();
    } else {
      emojiScale.setValue(0);
      emojiRotate.setValue(0);
    }
  }, [allTraced, emojiScale, emojiRotate, pulseStar]);

  // ─── После прохождения: слово по слогам → «Молодец!» ────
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
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            playSfx('click');
            router.back();
          }}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>

        <Text style={styles.topTitle}>Читаем по слогам</Text>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Сейчас</Text>
          <Text style={styles.scoreValue}>{sessionCount}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Всего</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>🏅 {totalRead}</Text>
        </View>

        <Animated.View style={[styles.starsBox, { transform: [{ scale: starPulse }] }]}>
          <Text style={styles.starsText}>⭐ {stars}</Text>
        </Animated.View>

        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Другое →</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>Веди пальцем по дуге под слогом</Text>

      <View {...panResponder.panHandlers} style={styles.wordArea}>
        <Animated.Text
          pointerEvents="none"
          style={[
            styles.wordEmoji,
            {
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
                style={[styles.syllableWrap, syllableCount >= 3 && { marginHorizontal: 12 }]}
                onLayout={handleSylLayout(i)}
              >
                <Animated.View style={{ transform: [{ scale: syllableScales[i] }] }}>
                  <Text
                    style={[
                      styles.syllableText,
                      { fontSize: SYLLABLE_FONT, lineHeight: SYLLABLE_FONT * 1.1 },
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
              const startX = rowLayout.x + lay.x + 10;
              const endX = rowLayout.x + lay.x + lay.width - 10;
              const y = rowLayout.y + lay.y + lay.height + 10;
              const midX = (startX + endX) / 2;
              const ctrlY = y + ARC_DEPTH * 2;
              const isTracing = activeIdx === i;
              const isPlaying = playbackIdx === i;
              const isTraced = traced.has(i);

              let stroke = COLOR_DEFAULT;
              if (isTraced) stroke = COLOR_TRACED;
              if (isTracing) stroke = COLOR_TRACING;
              if (isPlaying) stroke = COLOR_PLAYING;

              return (
                <Path
                  key={`${wordIndex}-arc-${i}`}
                  d={`M ${startX} ${y} Q ${midX} ${ctrlY} ${endX} ${y}`}
                  stroke={stroke}
                  strokeWidth={isPlaying ? ARC_THICKNESS * 1.5 : ARC_THICKNESS}
                  fill="none"
                  strokeLinecap="round"
                />
              );
            })}
        </Svg>

        {allTraced && playbackIdx === null && <Text style={styles.successText}>🎉 Отлично!</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7' },

  topBar: {
    height: TOP_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  backButton: { padding: 8, width: 50, alignItems: 'center', justifyContent: 'center' },
  backButtonText: { fontSize: 34, color: '#4D96FF', fontWeight: 'bold', lineHeight: 36 },
  topTitle: { fontSize: 16, fontWeight: 'bold', color: '#4A4A4A', marginRight: 'auto' },

  scoreBox: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minWidth: 60,
    marginHorizontal: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { fontSize: 9, color: '#8A8A8A' },
  scoreValue: { fontSize: 14, fontWeight: 'bold', color: '#4D96FF' },

  starsBox: {
    backgroundColor: '#FFF3C4',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 18,
    marginHorizontal: 3,
  },
  starsText: { fontSize: 14, fontWeight: 'bold', color: '#B8860B' },

  skipButton: { padding: 8, alignItems: 'flex-end' },
  skipText: { fontSize: 12, color: '#8A8A8A', fontWeight: '600' },

  hint: {
    textAlign: 'center',
    fontSize: 15,
    color: '#8A8A8A',
    height: HINT_HEIGHT,
    lineHeight: HINT_HEIGHT,
  },

  wordArea: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: BOTTOM_PADDING,
  },

  wordEmoji: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    fontSize: 62,
  },

  syllableRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginTop: BASE_FONT * 0.1,
  },
  syllableWrap: { marginHorizontal: 20 },
  syllableText: {
    fontWeight: 'bold',
    color: '#4A4A4A',
  },
  syllableTextTraced: { color: COLOR_TRACED },
  syllableTextTracing: { color: COLOR_TRACING },
  syllableTextPlaying: {
    color: COLOR_PLAYING,
    textShadowColor: '#FFE066',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  successText: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    color: COLOR_TRACED,
  },
});
