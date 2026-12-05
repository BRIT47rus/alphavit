import React, { useCallback, useState, useEffect } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import { loadCompleted, loadBonusFishTotal, loadBonusShieldTotal } from '../utils/storage';
import { playSfx } from '../utils/sounds';
import { playWordVoice } from '../utils/voice';
import { APP_THEME } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { ratingStarsWithTime, parTimeForSize } from '../utils/rating';

export default function AlbumScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [fishTotal, setFishTotal] = useState(0);
  const [shieldTotal, setShieldTotal] = useState(0);
  // Состояние мини-игры для слова
  const [miniGame, setMiniGame] = useState<{
    active: boolean;
    word: string;
    collected: string[];
    timeLeft: number;
    finished: boolean;
    success: boolean;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadCompleted().then((list) => {
        if (alive) setCompleted(new Set(list));
      });
      void loadBonusFishTotal().then((n) => { if (alive) setFishTotal(n); });
      void loadBonusShieldTotal().then((n) => { if (alive) setShieldTotal(n); });
      // Запускаем проверку таймера при входе
      miniGameTimer();
      return () => { alive = false; };
    }, [miniGameTimer]),
  );

  if (!unlocked) return null;

  const earned = completed.size;

  // Запуск мини-игры для слова
  const startMiniGame = useCallback((word: string) => {
    playSfx('click');
    setMiniGame({
      active: true,
      word,
      collected: [],
      timeLeft: 20,
      finished: false,
      success: false,
    });
    // Запускаем таймер
    miniGameTimer();
  }, [miniGameTimer]);

  // Таймер мини-игры (rAF loop)
  const miniGameTimer = useCallback(() => {
    if (!miniGame?.active || miniGame.finished) return;
    const now = Date.now();
    const elapsed = now - miniGame.startTime;
    const newTimeLeft = Math.max(0, 20 - Math.floor(elapsed / 1000));
    if (newTimeLeft !== miniGame.timeLeft) {
      setMiniGame({ ...miniGame, timeLeft: newTimeLeft });
    }
    if (newTimeLeft > 0) {
      // Проверяем победу: собраны все буквы слова в правильном порядке
      const allCollected = miniGame.word.split('').every(
        (letter, idx) => miniGame.collected[idx] === letter
      );
      if (allCollected) {
        setMiniGame({ ...miniGame, finished: true, success: true });
        useEffect(() => setMiniGame(null), []);
        return;
      }
      requestAnimationFrame(miniGameTimer);
    } else {
      setMiniGame({ ...miniGame, finished: true, success: false });
      useEffect(() => setMiniGame(null), []);
    }
  }, [miniGame]);

  // Обработка тапа буквы в мини-игры
  const handleLetterTap = useCallback((letter: string) => {
    if (!miniGame?.active || miniGame.finished) return;
    // Добавляем букву в collected, если неё еще нет и она следующая в слове
    const nextExpected = miniGame.word[miniGame.collected.length];
    if (letter === nextExpected) {
      const newCollected = [...miniGame.collected, letter];
      setMiniGame({
        ...miniGame,
        collected: newCollected,
      });
      playSfx('chomp');
      // Проверяем победу после добавления
      if (newCollected.length >= miniGame.word.length) {
        setMiniGame({
          ...miniGame,
          finished: true,
          success: true,
          collected: miniGame.word.split(''), // все буквы собраны
        });
        useEffect(() => setMiniGame(null), []);
      }
    }
  }, [miniGame]);

  // Завершение мини-игры и награда
  const completeMiniGame = useCallback((success: boolean) => {
    playSfx(success ? 'win' : 'wrong');
    if (success) {
      // Награждаем: +1 рыбка
      bumpBonusFishTotal().then(() => {
        // Можно также проверить награды
        checkAwards();
      });
    }
    setMiniGame(null);
    // Возвращаемся в альбом (перезагружаем данные)
    router.refresh();
  }, [router]);

  // Миниигра: кнопки букв
  const miniGameLetters = useCallback(() => {
    if (!miniGame?.active) return null;
    // Получаем уникальные буквы слова в порядке первого появления
    const uniqueLetters = [...new Set(miniGame.word.split(''))];
    return uniqueLetters.map((letter, i) => (
      <Pressable
        key={letter}
        onPress={() => handleLetterTap(letter)}
        style={styles.miniGameLetter}
        accessibilityRole="button"
        accessibilityLabel={letter}
      >
        <Text style={styles.miniLetterText}>{letter}</Text>
      </Pressable>
    ));
  }, [miniGame]);

  // Запуск rAF таймера при монтировании/обновлении
  useEffect(() => {
    if (miniGame?.active && !miniGame.finished) {
      const id = requestAnimationFrame(miniGameTimer);
      return () => cancelAnimationFrame(id);
    }
  }, [miniGame, miniGameTimer]);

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
            </View>          </View>

          <View style={styles.grid}>
            {LEVELS.map((level) => {
              const done = completed.has(level.slug);
              const art = WORD_ART[level.slug] ?? {};
              const tint = LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight;
              const ink = LETTER_INK[level.letter] ?? APP_THEME.accentBlueDark;
              return (
                <Pressable
                  key={level.slug}
                  onPress={() => {
                    playSfx('click');
                    if (done) {
                      if (voiceEnabled) playWordVoice(level.slug);
                    } else {
                      startMiniGame(level.word);
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={done ? `Слово ${level.word}, собран` : `Слово ${level.word}, еще не собран`}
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
                  <Text style={styles.status}>{done ? 'Нажми — услышь' : 'Пройди уровень'}</Text>
                  {/* Индикатор мини-игры */}
                  {miniGame?.active && miniGame.word === level.word && !done && (
                    <View style={styles.miniGameOverlay}>
                      <Text style={styles.miniGameTimer}>⏱ {miniGame.timeLeft}с</Text>
                      <Text style={styles.miniGameWord}>Собери слово «{miniGame.word}»</Text>
                      {/* Grid букв для мини-игры */}
                      {miniGameLetters()}
                    </View>
                  )}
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
  miniGameOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingLg,
  },
  miniGameTimer: {
    color: APP_THEME.accentGold,
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: SIZES.paddingMd,
  },
  miniGameWord: {
    color: APP_THEME.textPrimary,
    fontSize: 24,
    textAlign: 'center',
  },
  miniGameLetter: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusSm,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    minWidth: 44,
    margin: SIZES.paddingSm / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLetterText: {
    color: APP_THEME.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
});