import React, { useRef, useState } from 'react';
import { showRewardedAd } from '../utils/ads';
import { showKidAlert } from '../utils/kidAlert';
import { SIZES } from '../utils/sharedStyles';
import { APP_THEME } from '../utils/theme';

import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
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
  /** Синхронный двойник busy: state обновляется не сразу, двойной тап проскакивал. */
  const busyRef = useRef(false);

  const canAfford = currentStars >= STAR_UNLOCK_COST;

  // ─── Открыть за звёзды ──────────────────────────────
  const handleUnlockWithStars = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);

    try {
      const result = await unlockGameWithStars(gameId);

      if (result.success) {
        onStarsChanged(currentStars - STAR_UNLOCK_COST);
        showKidAlert(
          '🎉 Игра открыта!',
          `«${gameTitle}» доступна на ${STAR_UNLOCK_DAYS} дня. Играй с удовольствием!`,
          [{ text: 'Отлично!', onPress: onUnlocked }],
        );
      } else if (result.error === 'not_enough_stars') {
        showKidAlert(
          'Мало звёзд',
          `Нужно ${STAR_UNLOCK_COST} ⭐, у тебя ${currentStars}. Играй в другие игры или посмотри видео, чтобы получить больше!`,
        );
      } else {
        showKidAlert('Ошибка', 'Не удалось открыть игру');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  // ─── Открыть за рекламу ─────────────────────────────
  const handleWatchAd = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);

    try {
      const adResult = await showRewardedAd();

      if (!adResult.success) {
        if (adResult.error === 'closed') {
          showKidAlert('Видео не досмотрено', 'Чтобы открыть игру, посмотри видео до конца.');
        } else {
          showKidAlert('Реклама недоступна', 'Попробуй позже или открой игру за звёзды.');
        }
        return;
      }

      // Реклама просмотрена — открываем игру
      const unlockResult = await unlockGameWithAd(gameId);

      if (unlockResult.success) {
        showKidAlert(
          '🎉 Игра открыта!',
          `«${gameTitle}» доступна на ${AD_UNLOCK_DAYS} день. Играй с удовольствием!`,
          [{ text: 'Отлично!', onPress: onUnlocked }],
        );
      } else {
        showKidAlert('Ошибка', 'Не удалось открыть игру');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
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
              <Text style={[styles.optionTitle, styles.optionTitleOnYellow]}>
                Открыть за {STAR_UNLOCK_COST} ⭐
              </Text>
              <Text style={[styles.optionSubtitle, styles.optionSubtitleOnYellow]}>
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
              <ActivityIndicator color={APP_THEME.surface} style={{ marginRight: 14 }} />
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
    ...SIZES.shadowXl,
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
    ...SIZES.shadowMd,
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
    // Базовая кнопка — фиолетовая (adOption): белый даёт 3.65:1, тёмный 4.5:1
    color: APP_THEME.textOnAccent,
  },
  optionSubtitle: {
    fontSize: 12,
    color: APP_THEME.textOnAccent,
    marginTop: 2,
  },
  /** Жёлтая кнопка: белый текст на #FFD93D даёт 1.38:1 — только тёмный. */
  optionTitleOnYellow: {
    color: APP_THEME.textDark,
  },
  optionSubtitleOnYellow: {
    color: APP_THEME.textDark,
    opacity: 0.9,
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
