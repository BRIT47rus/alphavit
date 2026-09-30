import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { getStars, updateStreak } from '../utils/storage';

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

export default function HomeScreen() {
  const router = useRouter();
  const [stars, setStars] = useState(0);

  const [streakModal, setStreakModal] = useState<{
    visible: boolean;
    streak: number;
    reward: number;
  }>({ visible: false, streak: 0, reward: 0 });

  const streakScale = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const result = await updateStreak();
        const currentStars = await getStars();
        setStars(currentStars);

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
      })();
    }, [streakScale]),
  );

  const closeStreakModal = () => {
    setStreakModal({ visible: false, streak: 0, reward: 0 });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.emoji}>🎈</Text>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Азбука</Text>
            <Text style={styles.subtitle}>Учим буквы вместе!</Text>
          </View>
          <View style={styles.starsBadge}>
            <Text style={styles.starsText}>⭐ {stars}</Text>
          </View>
          <TouchableOpacity
            style={styles.parentsButton}
            onPress={() => router.push('/parents')}
            activeOpacity={0.7}
          >
            <Text style={styles.parentsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#4D96FF' }]}
            onPress={() => router.push('/study')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>📚</Text>
            <Text style={styles.buttonText}>Алфавит</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#A66DD4' }]}
            onPress={() => router.push('/bubbles')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>🫧</Text>
            <Text style={styles.buttonText}>Шарики</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#3BC9DB' }]}
            onPress={() => router.push('/match3')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>🧩</Text>
            <Text style={styles.buttonText}>3 в ряд</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#FF6B6B' }]}
            onPress={() => router.push('/game')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>🎮</Text>
            <Text style={styles.buttonText}>Найди букву</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#6BCB77' }]}
            onPress={() => router.push('/syllables')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>📖</Text>
            <Text style={styles.buttonText}>Слоги</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#E67E22' }]}
            onPress={() => router.push('/build-word')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>🧱</Text>
            <Text style={styles.buttonText}>Собери слово</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#E74C3C' }]}
            onPress={() => router.push('/missing-letter')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>❓</Text>
            <Text style={styles.buttonText}>Буква потерялась</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#9B59B6' }]}
            onPress={() => router.push('/memory')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>🎴</Text>
            <Text style={styles.buttonText}>Мемори</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#1ABC9C' }]}
            onPress={() => router.push('/trace-letter')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>✏️</Text>
            <Text style={styles.buttonText}>Обведи букву</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#FFB800' }]}
            onPress={() => router.push('/trophies')}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonEmoji}>🏆</Text>
            <Text style={styles.buttonText}>Трофеи</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Модалка ежедневной награды */}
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
  container: { flex: 1, backgroundColor: '#FFF8E7' },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emoji: { fontSize: 36, marginRight: 8 },
  titleBlock: { marginRight: 10 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4A4A4A' },
  subtitle: { fontSize: 11, color: '#8A8A8A', marginTop: 1 },
  starsBadge: {
    backgroundColor: '#FFF3C4',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 18,
  },
  starsText: { fontSize: 14, fontWeight: 'bold', color: '#B8860B' },

  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
    flexWrap: 'wrap',
    maxWidth: 640,
    alignSelf: 'center',
  },
  button: {
    width: 104,
    height: 88,
    borderRadius: 18,
    margin: 4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 4,
  },
  buttonEmoji: { fontSize: 28, marginBottom: 2 },
  buttonText: {
    fontSize: 10.5,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },

  // Модалка
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    paddingHorizontal: 40,
    paddingVertical: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    alignItems: 'center',
    minWidth: 280,
    borderWidth: 4,
    borderColor: '#FFB800',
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
    color: '#4A4A4A',
    marginBottom: 6,
  },
  modalStreak: {
    fontSize: 18,
    color: '#8A8A8A',
    marginBottom: 14,
  },
  modalReward: {
    backgroundColor: '#FFF3C4',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 20,
  },
  modalRewardText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#B8860B',
  },
  modalButton: {
    paddingHorizontal: 40,
    paddingVertical: 14,
    backgroundColor: '#6BCB77',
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
    color: '#FFFFFF',
  },
  parentsButton: {
    marginLeft: 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  parentsIcon: { fontSize: 20 },
});
