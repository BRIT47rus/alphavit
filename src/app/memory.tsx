import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { addStars, getStars } from '../utils/storage';
import { APP_THEME } from '../utils/theme';

import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';

// ─── Пары ────────────────────────────────────────────────
type Pair = {
  emoji: string;
  letter: string;
  syllables: string[];
  color: string;
};

const PAIRS: Pair[] = [
  { emoji: '🍉', letter: 'А', syllables: ['АР', 'БУЗ'], color: '#FF6B6B' },
  { emoji: '🍌', letter: 'Б', syllables: ['БА', 'НАН'], color: '#FFB800' },
  { emoji: '🏠', letter: 'Д', syllables: ['ДОМ'], color: '#4D96FF' },
  { emoji: '🌙', letter: 'Л', syllables: ['ЛУ', 'НА'], color: '#A66DD4' },
  { emoji: '🐟', letter: 'Р', syllables: ['РЫ', 'БА'], color: '#3BC9DB' },
  { emoji: '🐱', letter: 'К', syllables: ['КОТ'], color: '#6BCB77' },
];

type Card = {
  id: number;
  pairId: number;
  emoji: string;
  color: string;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createDeck(): Card[] {
  const cards: Card[] = [];
  let id = 1;
  PAIRS.forEach((pair, pairId) => {
    cards.push({ id: id++, pairId, emoji: pair.emoji, color: pair.color });
    cards.push({ id: id++, pairId, emoji: pair.emoji, color: pair.color });
  });
  return shuffle(cards);
}

const COLS = 4;
const ROWS = 3;

// ─── Карточка ────────────────────────────────────────────
type CardViewProps = {
  card: Card;
  isFaceUp: boolean;
  isMatched: boolean;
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
  onPress,
  size,
  gap,
  emojiSize,
  questionSize,
  borderRadius,
}: CardViewProps) {
  const flipAnim = useRef(new Animated.Value(isFaceUp ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(flipAnim, {
      toValue: isFaceUp ? 1 : 0,
      duration: 320,
      useNativeDriver: true,
    }).start();
  }, [isFaceUp, flipAnim]);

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
    >
      <View style={{ width: size, height: size, position: 'relative' }}>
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

        <Animated.View
          style={[
            styles.cardFace,
            {
              width: size,
              height: size,
              borderRadius,
              backgroundColor: isMatched ? APP_THEME.accentGreen : card.color,
              transform: [{ perspective: 1000 }, { rotateY: backRotate }],
            },
          ]}
        >
          <Text style={[styles.cardEmoji, { fontSize: emojiSize }]}>{card.emoji}</Text>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Основной экран ──────────────────────────────────────
export default function MemoryScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [deck, setDeck] = useState<Card[]>(() => createDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Set<number>>(new Set());
  const [stars, setStars] = useState(0);
  const [moves, setMoves] = useState(0);
  const [allDone, setAllDone] = useState(false);
  const [bannerPair, setBannerPair] = useState<Pair | null>(null);

  const bannerOpacity = useRef(new Animated.Value(0)).current;
  const bannerScale = useRef(new Animated.Value(0.6)).current;

  const flippedRef = useRef<number[]>([]);
  flippedRef.current = flipped;
  const checkingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 42 : 48);

  const panelW = r.isSmall ? r.s(78) : r.isTablet ? r.s(150) : r.s(110);
  const colGap = r.s(8);

  const availW = r.width - panelW * 2 - paddingH * 2 - colGap * 2;
  const availH = r.height - topBarH - r.s(8);

  const gap = r.isSmall ? 3 : 5;
  const cardByW = (availW - gap * (COLS - 1)) / COLS;
  const cardByH = (availH - gap * (ROWS - 1)) / ROWS;
  const cardSize = Math.max(40, Math.floor(Math.min(cardByW, cardByH)));

  const cardEmojiSize = Math.floor(cardSize * 0.6);
  const cardQuestionSize = Math.floor(cardSize * 0.5);
  const cardRadius = r.isSmall ? 8 : 12;

  const panelTitleSize = r.s(r.isSmall ? 9 : 12);

  const collectSize = r.isSmall ? (panelW - r.s(10)) / 2 : (panelW - r.s(14)) / 2;
  const collectEmojiSize = r.s(r.isSmall ? 14 : r.isTablet ? 32 : 24);
  const collectLetterSize = r.s(r.isSmall ? 10 : r.isTablet ? 18 : 14);
  const collectQuestionSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 16);

  const pairsCircleSize = r.s(r.isSmall ? 50 : r.isTablet ? 110 : 82);
  const pairsValueSize = r.s(r.isSmall ? 16 : r.isTablet ? 38 : 28);
  const pairsTotalSize = r.s(r.isSmall ? 8 : 11);
  const statH = r.s(r.isSmall ? 18 : r.isTablet ? 30 : 24);
  const statLabelSize = r.s(r.isSmall ? 8 : r.isTablet ? 12 : 10);
  const statValueSize = r.s(r.isSmall ? 10 : r.isTablet ? 16 : 13);
  const restartIconSize = r.s(r.isSmall ? 14 : 20);
  const restartLabelSize = r.s(r.isSmall ? 8 : 11);
  const restartBtnH = r.s(r.isSmall ? 30 : r.isTablet ? 50 : 40);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const topTitleSize = r.s(r.isSmall ? 15 : 20);

  const bannerEmojiSize = r.s(r.isSmall ? 32 : r.isTablet ? 64 : 48);
  const bannerLetterSize = r.s(r.isSmall ? 36 : r.isTablet ? 76 : 56);
  const bannerSyllSize = r.s(r.isSmall ? 20 : r.isTablet ? 38 : 28);
  const bannerDashSize = bannerSyllSize;
  const bannerPadding = r.s(r.isSmall ? 20 : r.isTablet ? 36 : 28);
  const bannerRadius = r.s(r.isSmall ? 18 : 24);
  const bannerMinW = r.s(r.isSmall ? 160 : r.isTablet ? 300 : 240);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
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

  const showWordBanner = useCallback(
    (pair: Pair, onComplete: () => void) => {
      setBannerPair(pair);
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

      Speech.stop();
      Speech.speak(`Буква ${pair.letter}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });

      let delay = 800;
      pair.syllables.forEach((syl) => {
        schedule(() => {
          Speech.speak(syl, {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.8,
          });
        }, delay);
        delay += 750;
      });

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
          setBannerPair(null);
          onComplete();
        });
      }, delay + 400);
    },
    [bannerOpacity, bannerScale, schedule],
  );

  const startNewGame = useCallback(() => {
    Speech.stop();
    playSfx('click');
    setDeck(createDeck());
    setFlipped([]);
    setMatchedPairs(new Set());
    setMoves(0);
    setAllDone(false);
    setBannerPair(null);
    checkingRef.current = false;
    schedule(() => {
      Speech.speak('Найди пары картинок', {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, 250);
  }, [schedule]);

  const handleCardTap = useCallback(
    (card: Card) => {
      if (checkingRef.current) return;
      if (flippedRef.current.includes(card.id)) return;
      if (matchedPairs.has(card.pairId)) return;

      playSfx('click');

      const newFlipped = [...flippedRef.current, card.id];
      setFlipped(newFlipped);

      if (newFlipped.length === 2) {
        checkingRef.current = true;
        setMoves((m) => m + 1);

        const [firstId, secondId] = newFlipped;
        const firstCard = deck.find((c) => c.id === firstId);
        const secondCard = deck.find((c) => c.id === secondId);

        if (!firstCard || !secondCard) {
          checkingRef.current = false;
          return;
        }

        const isMatch = firstCard.pairId === secondCard.pairId;

        if (isMatch) {
          const pair = PAIRS[firstCard.pairId];

          schedule(() => {
            playSfx('correct');
            setMatchedPairs((prev) => {
              const next = new Set(prev);
              next.add(firstCard.pairId);
              return next;
            });
            setFlipped([]);

            showWordBanner(pair, () => {
              checkingRef.current = false;
              if (matchedPairs.size + 1 === PAIRS.length) {
                playSfx('win');
                setAllDone(true);
                (async () => {
                  const total = await addStars(1);
                  setStars(total);
                })();
                schedule(() => {
                  Speech.stop();
                  Speech.speak('Ты нашёл все пары! Умница!', {
                    language: 'ru-RU',
                    pitch: 1.3,
                    rate: 1.0,
                  });
                }, 300);
              }
            });
          }, 500);
        } else {
          playSfx('wrong');
          schedule(() => {
            setFlipped([]);
            checkingRef.current = false;
          }, 900);
        }
      }
    },
    [deck, matchedPairs, schedule, showWordBanner],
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

          <Text style={[styles.topTitle, { fontSize: topTitleSize }]}>Мемори</Text>

          <View style={{ width: r.s(44) }} />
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
          {/* ЛЕВАЯ ПАНЕЛЬ */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Найдено</Text>
            <View style={[styles.collectGrid, { width: panelW }]}>
              {PAIRS.map((pair, i) => {
                const found = matchedPairs.has(i);
                return (
                  <View
                    key={i}
                    style={[
                      styles.collectCard,
                      {
                        width: collectSize,
                        height: collectSize,
                        borderRadius: r.s(8),
                        margin: r.s(2),
                        backgroundColor: found ? pair.color : APP_THEME.surfaceMuted,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: collectEmojiSize,
                        opacity: found ? 1 : 0.25,
                      }}
                    >
                      {pair.emoji}
                    </Text>
                    {found ? (
                      <Text
                        style={{
                          fontSize: collectLetterSize,
                          fontWeight: 'bold',
                          color: APP_THEME.surface,
                          marginTop: r.s(1),
                        }}
                      >
                        {pair.letter}
                      </Text>
                    ) : (
                      <Text
                        style={{
                          fontSize: collectQuestionSize,
                          fontWeight: 'bold',
                          color: APP_THEME.textMuted,
                          marginTop: r.s(1),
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

          {/* ПРАВАЯ ПАНЕЛЬ */}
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
                из {PAIRS.length}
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
                Ходы
              </Text>
              <Text
                style={{ fontSize: statValueSize, fontWeight: 'bold', color: APP_THEME.accentBlue }}
              >
                {moves}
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
              onPress={startNewGame}
              activeOpacity={0.8}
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

        {/* Баннер */}
        {bannerPair && (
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
              <Text style={{ fontSize: bannerEmojiSize }}>{bannerPair.emoji}</Text>
              <Text
                style={{
                  fontSize: bannerLetterSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentRed,
                  lineHeight: bannerLetterSize + 6,
                }}
              >
                {bannerPair.letter}
              </Text>
              <View style={styles.bannerSyllablesRow}>
                {bannerPair.syllables.map((syl, i) => (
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
                    {i < bannerPair.syllables.length - 1 && (
                      <Text
                        style={{
                          fontSize: bannerDashSize,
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
            </View>
          </Animated.View>
        )}

        {/* Победный экран */}
        {allDone && !bannerPair && (
          <View style={styles.winOverlay} pointerEvents="box-none">
            <View
              style={[
                styles.winCard,
                {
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
                Ты нашёл все пары!
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 14 : 18),
                  fontWeight: 'bold',
                  color: APP_THEME.accentGold,
                  marginBottom: r.s(10),
                }}
              >
                +1 ⭐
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
                onPress={startNewGame}
                activeOpacity={0.8}
              >
                <Text
                  style={{
                    fontSize: r.s(r.isSmall ? 13 : 16),
                    fontWeight: 'bold',
                    color: APP_THEME.surface,
                  }}
                >
                  Играть снова
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_THEME.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  restartButton: {
    backgroundColor: APP_THEME.accentRed,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },

  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  cardBackFace: {
    backgroundColor: APP_THEME.accentYellow,
  },
  cardQuestion: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
  },
  cardEmoji: {
    textAlign: 'center',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 14,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 14,
  },
  winButton: {
    backgroundColor: APP_THEME.accentGreen,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
});
