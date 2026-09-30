import GradientBackground from '../components/GradientBackground';
import PremiumLockModal from '../components/PremiumLockModal';
import React, { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { isGameUnlocked } from '../utils/premium';
import { useResponsive } from '../utils/responsive';
import { getStars, updateStreak } from '../utils/storage';
import { APP_THEME } from '../utils/theme';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Modal,
  Animated,
} from 'react-native';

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
  }>({ visible: false, streak: 0, reward: 0 });

  const streakScale = React.useRef(new Animated.Value(0)).current;

  // ─── Адаптивные размеры ───────────────────────────────
  const buttonW = r.s(r.isTablet ? 130 : r.isSmall ? 88 : 104);
  const buttonH = r.s(r.isTablet ? 110 : r.isSmall ? 76 : 88);
  const buttonMargin = r.isSmall ? 3 : 4;
  const buttonEmojiSize = r.s(r.isSmall ? 22 : 28);
  const buttonTextSize = r.s(r.isSmall ? 9 : 10.5);

  const headerEmojiSize = r.s(r.isSmall ? 28 : 36);
  const titleSize = r.s(r.isSmall ? 18 : 24);
  const subtitleSize = r.s(r.isSmall ? 9 : 11);
  const starsBadgeTextSize = r.s(r.isSmall ? 12 : 14);
  const parentsIconSize = r.s(r.isSmall ? 15 : 18);

  const menuMaxWidth = r.isTabletPortrait ? 600 : r.isTablet ? 900 : 640;

  const refreshAll = useCallback(async () => {
    const result = await updateStreak();
    const currentStars = await getStars();
    setStars(currentStars);

    const unlockMap: { [key: string]: boolean } = {};
    for (const game of GAMES) {
      unlockMap[game.id] = await isGameUnlocked(game.id);
    }
    setUnlocked(unlockMap);

    if (result.isNewDay && result.reward > 0) {
      setStreakModal({
        visible: true,
        streak: result.streak,
        reward: result.reward,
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
    setStreakModal({ visible: false, streak: 0, reward: 0 });
  };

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
          <View style={[styles.header, { marginBottom: r.s(r.isSmall ? 4 : 8) }]}>
            <Text style={[styles.emoji, { fontSize: headerEmojiSize, marginRight: r.s(8) }]}>
              🎈
            </Text>
            <View style={{ marginRight: r.s(10) }}>
              <Text style={[styles.title, { fontSize: titleSize }]}>Азбука</Text>
              <Text style={[styles.subtitle, { fontSize: subtitleSize }]}>Учим буквы вместе!</Text>
            </View>
            <View
              style={[
                styles.starsBadge,
                {
                  paddingHorizontal: r.s(12),
                  paddingVertical: r.s(5),
                  borderRadius: r.s(18),
                },
              ]}
            >
              <Text style={[styles.starsText, { fontSize: starsBadgeTextSize }]}>⭐ {stars}</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.parentsButton,
                {
                  marginLeft: r.s(8),
                  width: r.s(36),
                  height: r.s(36),
                  borderRadius: r.s(18),
                },
              ]}
              onPress={() => router.push('/parents')}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: parentsIconSize }}>⚙️</Text>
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
                      borderRadius: r.s(18),
                    },
                  ]}
                  onPress={() => handleGamePress(game)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.buttonEmoji,
                      { fontSize: buttonEmojiSize, marginBottom: r.s(2) },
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
                          width: r.s(22),
                          height: r.s(22),
                          borderRadius: r.s(11),
                        },
                      ]}
                    >
                      <Text style={{ fontSize: r.s(11) }}>🔒</Text>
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
                  borderRadius: r.s(18),
                },
              ]}
              onPress={() => router.push('/trophies')}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.buttonEmoji, { fontSize: buttonEmojiSize, marginBottom: r.s(2) }]}
              >
                🏆
              </Text>
              <Text style={[styles.buttonText, { fontSize: buttonTextSize }]}>Трофеи</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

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
                <Text style={styles.modalRewardText}>+{streakModal.reward} ⭐</Text>
              </View>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={closeStreakModal}
                activeOpacity={0.8}
              >
                <Text style={styles.modalButtonText}>Забрать!</Text>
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
  safeArea: { flex: 1 },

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
    top: 4,
    right: 4,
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
    paddingHorizontal: 40,
    paddingVertical: 30,
    backgroundColor: APP_THEME.surface,
    borderRadius: 28,
    alignItems: 'center',
    minWidth: 280,
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 16,
  },
  modalEmoji: { fontSize: 72, marginBottom: 8 },
  modalTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginBottom: 6,
  },
  modalStreak: {
    fontSize: 18,
    color: APP_THEME.textSecondary,
    marginBottom: 14,
  },
  modalReward: {
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 20,
  },
  modalRewardText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },
  modalButton: {
    paddingHorizontal: 40,
    paddingVertical: 14,
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  modalButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
});
