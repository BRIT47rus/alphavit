import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Animated, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import {
  addStars,
  getStars,
  getSettings,
  isLetterInRange,
  LetterRange,
  getBestScores,
  updateBestScore,
} from '../utils/storage';

const FULL_ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

const LETTER_SOUNDS: { [key: string]: string } = {
  А: 'а',
  Б: 'бэ',
  В: 'вэ',
  Г: 'гэ',
  Д: 'дэ',
  Е: 'е',
  Ё: 'ё',
  Ж: 'жэ',
  З: 'зэ',
  И: 'и',
  Й: 'й',
  К: 'ка',
  Л: 'эль',
  М: 'эм',
  Н: 'эн',
  О: 'о',
  П: 'пэ',
  Р: 'эр',
  С: 'эс',
  Т: 'тэ',
  У: 'у',
  Ф: 'эф',
  Х: 'ха',
  Ц: 'цэ',
  Ч: 'че',
  Ш: 'ша',
  Щ: 'ща',
  Ъ: 'твёрдый знак',
  Ы: 'ы',
  Ь: 'мягкий знак',
  Э: 'э',
  Ю: 'ю',
  Я: 'я',
};

type Round = { target: string; options: string[] };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function GameScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [activeAlphabet, setActiveAlphabet] = useState<string[]>(FULL_ALPHABET);
  const [round, setRound] = useState<Round>(() => ({
    target: FULL_ALPHABET[Math.floor(Math.random() * FULL_ALPHABET.length)],
    options: [],
  }));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [totalStars, setTotalStars] = useState(0);
  const [pressedWrong, setPressedWrong] = useState<string | null>(null);
  const [pressedRight, setPressedRight] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<string | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [bestStreak, setBestStreak] = useState(0);

  const activeAlphabetRef = useRef(activeAlphabet);
  activeAlphabetRef.current = activeAlphabet;

  const celebrationScale = useRef(new Animated.Value(0)).current;

  const generateRound = useCallback((previousTarget?: string): Round => {
    const alphabet = activeAlphabetRef.current;
    const source = alphabet.length > 0 ? alphabet : FULL_ALPHABET;

    let target = source[Math.floor(Math.random() * source.length)];
    let safety = 0;
    while (target === previousTarget && source.length > 1 && safety < 50) {
      target = source[Math.floor(Math.random() * source.length)];
      safety++;
    }

    const wrong = shuffle(source.filter((l) => l !== target)).slice(0, 3);

    while (wrong.length < 3) {
      const extra = FULL_ALPHABET.filter((l) => l !== target && !wrong.includes(l));
      if (extra.length === 0) break;
      wrong.push(extra[Math.floor(Math.random() * extra.length)]);
    }

    return { target, options: shuffle([target, ...wrong]) };
  }, []);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        await refreshSoundSettings();

        const s = await getSettings();
        const range: LetterRange = s.letterRange;
        const filtered = FULL_ALPHABET.filter((l) => isLetterInRange(l, range));
        const alphabet = filtered.length >= 4 ? filtered : FULL_ALPHABET;

        setActiveAlphabet(alphabet);
        activeAlphabetRef.current = alphabet;

        setRound(generateRound());

        const st = await getStars();
        setTotalStars(st);

        const best = await getBestScores();
        setBestStreak(best.gameStreak ?? 0);

        setSettingsLoaded(true);
      })();
    }, [generateRound]),
  );

  const speakTask = useCallback((letter: string) => {
    Speech.stop();
    Speech.speak(`Найди букву ${LETTER_SOUNDS[letter]}`, {
      language: 'ru-RU',
      pitch: 1.1,
      rate: 0.85,
    });
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    if (round.options.length === 0) return;
    const t = setTimeout(() => speakTask(round.target), 300);
    return () => clearTimeout(t);
  }, [round, speakTask, settingsLoaded]);

  const showCelebration = (text: string) => {
    setCelebration(text);
    celebrationScale.setValue(0);
    Animated.spring(celebrationScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
    setTimeout(() => setCelebration(null), 1800);
  };

  const handleChoice = async (letter: string) => {
    if (letter === round.target) {
      setPressedRight(letter);
      const newStreak = streak + 1;
      setStreak(newStreak);
      setScore((s) => s + 1);

      const result = await updateBestScore('gameStreak', newStreak, 'max');
      if (result.updated) setBestStreak(result.current);

      if (newStreak === 5) {
        playSfx('star');
        const total = await addStars(1);
        setTotalStars(total);
        Speech.stop();
        Speech.speak('Отлично! Ты получаешь звезду!', {
          language: 'ru-RU',
          pitch: 1.3,
          rate: 1.0,
        });
        showCelebration('⭐ +1 звезда!');
      } else if (newStreak === 10) {
        playSfx('star');
        const total = await addStars(1);
        setTotalStars(total);
        Speech.stop();
        Speech.speak('Вот это да! Ещё одна звезда!', {
          language: 'ru-RU',
          pitch: 1.3,
          rate: 1.0,
        });
        showCelebration('🌟 Ещё звезда!');
        setStreak(0);
      } else {
        playSfx('correct');
        Speech.stop();
        Speech.speak('Молодец!', {
          language: 'ru-RU',
          pitch: 1.3,
          rate: 1.0,
        });
      }

      setTimeout(() => {
        setPressedRight(null);
        setRound(generateRound(round.target));
      }, 1200);
    } else {
      playSfx('wrong');
      setPressedWrong(letter);
      setStreak(0);
      Speech.stop();
      Speech.speak('Попробуй ещё', {
        language: 'ru-RU',
        pitch: 1.0,
        rate: 1.0,
      });
      setTimeout(() => setPressedWrong(null), 700);
    }
  };

  const repeatTask = () => {
    playSfx('click');
    speakTask(round.target);
  };

  const isOnRecord = streak > 0 && streak >= bestStreak;

  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);

  const optionsGap = r.s(r.isSmall ? 6 : 10);
  const optionsPadding = paddingH * 2;
  const availW = r.width - optionsPadding;
  const availH = r.height - topBarH - r.s(60);
  const buttonByW = (availW - optionsGap * 3) / 4;
  const buttonByH = availH * 0.75;
  const buttonSize = Math.max(60, Math.min(buttonByW, buttonByH, 240));
  const buttonFont = Math.floor(buttonSize * 0.55);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 60 : 75);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 13 : 16);

  const repeatBtnPaddingH = r.s(r.isSmall ? 10 : 14);
  const repeatBtnPaddingV = r.s(r.isSmall ? 5 : 7);
  const repeatIconSize = r.s(r.isSmall ? 15 : 18);
  const repeatTextSize = r.s(r.isSmall ? 11 : 13);
  const hintSize = r.s(r.isSmall ? 12 : 14);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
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
                marginHorizontal: r.s(3),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Очки</Text>
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize }]}>{score}</Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(3),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>
              {isOnRecord ? '🏅 Рекорд!' : 'Серия'}
            </Text>
            <Text
              style={[
                styles.scoreValue,
                {
                  fontSize: scoreValueSize,
                  color: isOnRecord ? APP_THEME.accentGreen : APP_THEME.accentGold,
                },
              ]}
            >
              🔥 {streak}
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
                marginHorizontal: r.s(3),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Рекорд</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              🏅 {bestStreak}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.taskRow,
            {
              marginTop: r.s(4),
              paddingHorizontal: paddingH,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.repeatButton,
              {
                paddingHorizontal: repeatBtnPaddingH,
                paddingVertical: repeatBtnPaddingV,
                borderRadius: r.s(22),
                marginRight: r.s(12),
              },
            ]}
            onPress={repeatTask}
          >
            <Text style={{ fontSize: repeatIconSize, marginRight: r.s(5) }}>🔊</Text>
            <Text
              style={{
                fontSize: repeatTextSize,
                color: APP_THEME.textPrimary,
                fontWeight: '600',
              }}
            >
              Повторить
            </Text>
          </TouchableOpacity>

          <Text style={[styles.hint, { fontSize: hintSize }]}>Нажми на правильную букву</Text>
        </View>

        <View
          style={[
            styles.optionsRow,
            {
              paddingHorizontal: paddingH,
              paddingVertical: r.s(6),
            },
          ]}
        >
          {round.options.map((letter) => {
            const isWrong = pressedWrong === letter;
            const isRight = pressedRight === letter;
            return (
              <TouchableOpacity
                key={letter}
                style={[
                  styles.optionButton,
                  {
                    width: buttonSize,
                    height: buttonSize,
                    borderRadius: buttonSize * 0.28,
                    marginHorizontal: optionsGap / 2,
                  },
                  isWrong && styles.optionWrong,
                  isRight && styles.optionRight,
                ]}
                onPress={() => handleChoice(letter)}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionText, { fontSize: buttonFont }]}>{letter}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {celebration && (
          <View style={styles.celebrationOverlay} pointerEvents="none">
            <Animated.View
              style={[
                styles.celebrationBanner,
                {
                  paddingHorizontal: r.s(30),
                  paddingVertical: r.s(20),
                  borderRadius: r.s(30),
                  transform: [{ scale: celebrationScale }],
                },
              ]}
            >
              <Text style={[styles.celebrationText, { fontSize: r.s(r.isSmall ? 22 : 28) }]}>
                {celebration}
              </Text>
            </Animated.View>
          </View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  scoreLabel: { color: APP_THEME.textSecondary, marginBottom: 1 },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  hint: { color: APP_THEME.textSecondary },

  optionsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionButton: {
    backgroundColor: APP_THEME.accentYellow,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 7,
    elevation: 6,
  },
  optionWrong: {
    backgroundColor: APP_THEME.accentRed,
    transform: [{ scale: 0.94 }],
  },
  optionRight: {
    backgroundColor: APP_THEME.accentGreen,
    transform: [{ scale: 1.08 }],
  },
  optionText: { fontWeight: 'bold', color: APP_THEME.surface },

  celebrationOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationBanner: {
    backgroundColor: APP_THEME.accentGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 12,
  },
  celebrationText: { fontWeight: 'bold', color: APP_THEME.surface },
});
