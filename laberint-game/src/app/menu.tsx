import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import MusicButton from '../components/MusicButton';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS, firstUncompleted, type LevelInfo } from '../data/levels';
import { loadCompleted } from '../utils/storage';
import { playSfx } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

// ─────────────────────────────────────────────────────────
// Главное меню «Лабиринтов» (после ввода пароля).
//
// Всё на одном экране - меньше тапов для ребёнка: заголовок + звёзды,
// большая кнопка «Играть» (первый непройденный уровень) и сетка 30 букв
// (как у печатных листов: буква + слово). Пройденные - ⭐, уровни с
// пёсиком помечены 🐶, чтобы выбор буквы был честным.
// ─────────────────────────────────────────────────────────

export default function MenuScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  // Прогресс читаем при каждом возврате фокуса (после победы экран меню
  // остаётся смонтированным - mount-effect видел бы только нули).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadCompleted().then((list) => {
        if (alive) setCompleted(new Set(list));
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  const startLevel = useCallback(
    (level: LevelInfo) => {
      playSfx('click');
      router.push({ pathname: '/maze', params: { slug: level.slug } });
    },
    [router],
  );

  const playNext = useCallback(() => {
    startLevel(firstUncompleted(completed));
  }, [completed, startLevel]);

  if (!unlocked) return null;

  const next = firstUncompleted(completed);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: название + музыка */}
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Лабиринты</Text>
            <Text style={styles.slogan}>проведи котёнка к звезде</Text>
          </View>
          <MusicButton />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Прогресс */}
          <View style={styles.starsChip}>
            <Text style={styles.starsText}>
              ⭐ {completed.size}/{LEVELS.length}
            </Text>
          </View>

          {/* Большая кнопка «Играть» */}
          <Pressable
            onPress={playNext}
            accessibilityRole="button"
            accessibilityLabel={`Играть: буква ${next.letter}, слово ${next.word}`}
            style={({ pressed }) => [
              styles.playButton,
              { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Text style={styles.playEmoji}>▶</Text>
            <View style={styles.playTexts}>
              <Text style={styles.playText}>Играть</Text>
              <Text style={styles.playSub}>
                Буква {next.letter} · {next.word}
                {next.hasDog ? ' · с пёсиком' : ''}
              </Text>
            </View>
          </Pressable>

          {/* Сетка букв */}
          <Text style={styles.gridTitle}>Или выбери букву</Text>
          <View style={styles.grid}>
            {LEVELS.map((level) => {
              const done = completed.has(level.slug);
              return (
                <Pressable
                  key={level.slug}
                  onPress={() => startLevel(level)}
                  accessibilityRole="button"
                  accessibilityLabel={`Буква ${level.letter}, слово ${level.word}${done ? ', пройдено' : ''}${level.hasDog ? ', с пёсиком' : ''}`}
                  style={({ pressed }) => [
                    CARD_STYLES.base,
                    styles.letterCard,
                    {
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                      borderColor: done ? APP_THEME.star : APP_THEME.borderWarm,
                    },
                  ]}
                >
                  {done && (
                    <View style={styles.doneBadge}>
                      <Text style={styles.doneBadgeText}>⭐</Text>
                    </View>
                  )}
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[styles.letter, { fontSize: r.s(r.isSmall ? 22 : 26) }]}
                  >
                    {level.letter}
                  </Text>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[styles.word, { fontSize: r.s(r.isSmall ? 9 : 11) }]}
                  >
                    {level.word}
                  </Text>
                  {level.hasDog && <Text style={styles.dogBadge}>🐶</Text>}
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
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIZES.paddingLg,
    paddingTop: SIZES.paddingSm,
    paddingBottom: SIZES.paddingXs,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    ...TEXT_STYLES.title,
    fontSize: 26,
  },
  slogan: {
    color: APP_THEME.sloganWarm,
    fontWeight: 'bold',
    fontSize: 12,
    marginTop: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingLg,
    paddingBottom: SIZES.paddingXl,
    gap: SIZES.paddingMd,
  },
  starsChip: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowSm,
  },
  starsText: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 16,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingMd,
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingXl,
    width: '100%',
    maxWidth: 420,
    ...SIZES.shadowLg,
  },
  playEmoji: {
    color: APP_THEME.surface,
    fontSize: 26,
    fontWeight: 'bold',
  },
  playTexts: {
    alignItems: 'flex-start',
  },
  playText: {
    color: APP_THEME.surface,
    fontSize: 22,
    fontWeight: 'bold',
  },
  playSub: {
    color: APP_THEME.surface,
    opacity: 0.9,
    fontSize: 12,
    marginTop: 2,
  },
  gridTitle: {
    ...TEXT_STYLES.subtitle,
    fontSize: 13,
    alignSelf: 'flex-start',
    marginTop: SIZES.paddingXs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    width: '100%',
    maxWidth: 640,
  },
  letterCard: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 76,
    height: 84,
    borderWidth: 2,
    position: 'relative',
  },
  doneBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  doneBadgeText: {
    fontSize: 14,
  },
  letter: {
    ...TEXT_STYLES.title,
    color: APP_THEME.accentBlueDark,
  },
  word: {
    ...TEXT_STYLES.muted,
    marginTop: 2,
  },
  dogBadge: {
    position: 'absolute',
    bottom: 3,
    right: 5,
    fontSize: 12,
  },
});
