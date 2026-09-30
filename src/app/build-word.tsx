import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { playSfx, refreshSoundSettings } from '../utils/sounds';

import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Animated } from 'react-native';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';

type Word = {
  emoji: string;
  syllables: { text: string; sound: string }[];
};

const WORDS: Word[] = [
  {
    emoji: '🚗',
    syllables: [
      { text: 'МА', sound: 'ма' },
      { text: 'ШИ', sound: 'ши' },
      { text: 'НА', sound: 'на' },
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
    emoji: '🐄',
    syllables: [
      { text: 'КО', sound: 'ко' },
      { text: 'РО', sound: 'ро' },
      { text: 'ВА', sound: 'ва' },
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
    emoji: '🐔',
    syllables: [
      { text: 'КУ', sound: 'ку' },
      { text: 'РИ', sound: 'ри' },
      { text: 'ЦА', sound: 'ца' },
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
  {
    emoji: '🍉',
    syllables: [
      { text: 'АР', sound: 'ар' },
      { text: 'БУЗ', sound: 'буз' },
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
  { emoji: '🏠', syllables: [{ text: 'ДОМ', sound: 'дом' }] },
  { emoji: '🌲', syllables: [{ text: 'ЕЛЬ', sound: 'ель' }] },
];

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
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

type ShuffledSyllable = {
  id: number;
  text: string;
  sound: string;
  originalIndex: number;
  used: boolean;
};

let nextId = 1;

export default function BuildWordScreen() {
  const router = useRouter();

  const [wordIndex, setWordIndex] = useState(0);
  const [shuffled, setShuffled] = useState<ShuffledSyllable[]>([]);
  const [placed, setPlaced] = useState<(ShuffledSyllable | null)[]>([]);
  const [stars, setStars] = useState(0);
  // Счётчик за сессию (для текущего визита)
  const [sessionCount, setSessionCount] = useState(0);
  // Всего собрано за всё время (для отображения рекорда)
  const [totalBuilt, setTotalBuilt] = useState(0);

  const word = WORDS[wordIndex];
  const totalSlots = word.syllables.length;

  const shakeAnims = useRef<{ [key: number]: Animated.Value }>({});
  const navigatingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);

      // Загружаем рекорд (всего собрано слов)
      getBestScores().then((b) => setTotalBuilt(b.buildWords ?? 0));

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
    const shuffledList: ShuffledSyllable[] = shuffle(
      word.syllables.map((s, i) => ({
        id: nextId++,
        text: s.text,
        sound: s.sound,
        originalIndex: i,
        used: false,
      })),
    );
    shuffledList.forEach((s) => {
      shakeAnims.current[s.id] = new Animated.Value(0);
    });

    setShuffled(shuffledList);
    setPlaced(Array(totalSlots).fill(null));
    navigatingRef.current = false;
  }, [word, totalSlots]);

  // ─── Озвучка подсказки при старте ─────────────────────
  useEffect(() => {
    schedule(() => {
      Speech.stop();
      Speech.speak('Собери слово', {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, 300);
  }, [wordIndex, schedule]);

  // ─── Обработка тапа по слогу ──────────────────────────
  const handleSyllableTap = useCallback(
    (s: ShuffledSyllable) => {
      if (navigatingRef.current) return;
      if (s.used) return;

      const nextEmpty = placed.findIndex((p) => p === null);
      if (nextEmpty === -1) return;

      const isCorrect = s.originalIndex === nextEmpty;

      if (isCorrect) {
        playSfx('correct');

        Speech.stop();
        Speech.speak(s.sound, {
          language: 'ru-RU',
          pitch: 1.1,
          rate: 0.8,
        });

        const newPlaced = [...placed];
        newPlaced[nextEmpty] = s;
        setPlaced(newPlaced);

        const newShuffled = shuffled.map((x) => (x.id === s.id ? { ...x, used: true } : x));
        setShuffled(newShuffled);
      } else {
        playSfx('wrong');

        Speech.stop();
        Speech.speak('Не так', {
          language: 'ru-RU',
          pitch: 1.0,
          rate: 1.0,
        });

        const anim = shakeAnims.current[s.id];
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
    [placed, shuffled],
  );

  // ─── Проверка: собрано ли слово ───────────────────────
  useEffect(() => {
    if (placed.length === 0) return;
    if (placed.every((p) => p !== null) && !navigatingRef.current) {
      navigatingRef.current = true;

      playSfx('win');

      schedule(() => {
        Speech.stop();
        Speech.speak('Молодец! Ты собрал слово!', {
          language: 'ru-RU',
          pitch: 1.3,
          rate: 1.0,
        });
      }, 200);

      (async () => {
        const total = await addStars(1);
        setStars(total);

        // ─── УВЕЛИЧИВАЕМ СЧЁТЧИК СОБРАННЫХ СЛОВ ────────
        const next = await incrementBestScore('buildWords', 1);
        setTotalBuilt(next);
        setSessionCount((s) => s + 1);
        // ──────────────────────────────────────────────
      })();

      schedule(() => {
        let delay = 0;
        word.syllables.forEach((syl) => {
          schedule(() => {
            Speech.speak(syl.sound, {
              language: 'ru-RU',
              pitch: 1.1,
              rate: 0.8,
            });
          }, delay);
          delay += 700;
        });

        schedule(() => {
          setWordIndex((i) => (i + 1) % WORDS.length);
        }, delay + 900);
      }, 1500);
    }
  }, [placed, word.syllables, schedule]);

  const handleSkip = useCallback(() => {
    if (navigatingRef.current) return;
    playSfx('click');
    Speech.stop();
    setWordIndex((i) => (i + 1) % WORDS.length);
  }, []);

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
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>🏅 {totalBuilt}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Звёзды</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>⭐ {stars}</Text>
        </View>

        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Другое →</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>Тапни на слоги в правильном порядке</Text>

      {/* Эмодзи */}
      <View style={styles.emojiArea}>
        <Text style={styles.emoji}>{word.emoji}</Text>
      </View>

      {/* Слоты под слоги */}
      <View style={styles.slotsRow}>
        {placed.map((p, i) => (
          <View key={i} style={[styles.slot, p ? styles.slotFilled : styles.slotEmpty]}>
            {p ? (
              <Text style={styles.slotText}>{p.text}</Text>
            ) : (
              <Text style={styles.slotPlaceholder}>•</Text>
            )}
          </View>
        ))}
      </View>

      {/* Доступные слоги */}
      <View style={styles.syllablesRow}>
        {shuffled.map((s) => {
          const shake = shakeAnims.current[s.id];
          const translateX = shake
            ? shake.interpolate({
                inputRange: [-1, 1],
                outputRange: [-8, 8],
              })
            : 0;
          return (
            <Animated.View key={s.id} style={{ transform: [{ translateX }] }}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleSyllableTap(s)}
                disabled={s.used}
                style={[styles.syllableButton, s.used && styles.syllableUsed]}
              >
                <Text style={[styles.syllableText, s.used && styles.syllableTextUsed]}>
                  {s.text}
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
  emoji: {
    fontSize: 100,
  },

  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    minHeight: 90,
  },
  slot: {
    minWidth: 90,
    height: 90,
    marginHorizontal: 8,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotEmpty: {
    backgroundColor: '#EFE7D6',
    borderWidth: 3,
    borderColor: '#D9CDB4',
    borderStyle: 'dashed',
  },
  slotFilled: {
    backgroundColor: '#6BCB77',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  slotText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  slotPlaceholder: {
    fontSize: 40,
    color: '#D9CDB4',
  },

  syllablesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 30,
    minHeight: 110,
  },
  syllableButton: {
    minWidth: 90,
    height: 80,
    paddingHorizontal: 18,
    marginHorizontal: 8,
    backgroundColor: '#4D96FF',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  syllableUsed: {
    backgroundColor: '#EFE7D6',
    opacity: 0.4,
    shadowOpacity: 0,
    elevation: 0,
  },
  syllableText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  syllableTextUsed: {
    color: '#B0A088',
  },
});
