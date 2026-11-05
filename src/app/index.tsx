import AdBanner from '../components/AdBanner';
import GradientBackground from '../components/GradientBackground';
import MusicButton from '../components/MusicButton';
import PremiumLockModal from '../components/PremiumLockModal';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { showRewardedAd } from '../utils/ads';
import { showKidAlert } from '../utils/kidAlert';
import { isGameUnlocked, STAR_UNLOCK_COST } from '../utils/premium';
import { useResponsive } from '../utils/responsive';
import { addStars, getStars, updateStreak, getBestScores, BestScores } from '../utils/storage';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';
import { playSfx } from '../utils/sounds';
import { getDailyGiftStatus } from '../utils/dailyGift';
import { useReduceMotion } from '../utils/motion';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Modal,
  Animated,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  getStarRewardStatus,
  markStarRewardClaimed,
  formatCooldown,
  STAR_REWARD_VALUE,
} from '../utils/adRewards';

type GameEntry = {
  id: string;
  title: string;
  /** Fallback, если логотипа нет (логотипы есть не у всех игр). */
  emoji: string;
  /** Логотип кнопки из assets/images/logos/; undefined → играем эмодзи. */
  logo?: number;
  color: string;
  route: string;
};

const GAMES: GameEntry[] = [
  {
    id: 'study',
    title: 'Алфавит',
    emoji: '📚',
    logo: require('../../assets/images/logos/study.jpg'),
    color: APP_THEME.accentBlue,
    route: '/study',
  },
  {
    id: 'bubbles',
    title: 'Шарики',
    emoji: '🫧',
    logo: require('../../assets/images/logos/bubbles-logo.jpg'),
    color: APP_THEME.accentPurple,
    route: '/bubbles',
  },
  {
    id: 'match3',
    title: '3 в ряд',
    emoji: '💎',
    logo: require('../../assets/images/logos/match3-logo.jpg'),
    color: APP_THEME.accentCyan,
    route: '/match3',
  },
  {
    id: 'game',
    title: 'Найди букву',
    emoji: '🎮',
    color: APP_THEME.accentRed,
    route: '/game',
  },
  {
    id: 'build-word',
    title: 'Собери слово',
    emoji: '🧱',
    logo: require('../../assets/images/logos/build-word.jpg'),
    color: APP_THEME.accentDeepOrange,
    route: '/build-word',
  },
  {
    id: 'build-sentence',
    title: 'Собери предложение',
    emoji: '📝',
    logo: require('../../assets/images/logos/build-sentence.png'),
    color: APP_THEME.accentTangerine,
    route: '/build-sentence',
  },
  {
    id: 'missing-letter',
    title: 'Буква потерялась',
    emoji: '❓',
    logo: require('../../assets/images/logos/missing-letter-logo.jpeg'),
    color: APP_THEME.danger,
    route: '/missing-letter',
  },
  {
    id: 'memory',
    title: 'Мемори',
    emoji: '🎴',
    logo: require('../../assets/images/logos/memory-logo.jpeg'),
    color: APP_THEME.accentViolet,
    route: '/memory',
  },
  {
    id: 'trace-letter',
    title: 'Обведи букву',
    emoji: '✏️',
    logo: require('../../assets/images/logos/trace-letter.jpg'),
    color: APP_THEME.accentEmerald,
    route: '/trace-letter',
  },
  {
    id: 'snake',
    title: 'Змейка',
    emoji: '🐍',
    logo: require('../../assets/images/logos/snake.jpg'),
    color: APP_THEME.accentSeaGreen,
    route: '/snake',
  },
  {
    id: 'mosaic',
    title: 'Мозаика',
    emoji: '🧩',
    logo: require('../../assets/images/logos/mosaic.jpg'),
    color: APP_THEME.accentIndigo,
    route: '/mosaic',
  },
  {
    id: 'zaitsev-cubes',
    title: 'Кубики Зайцева',
    emoji: '🎲',
    logo: require('../../assets/images/logos/zaitsev.jpg'),
    color: APP_THEME.accentAmber,
    route: '/zaitsev-cubes',
  },
];

// Логотип широкой кнопки «Трофеи» — не GameEntry, кнопка всегда одна
// (as number | undefined — как у GameEntry.logo: нет файла → эмодзи-фолбэк)
const TROPHIES_LOGO = require('../../assets/images/logos/trophies.jpg') as number | undefined;

// ─── Константы масштаба для веба ────────────────────────
const WEB_SCALE_BASE = 1200;
const WEB_SCALE_MIN = 0.9;
const WEB_SCALE_MAX = 1.4;

// ─── Категории игр ──────────────────────────────────────
type CategoryDef = {
  emoji: string;
  label: string;
  gameIds: string[];
};

const GAME_CATEGORIES: CategoryDef[] = [
  { emoji: '📚', label: 'Учимся', gameIds: ['study', 'game', 'missing-letter', 'trace-letter'] },
  { emoji: '🎮', label: 'Играем', gameIds: ['bubbles', 'match3', 'mosaic', 'memory', 'snake'] },
  { emoji: '📖', label: 'Читаем', gameIds: ['build-word', 'build-sentence', 'zaitsev-cubes'] },
];

// ─── Маппинг рекордов для игр ───────────────────────────
const BEST_SCORE_KEY: Record<string, keyof BestScores> = {
  bubbles: 'bubblesScore',
  match3: 'match3Score',
  game: 'gameStreak',
  'build-word': 'buildWords',
  'build-sentence': 'buildSentences',
  'missing-letter': 'missingLetters',
  memory: 'memoryMoves',
  'trace-letter': 'traceLetters',
  snake: 'snakeWords',
  mosaic: 'mosaicWords',
  'zaitsev-cubes': 'zaitsevWords',
};

// ─── Подсказки доступности ──────────────────────────────
const GAME_HINTS: Record<string, string> = {
  study: 'Изучай буквы, смотри видео и читай стихи',
  bubbles: 'Лопай шарики с буквами',
  match3: 'Собирай три в ряд',
  game: 'Найди нужную букву',
  'build-word': 'Собери слово из букв',
  'build-sentence': 'Сложи слова по порядку — получится предложение',
  'missing-letter': 'Угадай пропущенную букву',
  memory: 'Найди пары карточек',
  'trace-letter': 'Обведи букву пальцем',
  snake: 'Веди змейку и собирай буквы слова',
  mosaic: 'Собери картинку из кусочков',
  'zaitsev-cubes': 'Собери слово из кубиков-слогов',
};

// ─── Кнопка игры с пружинной анимацией и визуальным состоянием ──
function GameButton({
  game,
  isLocked,
  bestScore,
  onPress,
  width,
  height,
  margin,
  borderRadius,
  emojiSize,
  textSize,
  reduceMotion,
}: {
  game: GameEntry;
  isLocked: boolean;
  bestScore: number;
  onPress: () => void;
  width: number;
  height: number;
  margin: number;
  borderRadius: number;
  emojiSize: number;
  textSize: number;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (!reduceMotion) {
      scale.value = withSpring(0.94, { damping: 14, stiffness: 350 });
    }
    // Вибрацию (Light) поднимает сам playSfx — отдельный вызов не нужен
    playSfx('click');
  }, [reduceMotion, scale]);

  const handlePressOut = useCallback(() => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 14, stiffness: 350 });
    }
  }, [reduceMotion, scale]);

  return (
    <Reanimated.View style={[animatedStyle, { margin }]}>
      <TouchableOpacity
        style={[
          styles.button,
          {
            // Логотип заливает кнопку целиком — цветную подложку не показываем
            backgroundColor: game.logo ? undefined : game.color,
            width,
            height,
            borderRadius,
            opacity: isLocked ? 0.65 : 1,
          },
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={
          isLocked
            ? `${game.title}, закрыта, нужно ${STAR_UNLOCK_COST} звёзд`
            : game.title
        }
        accessibilityHint={GAME_HINTS[game.id] ?? ''}
      >
        {game.logo ? (
          <>
            {/* Логотип: картинка на всю кнопку */}
            <Image
              source={game.logo}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width,
                height,
                borderRadius,
                opacity: isLocked ? 0.5 : 1,
              }}
              resizeMode="cover"
            />
            {/* Затемняющий оверлей для заблокированных игр */}
            {isLocked && (
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: 'rgba(0,0,0,0.3)',
                    borderRadius,
                  },
                ]}
              />
            )}
            {/* Скрим под подписью: затемнение к низу — текст читается на любой картинке */}
            <LinearGradient
              pointerEvents="none"
              colors={[APP_THEME.scrimTransparent, APP_THEME.overlayLight]}
              locations={[0, 1]}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: Math.round(height * 0.45),
                borderBottomLeftRadius: borderRadius,
                borderBottomRightRadius: borderRadius,
              }}
            />
            {/* Подпись поверх картинки */}
            <Text
              style={[
                styles.buttonText,
                textShadowStyle(0, 1, 3, APP_THEME.overlayDeep),
                {
                  position: 'absolute',
                  left: SIZES.paddingSm,
                  right: SIZES.paddingSm,
                  bottom: Math.round(height * 0.06),
                  fontSize: textSize,
                  textAlign: 'center',
                  opacity: isLocked ? 0.5 : 1,
                },
              ]}
            >
              {game.title}
            </Text>
          </>
        ) : (
          <>
            {/* Затемняющий оверлей для заблокированных игр */}
            {isLocked && (
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: 'rgba(0,0,0,0.3)',
                    borderRadius,
                  },
                ]}
              />
            )}

            {/* Иконка: эмодзи-фолбэк (логотипа нет) */}
            <Text
              style={[
                styles.buttonEmoji,
                {
                  fontSize: emojiSize,
                  opacity: isLocked ? 0.5 : 1,
                },
              ]}
            >
              {game.emoji}
            </Text>
            <Text style={[styles.buttonText, { fontSize: textSize }]}>
              {game.title}
            </Text>
          </>
        )}

        {/* Бейдж: замок + цена для заблокированных, рекорд для открытых */}
        {isLocked ? (
          <View style={styles.lockBadge}>
            <Text style={styles.lockBadgeText}>🔒 {STAR_UNLOCK_COST}⭐</Text>
          </View>
        ) : bestScore > 0 ? (
          <View style={styles.recordBadge}>
            <Text style={styles.recordBadgeText}>🏅 {bestScore}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const [stars, setStars] = useState(0);
  const [unlocked, setUnlocked] = useState<{ [key: string]: boolean }>({});
  const [unlockedLoading, setUnlockedLoading] = useState(true);
  const [bestScores, setBestScores] = useState<BestScores>({});
  const [dailyGiftAvailable, setDailyGiftAvailable] = useState(false);

  const [adRewardAvailable, setAdRewardAvailable] = useState(true);
  const [adRewardRemainingMs, setAdRewardRemainingMs] = useState(0);
  const [adBusy, setAdBusy] = useState(false);
  /** Синхронный двойник adBusy: state обновляется не сразу, двойной тап проскакивал. */
  const adBusyRef = useRef(false);
  /** То же для кнопки «Удвоить». */
  const doublingRef = useRef(false);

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
  const starsBounce = React.useRef(new Animated.Value(1)).current;
  const prevStarsRef = useRef(0);

  // ─── Адаптивные размеры ───────────────────────────────
  // Для веба — своя шкала, зависящая от ширины окна (ограничена до 1.4)
  const webScale = r.isWeb ? Math.min(WEB_SCALE_MAX, Math.max(WEB_SCALE_MIN, r.width / WEB_SCALE_BASE)) : 1;

  // На вебе — крупные элементы, на мобильных — как было
  const buttonW = r.isWeb
    ? Math.round(180 * webScale)
    : r.s(r.isTablet ? 130 : r.isSmall ? 88 : 104);

  const buttonH = r.isWeb
    ? Math.round(150 * webScale)
    : r.s(r.isTablet ? 110 : r.isSmall ? 76 : 88);

  const buttonMargin = r.isWeb ? Math.round(10 * webScale) : r.isSmall ? 3 : 4;

  const buttonBorderRadius = r.isWeb ? Math.round(24 * webScale) : r.s(18);

  const buttonEmojiSize = r.isWeb ? Math.round(52 * webScale) : r.s(r.isSmall ? 22 : 28);

  const buttonTextSize = r.isWeb ? Math.round(16 * webScale) : r.s(r.isSmall ? 9 : 10.5);

  // Шапка
  const headerEmojiSize = r.isWeb ? Math.round(56 * webScale) : r.s(r.isSmall ? 28 : 36);

  const titleSize = r.isWeb ? Math.round(36 * webScale) : r.s(r.isSmall ? 18 : 24);

  const subtitleSize = r.isWeb ? Math.round(15 * webScale) : r.s(r.isSmall ? 9 : 11);

  const starsBadgeTextSize = r.isWeb ? Math.round(24 * webScale) : r.s(r.isSmall ? 14 : 17);

  const starsBadgePaddingH = r.isWeb ? Math.round(26 * webScale) : r.s(r.isSmall ? 14 : 16);

  const starsBadgePaddingV = r.isWeb ? Math.round(13 * webScale) : r.s(r.isSmall ? 8 : 10);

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
    setUnlockedLoading(false);

    // Загружаем рекорды и статус ежедневного подарка
    const [scores, giftStatus] = await Promise.all([
      getBestScores(),
      getDailyGiftStatus(),
    ]);
    setBestScores(scores);
    setDailyGiftAvailable(giftStatus.available);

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

  // Приветствие голосом убрано по запросу владельца (2026-10-27): при запуске
  // приложение должно быть тихим, первый звук — только осознанное действие
  // ребёнка. Задания на экранах по-прежнему озвучиваются (это не приветствие).

  // Догрузка чанков экранов в фоне. В веб-сборке включены async routes
  // (`app.json` → expo-router.asyncRoutes): каждый маршрут — отдельный чанк,
  // поэтому меню готово к тапу на ~2.2 МБ вместо ~3.1 МБ. Свой Suspense-
  // fallback async routes не поддерживает — без предзагрузки первый тап в игру
  // показывал бы пустой экран на время скачивания чанка. Поэтому после старта
  // (лесенкой, чтобы не спорить с первым кадром) греем маршруты из меню.
  useEffect(() => {
    const timers = GAMES.map((game, i) =>
      setTimeout(() => router.prefetch(game.route as Href), 600 + i * 220),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, [refreshAll]),
  );

  // Пульсация кнопки видео — 3 цикла при появлении возможности, потом остановка
  React.useEffect(() => {
    if (!adRewardAvailable) return;
    adPulse.setValue(1);
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(adPulse, {
          toValue: 1.1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(adPulse, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 3 },
    );
    pulse.start();
    return () => pulse.stop();
  }, [adRewardAvailable, adPulse]);

  // Bounce бейджа звёзд при увеличении количества
  React.useEffect(() => {
    if (stars > prevStarsRef.current && !reduceMotion) {
      starsBounce.setValue(1.25);
      Animated.spring(starsBounce, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }
    prevStarsRef.current = stars;
  }, [stars, starsBounce, reduceMotion]);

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
    if (doublingRef.current || streakModal.doubled) return;

    doublingRef.current = true;
    setStreakModal((prev) => ({ ...prev, doubling: true }));

    try {
      const adResult = await showRewardedAd();

      if (!adResult.success) {
        if (adResult.error === 'closed') {
          showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы удвоить награду.');
        } else {
          showKidAlert('Реклама недоступна', 'Попробуй позже.');
        }
        return;
      }

      const newTotal = await addStars(streakModal.reward);
      setStars(newTotal);
      setStreakModal((prev) => ({ ...prev, doubled: true }));
    } finally {
      doublingRef.current = false;
      setStreakModal((prev) => ({ ...prev, doubling: false }));
    }
  };

  const handleAdReward = async () => {
    if (adBusyRef.current) return;
    adBusyRef.current = true;

    try {
      const status = await getStarRewardStatus();
      if (!status.available) {
        showKidAlert(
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
        if (adResult.error === 'closed') {
          showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы получить награду.');
        } else {
          showKidAlert('Реклама недоступна', 'Попробуй позже.');
        }
        return;
      }

      const newTotal = await addStars(STAR_REWARD_VALUE);
      try {
        await markStarRewardClaimed();
      } catch (e) {
        // Звёзды уже начислены — не откатываем, но сбой фиксируем.
        console.warn('[Ads] Не удалось отметить награду:', e);
      }

      setStars(newTotal);

      const newStatus = await getStarRewardStatus();
      setAdRewardAvailable(newStatus.available);
      setAdRewardRemainingMs(newStatus.remainingMs);

      showKidAlert(`+${STAR_REWARD_VALUE} ⭐`, `Отлично! Теперь у тебя ${newTotal} звёзд.`);
    } finally {
      adBusyRef.current = false;
      setAdBusy(false);
    }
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

            {/* Бейдж звёзд — с bounce-анимацией при изменении */}
            <Animated.View
              style={[
                styles.starsBadge,
                {
                  paddingHorizontal: starsBadgePaddingH,
                  paddingVertical: starsBadgePaddingV,
                  borderRadius: actionButtonRadius,
                  marginLeft: headerGapSmall,
                  transform: [{ scale: starsBounce }],
                },
              ]}
            >
              <Text style={[styles.starsText, { fontSize: starsBadgeTextSize }]}>⭐ {stars}</Text>
            </Animated.View>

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
                    width: adRewardAvailable ? actionButtonSize : Math.round(actionButtonSize * 1.6),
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
                accessibilityLabel={
                  adRewardAvailable
                    ? 'Посмотреть видео, получить 5 звёзд'
                    : `Следующая награда через ${formatShortTimer(adRewardRemainingMs)}`
                }
              >
                {adBusy ? (
                  <ActivityIndicator color={APP_THEME.surface} size="small" />
                ) : adRewardAvailable ? (
                  <Text style={{ fontSize: actionIconSize }}>🎬</Text>
                ) : (
                  <Text
                    style={{
                      fontSize: actionIconSize * 0.65,
                      fontWeight: 'bold',
                      color: APP_THEME.textMuted,
                    }}
                  >
                    ⏳ {formatShortTimer(adRewardRemainingMs)}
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

            {/* Музыка всего приложения — та же кнопка, что в шапках игр */}
            <MusicButton size={actionButtonSize} />
          </View>

          {/* Категории игр */}
          <View style={{ maxWidth: menuMaxWidth, alignSelf: 'center' }}>
            {GAME_CATEGORIES.map((category) => (
              <View key={category.label} style={styles.categorySection}>
                <Text style={[styles.categoryTitle, { fontSize: subtitleSize }]}>
                  {category.emoji} {category.label}
                </Text>
                <View style={styles.buttonsRow}>
                  {category.gameIds.map((gameId) => {
                    const game = GAMES.find((g) => g.id === gameId);
                    if (!game) return null;

                    const isLocked = unlocked[gameId] === false;
                    const scoreKey = BEST_SCORE_KEY[gameId];
                    const bestScore = scoreKey ? (bestScores[scoreKey] ?? 0) : 0;

                    return (
                      <GameButton
                        key={gameId}
                        game={game}
                        isLocked={unlockedLoading ? false : isLocked}
                        bestScore={bestScore}
                        onPress={() => handleGamePress(game)}
                        width={buttonW}
                        height={buttonH}
                        margin={buttonMargin}
                        borderRadius={buttonBorderRadius}
                        emojiSize={buttonEmojiSize}
                        textSize={buttonTextSize}
                        reduceMotion={reduceMotion}
                      />
                    );
                  })}
                </View>
              </View>
            ))}

            {/* Широкая кнопка трофеев */}
            <TouchableOpacity
              style={[
                styles.button,
                styles.trophiesButton,
                {
                  // Логотип заливает кнопку целиком — цветную подложку не показываем
                  backgroundColor: TROPHIES_LOGO ? undefined : APP_THEME.accentGold,
                  width: menuMaxWidth,
                  height: buttonH,
                  marginVertical: buttonMargin * 2,
                  borderRadius: buttonBorderRadius,
                },
              ]}
              onPress={() => router.push('/trophies')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Трофеи"
              accessibilityHint="Посмотри свои достижения и рекорды"
            >
              {TROPHIES_LOGO ? (
                <>
                  {/* Логотип: картинка на всю широкую кнопку */}
                  <Image
                    source={TROPHIES_LOGO}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      borderRadius: buttonBorderRadius,
                    }}
                    resizeMode="cover"
                  />
                  {/* Скрим под подписью — как у игровых кнопок */}
                  <LinearGradient
                    pointerEvents="none"
                    colors={[APP_THEME.scrimTransparent, APP_THEME.overlayLight]}
                    locations={[0, 1]}
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: Math.round(buttonH * 0.45),
                      borderBottomLeftRadius: buttonBorderRadius,
                      borderBottomRightRadius: buttonBorderRadius,
                    }}
                  />
                  <Text
                    style={[
                      styles.buttonText,
                      textShadowStyle(0, 1, 3, APP_THEME.overlayDeep),
                      {
                        position: 'absolute',
                        left: SIZES.paddingSm,
                        right: SIZES.paddingSm,
                        bottom: Math.round(buttonH * 0.06),
                        fontSize: buttonTextSize,
                        textAlign: 'center',
                      },
                    ]}
                  >
                    Трофеи
                  </Text>
                </>
              ) : (
                <>
                  <Text
                    style={[styles.buttonEmoji, { fontSize: buttonEmojiSize, marginBottom: 0, marginRight: 12 }]}
                  >
                    🏆
                  </Text>
                  <Text style={[styles.buttonText, { fontSize: buttonTextSize }]}>Трофеи</Text>
                </>
              )}
              {dailyGiftAvailable && !reduceMotion && (
                <View style={styles.giftBadge}>
                  <Text style={{ fontSize: r.isWeb ? Math.round(16 * webScale) : r.s(11) }}>🎁</Text>
                </View>
              )}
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
                    <ActivityIndicator color={APP_THEME.surface} />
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

function formatShortTimer(ms: number): string {
  if (ms <= 0) return '0м';
  const minutes = Math.ceil(ms / 60000);
  if (minutes >= 60) {
    const hours = Math.ceil(minutes / 60);
    return `${hours}ч`;
  }
  return `${minutes}м`;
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
    ...SIZES.shadowMd,
  },

  parentsButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
    flexWrap: 'wrap',
    alignSelf: 'center',
  },
  categorySection: {
    marginBottom: 16,
  },
  categoryTitle: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginBottom: 8,
    textAlign: 'center',
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    ...SIZES.shadowMd,
    position: 'relative',
  },
  trophiesButton: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    ...SIZES.shadowLg,
  },
  buttonEmoji: {},
  buttonText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'center',
  },
  lockBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
  },
  lockBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  recordBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
    ...SIZES.shadowSm,
  },
  recordBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  giftBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: APP_THEME.accentRed,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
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
    ...SIZES.shadowXl,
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
    borderRadius: SIZES.radiusLg,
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
    color: APP_THEME.surface,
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
    borderRadius: SIZES.radiusLg,
    marginBottom: 10,
    width: '100%',
    ...SIZES.shadowMd,
  },
  modalDoubleEmoji: {
    fontSize: 22,
    marginRight: 8,
  },
  modalDoubleText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: APP_THEME.surface,
    flexShrink: 1,
  },

  modalButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 22,
    ...SIZES.shadowMd,
  },
  modalButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
});
