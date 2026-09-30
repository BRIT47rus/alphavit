import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { addStars, getBestScores, getStars, updateBestScore } from '../utils/storage';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';

// ─── Игровые элементы ────────────────────────────────────
type TileType = {
  emoji: string;
  letter: string;
  syllables: string[];
  color: string;
};

const TILES: TileType[] = [
  { emoji: '🍉', letter: 'А', syllables: ['АР', 'БУЗ'], color: '#FF6B6B' },
  { emoji: '🍌', letter: 'Б', syllables: ['БА', 'НАН'], color: '#FFB800' },
  { emoji: '🏠', letter: 'Д', syllables: ['ДОМ'], color: '#4D96FF' },
  { emoji: '🌙', letter: 'Л', syllables: ['ЛУ', 'НА'], color: '#A66DD4' },
  { emoji: '🌲', letter: 'Е', syllables: ['ЕЛЬ'], color: '#6BCB77' },
];

const GRID_SIZE = 4;
const MATCH_MIN = 3;
const STARS_PER_MATCH = 8;

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const TOP_BAR_HEIGHT = 56;
const HINT_HEIGHT = 36;
const PANEL_W = 110;

const GRID_AVAIL_H = SCREEN_H - TOP_BAR_HEIGHT - HINT_HEIGHT - 20;
const GRID_AVAIL_W = SCREEN_W - PANEL_W * 2 - 40;
const CELL_SIZE = Math.floor(Math.min(GRID_AVAIL_H / GRID_SIZE, GRID_AVAIL_W / GRID_SIZE));

type Grid = (number | null)[][];
type CellPos = { r: number; c: number };

function randomIndex(): number {
  return Math.floor(Math.random() * TILES.length);
}

function swapCells(grid: Grid, a: CellPos, b: CellPos): Grid {
  const copy = grid.map((row) => [...row]);
  const tmp = copy[a.r][a.c];
  copy[a.r][a.c] = copy[b.r][b.c];
  copy[b.r][b.c] = tmp;
  return copy;
}

function findMatches(grid: Grid): Set<string> {
  const matched = new Set<string>();

  for (let r = 0; r < GRID_SIZE; r++) {
    let runStart = 0;
    for (let c = 1; c <= GRID_SIZE; c++) {
      const same = c < GRID_SIZE && grid[r][c] !== null && grid[r][c] === grid[r][runStart];
      if (!same) {
        if (c - runStart >= MATCH_MIN && grid[r][runStart] !== null) {
          for (let k = runStart; k < c; k++) matched.add(`${r}-${k}`);
        }
        runStart = c;
      }
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let runStart = 0;
    for (let r = 1; r <= GRID_SIZE; r++) {
      const same = r < GRID_SIZE && grid[r][c] !== null && grid[r][c] === grid[runStart][c];
      if (!same) {
        if (r - runStart >= MATCH_MIN && grid[runStart][c] !== null) {
          for (let k = runStart; k < r; k++) matched.add(`${k}-${c}`);
        }
        runStart = r;
      }
    }
  }

  return matched;
}

function applyGravity(grid: Grid): Grid {
  const newGrid: Grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        newGrid[writeRow][c] = grid[r][c];
        writeRow--;
      }
    }
    for (let r = writeRow; r >= 0; r--) {
      newGrid[r][c] = randomIndex();
    }
  }

  return newGrid;
}

function areAdjacent(a: CellPos, b: CellPos): boolean {
  const dr = Math.abs(a.r - b.r);
  const dc = Math.abs(a.c - b.c);
  return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
}

function hasPossibleMoves(grid: Grid): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c < GRID_SIZE - 1) {
        const swapped = swapCells(grid, { r, c }, { r, c: c + 1 });
        if (findMatches(swapped).size > 0) return true;
      }
      if (r < GRID_SIZE - 1) {
        const swapped = swapCells(grid, { r, c }, { r: r + 1, c });
        if (findMatches(swapped).size > 0) return true;
      }
    }
  }
  return false;
}

// ─── Генерация поля БЕЗ готовых троек и С ГАРАНТИРОВАННЫМ ходом ──
function createInitialGrid(): Grid {
  // Пробуем до 50 раз, пока не получим «живое» поле
  for (let attempt = 0; attempt < 50; attempt++) {
    const grid: Grid = [];

    // 1. Генерируем поле без уже собранных троек
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: (number | null)[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        let tile = randomIndex();
        let tries = 0;
        while (tries < 30) {
          const hMatch = c >= 2 && row[c - 1] === tile && row[c - 2] === tile;
          const vMatch = r >= 2 && grid[r - 1]?.[c] === tile && grid[r - 2]?.[c] === tile;
          if (!hMatch && !vMatch) break;
          tile = randomIndex();
          tries++;
        }
        row.push(tile);
      }
      grid.push(row);
    }

    // 2. Проверяем, что есть хотя бы один возможный ход
    if (hasPossibleMoves(grid)) {
      return grid;
    }
  }

  // Резервный вариант — если 50 раз не повезло (крайне маловероятно)
  return [
    [0, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 3, 0, 1],
    [3, 0, 1, 2],
  ];
}

function firstTileInMatches(grid: Grid, matched: Set<string>): number | null {
  for (const key of matched) {
    const [r, c] = key.split('-').map(Number);
    const t = grid[r][c];
    if (t !== null && t !== undefined) return t;
  }
  return null;
}

export default function Match3Screen() {
  const router = useRouter();

  const [grid, setGrid] = useState<Grid>(() => createInitialGrid());
  const [selected, setSelected] = useState<CellPos | null>(null);
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);
  const [bannerTile, setBannerTile] = useState<TileType | null>(null);
  const [starProgress, setStarProgress] = useState(0);
  const [collected, setCollected] = useState<Set<number>>(new Set());
  const [bestScore, setBestScore] = useState(0);

  const scalesRef = useRef<Animated.Value[][] | null>(null);
  if (scalesRef.current === null) {
    scalesRef.current = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => new Animated.Value(1)),
    );
  }
  const scales = scalesRef.current!;

  const bannerOpacity = useRef(new Animated.Value(0)).current;
  const bannerScale = useRef(new Animated.Value(0.6)).current;

  const gridRef = useRef(grid);
  gridRef.current = grid;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const busyRef = useRef(false);
  const matchedCountRef = useRef(0);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setBestScore(b.match3Score ?? 0));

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

  const resetScales = useCallback(() => {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        scales[r][c].setValue(1);
      }
    }
  }, [scales]);

  // ─── Баннер ────────────────────────────────────────────
  const showBanner = useCallback(
    (tile: TileType) => {
      Speech.stop();
      setBannerTile(tile);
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

      Speech.speak(`Буква ${tile.letter}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
      let delay = 800;
      tile.syllables.forEach((syl) => {
        schedule(() => {
          Speech.speak(syl, {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.8,
          });
        }, delay);
        delay += 700;
      });

      schedule(() => {
        Animated.parallel([
          Animated.timing(bannerOpacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(bannerScale, {
            toValue: 0.6,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => setBannerTile(null));
      }, 2000);
    },
    [bannerOpacity, bannerScale, schedule],
  );

  // ─── Каскады ───────────────────────────────────────────
  const processCascades = useCallback(
    (startGrid: Grid, chainLevel: number) => {
      const matched = findMatches(startGrid);

      if (matched.size === 0) {
        // Нет совпадений — проверяем, есть ли ходы
        if (!hasPossibleMoves(startGrid)) {
          // Поле «мёртвое» — генерируем новое
          schedule(() => {
            resetScales();
            setGrid(createInitialGrid());
            busyRef.current = false;
          }, 400);
        } else {
          busyRef.current = false;
        }
        return;
      }

      playSfx('pop');
      if (chainLevel > 0) {
        schedule(() => playSfx('star'), 120);
      }

      if (chainLevel === 0) {
        const tileIdx = firstTileInMatches(startGrid, matched);
        if (tileIdx !== null) {
          showBanner(TILES[tileIdx]);
          setCollected((prev) => {
            if (prev.has(tileIdx)) return prev;
            const next = new Set(prev);
            next.add(tileIdx);
            return next;
          });
        }
      }

      matched.forEach((key) => {
        const [r, c] = key.split('-').map(Number);
        Animated.timing(scales[r][c], {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }).start();
      });

      const points = matched.size * (chainLevel + 1);

      setScore((prevScore) => {
        const newScore = prevScore + points;
        updateBestScore('match3Score', newScore, 'max').then((result) => {
          if (result.updated) setBestScore(result.current);
        });
        return newScore;
      });

      const beforeStars = Math.floor(matchedCountRef.current / STARS_PER_MATCH);
      matchedCountRef.current += matched.size;
      const afterStars = Math.floor(matchedCountRef.current / STARS_PER_MATCH);
      setStarProgress(matchedCountRef.current % STARS_PER_MATCH);
      if (afterStars > beforeStars) {
        const gained = afterStars - beforeStars;
        playSfx('star');
        (async () => {
          const total = await addStars(gained);
          setStars(total);
        })();
      }

      schedule(() => {
        const cleaned: Grid = startGrid.map((row, r) =>
          row.map((tile, c) => (matched.has(`${r}-${c}`) ? null : tile)),
        );
        const newGrid = applyGravity(cleaned);
        resetScales();
        setGrid(newGrid);
        schedule(() => processCascades(newGrid, chainLevel + 1), 240);
      }, 300);
    },
    [resetScales, schedule, scales, showBanner],
  );

  // ─── Тап по клетке ─────────────────────────────────────
  const handleCellPress = useCallback(
    (r: number, c: number) => {
      if (busyRef.current) return;

      playSfx('click');

      const sel = selectedRef.current;

      if (!sel) {
        setSelected({ r, c });
        return;
      }

      if (sel.r === r && sel.c === c) {
        setSelected(null);
        return;
      }

      if (areAdjacent(sel, { r, c })) {
        setSelected(null);
        busyRef.current = true;

        const currentGrid = gridRef.current;
        const swapped = swapCells(currentGrid, sel, { r, c });
        setGrid(swapped);

        const matched = findMatches(swapped);

        if (matched.size === 0) {
          playSfx('wrong');
          schedule(() => {
            setGrid(currentGrid);
            busyRef.current = false;
          }, 300);
        } else {
          schedule(() => processCascades(swapped, 0), 150);
        }
      } else {
        setSelected({ r, c });
      }
    },
    [processCascades, schedule],
  );

  const handleShuffle = useCallback(() => {
    if (busyRef.current) return;
    playSfx('click');
    busyRef.current = true;
    resetScales();
    setGrid(createInitialGrid());
    setSelected(null);
    setTimeout(() => {
      busyRef.current = false;
    }, 200);
  }, [resetScales]);

  const progressPercent = Math.round((starProgress / STARS_PER_MATCH) * 100);

  const isOnRecord = score > 0 && score >= bestScore && score > 0;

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
          <Text style={styles.scoreLabel}>
            {isOnRecord && score > bestScore - 1 ? '🏅 Рекорд!' : 'Очки'}
          </Text>
          <Text style={[styles.scoreValue, isOnRecord && { color: '#6BCB77' }]}>{score}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Рекорд</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>🏅 {bestScore}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Звёзды</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>⭐ {stars}</Text>
        </View>
      </View>

      <View style={styles.hintBar}>
        <Text style={styles.hintText}>Тапни на картинку, потом на соседнюю</Text>
      </View>

      <View style={styles.mainArea}>
        {/* ЛЕВАЯ ПАНЕЛЬ: коллекция */}
        <View style={styles.sidePanel}>
          <Text style={styles.panelTitle}>Собрано</Text>
          {TILES.map((t, i) => {
            const isCollected = collected.has(i);
            return (
              <View
                key={i}
                style={[styles.collectCard, { backgroundColor: isCollected ? t.color : '#EFE7D6' }]}
              >
                <Text style={[styles.collectEmoji, { opacity: isCollected ? 1 : 0.25 }]}>
                  {t.emoji}
                </Text>
                <Text
                  style={[styles.collectLetter, { color: isCollected ? '#FFFFFF' : '#B0A088' }]}
                >
                  {t.letter}
                </Text>
              </View>
            );
          })}
        </View>

        {/* ЦЕНТР: игровое поле */}
        <View style={styles.gridArea}>
          <View style={styles.gridWrapper}>
            {grid.map((row, r) => (
              <View key={r} style={styles.gridRow}>
                {row.map((tileIdx, c) => {
                  const isSelected = selected?.r === r && selected?.c === c;
                  const tile = tileIdx !== null ? TILES[tileIdx] : null;
                  return (
                    <Animated.View
                      key={c}
                      style={[
                        styles.cellWrap,
                        {
                          width: CELL_SIZE,
                          height: CELL_SIZE,
                          transform: [{ scale: scales[r][c] }],
                        },
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => handleCellPress(r, c)}
                        style={[
                          styles.cell,
                          {
                            width: CELL_SIZE - 6,
                            height: CELL_SIZE - 6,
                            borderRadius: (CELL_SIZE - 6) * 0.25,
                            backgroundColor: tile ? tile.color : '#EEE',
                          },
                          isSelected && styles.cellSelected,
                        ]}
                      >
                        {tile && (
                          <Text style={[styles.cellEmoji, { fontSize: (CELL_SIZE - 6) * 0.62 }]}>
                            {tile.emoji}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </Animated.View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* ПРАВАЯ ПАНЕЛЬ: прогресс + shuffle */}
        <View style={styles.sidePanel}>
          <Text style={styles.panelTitle}>До звезды</Text>

          <View style={styles.progressCircleWrap}>
            <View style={styles.progressCircle}>
              <Text style={styles.progressValue}>{starProgress}</Text>
              <Text style={styles.progressTotal}>из {STARS_PER_MATCH}</Text>
            </View>
          </View>

          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>

          <TouchableOpacity
            style={styles.shuffleButton}
            onPress={handleShuffle}
            activeOpacity={0.8}
          >
            <Text style={styles.shuffleIcon}>🔀</Text>
            <Text style={styles.shuffleLabel}>Мешать</Text>
          </TouchableOpacity>
        </View>
      </View>

      {bannerTile && (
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
            <Text style={styles.bannerLetter}>{bannerTile.letter}</Text>
            <View style={styles.bannerSyllablesRow}>
              {bannerTile.syllables.map((syl, i) => (
                <React.Fragment key={i}>
                  <Text style={styles.bannerSyllable}>{syl}</Text>
                  {i < bannerTile.syllables.length - 1 && <Text style={styles.bannerDash}>·</Text>}
                </React.Fragment>
              ))}
            </View>
            <Text style={styles.bannerEmoji}>{bannerTile.emoji}</Text>
          </View>
        </Animated.View>
      )}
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
    paddingHorizontal: 12,
  },
  backButton: { padding: 8, width: 56, alignItems: 'center' },
  backButtonText: { fontSize: 38, color: '#4D96FF', fontWeight: 'bold', lineHeight: 40 },

  scoreBox: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minWidth: 75,
    marginHorizontal: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { fontSize: 10, color: '#8A8A8A' },
  scoreValue: { fontSize: 15, fontWeight: 'bold', color: '#4D96FF' },

  hintBar: {
    height: HINT_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: { fontSize: 14, color: '#8A8A8A' },

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },

  sidePanel: {
    width: PANEL_W,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontSize: 12,
    color: '#8A8A8A',
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },

  collectCard: {
    width: PANEL_W - 20,
    height: 46,
    borderRadius: 12,
    marginVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  collectEmoji: { fontSize: 24, marginRight: 6 },
  collectLetter: { fontSize: 20, fontWeight: 'bold' },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  gridWrapper: {
    padding: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  gridRow: { flexDirection: 'row' },
  cellWrap: { justifyContent: 'center', alignItems: 'center' },
  cell: { justifyContent: 'center', alignItems: 'center' },
  cellSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.08 }],
  },
  cellEmoji: { textAlign: 'center' },

  progressCircleWrap: {
    marginBottom: 10,
  },
  progressCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFD93D',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  progressValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFB800',
    lineHeight: 28,
  },
  progressTotal: { fontSize: 10, color: '#8A8A8A' },

  progressBarBg: {
    width: PANEL_W - 24,
    height: 8,
    backgroundColor: '#EFE7D6',
    borderRadius: 4,
    marginBottom: 14,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFD93D',
    borderRadius: 4,
  },

  shuffleButton: {
    width: PANEL_W - 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },
  shuffleIcon: { fontSize: 26 },
  shuffleLabel: {
    fontSize: 11,
    color: '#8A8A8A',
    marginTop: 2,
    fontWeight: '600',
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
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    alignItems: 'center',
    minWidth: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 12,
    borderWidth: 4,
    borderColor: '#FFB800',
  },
  bannerLetter: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#FF6B6B',
    lineHeight: 80,
  },
  bannerSyllablesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  bannerSyllable: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#4A4A4A',
    letterSpacing: 1,
  },
  bannerDash: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#B0B0B0',
    marginHorizontal: 6,
  },
  bannerEmoji: {
    fontSize: 44,
    marginTop: 6,
  },
});
