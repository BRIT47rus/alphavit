import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Animated } from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';

// ─── Слова: пропущена одна буква ────────────────────────
type Puzzle = {
  emoji: string;
  word: string;
  missingIndex: number;
  distractors: string[];
};

const PUZZLES: Puzzle[] = [
  { emoji: '🏠', word: 'ДОМ', missingIndex: 0, distractors: ['О', 'М', 'К'] },
  { emoji: '🌲', word: 'ЕЛЬ', missingIndex: 0, distractors: ['Э', 'И', 'Ю'] },
  { emoji: '🐱', word: 'КОТ', missingIndex: 0, distractors: ['Р', 'М', 'Т'] },
  { emoji: '🌙', word: 'ЛУНА', missingIndex: 0, distractors: ['М', 'Н', 'Р'] },
  { emoji: '🐟', word: 'РЫБА', missingIndex: 0, distractors: ['Л', 'М', 'С'] },
  { emoji: '🍉', word: 'АРБУЗ', missingIndex: 0, distractors: ['О', 'У', 'И'] },

  { emoji: '🚗', word: 'МАШИНА', missingIndex: 1, distractors: ['О', 'У', 'Е'] },
  { emoji: '🐄', word: 'КОРОВА', missingIndex: 2, distractors: ['Л', 'М', 'Н'] },
  { emoji: '🥛', word: 'МОЛОКО', missingIndex: 3, distractors: ['А', 'У', 'Ы'] },
  { emoji: '🐔', word: 'КУРИЦА', missingIndex: 2, distractors: ['Л', 'М', 'Н'] },
  { emoji: '🐶', word: 'СОБАКА', missingIndex: 2, distractors: ['Р', 'М', 'Т'] },
  { emoji: '🏞️', word: 'РЕКА', missingIndex: 2, distractors: ['Н', 'М', 'Т'] },
  { emoji: '🖼️', word: 'КАРТИНА', missingIndex: 3, distractors: ['Л', 'М', 'Н'] },

  { emoji: '🌊', word: 'МОРЕ', missingIndex: 3, distractors: ['А', 'У', 'Ы'] },
  { emoji: '⛰️', word: 'ГОРА', missingIndex: 3, distractors: ['О', 'У', 'И'] },
  { emoji: '❄️', word: 'ЗИМА', missingIndex: 3, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🦊', word: 'ЛИСА', missingIndex: 3, distractors: ['О', 'У', 'Ы'] },
  { emoji: '🐐', word: 'КОЗА', missingIndex: 3, distractors: ['О', 'У', 'Ы'] },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Option = { id: number; letter: string; isCorrect: boolean };

let nextId = 1;

export default function MissingLetterScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [options, setOptions] = useState<Option[]>([]);
  const [solved, setSolved] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalSolved, setTotalSolved] = useState(0);
  const [stars, setStars] = useState(0);

  const puzzle = PUZZLES[puzzleIndex];
  const correctLetter = puzzle.word[puzzle.missingIndex];

  const shakeAnims = useRef<{ [key: number]: Animated.Value }>({});
  const letterScale = useRef(new Animated.Value(0)).current;
  const emojiPulse = useRef(new Animated.Value(1)).current;

  const navigatingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalSolved(b.missingLetters ?? 0));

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

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 26 : 32);

  const emojiSize = r.s(r.isSmall ? 60 : r.isTablet ? 130 : 100);

  const wordLength = puzzle.word.length;
  const availW = r.width - paddingH * 2 - r.s(20);
  const letterGap = r.s(r.isSmall ? 2 : 4);
  const letterByW = (availW - letterGap * (wordLength - 1)) / wordLength;
  const letterByH = r.height * 0.22;
  const wordCharSize = Math.max(28, Math.floor(Math.min(letterByW, letterByH, 110)));

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsAvailW = r.width - paddingH * 2 - optionsGap * 3;
  const buttonByW = optionsAvailW / 4;
  const buttonByH = r.height * 0.24;
  const optionSize = Math.max(56, Math.floor(Math.min(buttonByW, buttonByH, 130)));
  const optionFont = Math.floor(optionSize * 0.55);
  const optionRadius = optionSize * 0.25;

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 15);
  const skipBtnPaddingH = r.s(r.isSmall ? 6 : 10);
  const skipTextSize = r.s(r.isSmall ? 11 : 13);

  const hintTextSize = r.s(r.isSmall ? 12 : 14);

  // ─── Инициализация раунда ─────────────────────────────
  useEffect(() => {
    const correctOpt: Option = {
      id: nextId++,
      letter: correctLetter,
      isCorrect: true,
    };
    const wrongOpts: Option[] = puzzle.distractors.map((d) => ({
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
    letterScale.setValue(0);
    navigatingRef.current = false;

    schedule(() => {
      Speech.stop();
      Speech.speak('Какая буква потерялась?', {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, 300);
  }, [puzzleIndex, correctLetter, puzzle.distractors, letterScale, schedule]);

  const handleOptionTap = useCallback(
    (opt: Option) => {
      if (navigatingRef.current) return;
      if (solved) return;

      if (opt.isCorrect) {
        playSfx('correct');
        navigatingRef.current = true;
        setSolved(true);

        letterScale.setValue(0);
        Animated.spring(letterScale, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }).start();

        Animated.sequence([
          Animated.spring(emojiPulse, {
            toValue: 1.25,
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

        schedule(() => {
          Speech.stop();
          Speech.speak('Молодец!', {
            language: 'ru-RU',
            pitch: 1.3,
            rate: 1.0,
          });
        }, 100);

        schedule(() => {
          Speech.speak(puzzle.word.toLowerCase(), {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.8,
          });
        }, 1100);

        (async () => {
          const total = await addStars(1);
          setStars(total);
          const next = await incrementBestScore('missingLetters', 1);
          setTotalSolved(next);
          setSessionCount((s) => s + 1);
        })();

        schedule(() => {
          setPuzzleIndex((i) => (i + 1) % PUZZLES.length);
        }, 2400);
      } else {
        playSfx('wrong');
        Speech.stop();
        Speech.speak('Не так', {
          language: 'ru-RU',
          pitch: 1.0,
          rate: 1.0,
        });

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
      }
    },
    [solved, puzzle.word, letterScale, emojiPulse, schedule],
  );

  const handleSkip = useCallback(() => {
    if (navigatingRef.current) return;
    playSfx('click');
    Speech.stop();
    setPuzzleIndex((i) => (i + 1) % PUZZLES.length);
  }, []);

  const renderWord = () => {
    return puzzle.word.split('').map((ch, i) => {
      const isMissing = i === puzzle.missingIndex;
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
              },
              styles.wordCharMissing,
            ]}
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
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            style={{
              width: r.s(44),
              height: topBarH,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => {
              playSfx('click');
              router.back();
            }}
          >
            <Text
              style={{
                fontSize: backBtnSize,
                color: APP_THEME.accentBlue,
                fontWeight: 'bold',
                lineHeight: backBtnSize + 2,
              }}
            >
              ←
            </Text>
          </TouchableOpacity>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Сейчас</Text>
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize }]}>{sessionCount}</Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Всего</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              🏅 {totalSolved}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Звёзды</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              ⭐ {stars}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.skipButton,
              {
                paddingHorizontal: skipBtnPaddingH,
                height: topBarH,
                justifyContent: 'center',
              },
            ]}
            onPress={handleSkip}
          >
            <Text
              style={{ fontSize: skipTextSize, color: APP_THEME.textSecondary, fontWeight: '600' }}
            >
              Другое →
            </Text>
          </TouchableOpacity>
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
          Какая буква потерялась?
        </Text>

        {/* Эмодзи */}
        <View style={styles.emojiArea}>
          <Animated.Text style={[{ fontSize: emojiSize }, { transform: [{ scale: emojiPulse }] }]}>
            {puzzle.emoji}
          </Animated.Text>
        </View>

        {/* Слово с пропуском */}
        <View
          style={[
            styles.wordRow,
            {
              marginBottom: r.s(12),
              minHeight: wordCharSize + r.s(10),
            },
          ]}
        >
          {renderWord()}
        </View>

        {/* Варианты букв */}
        <View
          style={[
            styles.optionsRow,
            {
              paddingBottom: r.s(16),
              minHeight: optionSize + r.s(10),
            },
          ]}
        >
          {options.map((opt) => {
            const shake = shakeAnims.current[opt.id];
            const translateX = shake
              ? shake.interpolate({
                  inputRange: [-1, 1],
                  outputRange: [-8, 8],
                })
              : 0;
            const isCorrect = opt.isCorrect && solved;
            return (
              <Animated.View key={opt.id} style={{ transform: [{ translateX }] }}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleOptionTap(opt)}
                  disabled={solved}
                  style={[
                    styles.optionButton,
                    {
                      width: optionSize,
                      height: optionSize,
                      marginHorizontal: optionsGap / 2,
                      borderRadius: optionRadius,
                    },
                    isCorrect && styles.optionButtonCorrect,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      { fontSize: optionFont },
                      isCorrect && styles.optionTextCorrect,
                    ]}
                  >
                    {opt.letter}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { color: APP_THEME.textSecondary },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  skipButton: { alignItems: 'flex-end' },

  hint: {
    textAlign: 'center',
    color: APP_THEME.textSecondary,
  },

  emojiArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  wordRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wordChar: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  wordCharMissing: {
    color: '#D9CDB4',
  },
  wordCharSolved: {
    color: APP_THEME.accentGreen,
    textShadowColor: '#C8EFC0',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },

  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionButton: {
    backgroundColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  optionButtonCorrect: {
    backgroundColor: APP_THEME.accentGreen,
    transform: [{ scale: 1.1 }],
  },
  optionText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  optionTextCorrect: {
    textShadowColor: '#FFF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
});
