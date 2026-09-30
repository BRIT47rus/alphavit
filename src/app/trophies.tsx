import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';

import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import {
  getStars,
  resetStars,
  getStreak,
  getUnlockedAchievements,
  ACHIEVEMENTS,
  getBestScores,
  BestScores,
} from '../utils/storage';

export default function TrophiesScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [stars, setStars] = useState(0);
  const [streak, setStreak] = useState(0);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [best, setBest] = useState<BestScores>({});

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const s = await getStars();
        setStars(s);
        const str = await getStreak();
        setStreak(str.streak);
        const ach = await getUnlockedAchievements();
        setUnlocked(ach);
        const b = await getBestScores();
        setBest(b);
      })();
    }, []),
  );

  const handleReset = async () => {
    await resetStars();
    setStars(0);
  };

  const displayStars = Math.min(stars, 20);
  const unlockedCount = unlocked.size;
  const totalAchievements = ACHIEVEMENTS.length;

  const hasAnyRecord =
    (best.memoryMoves ?? 0) > 0 ||
    (best.gameStreak ?? 0) > 0 ||
    (best.match3Score ?? 0) > 0 ||
    (best.bubblesScore ?? 0) > 0 ||
    (best.syllablesWords ?? 0) > 0 ||
    (best.buildWords ?? 0) > 0 ||
    (best.missingLetters ?? 0) > 0 ||
    (best.traceLetters ?? 0) > 0;

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);

  const backBtnSize = r.s(r.isSmall ? 26 : 32);
  const topTitleSize = r.s(r.isSmall ? 16 : 20);

  const sectionTitleSize = r.s(r.isSmall ? 14 : r.isTablet ? 22 : 18);
  const sectionMarginTop = r.s(r.isSmall ? 10 : 14);
  const sectionMarginBottom = r.s(r.isSmall ? 6 : 10);

  const statCardPaddingV = r.s(r.isSmall ? 8 : 12);
  const statEmojiSize = r.s(r.isSmall ? 20 : r.isTablet ? 40 : 28);
  const statBigSize = r.s(r.isSmall ? 18 : r.isTablet ? 38 : 26);
  const statLabelSize = r.s(r.isSmall ? 8 : r.isTablet ? 13 : 10);
  const statCardRadius = r.s(r.isSmall ? 12 : 18);
  const statMarginBottom = r.s(r.isSmall ? 10 : 16);

  const starIconSize = r.s(r.isSmall ? 16 : r.isTablet ? 36 : 24);
  const moreStarsSize = r.s(r.isSmall ? 12 : 16);
  const starsMiniPaddingV = r.s(r.isSmall ? 6 : 10);
  const starsMiniRadius = r.s(r.isSmall ? 12 : 18);

  const recordCardPaddingV = r.s(r.isSmall ? 6 : 10);
  const recordCardRadius = r.s(r.isSmall ? 10 : 14);
  const recordEmojiSize = r.s(r.isSmall ? 16 : r.isTablet ? 34 : 22);
  const recordValueSize = r.s(r.isSmall ? 14 : r.isTablet ? 30 : 20);
  const recordLabelSize = r.s(r.isSmall ? 7 : r.isTablet ? 11 : 9);
  const recordMarginBottom = r.s(r.isSmall ? 6 : 8);
  const recordBorderW = r.isSmall ? 1.5 : 2;

  const achCardPaddingV = r.s(r.isSmall ? 8 : 12);
  const achCardRadius = r.s(r.isSmall ? 10 : 16);
  const achEmojiSize = r.s(r.isSmall ? 24 : r.isTablet ? 52 : 34);
  const achTitleSize = r.s(r.isSmall ? 10 : r.isTablet ? 18 : 13);
  const achDescSize = r.s(r.isSmall ? 8 : r.isTablet ? 13 : 10);
  const achMarginBottom = r.s(r.isSmall ? 6 : 10);
  const achBorderW = r.isSmall ? 2 : 3;

  const emptyTextSize = r.s(r.isSmall ? 11 : 14);
  const resetTextSize = r.s(r.isSmall ? 11 : 13);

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
            onPress={() => router.back()}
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

          <Text style={[styles.topTitle, { fontSize: topTitleSize }]}>🏆 Трофеи</Text>

          <View style={{ width: r.s(44) }} />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: paddingH, paddingBottom: r.s(30) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* 3 карточки */}
          <View style={[styles.statsRow, { marginBottom: statMarginBottom }]}>
            <View
              style={[
                styles.statCard,
                {
                  paddingVertical: statCardPaddingV,
                  borderRadius: statCardRadius,
                  marginHorizontal: r.s(4),
                },
              ]}
            >
              <Text style={{ fontSize: statEmojiSize }}>⭐</Text>
              <Text style={[styles.statBig, { fontSize: statBigSize, marginTop: r.s(2) }]}>
                {stars}
              </Text>
              <Text style={[styles.statLabel, { fontSize: statLabelSize }]}>звёзд</Text>
            </View>

            <View
              style={[
                styles.statCard,
                {
                  paddingVertical: statCardPaddingV,
                  borderRadius: statCardRadius,
                  marginHorizontal: r.s(4),
                  borderColor: APP_THEME.accentRed,
                },
              ]}
            >
              <Text style={{ fontSize: statEmojiSize }}>🔥</Text>
              <Text
                style={[
                  styles.statBig,
                  {
                    fontSize: statBigSize,
                    marginTop: r.s(2),
                    color: APP_THEME.accentRed,
                  },
                ]}
              >
                {streak}
              </Text>
              <Text style={[styles.statLabel, { fontSize: statLabelSize }]}>
                {streak === 1 ? 'день' : streak < 5 ? 'дня' : 'дней'}
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                {
                  paddingVertical: statCardPaddingV,
                  borderRadius: statCardRadius,
                  marginHorizontal: r.s(4),
                  borderColor: APP_THEME.accentGreen,
                },
              ]}
            >
              <Text style={{ fontSize: statEmojiSize }}>🎖️</Text>
              <Text
                style={[
                  styles.statBig,
                  {
                    fontSize: statBigSize,
                    marginTop: r.s(2),
                    color: APP_THEME.accentGreen,
                  },
                ]}
              >
                {unlockedCount}/{totalAchievements}
              </Text>
              <Text style={[styles.statLabel, { fontSize: statLabelSize }]}>достиж.</Text>
            </View>
          </View>

          {/* Личные рекорды */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginBottom: sectionMarginBottom,
                marginTop: sectionMarginTop,
              },
            ]}
          >
            🥇 Личные рекорды
          </Text>
          {hasAnyRecord ? (
            <View style={styles.recordsGrid}>
              {(best.memoryMoves ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>🎴</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.memoryMoves}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Мемори — ходов
                  </Text>
                </View>
              )}

              {(best.gameStreak ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>🎮</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.gameStreak}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Найди букву — серия
                  </Text>
                </View>
              )}

              {(best.match3Score ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>🧩</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.match3Score}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    3 в ряд — очки
                  </Text>
                </View>
              )}

              {(best.bubblesScore ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>🫧</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.bubblesScore}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Шарики — очки
                  </Text>
                </View>
              )}

              {(best.syllablesWords ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>📖</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.syllablesWords}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Слогов прочитано
                  </Text>
                </View>
              )}

              {(best.buildWords ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>🧱</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.buildWords}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Слов собрано
                  </Text>
                </View>
              )}

              {(best.missingLetters ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>❓</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.missingLetters}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Букв угадано
                  </Text>
                </View>
              )}

              {(best.traceLetters ?? 0) > 0 && (
                <View
                  style={[
                    styles.recordCard,
                    {
                      paddingVertical: recordCardPaddingV,
                      borderRadius: recordCardRadius,
                      marginBottom: recordMarginBottom,
                      borderWidth: recordBorderW,
                    },
                  ]}
                >
                  <Text style={{ fontSize: recordEmojiSize }}>✏️</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.traceLetters}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Букв обведено
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View
              style={[
                styles.emptyRecords,
                {
                  paddingVertical: r.s(r.isSmall ? 12 : 16),
                  borderRadius: recordCardRadius,
                  marginBottom: statMarginBottom,
                },
              ]}
            >
              <Text style={[styles.emptyRecordsText, { fontSize: emptyTextSize }]}>
                Играй — здесь появятся твои рекорды!
              </Text>
            </View>
          )}

          {/* Мини-сетка звёзд */}
          {stars > 0 && (
            <View
              style={[
                styles.starsMiniGrid,
                {
                  paddingVertical: starsMiniPaddingV,
                  paddingHorizontal: r.s(10),
                  borderRadius: starsMiniRadius,
                  marginBottom: statMarginBottom,
                },
              ]}
            >
              {Array.from({ length: displayStars }).map((_, i) => (
                <Text key={i} style={{ fontSize: starIconSize, margin: r.s(2) }}>
                  ⭐
                </Text>
              ))}
              {stars > 20 && (
                <Text style={[styles.moreStars, { fontSize: moreStarsSize, marginLeft: r.s(6) }]}>
                  +{stars - 20}
                </Text>
              )}
            </View>
          )}

          {/* Достижения */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginBottom: sectionMarginBottom,
                marginTop: sectionMarginTop,
              },
            ]}
          >
            🎖️ Достижения
          </Text>
          <View style={styles.achievementsGrid}>
            {ACHIEVEMENTS.map((a) => {
              const isUnlocked = unlocked.has(a.id);
              return (
                <View
                  key={a.id}
                  style={[
                    styles.achievementCard,
                    {
                      paddingVertical: achCardPaddingV,
                      paddingHorizontal: r.s(8),
                      borderRadius: achCardRadius,
                      marginBottom: achMarginBottom,
                    },
                    isUnlocked && {
                      ...styles.achievementCardUnlocked,
                      borderWidth: achBorderW,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: achEmojiSize,
                      marginBottom: r.s(4),
                      opacity: isUnlocked ? 1 : 0.25,
                    }}
                  >
                    {isUnlocked ? a.emoji : '🔒'}
                  </Text>
                  <Text
                    style={[
                      styles.achievementTitle,
                      {
                        fontSize: achTitleSize,
                        color: isUnlocked ? APP_THEME.textPrimary : APP_THEME.textSecondary,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {a.title}
                  </Text>
                  <Text
                    style={[styles.achievementDesc, { fontSize: achDescSize, marginTop: r.s(2) }]}
                    numberOfLines={2}
                  >
                    {a.description}
                  </Text>
                </View>
              );
            })}
          </View>

          {stars === 0 && (
            <Text style={[styles.emptyText, { fontSize: emptyTextSize, marginTop: r.s(20) }]}>
              Играй, собирай звёзды и открывай достижения!
            </Text>
          )}

          {stars > 0 && (
            <TouchableOpacity
              style={[styles.resetButton, { marginTop: r.s(20), padding: r.s(12) }]}
              onPress={handleReset}
            >
              <Text style={[styles.resetText, { fontSize: resetTextSize }]}>Сбросить звёзды</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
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

  scrollContent: {},

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  statBig: {
    fontWeight: 'bold',
    color: APP_THEME.accentGold,
  },
  statLabel: {
    color: APP_THEME.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },

  sectionTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  recordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  recordCard: {
    width: '31%',
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderColor: APP_THEME.accentYellow,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  recordValue: {
    fontWeight: 'bold',
    color: APP_THEME.accentGold,
  },
  recordLabel: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  emptyRecords: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
  },
  emptyRecordsText: {
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },

  starsMiniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
  },
  moreStars: {
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },

  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  achievementCard: {
    width: '48%',
    backgroundColor: APP_THEME.surfaceMuted,
    alignItems: 'center',
    opacity: 0.7,
  },
  achievementCardUnlocked: {
    backgroundColor: APP_THEME.surface,
    opacity: 1,
    borderColor: APP_THEME.accentGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  achievementTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  achievementDesc: {
    color: '#A0A0A0',
    textAlign: 'center',
  },

  emptyText: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  resetButton: {
    alignSelf: 'center',
  },
  resetText: {
    color: APP_THEME.textMuted,
  },
});
