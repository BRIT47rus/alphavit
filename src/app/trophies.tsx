import React, { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';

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

  // Есть ли хоть один рекорд?
  const hasAnyRecord =
    (best.memoryMoves ?? 0) > 0 ||
    (best.gameStreak ?? 0) > 0 ||
    (best.match3Score ?? 0) > 0 ||
    (best.bubblesScore ?? 0) > 0 ||
    (best.syllablesWords ?? 0) > 0 ||
    (best.buildWords ?? 0) > 0 ||
    (best.missingLetters ?? 0) > 0 ||
    (best.traceLetters ?? 0) > 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>🏆 Трофеи</Text>
        <View style={{ width: 56 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Секция: звёзды + стрик + достижения */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>⭐</Text>
            <Text style={styles.statBig}>{stars}</Text>
            <Text style={styles.statLabel}>звёзд</Text>
          </View>

          <View style={[styles.statCard, { borderColor: '#FF6B6B' }]}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={[styles.statBig, { color: '#FF6B6B' }]}>{streak}</Text>
            <Text style={styles.statLabel}>
              {streak === 1 ? 'день' : streak < 5 ? 'дня' : 'дней'}
            </Text>
          </View>

          <View style={[styles.statCard, { borderColor: '#6BCB77' }]}>
            <Text style={styles.statEmoji}>🎖️</Text>
            <Text style={[styles.statBig, { color: '#6BCB77' }]}>
              {unlockedCount}/{totalAchievements}
            </Text>
            <Text style={styles.statLabel}>достиж.</Text>
          </View>
        </View>

        {/* Секция: личные рекорды */}
        <Text style={styles.sectionTitle}>🥇 Личные рекорды</Text>
        {hasAnyRecord ? (
          <View style={styles.recordsGrid}>
            {(best.memoryMoves ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>🎴</Text>
                <Text style={styles.recordValue}>{best.memoryMoves}</Text>
                <Text style={styles.recordLabel}>Мемори — ходов</Text>
              </View>
            )}

            {(best.gameStreak ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>🎮</Text>
                <Text style={styles.recordValue}>{best.gameStreak}</Text>
                <Text style={styles.recordLabel}>Найди букву — серия</Text>
              </View>
            )}

            {(best.match3Score ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>🧩</Text>
                <Text style={styles.recordValue}>{best.match3Score}</Text>
                <Text style={styles.recordLabel}>3 в ряд — очки</Text>
              </View>
            )}

            {(best.bubblesScore ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>🫧</Text>
                <Text style={styles.recordValue}>{best.bubblesScore}</Text>
                <Text style={styles.recordLabel}>Шарики — очки</Text>
              </View>
            )}

            {(best.syllablesWords ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>📖</Text>
                <Text style={styles.recordValue}>{best.syllablesWords}</Text>
                <Text style={styles.recordLabel}>Слогов прочитано</Text>
              </View>
            )}

            {(best.buildWords ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>🧱</Text>
                <Text style={styles.recordValue}>{best.buildWords}</Text>
                <Text style={styles.recordLabel}>Слов собрано</Text>
              </View>
            )}

            {(best.missingLetters ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>❓</Text>
                <Text style={styles.recordValue}>{best.missingLetters}</Text>
                <Text style={styles.recordLabel}>Букв угадано</Text>
              </View>
            )}

            {(best.traceLetters ?? 0) > 0 && (
              <View style={styles.recordCard}>
                <Text style={styles.recordEmoji}>✏️</Text>
                <Text style={styles.recordValue}>{best.traceLetters}</Text>
                <Text style={styles.recordLabel}>Букв обведено</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyRecords}>
            <Text style={styles.emptyRecordsText}>Играй — здесь появятся твои рекорды!</Text>
          </View>
        )}

        {/* Мини-сетка звёзд */}
        {stars > 0 && (
          <View style={styles.starsMiniGrid}>
            {Array.from({ length: displayStars }).map((_, i) => (
              <Text key={i} style={styles.starIcon}>
                ⭐
              </Text>
            ))}
            {stars > 20 && <Text style={styles.moreStars}>+{stars - 20}</Text>}
          </View>
        )}

        {/* Секция: достижения */}
        <Text style={styles.sectionTitle}>🎖️ Достижения</Text>
        <View style={styles.achievementsGrid}>
          {ACHIEVEMENTS.map((a) => {
            const isUnlocked = unlocked.has(a.id);
            return (
              <View
                key={a.id}
                style={[styles.achievementCard, isUnlocked && styles.achievementCardUnlocked]}
              >
                <Text style={[styles.achievementEmoji, { opacity: isUnlocked ? 1 : 0.25 }]}>
                  {isUnlocked ? a.emoji : '🔒'}
                </Text>
                <Text
                  style={[styles.achievementTitle, isUnlocked && styles.achievementTitleUnlocked]}
                  numberOfLines={1}
                >
                  {a.title}
                </Text>
                <Text style={styles.achievementDesc} numberOfLines={2}>
                  {a.description}
                </Text>
              </View>
            );
          })}
        </View>

        {stars === 0 && (
          <Text style={styles.emptyText}>Играй, собирай звёзды и открывай достижения!</Text>
        )}

        {stars > 0 && (
          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Text style={styles.resetText}>Сбросить звёзды</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7' },

  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  backButton: { padding: 8, width: 56, alignItems: 'center' },
  backButtonText: { fontSize: 38, color: '#4D96FF', fontWeight: 'bold', lineHeight: 40 },
  topTitle: { fontSize: 20, fontWeight: 'bold', color: '#4A4A4A' },

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 3,
    borderColor: '#FFB800',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  statEmoji: { fontSize: 28 },
  statBig: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFB800',
    marginTop: 2,
  },
  statLabel: {
    fontSize: 10,
    color: '#8A8A8A',
    marginTop: 2,
    textAlign: 'center',
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginBottom: 10,
    marginTop: 4,
  },

  // ─── Рекорды ──────────────────────────────────────────
  recordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  recordCard: {
    width: '31%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#FFD93D',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  recordEmoji: { fontSize: 22 },
  recordValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFB800',
    marginTop: 2,
  },
  recordLabel: {
    fontSize: 9,
    color: '#8A8A8A',
    textAlign: 'center',
    marginTop: 2,
    paddingHorizontal: 2,
  },
  emptyRecords: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyRecordsText: {
    fontSize: 13,
    color: '#B0A088',
    textAlign: 'center',
  },

  starsMiniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  starIcon: { fontSize: 24, margin: 2 },
  moreStars: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#B8860B',
    marginLeft: 6,
  },

  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  achievementCard: {
    width: '48%',
    backgroundColor: '#EFE7D6',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginBottom: 10,
    opacity: 0.7,
  },
  achievementCardUnlocked: {
    backgroundColor: '#FFFFFF',
    opacity: 1,
    borderWidth: 3,
    borderColor: '#FFB800',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  achievementEmoji: { fontSize: 34, marginBottom: 4 },
  achievementTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#8A8A8A',
    textAlign: 'center',
  },
  achievementTitleUnlocked: { color: '#4A4A4A' },
  achievementDesc: {
    fontSize: 10,
    color: '#A0A0A0',
    textAlign: 'center',
    marginTop: 2,
  },

  emptyText: {
    fontSize: 14,
    color: '#8A8A8A',
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 22,
  },
  resetButton: {
    alignSelf: 'center',
    marginTop: 20,
    padding: 12,
  },
  resetText: { fontSize: 13, color: '#B0B0B0' },
});
