import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Animated, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { addStars, getBestScores, getStars, incrementBestScore } from '../utils/storage';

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

const TOP_BAR_HEIGHT = 56;
const HINT_HEIGHT = 36;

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

  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [options, setOptions] = useState<Option[]>([]);
  const [solved, setSolved] = useState(false);
  // Счётчик за текущую сессию
  const [sessionCount, setSessionCount] = useState(0);
  // Всего за всё время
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

      // Загружаем рекорд — всего угадано букв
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

  // ─── Обработка тапа по букве ──────────────────────────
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

          // ─── УВЕЛИЧИВАЕМ СЧЁТЧИК УГАДАННЫХ БУКВ ────────
          const next = await incrementBestScore('missingLetters', 1);
          setTotalSolved(next);
          setSessionCount((s) => s + 1);
          // ──────────────────────────────────────────────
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
                styles.wordCharSolved,
                { transform: [{ scale: letterScale }] },
              ]}
            >
              {ch}
            </Animated.Text>
          );
        }
        return (
          <Text key={i} style={[styles.wordChar, styles.wordCharMissing]}>
            _
          </Text>
        );
      }
      return (
        <Text key={i} style={styles.wordChar}>
          {ch}
        </Text>
      );
    });
  };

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

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Сейчас</Text>
          <Text style={styles.scoreValue}>{sessionCount}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Всего</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>🏅 {totalSolved}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Звёзды</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>⭐ {stars}</Text>
        </View>

        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Другое →</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>Какая буква потерялась?</Text>

      <View style={styles.emojiArea}>
        <Animated.Text style={[styles.emoji, { transform: [{ scale: emojiPulse }] }]}>
          {puzzle.emoji}
        </Animated.Text>
      </View>

      <View style={styles.wordRow}>{renderWord()}</View>

      <View style={styles.optionsRow}>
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
                style={[styles.optionButton, isCorrect && styles.optionButtonCorrect]}
              >
                <Text style={[styles.optionText, isCorrect && styles.optionTextCorrect]}>
                  {opt.letter}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          );
        })}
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
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  backButton: { padding: 8, width: 50, alignItems: 'center' },
  backButtonText: { fontSize: 34, color: '#4D96FF', fontWeight: 'bold', lineHeight: 36 },

  scoreBox: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minWidth: 65,
    marginHorizontal: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { fontSize: 9, color: '#8A8A8A' },
  scoreValue: { fontSize: 14, fontWeight: 'bold', color: '#4D96FF' },

  skipButton: { padding: 8, alignItems: 'flex-end' },
  skipText: { fontSize: 13, color: '#8A8A8A', fontWeight: '600' },

  hint: {
    height: HINT_HEIGHT,
    textAlign: 'center',
    fontSize: 14,
    color: '#8A8A8A',
    lineHeight: HINT_HEIGHT,
  },

  emojiArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: { fontSize: 100 },

  wordRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    minHeight: 100,
  },
  wordChar: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginHorizontal: 4,
    lineHeight: 80,
  },
  wordCharMissing: {
    color: '#D9CDB4',
    fontSize: 72,
  },
  wordCharSolved: {
    color: '#6BCB77',
    textShadowColor: '#C8EFC0',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },

  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 30,
    minHeight: 110,
  },
  optionButton: {
    width: 90,
    height: 90,
    marginHorizontal: 8,
    backgroundColor: '#4D96FF',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  optionButtonCorrect: {
    backgroundColor: '#6BCB77',
    transform: [{ scale: 1.1 }],
  },
  optionText: {
    fontSize: 44,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  optionTextCorrect: {
    textShadowColor: '#FFF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
});
