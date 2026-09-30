import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { addStars, getStars } from '../utils/storage';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  Animated,
} from 'react-native';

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

// ─── Геометрия ───────────────────────────────────────────
const COLS = 4;
const ROWS = 3;
const TOP_BAR_HEIGHT = 44;
const PANEL_W = 88;
const GAP = 6;
const SIDE_PADDING = 6;
const BOTTOM_PADDING = 6;

// ─── Карточка ────────────────────────────────────────────
type CardViewProps = {
  card: Card;
  isFaceUp: boolean;
  isMatched: boolean;
  onPress: () => void;
  size: number;
};

function CardView({ card, isFaceUp, isMatched, onPress, size }: CardViewProps) {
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
      style={{ width: size, height: size, margin: GAP / 2 }}
    >
      <View style={{ width: size, height: size, position: 'relative' }}>
        <Animated.View
          style={[
            styles.cardFace,
            styles.cardBackFace,
            {
              width: size,
              height: size,
              transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
            },
          ]}
        >
          <Text style={[styles.cardQuestion, { fontSize: size * 0.5 }]}>?</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.cardFace,
            {
              width: size,
              height: size,
              backgroundColor: isMatched ? '#6BCB77' : card.color,
              transform: [{ perspective: 1000 }, { rotateY: backRotate }],
            },
          ]}
        >
          <Text style={[styles.cardEmoji, { fontSize: size * 0.6 }]}>{card.emoji}</Text>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Основной экран ──────────────────────────────────────
export default function MemoryScreen() {
  const router = useRouter();
  const { width: SCREEN_W, height: SCREEN_H } = useWindowDimensions();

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

  // ─── Расчёт размера карточки ──────────────────────────
  const availW = SCREEN_W - PANEL_W * 2 - SIDE_PADDING * 2 - 16;
  const availH = SCREEN_H - TOP_BAR_HEIGHT - BOTTOM_PADDING;

  const byW = (availW - (COLS - 1) * GAP) / COLS - 2;
  const byH = (availH - (ROWS - 1) * GAP) / ROWS - 2;

  const CARD_SIZE = Math.max(36, Math.floor(Math.min(byW, byH)));

  useFocusEffect(
    useCallback(() => {
      // Обновляем настройки звука при входе на экран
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
    playSfx('click'); // ← звук при нажатии «Заново»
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

      // ─── ЗВУК: тап по карточке ───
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
            // ─── ЗВУК: правильно ───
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
                // ─── ЗВУК: победа ───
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
          // ─── ЗВУК: неправильно ───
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

  const collectSize = (PANEL_W - 10) / 2;

  // Разбиваем колоду на строки по 4 карточки
  const rowsOfCards: Card[][] = [];
  for (let i = 0; i < deck.length; i += COLS) {
    rowsOfCards.push(deck.slice(i, i + COLS));
  }

  return (
    <View style={styles.container}>
      {/* Верхняя панель */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>

        <View style={styles.titleBlock}>
          <Text style={styles.topTitle}>Мемори</Text>
        </View>

        <View style={{ width: 56 }} />
      </View>

      <View style={styles.mainArea}>
        {/* ЛЕВАЯ ПАНЕЛЬ */}
        <View style={[styles.sidePanel, { width: PANEL_W }]}>
          <Text style={styles.panelTitle}>Найдено</Text>
          <View style={[styles.collectGrid, { width: PANEL_W }]}>
            {PAIRS.map((pair, i) => {
              const found = matchedPairs.has(i);
              return (
                <View
                  key={i}
                  style={[
                    styles.collectCard,
                    {
                      backgroundColor: found ? pair.color : '#EFE7D6',
                      width: collectSize,
                      height: collectSize,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.collectEmoji,
                      { opacity: found ? 1 : 0.25, fontSize: collectSize * 0.42 },
                    ]}
                  >
                    {pair.emoji}
                  </Text>
                  {found ? (
                    <Text style={[styles.collectLetter, { fontSize: collectSize * 0.26 }]}>
                      {pair.letter}
                    </Text>
                  ) : (
                    <Text style={[styles.collectQuestion, { fontSize: collectSize * 0.3 }]}>?</Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* ЦЕНТР: игровое поле, 3 строки по 4 карточки */}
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
                      size={CARD_SIZE}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* ПРАВАЯ ПАНЕЛЬ */}
        <View style={[styles.sidePanel, { width: PANEL_W }]}>
          <Text style={styles.panelTitle}>Прогресс</Text>

          <View style={styles.pairsCircle}>
            <Text style={styles.pairsValue}>{matchedPairs.size}</Text>
            <Text style={styles.pairsTotal}>из {PAIRS.length}</Text>
          </View>

          <View style={[styles.statRow, { width: PANEL_W - 12 }]}>
            <Text style={styles.statLabel}>Ходы</Text>
            <Text style={styles.statValue}>{moves}</Text>
          </View>

          <View style={[styles.statRow, { width: PANEL_W - 12 }]}>
            <Text style={styles.statLabel}>Звёзды</Text>
            <Text style={[styles.statValue, { color: '#B8860B' }]}>⭐ {stars}</Text>
          </View>

          <TouchableOpacity
            style={[styles.restartButton, { width: PANEL_W - 12 }]}
            onPress={startNewGame}
            activeOpacity={0.8}
          >
            <Text style={styles.restartIcon}>🔄</Text>
            <Text style={styles.restartLabel}>Заново</Text>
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
          <View style={styles.bannerCard}>
            <Text style={styles.bannerEmoji}>{bannerPair.emoji}</Text>
            <Text style={styles.bannerLetter}>{bannerPair.letter}</Text>
            <View style={styles.bannerSyllablesRow}>
              {bannerPair.syllables.map((syl, i) => (
                <React.Fragment key={i}>
                  <Text style={styles.bannerSyllable}>{syl}</Text>
                  {i < bannerPair.syllables.length - 1 && <Text style={styles.bannerDash}>·</Text>}
                </React.Fragment>
              ))}
            </View>
          </View>
        </Animated.View>
      )}

      {/* Победный экран */}
      {allDone && !bannerPair && (
        <View style={styles.winOverlay} pointerEvents="box-none">
          <View style={styles.winCard}>
            <Text style={styles.winEmoji}>🎉</Text>
            <Text style={styles.winText}>Ты нашёл все пары!</Text>
            <Text style={styles.winStars}>+1 ⭐</Text>
            <TouchableOpacity style={styles.winButton} onPress={startNewGame} activeOpacity={0.8}>
              <Text style={styles.winButtonText}>Играть снова</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8E7',
  },

  topBar: {
    height: TOP_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  backButton: {
    width: 56,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 30,
    color: '#4D96FF',
    fontWeight: 'bold',
    lineHeight: 32,
  },
  titleBlock: {
    flex: 1,
    alignItems: 'center',
  },
  topTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A4A4A',
  },

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIDE_PADDING,
    paddingBottom: BOTTOM_PADDING,
  },

  sidePanel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8A8A8A',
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
    borderRadius: 10,
    margin: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  collectEmoji: {},
  collectLetter: {
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 1,
  },
  collectQuestion: {
    fontWeight: 'bold',
    color: '#B0A088',
    marginTop: 1,
  },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#6BCB77',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  pairsValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6BCB77',
    lineHeight: 20,
  },
  pairsTotal: { fontSize: 9, color: '#8A8A8A' },

  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginVertical: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statLabel: { fontSize: 10, color: '#8A8A8A', fontWeight: '600' },
  statValue: { fontSize: 12, fontWeight: 'bold', color: '#4D96FF' },

  restartButton: {
    marginTop: 5,
    paddingVertical: 6,
    backgroundColor: '#FF6B6B',
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  restartIcon: { fontSize: 16 },
  restartLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 1,
  },

  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderRadius: 10,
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
    backgroundColor: '#FFD93D',
  },
  cardQuestion: {
    color: '#FFFFFF',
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
    paddingHorizontal: 32,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    alignItems: 'center',
    minWidth: 200,
    borderWidth: 4,
    borderColor: '#FFB800',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 14,
  },
  bannerEmoji: {
    fontSize: 44,
    marginBottom: 2,
  },
  bannerLetter: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FF6B6B',
    lineHeight: 52,
  },
  bannerSyllablesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  bannerSyllable: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4A4A4A',
    letterSpacing: 1,
  },
  bannerDash: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#B0B0B0',
    marginHorizontal: 4,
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
    paddingHorizontal: 40,
    paddingVertical: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    alignItems: 'center',
    minWidth: 260,
    borderWidth: 4,
    borderColor: '#FFB800',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 14,
  },
  winEmoji: { fontSize: 56, marginBottom: 4 },
  winText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginBottom: 6,
  },
  winStars: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFB800',
    marginBottom: 12,
  },
  winButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: '#6BCB77',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  winButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
