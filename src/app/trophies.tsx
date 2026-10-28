import GradientBackground from '../components/GradientBackground';
import MusicButton from '../components/MusicButton';
import React, { useCallback, useRef, useState } from 'react';
import { Speech } from '../utils/speech';
import { useFocusEffect, useRouter } from 'expo-router';
import { showRewardedAd } from '../utils/ads';
import { showKidAlert } from '../utils/kidAlert';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {
  getStars,
  resetStars,
  getStreak,
  getUnlockedAchievements,
  ACHIEVEMENTS,
  getBestScores,
  BestScores,
  addStars,
} from '../utils/storage';
import { getDailyGiftStatus, markDailyGiftClaimed, DAILY_GIFT_VALUE } from '../utils/dailyGift';

export default function TrophiesScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [stars, setStars] = useState(0);
  const [streak, setStreak] = useState(0);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [best, setBest] = useState<BestScores>({});
  const [giftAvailable, setGiftAvailable] = useState(true);
  const [giftBusy, setGiftBusy] = useState(false);
  /** Синхронный двойник giftBusy: state обновляется не сразу, двойной тап проскакивал. */
  const giftBusyRef = useRef(false);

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
        const gift = await getDailyGiftStatus();
        setGiftAvailable(gift.available);
      })();

      return () => {
        Speech.stop();
      };
    }, []),
  );

  // Ребёнок не читает — достижение озвучивается по тапу (как задания в играх)
  const speakAchievement = useCallback((title: string, description: string, isUnlocked: boolean) => {
    Speech.stop();
    Speech.speak(isUnlocked ? `${title}. ${description}` : `${title}. Пока закрыто. ${description}`, {
      language: 'ru-RU',
      pitch: 1.0,
      rate: 0.85,
    });
  }, []);

  const handleReset = async () => {
    // Звёзды — награда ребёнка, и сброс уходит в облако (resetStars →
    // markResetAt + scheduleCloudSync). Один случайный тап стирать их не должен.
    showKidAlert(
      'Сбросить звёзды?',
      'Все звёзды обнулятся, а достижения и рекорды останутся.',
      [
        { text: 'Отмена', cancel: true },
        {
          text: 'Сбросить',
          onPress: async () => {
            await resetStars();
            setStars(0);
          },
        },
      ],
    );
  };

  // ─── Получить ежедневный подарок ──────────────────────
  const handleDailyGift = async () => {
    if (giftBusyRef.current) return;
    giftBusyRef.current = true;

    try {
      const status = await getDailyGiftStatus();
      if (!status.available) {
        showKidAlert('🎁 Уже получено', 'Возвращайся завтра за новым подарком!');
        setGiftAvailable(false);
        return;
      }

      setGiftBusy(true);
      const adResult = await showRewardedAd();

      if (!adResult.success) {
        if (adResult.error === 'closed') {
          showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы получить подарок.');
        } else {
          showKidAlert('Реклама недоступна', 'Попробуй позже.');
        }
        return;
      }

      const newTotal = await addStars(DAILY_GIFT_VALUE);
      try {
        await markDailyGiftClaimed();
      } catch (e) {
        // Звёзды уже начислены — не откатываем, но сбой фиксируем.
        console.warn('[Gift] Не удалось отметить подарок:', e);
      }

      setStars(newTotal);
      setGiftAvailable(false);

      showKidAlert(`+${DAILY_GIFT_VALUE} ⭐`, `Подарок получен! Теперь у тебя ${newTotal} звёзд.`);
    } finally {
      giftBusyRef.current = false;
      setGiftBusy(false);
    }
  };

  const displayStars = Math.min(stars, 20);
  const unlockedCount = unlocked.size;
  const totalAchievements = ACHIEVEMENTS.length;

  const hasAnyRecord =
    (best.memoryMoves ?? 0) > 0 ||
    (best.gameStreak ?? 0) > 0 ||
    (best.match3Score ?? 0) > 0 ||
    (best.bubblesScore ?? 0) > 0 ||
    (best.buildWords ?? 0) > 0 ||
    (best.buildSentences ?? 0) > 0 ||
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

  // ─── Размеры блока подарка ────────────────────────────
  const giftIconSize = r.s(r.isSmall ? 32 : r.isTablet ? 64 : 44);
  const giftTitleSize = r.s(r.isSmall ? 14 : r.isTablet ? 22 : 17);
  const giftSubtitleSize = r.s(r.isSmall ? 10 : r.isTablet ? 14 : 12);
  const giftButtonTextSize = r.s(r.isSmall ? 13 : r.isTablet ? 20 : 16);
  const giftButtonPaddingV = r.s(r.isSmall ? 10 : 14);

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

          <MusicButton />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: paddingH, paddingBottom: r.s(30) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* ─── Блок ежедневного подарка ─────────────────── */}
          <View
            style={[
              styles.giftCard,
              {
                paddingVertical: r.s(r.isSmall ? 12 : 16),
                paddingHorizontal: r.s(r.isSmall ? 12 : 18),
                borderRadius: statCardRadius,
                marginTop: r.s(6),
                marginBottom: statMarginBottom,
                borderColor: giftAvailable ? APP_THEME.accentGold : APP_THEME.surfaceMuted,
              },
            ]}
          >
            <View style={styles.giftLeft}>
              <Text style={{ fontSize: giftIconSize }}>{giftAvailable ? '🎁' : '🎉'}</Text>
              <View style={{ marginLeft: r.s(12), flexShrink: 1 }}>
                <Text style={[styles.giftTitle, { fontSize: giftTitleSize }]}>
                  {giftAvailable ? 'Ежедневный подарок' : 'Подарок получен!'}
                </Text>
                <Text
                  style={[styles.giftSubtitle, { fontSize: giftSubtitleSize, marginTop: r.s(2) }]}
                >
                  {giftAvailable
                    ? `Посмотри видео и получи +${DAILY_GIFT_VALUE} ⭐`
                    : 'Возвращайся завтра'}
                </Text>
              </View>
            </View>

            {giftAvailable ? (
              <TouchableOpacity
                style={[
                  styles.giftButton,
                  {
                    paddingHorizontal: r.s(16),
                    paddingVertical: giftButtonPaddingV,
                    borderRadius: r.s(16),
                  },
                ]}
                onPress={handleDailyGift}
                disabled={giftBusy}
                activeOpacity={0.85}
              >
                {giftBusy ? (
                  <ActivityIndicator color={APP_THEME.surface} />
                ) : (
                  <Text style={[styles.giftButtonText, { fontSize: giftButtonTextSize }]}>
                    🎬 Получить
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <View
                style={[
                  styles.giftButtonDone,
                  {
                    paddingHorizontal: r.s(16),
                    paddingVertical: giftButtonPaddingV,
                    borderRadius: r.s(16),
                  },
                ]}
              >
                <Text style={[styles.giftButtonTextDone, { fontSize: giftButtonTextSize }]}>
                  ✅ Готово
                </Text>
              </View>
            )}
          </View>

          {/* 3 карточки статистики */}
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

              {(best.buildSentences ?? 0) > 0 && (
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
                  <Text style={{ fontSize: recordEmojiSize }}>📝</Text>
                  <Text
                    style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                  >
                    {best.buildSentences}
                  </Text>
                  <Text
                    style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                    numberOfLines={2}
                  >
                    Предложений собрано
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
                <TouchableOpacity
                  key={a.id}
                  onPress={() => speakAchievement(a.title, a.description, isUnlocked)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isUnlocked
                      ? `${a.title}. ${a.description}`
                      : `${a.title}. Пока закрыто. ${a.description}`
                  }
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
                </TouchableOpacity>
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
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  scrollContent: {},

  // ─── Блок подарка ─────────────────────────────────────
  giftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    ...SIZES.shadowMd,
  },
  giftLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  giftTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  giftSubtitle: {
    color: APP_THEME.textSecondary,
  },
  giftButton: {
    backgroundColor: APP_THEME.accentPurple,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  giftButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  giftButtonDone: {
    backgroundColor: APP_THEME.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftButtonTextDone: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },

  // ─── Карточки статистики ──────────────────────────────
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
    ...SIZES.shadowSm,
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

  // ─── Рекорды ──────────────────────────────────────────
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
    ...SIZES.shadowSm,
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
    ...SIZES.shadowMd,
  },
  achievementTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  achievementDesc: {
    color: APP_THEME.textSoft,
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
