import AdBanner from '../components/AdBanner';
import GradientBackground from '../components/GradientBackground';
import PremiumLockModal from '../components/PremiumLockModal';
import React, { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { showRewardedAd } from '../utils/ads';
import { isGameUnlocked } from '../utils/premium';
import { useResponsive } from '../utils/responsive';
import { addStars, getStars, updateStreak } from '../utils/storage';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Modal,
  Animated,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  getStarRewardStatus,
  markStarRewardClaimed,
  formatCooldown,
  STAR_REWARD_VALUE,
} from '../utils/adRewards';

type GameEntry = {
  id: string;
  title: string;
  emoji: string;
  color: string;
  route: string;
};

const GAMES: GameEntry[] = [
  { id: 'study', title: 'Алфавит', emoji: '📚', color: '#4D96FF', route: '/study' },
  { id: 'bubbles', title: 'Шарики', emoji: '🫧', color: '#A66DD4', route: '/bubbles' },
  { id: 'match3', title: '3 в ряд', emoji: '🧩', color: '#3BC9DB', route: '/match3' },
  { id: 'game', title: 'Найди букву', emoji: '🎮', color: '#FF6B6B', route: '/game' },
  { id: 'syllables', title: 'Слоги', emoji: '📖', color: '#6BCB77', route: '/syllables' },
  { id: 'build-word', title: 'Собери слово', emoji: '🧱', color: '#E67E22', route: '/build-word' },
  {
    id: 'missing-letter',
    title: 'Буква потерялась',
    emoji: '❓',
    color: '#E74C3C',
    route: '/missing-letter',
  },
  { id: 'memory', title: 'Мемори', emoji: '🎴', color: '#9B59B6', route: '/memory' },
  {
    id: 'trace-letter',
    title: 'Обведи букву',
    emoji: '✏️',
    color: '#1ABC9C',
    route: '/trace-letter',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const r = useResponsive();

  const [stars, setStars] = useState(0);
  const [unlocked, setUnlocked] = useState<{ [key: string]: boolean }>({});

  const [adRewardAvailable, setAdRewardAvailable] = useState(true);
  const [adRewardRemainingMs, setAdRewardRemainingMs] = useState(0);
  const [adBusy, setAdBusy] = useState(false);

  const [lockModal, setLockModal] = useState<{
    visible: boolean;
    gameId: string;
    gameTitle: string;
    route: string;
  }>({ visible: false, gameId: '', gameTitle: '', route: '' });

  const [streakModal, setStreakModal] = useState<{
    visible: boolean;
    streak: number;
    reward: number;
    doubled: boolean;
    doubling: boolean;
  }>({ visible: false, streak: 0, reward: 0, doubled: false, doubling: false });

  const streakScale = React.useRef(new Animated.Value(0)).current;
  const adPulse = React.useRef(new Animated.Value(1)).current;

  // ─── Адаптивные размеры ───────────────────────────────
  // Для веба — своя шкала, зависящая от ширины окна
  const webScale = r.isWeb ? Math.min(1.7, Math.max(0.9, r.width / 1200)) : 1;

  // На вебе — крупные элементы, на мобильных — как было
  const buttonW = r.isWeb
    ? Math.round(180 * webScale)
    : r.s(r.isTablet ? 130 : r.isSmall ? 88 : 104);

  const buttonH = r.isWeb
    ? Math.round(150 * webScale)
    : r.s(r.isTablet ? 110 : r.isSmall ? 76 : 88);

  const buttonMargin = r.isWeb ? Math.round(10 * webScale) : r.isSmall ? 3 : 4;

  const buttonEmojiSize = r.isWeb ? Math.round(52 * webScale) : r.s(r.isSmall ? 22 : 28);

  const buttonTextSize = r.isWeb ? Math.round(16 * webScale) : r.s(r.isSmall ? 9 : 10.5);

  // Шапка
  const headerEmojiSize = r.isWeb ? Math.round(56 * webScale) : r.s(r.isSmall ? 28 : 36);

  const titleSize = r.isWeb ? Math.round(36 * webScale) : r.s(r.isSmall ? 18 : 24);

  const subtitleSize = r.isWeb ? Math.round(15 * webScale) : r.s(r.isSmall ? 9 : 11);

  const starsBadgeTextSize = r.isWeb ? Math.round(20 * webScale) : r.s(r.isSmall ? 12 : 14);

  const starsBadgePaddingH = r.isWeb ? Math.round(20 * webScale) : r.s(10);

  const starsBadgePaddingV = r.isWeb ? Math.round(10 * webScale) : r.s(5);

  const actionButtonSize = r.isWeb ? Math.round(52 * webScale) : r.s(36);

  const actionButtonRadius = actionButtonSize / 2;
  const actionIconSize = r.isWeb ? Math.round(26 * webScale) : r.s(r.isSmall ? 14 : 18);

  const menuMaxWidth = r.isWeb
    ? Math.min(r.width - 60, 1300)
    : r.isTabletPortrait
      ? 600
      : r.isTablet
        ? 900
        : 640;

  const headerMarginBottom = r.isWeb ? Math.round(24 * webScale) : r.s(r.isSmall ? 4 : 8);
  const headerGap = r.isWeb ? Math.round(16 * webScale) : r.s(8);
  const headerGapSmall = r.isWeb ? Math.round(10 * webScale) : r.s(6);

  // Баннер внизу — только на вебе
  const bannerHeight = r.isWeb ? Math.round(100 * webScale) : 0;

  // ─── Обновление данных ────────────────────────────────
  const refreshAll = useCallback(async () => {
    const result = await updateStreak();
    const currentStars = await getStars();
    setStars(currentStars);

    const unlockMap: { [key: string]: boolean } = {};
    for (const game of GAMES) {
      unlockMap[game.id] = await isGameUnlocked(game.id);
    }
    setUnlocked(unlockMap);

    const adStatus = await getStarRewardStatus();
    setAdRewardAvailable(adStatus.available);
    setAdRewardRemainingMs(adStatus.remainingMs);

    if (result.isNewDay && result.reward > 0) {
      setStreakModal({
        visible: true,
        streak: result.streak,
        reward: result.reward,
        doubled: false,
        doubling: false,
      });
      streakScale.setValue(0);
      Animated.spring(streakScale, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }).start();
    }
  }, [streakScale]);

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, [refreshAll]),
  );

  // Пульсация кнопки видео
  React.useEffect(() => {
    if (!adRewardAvailable) return;
    adPulse.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(adPulse, {
          toValue: 1.15,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(adPulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [adRewardAvailable, adPulse]);

  // ─── Обработчики ──────────────────────────────────────
  const handleGamePress = (game: GameEntry) => {
    if (unlocked[game.id] === false) {
      setLockModal({
        visible: true,
        gameId: game.id,
        gameTitle: game.title,
        route: game.route,
      });
    } else {
      router.push(game.route as any);
    }
  };

  const handleUnlockSuccess = async () => {
    const route = lockModal.route;
    setLockModal({ visible: false, gameId: '', gameTitle: '', route: '' });
    await refreshAll();
    if (route) router.push(route as any);
  };

  const closeStreakModal = () => {
    setStreakModal({
      visible: false,
      streak: 0,
      reward: 0,
      doubled: false,
      doubling: false,
    });
  };

  const handleDoubleStreakReward = async () => {
    if (streakModal.doubling || streakModal.doubled) return;

    setStreakModal((prev) => ({ ...prev, doubling: true }));

    const adResult = await showRewardedAd();

    if (!adResult.success) {
      setStreakModal((prev) => ({ ...prev, doubling: false }));
      if (adResult.error === 'closed') {
        Alert.alert('Видео не досмотрено', 'Посмотри видео до конца, чтобы удвоить награду.');
      } else {
        Alert.alert('Реклама недоступна', 'Попробуй позже.');
      }
      return;
    }

    const newTotal = await addStars(streakModal.reward);
    setStars(newTotal);

    setStreakModal((prev) => ({
      ...prev,
      doubled: true,
      doubling: false,
    }));
  };

  const handleAdReward = async () => {
    if (adBusy) return;

    const status = await getStarRewardStatus();
    if (!status.available) {
      Alert.alert(
        '⏳ Немного подожди',
        `Следующая награда будет доступна через ${formatCooldown(status.remainingMs)}.`,
      );
      setAdRewardAvailable(false);
      setAdRewardRemainingMs(status.remainingMs);
      return;
    }

    setAdBusy(true);
    const adResult = await showRewardedAd();

    if (!adResult.success) {
      setAdBusy(false);
      if (adResult.error === 'closed') {
        Alert.alert('Видео не досмотрено', 'Посмотри видео до конца, чтобы получить награду.');
      } else {
        Alert.alert('Реклама недоступна', 'Попробуй позже.');
      }
      return;
    }

    const newTotal = await addStars(STAR_REWARD_VALUE);
    await markStarRewardClaimed();

    setStars(newTotal);
    setAdBusy(false);

    const newStatus = await getStarRewardStatus();
    setAdRewardAvailable(newStatus.available);
    setAdRewardRemainingMs(newStatus.remainingMs);

    Alert.alert(`+${STAR_REWARD_VALUE} ⭐`, `Отлично! Теперь у тебя ${newTotal} звёзд.`);
  };

  const streakRewardTotal = streakModal.doubled ? streakModal.reward * 2 : streakModal.reward;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: r.padding,
              paddingVertical: r.padding / 2,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.header,
              {
                marginBottom: headerMarginBottom,
                flexWrap: 'wrap',
              },
            ]}
          >
            <Text
              style={[styles.emoji, { fontSize: headerEmojiSize, marginRight: headerGapSmall }]}
            >
              🎈
            </Text>
            <View style={{ marginRight: headerGapSmall }}>
              <Text style={[styles.title, { fontSize: titleSize }]}>Азбука</Text>
              <Text style={[styles.subtitle, { fontSize: subtitleSize }]}>Учим буквы вместе!</Text>
            </View>

            {/* Бейдж звёзд */}
            <View
              style={[
                styles.starsBadge,
                {
                  paddingHorizontal: starsBadgePaddingH,
                  paddingVertical: starsBadgePaddingV,
                  borderRadius: actionButtonRadius,
                  marginLeft: headerGapSmall,
                },
              ]}
            >
              <Text style={[styles.starsText, { fontSize: starsBadgeTextSize }]}>⭐ {stars}</Text>
            </View>

            {/* Кнопка +5 ⭐ за видео */}
            <Animated.View
              style={{
                marginLeft: headerGapSmall,
                transform: [{ scale: adRewardAvailable ? adPulse : 1 }],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.adButton,
                  {
                    width: actionButtonSize,
                    height: actionButtonSize,
                    borderRadius: actionButtonRadius,
                    backgroundColor: adRewardAvailable
                      ? APP_THEME.accentPurple
                      : APP_THEME.surfaceMuted,
                  },
                ]}
                onPress={handleAdReward}
                disabled={adBusy}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={adRewardAvailable ? "Посмотреть видео, получить 5 звёзд" : "Следующая награда скоро"}
              >
                {adBusy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={{ fontSize: actionIconSize }}>
                    {adRewardAvailable ? '🎬' : '⏳'}
                  </Text>
                )}
              </TouchableOpacity>
            </Animated.View>

            {/* Кнопка настроек */}
            <TouchableOpacity
              style={[
                styles.parentsButton,
                {
                  marginLeft: headerGapSmall,
                  width: actionButtonSize,
                  height: actionButtonSize,
                  borderRadius: actionButtonRadius,
                },
              ]}
              onPress={() => router.push('/parents')}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Настройки для родителей"
            >
              <Text style={{ fontSize: actionIconSize }}>⚙️</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.buttonsRow, { maxWidth: menuMaxWidth }]}>
            {GAMES.map((game) => {
              const isLocked = unlocked[game.id] === false;
              return (
                <TouchableOpacity
                  key={game.id}
                  style={[
                    styles.button,
                    {
                      backgroundColor: game.color,
                      width: buttonW,
                      height: buttonH,
                      margin: buttonMargin,
                      borderRadius: r.isWeb ? Math.round(24 * webScale) : r.s(18),
                    },
                  ]}
                  onPress={() => handleGamePress(game)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`${game.title}${unlocked[game.id] === false ? ' (закрыта)' : ''}`}
                >
                  <Text
                    style={[
                      styles.buttonEmoji,
                      { fontSize: buttonEmojiSize, marginBottom: r.isWeb ? 8 : r.s(2) },
                    ]}
                  >
                    {game.emoji}
                  </Text>
                  <Text style={[styles.buttonText, { fontSize: buttonTextSize }]}>
                    {game.title}
                  </Text>
                  {isLocked && (
                    <View
                      style={[
                        styles.lockBadge,
                        {
                          width: r.isWeb ? Math.round(32 * webScale) : r.s(22),
                          height: r.isWeb ? Math.round(32 * webScale) : r.s(22),
                          borderRadius: r.isWeb ? Math.round(16 * webScale) : r.s(11),
                          top: r.isWeb ? 8 : 4,
                          right: r.isWeb ? 8 : 4,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: r.isWeb ? Math.round(16 * webScale) : r.s(11) }}>
                        🔒
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor: APP_THEME.accentGold,
                  width: buttonW,
                  height: buttonH,
                  margin: buttonMargin,
                  borderRadius: r.isWeb ? Math.round(24 * webScale) : r.s(18),
                },
              ]}
              onPress={() => router.push('/trophies')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Трофеи"
            >
              <Text
                style={[
                  styles.buttonEmoji,
                  { fontSize: buttonEmojiSize, marginBottom: r.isWeb ? 8 : r.s(2) },
                ]}
              >
                🏆
              </Text>
              <Text style={[styles.buttonText, { fontSize: buttonTextSize }]}>Трофеи</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* ─── Баннер внизу (только на вебе) ───────────── */}
        {r.isWeb && <AdBanner height={bannerHeight} />}

        <PremiumLockModal
          visible={lockModal.visible}
          gameId={lockModal.gameId}
          gameTitle={lockModal.gameTitle}
          currentStars={stars}
          onClose={() => setLockModal({ visible: false, gameId: '', gameTitle: '', route: '' })}
          onUnlocked={handleUnlockSuccess}
          onStarsChanged={setStars}
        />

        <Modal
          visible={streakModal.visible}
          transparent
          animationType="fade"
          onRequestClose={closeStreakModal}
        >
          <View style={styles.modalOverlay}>
            <Animated.View style={[styles.modalCard, { transform: [{ scale: streakScale }] }]}>
              <Text style={styles.modalEmoji}>🎁</Text>
              <Text style={styles.modalTitle}>С возвращением!</Text>
              <Text style={styles.modalStreak}>
                {streakModal.streak} {declOfDays(streakModal.streak)} подряд!
              </Text>

              <View style={styles.modalReward}>
                <Text style={styles.modalRewardText}>+{streakRewardTotal} ⭐</Text>
                {streakModal.doubled && <Text style={styles.modalDoubledBadge}>×2</Text>}
              </View>

              {!streakModal.doubled && (
                <TouchableOpacity
                  style={[styles.modalDoubleButton, streakModal.doubling && { opacity: 0.7 }]}
                  onPress={handleDoubleStreakReward}
                  disabled={streakModal.doubling}
                  activeOpacity={0.85}
                >
                  {streakModal.doubling ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.modalDoubleEmoji}>🎬</Text>
                      <Text style={styles.modalDoubleText}>
                        Посмотреть — получить +{streakModal.reward * 2} ⭐
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.modalButton}
                onPress={closeStreakModal}
                disabled={streakModal.doubling}
                activeOpacity={0.8}
              >
                <Text style={styles.modalButtonText}>
                  {streakModal.doubled ? 'Забрать!' : `Забрать +${streakModal.reward} ⭐`}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

function declOfDays(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'дня';
  return 'дней';
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {},
  title: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  subtitle: {
    color: APP_THEME.textSecondary,
    marginTop: 1,
  },
  starsBadge: {
    backgroundColor: APP_THEME.surfaceLight,
  },
  starsText: {
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },

  adButton: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },

  parentsButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
    flexWrap: 'wrap',
    alignSelf: 'center',
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 4,
    position: 'relative',
  },
  buttonEmoji: {},
  buttonText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'center',
  },
  lockBadge: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    paddingHorizontal: 32,
    paddingVertical: 26,
    backgroundColor: APP_THEME.surface,
    borderRadius: 28,
    alignItems: 'center',
    minWidth: 300,
    maxWidth: 440,
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 16,
  },
  modalEmoji: { fontSize: 64, marginBottom: 6 },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginBottom: 4,
  },
  modalStreak: {
    fontSize: 16,
    color: APP_THEME.textSecondary,
    marginBottom: 12,
  },
  modalReward: {
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalRewardText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },
  modalDoubledBadge: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 10,
    overflow: 'hidden',
  },

  modalDoubleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentPurple,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 10,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  modalDoubleEmoji: {
    fontSize: 22,
    marginRight: 8,
  },
  modalDoubleText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flexShrink: 1,
  },

  modalButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  modalButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
});
