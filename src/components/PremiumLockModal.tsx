import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { showRewardedAd } from '../utils/ads';
import { showKidAlert } from '../utils/kidAlert';
import { getActionAudio } from '../utils/actionAudio';
import {
  cancelVoiceSequence,
  playVoiceSequence,
  type VoiceSequenceHandle,
} from '../utils/voiceSequence';
import { SIZES } from '../utils/sharedStyles';
import { APP_THEME } from '../utils/theme';
import { useResponsive, isPhoneRole } from '../utils/responsive';
import { declOfDays } from '../utils/menuTime';
import { useIdleBreathScale } from '../hooks/useIdlePulse';
import { useReduceMotion } from '../utils/motion';

import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
  ScrollView,
  Linking,
  Easing,
} from 'react-native';
import { SUBSCRIPTION_PAGE_URL } from '../config';
import { IS_VK_BUILD, IS_RUSTORE_BUILD } from '../config/platform';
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

/**
 * Ключи записей ««X» закрыта. Открой за звёзды или посмотри видео.»
 * (assets/audio/actions/, записи владельца по аудиту TTS P1-2).
 * trace-letter - `risovalkazakrita` (2026-11-10, перезапись владельца под
 * новое название игры «Рисовалка»; прежний premiumzakrytaobvedibukvu
 * убран из карт, файл-сирота удалён 2026-12-04; откат - git-история).
 */
const PREMIUM_LOCK_VOICE: Record<string, string> = {
  match3: 'premiumzakryta3vryad',
  memory: 'premiumzakrytamemori',
  'build-word': 'premiumzakrytasoberislovo',
  'missing-letter': 'premiumzakrytabukvapoteryalas',
  'trace-letter': 'risovalkazakrita',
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
  const r = useResponsive();
  const isPhone = isPhoneRole(r.width, r.height, r.isTablet);
  // Мягкая пульсация кнопки подписки: только пока окно открыто и без «Уменьшить движение»
  const reduceMotion = useReduceMotion();
  const subscribePulse = useIdleBreathScale({
    active: visible,
    cycleMs: 2000,
    maxScale: 1.03,
    reduceMotion,
  });
  // Золотая рамка кнопки подписки крутится, пока окно открыто (без «Уменьшить движение»)
  const goldSpin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible || reduceMotion) {
      goldSpin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(goldSpin, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [visible, reduceMotion, goldSpin]);
  const goldAngle = useMemo(
    () => goldSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }),
    [goldSpin],
  );

  const canAfford = currentStars >= STAR_UNLOCK_COST;

  // Ребёнок 2–7 лет не читает: объясняем голосом, что делать.
  // Фраза - запись владельца по названию игры (PREMIUM_LOCK_VOICE),
  // склейкой playVoiceSequence: один голосовой поток, быстрые тапы
  // по разным играм не наезжают друг на друга. Нет ключа/записи -
  // тишина + DEV-варн, без TTS-робота (политика snake/memory).
  // Ушли с модалки (или открыли поверх алерт) - фраза замолкает.
  useEffect(() => {
    if (!visible) return;
    const voiceKey = PREMIUM_LOCK_VOICE[gameId] ?? null;
    if (!voiceKey || getActionAudio(voiceKey) === null) {
      if (__DEV__) {
        console.warn(`[premium-lock] нет mp3: action/${voiceKey ?? `${gameId}-lock-voice`}`);
      }
      return;
    }
    const handle: VoiceSequenceHandle = playVoiceSequence([{ kind: 'action', key: voiceKey }]);
    return () => {
      handle.cancel();
    };
  }, [visible, gameId]);

  // ─── Открыть за звёзды ──────────────────────────────
  // Списывается 30 ⭐, поэтому сначала подтверждение: один случайный тап по
  // кнопке не должен обнулять накопленное. Внутри - та же защита от двойного тапа.
  const handleUnlockWithStars = () => {
    if (busyRef.current || !canAfford) return;
    // Гасим и mp3-фразу модалки, и TTS-хвост: у подтверждения свой голос
    // (TTS - фраза динамическая), без этого он звучал бы поверх записи
    cancelVoiceSequence();
    showKidAlert(
      `Отдать ${STAR_UNLOCK_COST} ⭐?`,
      `«${gameTitle}» откроется на ${STAR_UNLOCK_DAYS} ${declOfDays(STAR_UNLOCK_DAYS)}.`,
      [
        { text: 'Отмена', cancel: true },
        { text: 'Открыть', onPress: () => void unlockWithStars() },
      ],
      // «Отдать тридцать звёзд?» - запись владельца (Q2 аудита
      // voice-audit-modals-video-2026-11-17); хвост с названием игры
      // и сроком остаётся визуальным (otkroetsyanatridnya НЕ подключается)
      ['otdat30zvezd'],
    );
  };

  const unlockWithStars = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);

    try {
      const result = await unlockGameWithStars(gameId);

      if (result.success) {
        onStarsChanged(currentStars - STAR_UNLOCK_COST);
        showKidAlert(
          '🎉 Игра открыта!',
          `«${gameTitle}» доступна на ${STAR_UNLOCK_DAYS} ${declOfDays(STAR_UNLOCK_DAYS)}. Играй с удовольствием!`,
          [{ text: 'Отлично!', onPress: onUnlocked }],
          // Голос - запись «Игра открыта!»; хвост с названием/сроком
          // остаётся визуальным (динамика без записи, аудит §7-B)
          ['igraotkruta'],
        );
      } else if (result.error === 'not_enough_stars') {
        showKidAlert(
          'Мало звёзд',
          `Нужно ${STAR_UNLOCK_COST} ⭐, у тебя ${currentStars}. Играй в другие игры или посмотри видео, чтобы получить больше!`,
          undefined,
          // «Мало звёзд» + «Играй в другие игры или посмотри видео…» -
          // сироты аудита, числа в тексте остаются визуальными
          ['malozvezd', 'igraivdrugieigriiliposmotrivideo'],
        );
      } else {
        showKidAlert('Ошибка', 'Не удалось открыть игру', undefined, ['oshibakaneudalosotkritigru']);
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

    // Фраза модалки не должна «договориться» поверх ролика (тишина в рекламе -
    // требование платформы) и не должна воскреснуть из suspend после него
    cancelVoiceSequence();

    try {
      const adResult = await showRewardedAd();

      if (!adResult.success) {
        if (adResult.error === 'closed') {
          showKidAlert(
            'Видео не досмотрено',
            'Чтобы открыть игру, посмотри видео до конца.',
            undefined,
            ['vidionedosmotreno'],
          );
        } else {
          showKidAlert(
            'Реклама недоступна',
            'Попробуй позже или открой игру за звёзды.',
            undefined,
            // Запись говорит «Реклама недоступна, попробуй позже» -
            // хвост «или открой за звёзды» остаётся визуальным (звёздная
            // кнопка модалки перед глазами)
            ['reklamanedostupnapoprobuypozzhe'],
          );
        }
        return;
      }

      // Реклама просмотрена - открываем игру
      const unlockResult = await unlockGameWithAd(gameId);

      if (unlockResult.success) {
        showKidAlert(
          '🎉 Игра открыта!',
          `«${gameTitle}» доступна на ${AD_UNLOCK_DAYS} день. Играй с удовольствием!`,
          [{ text: 'Отлично!', onPress: onUnlocked }],
          ['igraotkruta'],
        );
      } else {
        showKidAlert('Ошибка', 'Не удалось открыть игру', undefined, ['oshibakaneudalosotkritigru']);
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  // Контент модалки: общий для телефона (full-screen, в скролле) и остальных
  // (центрированная карточка). Развёрнут - без вложенной зависимости от роли.
  const content = (
    <>
            <Text style={[styles.lockEmoji, isPhone && styles.lockEmojiPhone]}>🔒</Text>
            <Text style={[styles.title, isPhone && styles.titlePhone]}>Игра закрыта</Text>
      <Text style={[styles.subtitle, isPhone && styles.subtitlePhone]}>
        «{gameTitle}» - премиум-игра.{'\n'}
        Открой её на время - выбери способ:
      </Text>
      {/* Кнопка 1: Открыть за звёзды - крупный выход (мин 48 px высоты) */}
      <TouchableOpacity
        style={isPhone
          ? [styles.optionButton, styles.optionButtonPhone, styles.starOption, !canAfford && styles.optionDisabled]
          : [styles.optionButton, styles.starOption, !canAfford && styles.optionDisabled]}
        onPress={handleUnlockWithStars}
        disabled={!canAfford || busy}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canAfford || busy }}
        accessibilityLabel={
          canAfford
            ? `Открыть игру «${gameTitle}» за ${STAR_UNLOCK_COST} звёзд, у тебя ${currentStars}`
            : `Нужно ${STAR_UNLOCK_COST} звёзд, у тебя ${currentStars} - пока не хватает`
        }
      >
        <Text style={[styles.optionEmoji, isPhone && styles.optionEmojiPhone]}>⭐</Text>
        <View style={styles.optionTextWrap}>
          <Text style={[styles.optionTitle, styles.optionTitleOnYellow]}>
            Открыть за {STAR_UNLOCK_COST} ⭐
          </Text>
          <Text style={[styles.optionSubtitle, styles.optionSubtitleOnYellow]}>
            {canAfford
              ? `На ${STAR_UNLOCK_DAYS} ${declOfDays(STAR_UNLOCK_DAYS)} · у тебя ${currentStars} ⭐`
              : `Нужно ${STAR_UNLOCK_COST} ⭐ · у тебя ${currentStars}`}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Кнопка 2: Посмотреть видео */}
      <TouchableOpacity
        style={[styles.optionButton, isPhone && styles.optionButtonPhone, styles.adOption]}
        onPress={handleWatchAd}
        disabled={busy}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        accessibilityLabel={`Посмотреть видео и открыть игру «${gameTitle}» на ${AD_UNLOCK_DAYS} день`}
      >
        {busy ? (
          <ActivityIndicator color={APP_THEME.surface} style={{ marginRight: 14 }} />
        ) : (
          <Text style={[styles.optionEmoji, isPhone && styles.optionEmojiPhone]}>🎬</Text>
        )}
        <View style={styles.optionTextWrap}>
          <Text style={styles.optionTitle}>Посмотреть видео</Text>
          <Text style={styles.optionSubtitle}>Открыть на {AD_UNLOCK_DAYS} день</Text>
        </View>
      </TouchableOpacity>

      {/* Кнопка 3: подписка «Буквоша+» - страница оформления на сайте (мягко
          пульсирует). В VK- и RuStore-сборках оплаты/подписки на сайте нет:
          путь активации «Буквоша+» в RuStore - ввод кода в родительском
          разделе (решение владельца 2026-12-10). */}
      {!IS_VK_BUILD && !IS_RUSTORE_BUILD && (
      <Animated.View style={{ width: '100%', transform: [{ scale: subscribePulse }] }}>
        <View style={[styles.goldRing, isPhone && styles.goldRingPhone]}>
          <Animated.View
            pointerEvents="none"
            style={[styles.goldSpin, { transform: [{ rotate: goldAngle }] }]}
          >
            <LinearGradient
              colors={[
                APP_THEME.accentGold,
                APP_THEME.goldBright,
                APP_THEME.accentGold,
                APP_THEME.goldBright,
                APP_THEME.accentGold,
              ]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          <TouchableOpacity
            style={[
              styles.optionButton,
              isPhone && styles.optionButtonPhone,
              styles.subscribeOption,
              styles.subscribeInner,
            ]}
            onPress={() => Linking.openURL(SUBSCRIPTION_PAGE_URL)}
            disabled={busy}
            activeOpacity={0.85}
            accessibilityRole="link"
            accessibilityLabel="Подписка Буквоша плюс: все игры открыты и без рекламы. Откроется сайт"
          >
            <Text style={[styles.optionEmoji, isPhone && styles.optionEmojiPhone]}>✨</Text>
            <View style={styles.optionTextWrap}>
              <Text style={styles.optionTitle}>Подписка «Буквоша +»</Text>
              <Text style={styles.optionSubtitle}>Все игры открыты, без рекламы · на сайте</Text>
            </View>
          </TouchableOpacity>
        </View>
      </Animated.View>
      )}

      {/* Кнопка "Позже" - крупный выход (мин 48 px высоты) */}
      <TouchableOpacity
        style={styles.cancelButton}
        onPress={onClose}
        disabled={busy}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Закрыть и вернуться в меню"
      >
        <Text style={styles.cancelText}>Позже</Text>
      </TouchableOpacity>
    </>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Телефонная роль: модалка full-screen (карточка 460×~440 при высоте окна
          320 обрезала верх/низ на 61 px - кнопка «Позже» была недоступна);
          фон непрозрачный surface, ✕ в левом верхнем углу + большая «Позже»
          внизу. Планшет/десктоп - прежняя центрированная карточка (не тронута). */}
      <View style={[styles.overlay, isPhone && styles.overlayPhone]}>
        <View style={[styles.card, isPhone && styles.cardPhone]}>
          {isPhone && (
            <TouchableOpacity
              style={styles.closeX}
              onPress={onClose}
              disabled={busy}
              activeOpacity={0.7}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Закрыть"
            >
              <Text style={styles.closeXText}>✕</Text>
            </TouchableOpacity>
          )}
          {/* Телефон: контент в скролле - короткий по центру, длинный скроллится.
              Планшет/десктоп: прежняя непрерывная карточка. */}
          {isPhone ? (
            <ScrollView
              style={styles.contentScroll}
              contentContainerStyle={styles.contentPhone}
              showsVerticalScrollIndicator={false}
              alwaysBounceVertical={false}
            >
              {content}
            </ScrollView>
          ) : (
            content
          )}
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
  // Телефон: full-screen - фон без паддингов, карточка на всю площадь
  // (непрозрачный surface - MusicButton/меню под ней не видны, R3/R10)
  overlayPhone: {
    padding: 0,
    backgroundColor: APP_THEME.surface,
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
  cardPhone: {
    // Full-screen: без скруглений/рамки/тени/пасдингов карточки (контент сам
    // держит отступы) - иначе padding 24×2 съедал 48 px высоты и «Позже»
    // вылезала за нижний край на 568×320
    height: '100%',
    maxWidth: undefined,
    padding: 0,
    borderRadius: 0,
    borderWidth: 0,
    boxShadow: [],
  },
  // ✕ на full-screen - 44×44, левый верхний угол: правый занят системными
  // кнопками ВК на мобильной платформе (заголовок ниже, не под ней)
  closeX: {
    position: 'absolute',
    top: SIZES.paddingMd + 4,
    left: SIZES.paddingMd,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: APP_THEME.surfaceMuted,
    zIndex: 10,
  },
  closeXText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
  },
  contentScroll: {
    width: '100%',
    height: '100%',
  },
  // Короткий контент по центру, длинный - со скроллом (R6): height 100% +
  // центр; если контент выше - контейнер растянется по контенту и скроллится
  contentPhone: {
    width: '100%',
    minHeight: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    overflow: 'visible',
  },
  lockEmoji: { fontSize: 56, marginBottom: 4 },
  // Телефон: полный контент должен влезать в высоту 320 - компактные размеры
  // (скролл остаётся подстраховкой для самых тесных экранов/крупных шрифтов)
  lockEmojiPhone: { fontSize: 40, marginBottom: 0 },
  titlePhone: { fontSize: 20, marginBottom: 4 },
  subtitlePhone: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  optionEmojiPhone: { fontSize: 24, marginRight: 10 },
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
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 18,
    marginBottom: 10,
    ...SIZES.shadowMd,
  },
  optionButtonPhone: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 48,
    marginBottom: 8,
  },
  starOption: {
    backgroundColor: APP_THEME.accentYellow,
  },
  adOption: {
    backgroundColor: APP_THEME.accentPurple,
  },
  subscribeOption: {
    backgroundColor: APP_THEME.accentBlue,
  },
  // Рамка: вращающийся золотой градиент, кнопка поверх с отступом 3 px
  goldRing: {
    width: '100%',
    borderRadius: 21,
    overflow: 'hidden',
    marginBottom: 10,
  },
  goldRingPhone: {
    marginBottom: 8,
  },
  goldSpin: {
    position: 'absolute',
    left: '-100%',
    top: '-100%',
    width: '300%',
    height: '300%',
  },
  subscribeInner: {
    width: 'auto',
    alignSelf: 'stretch',
    margin: 3,
    marginBottom: 3,
    borderRadius: 15,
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
    // Базовая кнопка - фиолетовая (adOption): белый даёт 3.65:1, тёмный 4.5:1
    color: APP_THEME.textOnAccent,
  },
  optionSubtitle: {
    fontSize: 12,
    color: APP_THEME.textOnAccent,
    marginTop: 2,
  },
  /** Жёлтая кнопка: белый текст на #FFD93D даёт 1.38:1 - только тёмный. */
  optionTitleOnYellow: {
    color: APP_THEME.textDark,
  },
  optionSubtitleOnYellow: {
    color: APP_THEME.textDark,
    opacity: 0.9,
  },

  cancelButton: {
    marginTop: SIZES.paddingXs,
    minHeight: 48,
    minWidth: 120,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
  },
  cancelText: {
    fontSize: 18,
    color: APP_THEME.textSecondary,
    fontWeight: '600',
  },
});
