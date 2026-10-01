import React, { useState } from 'react';
import { showRewardedAd } from '../utils/ads';
import { APP_THEME } from '../utils/theme';

import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  STAR_UNLOCK_COST,
  STAR_UNLOCK_DAYS,
  AD_UNLOCK_DAYS,
  unlockGameWithStars,
  unlockGameWithAd,
} from '../utils/premium';

type Props = {
  visible: boolean;
  gameId: string;
  gameTitle: string;
  currentStars: number;
  onClose: () => void;
  onUnlocked: () => void;
  onStarsChanged: (newStars: number) => void;
};

export default function PremiumLockModal({
  visible,
  gameId,
  gameTitle,
  currentStars,
  onClose,
  onUnlocked,
  onStarsChanged,
}: Props) {
  const [busy, setBusy] = useState(false);

  const canAfford = currentStars >= STAR_UNLOCK_COST;

  // ─── Открыть за звёзды ──────────────────────────────
  const handleUnlockWithStars = async () => {
    if (busy) return;
    setBusy(true);

    const result = await unlockGameWithStars(gameId);
    setBusy(false);

    if (result.success) {
      onStarsChanged(currentStars - STAR_UNLOCK_COST);
      Alert.alert(
        '🎉 Игра открыта!',
        `«${gameTitle}» доступна на ${STAR_UNLOCK_DAYS} дня. Играй с удовольствием!`,
        [{ text: 'Отлично!', onPress: onUnlocked }],
      );
    } else if (result.error === 'not_enough_stars') {
      Alert.alert(
        'Мало звёзд',
        `Нужно ${STAR_UNLOCK_COST} ⭐, у тебя ${currentStars}. Играй в другие игры или посмотри видео, чтобы получить больше!`,
      );
    } else {
      Alert.alert('Ошибка', 'Не удалось открыть игру');
    }
  };

  // ─── Открыть за рекламу ─────────────────────────────
  const handleWatchAd = async () => {
    if (busy) return;
    setBusy(true);

    const adResult = await showRewardedAd();

    if (!adResult.success) {
      setBusy(false);
      if (adResult.error === 'closed') {
        Alert.alert('Видео не досмотрено', 'Чтобы открыть игру, посмотри видео до конца.');
      } else {
        Alert.alert('Реклама недоступна', 'Попробуй позже или открой игру за звёзды.');
      }
      return;
    }

    // Реклама просмотрена — открываем игру
    const unlockResult = await unlockGameWithAd(gameId);
    setBusy(false);

    if (unlockResult.success) {
      Alert.alert(
        '🎉 Игра открыта!',
        `«${gameTitle}» доступна на ${AD_UNLOCK_DAYS} день. Играй с удовольствием!`,
        [{ text: 'Отлично!', onPress: onUnlocked }],
      );
    } else {
      Alert.alert('Ошибка', 'Не удалось открыть игру');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.lockEmoji}>🔒</Text>
          <Text style={styles.title}>Игра закрыта</Text>
          <Text style={styles.subtitle}>
            «{gameTitle}» — премиум-игра.{'\n'}
            Открой её на время — выбери способ:
          </Text>

          {/* Кнопка 1: Открыть за звёзды */}
          <TouchableOpacity
            style={[styles.optionButton, styles.starOption, !canAfford && styles.optionDisabled]}
            onPress={handleUnlockWithStars}
            disabled={!canAfford || busy}
            activeOpacity={0.85}
          >
            <Text style={styles.optionEmoji}>⭐</Text>
            <View style={styles.optionTextWrap}>
              <Text style={styles.optionTitle}>Открыть за {STAR_UNLOCK_COST} ⭐</Text>
              <Text style={styles.optionSubtitle}>
                {canAfford
                  ? `На ${STAR_UNLOCK_DAYS} дня · у тебя ${currentStars} ⭐`
                  : `Нужно ${STAR_UNLOCK_COST} ⭐ · у тебя ${currentStars}`}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Кнопка 2: Посмотреть видео */}
          <TouchableOpacity
            style={[styles.optionButton, styles.adOption]}
            onPress={handleWatchAd}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" style={{ marginRight: 14 }} />
            ) : (
              <Text style={styles.optionEmoji}>🎬</Text>
            )}
            <View style={styles.optionTextWrap}>
              <Text style={styles.optionTitle}>Посмотреть видео</Text>
              <Text style={styles.optionSubtitle}>Открыть на {AD_UNLOCK_DAYS} день</Text>
            </View>
          </TouchableOpacity>

          {/* Кнопка "Позже" */}
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
            disabled={busy}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelText}>Позже</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: APP_THEME.surface,
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 16,
  },
  lockEmoji: { fontSize: 56, marginBottom: 4 },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },

  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 18,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  starOption: {
    backgroundColor: APP_THEME.accentYellow,
  },
  adOption: {
    backgroundColor: APP_THEME.accentPurple,
  },
  optionDisabled: {
    opacity: 0.5,
  },
  optionEmoji: {
    fontSize: 32,
    marginRight: 14,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  optionSubtitle: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.9,
    marginTop: 2,
  },

  cancelButton: {
    marginTop: 6,
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  cancelText: {
    fontSize: 14,
    color: APP_THEME.textMuted,
    fontWeight: '600',
  },
});
