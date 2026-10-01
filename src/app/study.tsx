import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Animated,
  Easing,
  Platform,
} from 'react-native';

const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

const LETTER_DATA: { [key: string]: { sound: string; word: string; emoji: string } } = {
  А: { sound: 'а', word: 'Арбуз', emoji: '🍉' },
  Б: { sound: 'бэ', word: 'Банан', emoji: '🍌' },
  В: { sound: 'вэ', word: 'Виноград', emoji: '🍇' },
  Г: { sound: 'гэ', word: 'Гриб', emoji: '🍄' },
  Д: { sound: 'дэ', word: 'Дом', emoji: '🏠' },
  Е: { sound: 'е', word: 'Ель', emoji: '🌲' },
  Ё: { sound: 'ё', word: 'Ёжик', emoji: '🦔' },
  Ж: { sound: 'жэ', word: 'Жираф', emoji: '🦒' },
  З: { sound: 'зэ', word: 'Зебра', emoji: '🦓' },
  И: { sound: 'и', word: 'Игрушка', emoji: '🧸' },
  Й: { sound: 'й', word: 'Йогурт', emoji: '🥛' },
  К: { sound: 'ка', word: 'Кот', emoji: '🐱' },
  Л: { sound: 'эль', word: 'Лев', emoji: '🦁' },
  М: { sound: 'эм', word: 'Мышка', emoji: '🐭' },
  Н: { sound: 'эн', word: 'Нос', emoji: '👃' },
  О: { sound: 'о', word: 'Облако', emoji: '☁️' },
  П: { sound: 'пэ', word: 'Пингвин', emoji: '🐧' },
  Р: { sound: 'эр', word: 'Рыба', emoji: '🐟' },
  С: { sound: 'эс', word: 'Солнце', emoji: '☀️' },
  Т: { sound: 'тэ', word: 'Тигр', emoji: '🐯' },
  У: { sound: 'у', word: 'Утка', emoji: '🦆' },
  Ф: { sound: 'эф', word: 'Футбол', emoji: '⚽' },
  Х: { sound: 'ха', word: 'Хлеб', emoji: '🍞' },
  Ц: { sound: 'цэ', word: 'Цветок', emoji: '🌸' },
  Ч: { sound: 'че', word: 'Часы', emoji: '⏰' },
  Ш: { sound: 'ша', word: 'Шапка', emoji: '🧢' },
  Щ: { sound: 'ща', word: 'Щенок', emoji: '🐶' },
  Ъ: { sound: 'твёрдый знак', word: 'Подъезд', emoji: '🏢' },
  Ы: { sound: 'ы', word: 'Сыр', emoji: '🧀' },
  Ь: { sound: 'мягкий знак', word: 'Медведь', emoji: '🐻' },
  Э: { sound: 'э', word: 'Эскимо', emoji: '🍦' },
  Ю: { sound: 'ю', word: 'Юбка', emoji: '👗' },
  Я: { sound: 'я', word: 'Яблоко', emoji: '🍎' },
};

const VOWELS = 'АЕЁИОУЫЭЮЯ'.split('');

const SPARKS_COUNT = 6;
const STUDIED_KEY = '@alphabet_studied_letters';
const CONFETTI_COUNT = 30;

const SPARK_NOTES = [880, 988, 1175, 1318, 1568, 1760];

function playSparkNote(frequency: number, delay: number = 0) {
  if (Platform.OS !== 'web') return;
  try {
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.35);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + delay);
    oscillator.stop(ctx.currentTime + delay + 0.4);
    setTimeout(() => ctx.close(), 1000);
  } catch (e) {
    // ignore
  }
}

function playConfettiSound() {
  if (Platform.OS !== 'web') return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => playSparkNote(n, i * 0.1));
}

export default function StudyScreen() {
  const router = useRouter();
  const r = useResponsive();
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const [streak, setStreak] = useState(0);

  const letterScales = useRef(
    Array.from({ length: ALPHABET.length }, () => new Animated.Value(0)),
  ).current;
  const breathAnim = useRef(new Animated.Value(1)).current;
  const activePulse = useRef(new Animated.Value(1)).current;
  const emojiScale = useRef(new Animated.Value(0)).current;
  const emojiRotate = useRef(new Animated.Value(0)).current;
  const wordOpacity = useRef(new Animated.Value(0)).current;
  const wordTranslateY = useRef(new Animated.Value(20)).current;
  const cardFlash = useRef(new Animated.Value(0)).current;
  const catScale = useRef(new Animated.Value(0)).current;
  const catBounce = useRef(new Animated.Value(0)).current;
  const catRotate = useRef(new Animated.Value(0)).current;
  const sparks = useRef(
    Array.from({ length: SPARKS_COUNT }, () => ({
      progress: new Animated.Value(0),
      angle: 0,
    })),
  ).current;
  const confetti = useRef(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      progress: new Animated.Value(0),
      angle: 0,
      distance: 0,
      rotation: 0,
      emoji: '',
      delay: 0,
    })),
  ).current;

  // ─── Загрузка изученных букв ──────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STUDIED_KEY);
        if (raw) {
          const arr = JSON.parse(raw) as string[];
          setStudied(new Set(arr));
        }
      } catch {}
    })();
  }, []);

  const saveStudied = async (next: Set<string>) => {
    try {
      await AsyncStorage.setItem(STUDIED_KEY, JSON.stringify([...next]));
    } catch {}
  };

  // ─── Каскадное появление букв ─────────────────────────
  useEffect(() => {
    letterScales.forEach((v) => v.setValue(0));
    const timers: ReturnType<typeof setTimeout>[] = [];
    letterScales.forEach((v, i) => {
      const t = setTimeout(() => {
        Animated.spring(v, {
          toValue: 1,
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }).start();
      }, i * 25);
      timers.push(t);
    });
    return () => timers.forEach(clearTimeout);
  }, [letterScales]);

  // ─── Дыхание всех букв ────────────────────────────────
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1.03,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathAnim]);

  // ─── Конфетти при серии из 5 букв ─────────────────────
  useEffect(() => {
    if (streak >= 5) {
      fireConfetti();
      setStreak(0);
    }
  }, [streak]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      return () => {
        Speech.stop();
      };
    }, []),
  );

  // ─── Конфетти ─────────────────────────────────────────
  const fireConfetti = useCallback(() => {
    const emojis = ['⭐', '🌟', '✨', '🎉', '🎊', '💫', '🍭', '🎈'];
    confetti.forEach((c, i) => {
      c.angle = Math.random() * Math.PI * 2;
      c.distance = 200 + Math.random() * 300;
      c.rotation = Math.random() * 720 - 360;
      c.emoji = emojis[i % emojis.length];
      c.delay = Math.random() * 200;
      c.progress.setValue(0);
    });
    confetti.forEach((c) => {
      setTimeout(() => {
        Animated.timing(c.progress, {
          toValue: 1,
          duration: 1800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      }, c.delay);
    });
    playConfettiSound();
  }, [confetti]);

  // ─── Обработка нажатия ────────────────────────────────
  const handleLetterPress = (letter: string, index: number) => {
    playSfx('click');
    Speech.stop();
    setActiveLetter(letter);

    const data = LETTER_DATA[letter];
    const phrase = data ? `${data.sound}, ${data.word}` : letter;
    Speech.speak(phrase, { language: 'ru-RU', pitch: 1.1, rate: 0.85 });

    emojiScale.setValue(0.3);
    emojiRotate.setValue(-0.3);
    Animated.parallel([
      Animated.spring(emojiScale, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.spring(emojiRotate, {
        toValue: 0,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();

    wordOpacity.setValue(0);
    wordTranslateY.setValue(20);
    Animated.parallel([
      Animated.timing(wordOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(wordTranslateY, {
        toValue: 0,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();

    activePulse.setValue(1);
    Animated.sequence([
      Animated.spring(activePulse, {
        toValue: 1.25,
        friction: 3,
        tension: 150,
        useNativeDriver: true,
      }),
      Animated.spring(activePulse, {
        toValue: 1.12,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    cardFlash.setValue(0);
    Animated.sequence([
      Animated.timing(cardFlash, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
      }),
      Animated.timing(cardFlash, {
        toValue: 0,
        duration: 400,
        useNativeDriver: false,
      }),
    ]).start();

    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      const delay = i * 25;
      setTimeout(() => {
        playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length], 0);
        Animated.timing(spark.progress, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, delay);
    });

    catScale.setValue(0);
    catBounce.setValue(0);
    catRotate.setValue(0);
    Animated.parallel([
      Animated.spring(catScale, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(catBounce, {
          toValue: -1,
          duration: 250,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(catBounce, {
          toValue: 0,
          duration: 250,
          easing: Easing.bounce,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(catRotate, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(catRotate, {
          toValue: -1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(catRotate, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      setTimeout(() => {
        Animated.timing(catScale, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }, 1200);
    });

    setStudied((prev) => {
      if (prev.has(letter)) return prev;
      const next = new Set(prev);
      next.add(letter);
      saveStudied(next);
      return next;
    });

    // Просто увеличиваем серию — конфетти запустится в useEffect
    setStreak((prev) => prev + 1);
  };

  useEffect(() => {
    if (!activeLetter) return;
    activePulse.setValue(1.12);
  }, [activeLetter, activePulse]);

  const activeData = activeLetter ? LETTER_DATA[activeLetter] : null;

  // ─── Размеры ──────────────────────────────────────────
  const topBarH = r.s(r.isSmall ? 38 : 44);
  const paddingH = r.padding;
  const paddingV = r.padding / 2;

  const lettersPerRow = r.isWeb ? 7 : r.isTablet ? 11 : r.isSmall ? 7 : 9;
  const rows = Math.ceil(ALPHABET.length / lettersPerRow);
  const gap = r.isWeb ? 10 : r.isSmall ? 2 : r.s(3);

  const contentMaxW = r.contentMaxWidth;
  const contentW = Math.min(r.width, contentMaxW);

  const cardRatio = r.isWeb ? 0.3 : 0.25;
  const gridRatio = 1 - cardRatio;

  const gapBetweenCols = r.s(14);
  const rightColW = (contentW - paddingH * 2) * gridRatio - gapBetweenCols;

  const reservedForBanner = r.isWeb ? 60 : 0;
  const gridH = r.height - topBarH - paddingV * 2 - reservedForBanner;

  const cellByW = (rightColW - lettersPerRow * gap) / lettersPerRow;
  const cellByH = (gridH - rows * gap) / rows;

  const maxCellSize = r.isWeb ? 150 : r.isTablet ? 100 : 999;
  const cellSize = Math.max(28, Math.min(Math.floor(Math.min(cellByW, cellByH)), maxCellSize));
  const cellFont = Math.floor(cellSize * 0.55);

  const emojiSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.16), 220)
    : r.s(r.isSmall ? 50 : r.isTablet ? 130 : 90);

  const wordSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.032), 40)
    : r.s(r.isSmall ? 16 : r.isTablet ? 28 : 22);

  const placeholderEmojiSize = r.isWeb ? 140 : r.s(r.isSmall ? 40 : 60);
  const placeholderTextSize = r.isWeb ? 22 : r.s(r.isSmall ? 12 : 14);
  const backBtnSize = r.s(r.isSmall ? 26 : 34);
  const topTitleSize = r.isWeb ? 28 : r.s(r.isSmall ? 14 : 17);

  const sparkSize = Math.max(8, Math.floor(cellSize * 0.18));
  const sparkTravel = cellSize * 0.9;

  const catSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.08), 110)
    : r.s(r.isSmall ? 40 : r.isTablet ? 80 : 60);

  const flashBg = cardFlash.interpolate({
    inputRange: [0, 1],
    outputRange: [APP_THEME.surface, '#FFF3C4'],
  });

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            style={{
              width: r.s(56),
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
          <Text style={[styles.topTitle, { fontSize: topTitleSize }]}>Изучаем буквы</Text>
          <View style={{ width: r.s(56) }} />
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
            <Animated.View
              style={[
                styles.displayColumn,
                {
                  marginRight: gapBetweenCols,
                  padding: r.isWeb ? 20 : r.s(12),
                  borderRadius: r.s(20),
                  flex: cardRatio,
                  backgroundColor: flashBg,
                },
              ]}
            >
              {activeData ? (
                <>
                  <Animated.Text
                    style={{
                      fontSize: emojiSize,
                      marginBottom: r.s(6),
                      transform: [
                        { scale: emojiScale },
                        {
                          rotate: emojiRotate.interpolate({
                            inputRange: [-1, 0, 1],
                            outputRange: ['-30deg', '0deg', '30deg'],
                          }),
                        },
                      ],
                    }}
                  >
                    {activeData.emoji}
                  </Animated.Text>

                  <Animated.Text
                    style={[
                      styles.wordText,
                      {
                        fontSize: wordSize,
                        opacity: wordOpacity,
                        transform: [{ translateY: wordTranslateY }],
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {activeLetter} — {activeData.word}
                  </Animated.Text>

                  <Animated.Text
                    pointerEvents="none"
                    style={[
                      styles.cat,
                      {
                        fontSize: catSize,
                        opacity: catScale,
                        transform: [
                          { scale: catScale },
                          {
                            translateY: catBounce.interpolate({
                              inputRange: [-1, 0],
                              outputRange: [-25, 0],
                            }),
                          },
                          {
                            rotate: catRotate.interpolate({
                              inputRange: [-1, 0, 1],
                              outputRange: ['-20deg', '0deg', '20deg'],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    🐱
                  </Animated.Text>
                </>
              ) : (
                <>
                  <Text
                    style={{
                      fontSize: placeholderEmojiSize,
                      marginBottom: r.s(6),
                    }}
                  >
                    👆
                  </Text>
                  <Text
                    style={{
                      fontSize: placeholderTextSize,
                      color: APP_THEME.textSecondary,
                      textAlign: 'center',
                    }}
                  >
                    Нажми на букву
                  </Text>
                  {studied.size > 0 && (
                    <Text
                      style={[
                        styles.progressLabel,
                        { fontSize: placeholderTextSize * 0.85, marginTop: 12 },
                      ]}
                    >
                      Изучено: {studied.size} / {ALPHABET.length}
                    </Text>
                  )}
                </>
              )}
            </Animated.View>

            <View style={[styles.lettersColumn, { flex: gridRatio }]}>
              <View style={styles.grid}>
                {ALPHABET.map((letter, index) => {
                  const isVowel = VOWELS.includes(letter);
                  const isActive = activeLetter === letter;
                  const isStudied = studied.has(letter) && !isActive;

                  const baseColor = isVowel ? APP_THEME.accentRed : APP_THEME.accentBlue;
                  const bgColor = isStudied ? '#4A7FCC' : baseColor;
                  const bgColorVowel = isStudied ? '#CC5555' : baseColor;
                  const finalBg = isVowel ? bgColorVowel : bgColor;

                  return (
                    <View
                      key={index}
                      style={{
                        width: cellSize,
                        height: cellSize,
                        margin: gap / 2,
                        position: 'relative',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      {isActive &&
                        sparks.map((spark, si) => {
                          const dx = Math.cos(spark.angle) * sparkTravel;
                          const dy = Math.sin(spark.angle) * sparkTravel;
                          const translateX = spark.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, dx],
                          });
                          const translateY = spark.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, dy],
                          });
                          const opacity = spark.progress.interpolate({
                            inputRange: [0, 0.6, 1],
                            outputRange: [1, 0.9, 0],
                          });
                          const scale = spark.progress.interpolate({
                            inputRange: [0, 0.4, 1],
                            outputRange: [0.4, 1.2, 0.6],
                          });
                          return (
                            <Animated.Text
                              key={si}
                              pointerEvents="none"
                              style={{
                                position: 'absolute',
                                fontSize: sparkSize,
                                opacity,
                                transform: [{ translateX }, { translateY }, { scale }],
                              }}
                            >
                              ✨
                            </Animated.Text>
                          );
                        })}

                      <Animated.View
                        style={{
                          transform: [
                            { scale: letterScales[index] },
                            {
                              scale: isActive ? activePulse : breathAnim,
                            },
                          ],
                        }}
                      >
                        <TouchableOpacity
                          style={[
                            styles.letterButton,
                            {
                              width: cellSize,
                              height: cellSize,
                              borderRadius: cellSize * 0.28,
                              backgroundColor: finalBg,
                            },
                            isActive && styles.letterButtonActive,
                          ]}
                          onPress={() => handleLetterPress(letter, index)}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={{
                              fontSize: cellFont,
                              fontWeight: 'bold',
                              color: APP_THEME.surface,
                            }}
                          >
                            {letter}
                          </Text>
                        </TouchableOpacity>
                      </Animated.View>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.confettiLayer]}>
          {confetti.map((c, i) => {
            const dx = Math.cos(c.angle) * c.distance;
            const dy = Math.sin(c.angle) * c.distance - 100;
            const translateX = c.progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, dx],
            });
            const translateY = c.progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, dy],
            });
            const opacity = c.progress.interpolate({
              inputRange: [0, 0.1, 0.8, 1],
              outputRange: [0, 1, 0.9, 0],
            });
            const scale = c.progress.interpolate({
              inputRange: [0, 0.3, 1],
              outputRange: [0.3, 1.3, 0.7],
            });
            const rotate = c.progress.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', `${c.rotation}deg`],
            });
            return (
              <Animated.Text
                key={i}
                style={[
                  styles.confettiItem,
                  {
                    opacity,
                    transform: [{ translateX }, { translateY }, { scale }, { rotate }],
                  },
                ]}
              >
                {c.emoji}
              </Animated.Text>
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
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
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
  },
  displayColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    position: 'relative',
  },
  wordText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  progressLabel: {
    color: APP_THEME.textSecondary,
  },
  cat: {
    position: 'absolute',
    bottom: 8,
    right: 8,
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
  },
  letterButton: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  letterButtonActive: {
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  confettiLayer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  confettiItem: {
    position: 'absolute',
    fontSize: 34,
  },
});
