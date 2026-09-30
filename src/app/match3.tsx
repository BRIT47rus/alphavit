import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Animated } from 'react-native';
import { addStars, getStars, getBestScores, updateBestScore } from '../utils/storage';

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

function createInitialGrid(): Grid {
  for (let attempt = 0; attempt < 50; attempt++) {
    const grid: Grid = [];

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

    if (hasPossibleMoves(grid)) return grid;
  }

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
  const r = useResponsive();

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintBarH = r.s(r.isSmall ? 26 : 32);

  const panelW = r.isSmall ? r.s(72) : r.isTablet ? r.s(140) : r.s(110);

  const availW = r.width - panelW * 2 - paddingH * 2 - r.s(16);
  const availH = r.height - topBarH - hintBarH - r.s(16);

  const cellByW = availW / GRID_SIZE;
  const cellByH = availH / GRID_SIZE;
  const cellSize = Math.max(36, Math.floor(Math.min(cellByW, cellByH)));
  const cellGap = r.isSmall ? 2 : 4;

  const cellEmojiSize = Math.floor((cellSize - cellGap * 2) * 0.62);
  const collectCardH = r.isSmall ? r.s(30) : r.isTablet ? r.s(58) : r.s(46);
  const collectEmojiSize = r.s(r.isSmall ? 16 : r.isTablet ? 32 : 24);
  const collectLetterSize = r.s(r.isSmall ? 13 : r.isTablet ? 26 : 20);

  const panelTitleSize = r.s(r.isSmall ? 9 : 12);
  const progressCircleSize = r.s(r.isSmall ? 54 : r.isTablet ? 100 : 78);
  const progressValueSize = r.s(r.isSmall ? 18 : r.isTablet ? 36 : 26);
  const progressTotalSize = r.s(r.isSmall ? 8 : 10);
  const shuffleBtnH = r.s(r.isSmall ? 42 : r.isTablet ? 70 : 56);
  const shuffleIconSize = r.s(r.isSmall ? 18 : 26);
  const shuffleLabelSize = r.s(r.isSmall ? 9 : 11);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 72);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 15);
  const hintTextSize = r.s(r.isSmall ? 11 : 14);

  const bannerLetterSize = r.s(r.isSmall ? 50 : r.isTablet ? 96 : 72);
  const bannerSyllableSize = r.s(r.isSmall ? 22 : r.isTablet ? 42 : 34);
  const bannerEmojiSize = r.s(r.isSmall ? 30 : r.isTablet ? 56 : 44);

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
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        scales[rr][cc].setValue(1);
      }
    }
  }, [scales]);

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

  const processCascades = useCallback(
    (startGrid: Grid, chainLevel: number) => {
      const matched = findMatches(startGrid);

      if (matched.size === 0) {
        if (!hasPossibleMoves(startGrid)) {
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
        const [rr, cc] = key.split('-').map(Number);
        Animated.timing(scales[rr][cc], {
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
        const cleaned: Grid = startGrid.map((row, rr) =>
          row.map((tile, cc) => (matched.has(`${rr}-${cc}`) ? null : tile)),
        );
        const newGrid = applyGravity(cleaned);
        resetScales();
        setGrid(newGrid);
        schedule(() => processCascades(newGrid, chainLevel + 1), 240);
      }, 300);
    },
    [resetScales, schedule, scales, showBanner],
  );

  const handleCellPress = useCallback(
    (rr: number, cc: number) => {
      if (busyRef.current) return;

      playSfx('click');

      const sel = selectedRef.current;

      if (!sel) {
        setSelected({ r: rr, c: cc });
        return;
      }

      if (sel.r === rr && sel.c === cc) {
        setSelected(null);
        return;
      }

      if (areAdjacent(sel, { r: rr, c: cc })) {
        setSelected(null);
        busyRef.current = true;

        const currentGrid = gridRef.current;
        const swapped = swapCells(currentGrid, sel, { r: rr, c: cc });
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
        setSelected({ r: rr, c: cc });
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
                marginHorizontal: r.s(3),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>
              {isOnRecord ? '🏅 Рекорд!' : 'Очки'}
            </Text>
            <Text
              style={[
                styles.scoreValue,
                {
                  fontSize: scoreValueSize,
                  color: isOnRecord ? APP_THEME.accentGreen : APP_THEME.accentBlue,
                },
              ]}
            >
              {score}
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
              🏅 {bestScore}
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
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Звёзды</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              ⭐ {stars}
            </Text>
          </View>
        </View>

        <View style={[styles.hintBar, { height: hintBarH }]}>
          <Text style={[styles.hintText, { fontSize: hintTextSize }]}>
            Тапни на картинку, потом на соседнюю
          </Text>
        </View>

        {/* Основная зона */}
        <View style={[styles.mainArea, { paddingHorizontal: paddingH }]}>
          {/* ЛЕВАЯ ПАНЕЛЬ */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Собрано</Text>
            {TILES.map((t, i) => {
              const isCollected = collected.has(i);
              return (
                <View
                  key={i}
                  style={[
                    styles.collectCard,
                    {
                      width: panelW - r.s(12),
                      height: collectCardH,
                      borderRadius: r.s(10),
                      marginVertical: r.s(r.isSmall ? 2 : 3),
                      backgroundColor: isCollected ? t.color : APP_THEME.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.collectEmoji,
                      {
                        fontSize: collectEmojiSize,
                        marginRight: r.s(5),
                        opacity: isCollected ? 1 : 0.25,
                      },
                    ]}
                  >
                    {t.emoji}
                  </Text>
                  <Text
                    style={[
                      styles.collectLetter,
                      {
                        fontSize: collectLetterSize,
                        color: isCollected ? APP_THEME.surface : APP_THEME.textMuted,
                      },
                    ]}
                  >
                    {t.letter}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* ЦЕНТР — игровое поле */}
          <View style={styles.gridArea}>
            <View
              style={[
                styles.gridWrapper,
                {
                  padding: cellGap,
                  borderRadius: r.s(16),
                },
              ]}
            >
              {grid.map((row, rowIdx) => (
                <View key={rowIdx} style={styles.gridRow}>
                  {row.map((tileIdx, colIdx) => {
                    const isSelected = selected?.r === rowIdx && selected?.c === colIdx;
                    const tile = tileIdx !== null ? TILES[tileIdx] : null;
                    return (
                      <Animated.View
                        key={colIdx}
                        style={[
                          styles.cellWrap,
                          {
                            width: cellSize,
                            height: cellSize,
                            transform: [{ scale: scales[rowIdx][colIdx] }],
                          },
                        ]}
                      >
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => handleCellPress(rowIdx, colIdx)}
                          style={[
                            styles.cell,
                            {
                              width: cellSize - cellGap * 2,
                              height: cellSize - cellGap * 2,
                              borderRadius: (cellSize - cellGap * 2) * 0.25,
                              backgroundColor: tile ? tile.color : APP_THEME.surfaceMuted,
                            },
                            isSelected && styles.cellSelected,
                          ]}
                        >
                          {tile && (
                            <Text style={[styles.cellEmoji, { fontSize: cellEmojiSize }]}>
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

          {/* ПРАВАЯ ПАНЕЛЬ */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>До звезды</Text>

            <View
              style={[
                styles.progressCircle,
                {
                  width: progressCircleSize,
                  height: progressCircleSize,
                  borderRadius: progressCircleSize / 2,
                  borderWidth: r.isSmall ? 3 : 4,
                  marginBottom: r.s(6),
                },
              ]}
            >
              <Text
                style={[
                  styles.progressValue,
                  { fontSize: progressValueSize, lineHeight: progressValueSize + 2 },
                ]}
              >
                {starProgress}
              </Text>
              <Text style={[styles.progressTotal, { fontSize: progressTotalSize }]}>
                из {STARS_PER_MATCH}
              </Text>
            </View>

            <View
              style={[
                styles.progressBarBg,
                {
                  width: panelW - r.s(24),
                  height: r.s(6),
                  borderRadius: r.s(3),
                  marginBottom: r.s(10),
                },
              ]}
            >
              <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            </View>

            <TouchableOpacity
              style={[
                styles.shuffleButton,
                {
                  width: panelW - r.s(12),
                  height: shuffleBtnH,
                  borderRadius: r.s(14),
                },
              ]}
              onPress={handleShuffle}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: shuffleIconSize }}>🔀</Text>
              <Text
                style={[styles.shuffleLabel, { fontSize: shuffleLabelSize, marginTop: r.s(1) }]}
              >
                Мешать
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Баннер */}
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
            <View
              style={[
                styles.bannerCard,
                {
                  paddingHorizontal: r.s(24),
                  paddingVertical: r.s(16),
                  borderRadius: r.s(22),
                  minWidth: r.s(180),
                  borderWidth: 4,
                },
              ]}
            >
              <Text
                style={[
                  styles.bannerLetter,
                  {
                    fontSize: bannerLetterSize,
                    lineHeight: bannerLetterSize + 8,
                  },
                ]}
              >
                {bannerTile.letter}
              </Text>
              <View style={styles.bannerSyllablesRow}>
                {bannerTile.syllables.map((syl, i) => (
                  <React.Fragment key={i}>
                    <Text style={[styles.bannerSyllable, { fontSize: bannerSyllableSize }]}>
                      {syl}
                    </Text>
                    {i < bannerTile.syllables.length - 1 && (
                      <Text
                        style={[
                          styles.bannerDash,
                          {
                            fontSize: bannerSyllableSize,
                            marginHorizontal: r.s(5),
                          },
                        ]}
                      >
                        ·
                      </Text>
                    )}
                  </React.Fragment>
                ))}
              </View>
              <Text style={[styles.bannerEmoji, { fontSize: bannerEmojiSize, marginTop: r.s(4) }]}>
                {bannerTile.emoji}
              </Text>
            </View>
          </Animated.View>
        )}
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
  scoreValue: { fontWeight: 'bold' },

  hintBar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: { color: APP_THEME.textSecondary },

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
    color: APP_THEME.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },

  collectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  collectEmoji: {},
  collectLetter: { fontWeight: 'bold' },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridWrapper: {
    backgroundColor: APP_THEME.surface,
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
    borderColor: APP_THEME.surface,
    transform: [{ scale: 1.08 }],
  },
  cellEmoji: { textAlign: 'center' },

  progressCircle: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: APP_THEME.accentYellow,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  progressValue: {
    fontWeight: 'bold',
    color: APP_THEME.accentGold,
  },
  progressTotal: { color: APP_THEME.textSecondary },

  progressBarBg: {
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentYellow,
  },

  shuffleButton: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },
  shuffleLabel: {
    color: APP_THEME.textSecondary,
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
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 12,
    borderColor: APP_THEME.accentGold,
  },
  bannerLetter: {
    fontWeight: 'bold',
    color: APP_THEME.accentRed,
  },
  bannerSyllablesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  bannerSyllable: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    letterSpacing: 1,
  },
  bannerDash: {
    fontWeight: 'bold',
    color: APP_THEME.textMuted,
  },
  bannerEmoji: {},
});
