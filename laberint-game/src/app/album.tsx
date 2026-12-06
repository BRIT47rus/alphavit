import React, { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  loadCompleted,
  loadBonusFishTotal,
  loadBonusShieldTotal,
  loadVoiceEnabled,
  loadDifficulty,
  loadDogEnabled,
  loadHintsEnabled,
  loadMagnetEnabled,
  loadMazeTheme,
} from '../utils/storage';
import { playSfx } from '../utils/sounds';
import { playWordVoice } from '../utils/voice';
import { APP_THEME } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

export default function AlbumScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [fishTotal, setFishTotal] = useState(0);
  const [shieldTotal, setShieldTotal] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadCompleted().then((list) => {
        if (alive) setCompleted(new Set(list));
      });
      void loadBonusFishTotal().then((n) => { if (alive) setFishTotal(n); });
      void loadBonusShieldTotal().then((n) => { if (alive) setShieldTotal(n); });
      return () => { alive = false; };
    }, []),
  );

  if (!unlocked) return null;

  const earned = completed.size;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <View style={[styles.topBar, { paddingHorizontal: r.padding }]}>
          <BackButton size={r.s(r.isSmall ? 40 : 46)} />
          <Text style={styles.title}>🏆 Альбом слов</Text>
          <View style={{ width: r.s(r.isSmall ? 40 : 46) }} />
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryBig}>⭐ {earned}/{LEVELS.length}</Text>
            <Text style={styles.summaryText}>Собирай слова в лабиринте — и они попадут в альбом!</Text>
            <View style={styles.medalsRow}>
              {[
                { n: 5, icon: '🥉', label: '5 слов' },
                { n: 15, icon: '🥈', label: '15 слов' },
                { n: 30, icon: '🥇', label: 'Все слова' },
              ].map((m) => {
                const on = earned >= m.n;
                return (
                  <View key={m.n} style={[styles.medal, on ? styles.medalOn : styles.medalOff]}>
                    <Text style={styles.medalIcon}>{m.icon}</Text>
                    <Text style={[styles.medalText, on && styles.medalTextOn]}>{m.label}</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.stickersRow}>
              <View style={styles.stickerCard}>
                <Text style={styles.stickerIcon}>🐟</Text>
                <Text style={styles.stickerValue}>{fishTotal}</Text>
                <Text style={styles.stickerLabel}>рыбок</Text>
              </View>
              <View style={styles.stickerCard}>
                <Text style={styles.stickerIcon}>🫧</Text>
                <Text style={styles.stickerValue}>{shieldTotal}</Text>
                <Text style={styles.stickerLabel}>щитов</Text>
              </View>
              <View style={[styles.stickerCard, earned >= 10 ? styles.stickerCardOn : null]}>
                <Text style={styles.stickerIcon}>🌟</Text>
                <Text style={styles.stickerValue}>{earned >= 10 ? 'есть' : '10'}</Text>
                <Text style={styles.stickerLabel}>{earned >= 10 ? 'супер-наклейка' : 'слов до наклейки'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.grid}>
            {LEVELS.map((level) => {
              const done = completed.has(level.slug);
              const art = WORD_ART[level.slug] ?? {};
              const tint = LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight;
              const ink = LETTER_INK[level.letter] ?? APP_THEME.accentBlueDark;
              return (
                <Pressable
                  key={level.slug}
                  onPress={async () => {
                    playSfx('click');
                    const [voice, difficulty, dog, hints, magnet, theme] = await Promise.all([
                      loadVoiceEnabled(),
                      loadDifficulty(),
                      loadDogEnabled(),
                      loadHintsEnabled(),
                      loadMagnetEnabled(),
                      loadMazeTheme(),
                    ]);
                    if (done) {
                      if (voice) playWordVoice(level.slug);
                      return;
                    }
                    router.push({
                      pathname: '/maze',
                      params: {
                        slug: level.slug,
                        difficulty,
                        dog: dog ? '1' : '0',
                        voice: voice ? '1' : '0',
                        hints: hints ? '1' : '0',
                        magnet: magnet ? '1' : '0',
                        theme,
                      },
                    });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={done ? `Слово ${level.word}, собрано` : `Слово ${level.word}, ещё не собрано. Пройти уровень`}
                  style={[CARD_STYLES.base, styles.card, !done && styles.cardLocked]}
                >
                  <View style={[styles.letterBadge, { backgroundColor: tint }]}>
                    <Text style={[styles.letterBadgeText, { color: ink }]}>{level.letter}</Text>
                  </View>
                  {done ? (
                    art.image ? (
                      <Image source={art.image} style={styles.art} resizeMode="contain" accessibilityIgnoresInvertColors />
                    ) : (
                      <Text style={styles.emoji}>{art.emoji ?? '🌟'}</Text>
                    )
                  ) : (
                    <Text style={styles.lock}>🔒</Text>
                  )}
                  <Text style={styles.word} numberOfLines={1}>{done ? level.word : '???'}</Text>
                  <Text style={styles.status}>{done ? 'Нажми — услышишь' : 'Пройди уровень'}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.paddingSm,
  },
  title: {
    ...TEXT_STYLES.title,
    fontSize: 22,
  },
  content: {
    paddingBottom: SIZES.paddingXl,
    gap: SIZES.paddingMd,
    alignItems: 'center',
  },
  summaryCard: {
    ...CARD_STYLES.base,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingLg,
    width: '100%',
    maxWidth: 640,
    alignItems: 'center',
  },
  summaryBig: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_THEME.goldTextDark,
  },
  summaryText: {
    marginTop: 6,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    width: '100%',
    maxWidth: 760,
  },
  card: {
    width: 108,
    minHeight: 136,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusLg,
  },
  cardLocked: {
    opacity: 0.85,
  },
  letterBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeText: { fontWeight: 'bold', fontSize: 14 },
  art: { width: 58, height: 58, marginTop: 8 },
  emoji: { fontSize: 44, marginTop: 10 },
  lock: { fontSize: 40, marginTop: 10 },
  word: { ...TEXT_STYLES.title, fontSize: 14, marginTop: 8 },
  status: { color: APP_THEME.textMuted, fontSize: 10, marginTop: 2, textAlign: 'center' },
  medalsRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  medal: {
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    minWidth: 92,
  },
  medalOn: {
    backgroundColor: APP_THEME.surfaceLight,
    borderColor: APP_THEME.accentGold,
  },
  medalOff: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderColor: APP_THEME.borderWarm,
    opacity: 0.7,
  },
  medalIcon: { fontSize: 24 },
  medalText: { marginTop: 2, fontSize: 11, fontWeight: 'bold', color: APP_THEME.textMuted },
  medalTextOn: { color: APP_THEME.textPrimary },
  stickersRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  stickerCard: {
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    minWidth: 92,
  },
  stickerCardOn: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
  },
  stickerIcon: { fontSize: 22 },
  stickerValue: { marginTop: 2, fontSize: 16, fontWeight: 'bold', color: APP_THEME.textPrimary },
  stickerLabel: { marginTop: 2, fontSize: 10, fontWeight: '700', color: APP_THEME.textMuted, textAlign: 'center' },
});
