import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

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
  const r = useResponsive();

  const [wordIndex, setWordIndex] = useState(0);
  const [shuffled, setShuffled] = useState<ShuffledSyllable[]>([]);
  const [placed, setPlaced] = useState<(ShuffledSyllable | null)[]>([]);
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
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

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintH = r.s(r.isSmall ? 26 : 32);

  const emojiSize = r.s(r.isSmall ? 60 : r.isTablet ? 140 : 100);

  const availW = r.width - paddingH * 2;
  const maxSlots = Math.max(totalSlots, 3);
  const slotGap = r.s(r.isSmall ? 6 : 10);
  const slotByW = (availW - slotGap * (maxSlots - 1) - r.s(20)) / maxSlots;
  const slotByH = r.height * 0.22;
  const slotW = Math.max(50, Math.floor(Math.min(slotByW, 130)));
  const slotH = Math.max(50, Math.floor(Math.min(slotByH, 110)));
  const slotRadius = r.s(r.isSmall ? 12 : 20);
  const slotFont = Math.floor(slotW * 0.45);

  const buttonByW = (availW - slotGap * (maxSlots - 1) - r.s(20)) / maxSlots;
  const buttonByH = r.height * 0.2;
  const buttonW = Math.max(50, Math.floor(Math.min(buttonByW, 150)));
  const buttonH = Math.max(44, Math.floor(Math.min(buttonByH, 100)));
  const buttonRadius = r.s(r.isSmall ? 12 : 20);
  const buttonFont = Math.floor(buttonH * 0.45);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 15);
  const skipBtnPaddingH = r.s(r.isSmall ? 6 : 10);
  const skipTextSize = r.s(r.isSmall ? 11 : 13);

  const hintTextSize = r.s(r.isSmall ? 12 : 14);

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
        const next = await incrementBestScore('buildWords', 1);
        setTotalBuilt(next);
        setSessionCount((s) => s + 1);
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
              🏅 {totalBuilt}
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
          Тапни на слоги в правильном порядке
        </Text>

        {/* Эмодзи */}
        <View style={styles.emojiArea}>
          <Text style={{ fontSize: emojiSize }}>{word.emoji}</Text>
        </View>

        {/* Слоты под слоги */}
        <View
          style={[
            styles.slotsRow,
            {
              marginBottom: r.s(10),
              minHeight: slotH,
            },
          ]}
        >
          {placed.map((p, i) => (
            <View
              key={i}
              style={[
                styles.slot,
                {
                  minWidth: slotW,
                  height: slotH,
                  marginHorizontal: slotGap / 2,
                  borderRadius: slotRadius,
                },
                p ? styles.slotFilled : styles.slotEmpty,
              ]}
            >
              {p ? (
                <Text style={[styles.slotText, { fontSize: slotFont }]}>{p.text}</Text>
              ) : (
                <Text style={[styles.slotPlaceholder, { fontSize: slotFont }]}>•</Text>
              )}
            </View>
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
                  style={[
                    styles.syllableButton,
                    {
                      minWidth: buttonW,
                      height: buttonH,
                      paddingHorizontal: r.s(r.isSmall ? 10 : 18),
                      marginHorizontal: slotGap / 2,
                      borderRadius: buttonRadius,
                    },
                    s.used && styles.syllableUsed,
                  ]}
                >
                  <Text
                    style={[
                      styles.syllableText,
                      { fontSize: buttonFont },
                      s.used && styles.syllableTextUsed,
                    ]}
                  >
                    {s.text}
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
    borderColor: '#D9CDB4',
    borderStyle: 'dashed',
  },
  slotFilled: {
    backgroundColor: APP_THEME.accentGreen,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  slotText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  slotPlaceholder: {
    color: '#D9CDB4',
  },

  syllablesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  syllableButton: {
    backgroundColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  syllableUsed: {
    backgroundColor: APP_THEME.surfaceMuted,
    opacity: 0.4,
    shadowOpacity: 0,
    elevation: 0,
  },
  syllableText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  syllableTextUsed: {
    color: APP_THEME.textMuted,
  },
});
