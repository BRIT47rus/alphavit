import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import MusicButton from '../components/MusicButton';
import PremiumLockModal from '../components/PremiumLockModal';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
// Плейсхолдер + плавное появление картинок (Task «Долгая загрузка медиа»):
// expo-image вместо RN Image — «дыр» на web при загрузке нет.
import { Image } from 'expo-image';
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
import { useTimers } from '../hooks/useTimers';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { MENU_DECOR, MENU_DECOR_AVAILABLE } from '../utils/menuDecor';
import { pickVariant, pickPrimary } from '../utils/pickVariant';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../utils/uiIcons';
import { CATEGORY_ICONS } from '../utils/categoryIcons';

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
  type LayoutChangeEvent,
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
    logo: require('../../assets/images/logos/webp/study.webp'),
    color: APP_THEME.accentBlue,
    route: '/study',
  },
  {
    id: 'bubbles',
    title: 'Шарики',
    emoji: '🫧',
    logo: require('../../assets/images/logos/webp/bubbles-logo.webp'),
    color: APP_THEME.accentPurple,
    route: '/bubbles',
  },
  {
    id: 'match3',
    title: '3 в ряд',
    emoji: '💎',
    logo: require('../../assets/images/logos/webp/match3-logo.webp'),
    color: APP_THEME.accentCyan,
    route: '/match3',
  },
  {
    id: 'game',
    title: 'Найди букву',
    emoji: '🎮',
    logo: require('../../assets/images/logos/webp/game.webp'),
    color: APP_THEME.accentRed,
    route: '/game',
  },
  {
    id: 'build-word',
    title: 'Собери слово',
    emoji: '🧱',
    logo: require('../../assets/images/logos/webp/build-word.webp'),
    color: APP_THEME.accentDeepOrange,
    route: '/build-word',
  },
  {
    id: 'build-sentence',
    title: 'Собери предложение',
    emoji: '📝',
    logo: require('../../assets/images/logos/webp/build-sentence.webp'),
    color: APP_THEME.accentTangerine,
    route: '/build-sentence',
  },
  {
    id: 'missing-letter',
    title: 'Буква потерялась',
    emoji: '❓',
    logo: require('../../assets/images/logos/webp/missing-letter-logo.webp'),
    color: APP_THEME.danger,
    route: '/missing-letter',
  },
  {
    id: 'memory',
    title: 'Мемори',
    emoji: '🎴',
    logo: require('../../assets/images/logos/webp/memory-logo.webp'),
    color: APP_THEME.accentViolet,
    route: '/memory',
  },
  {
    id: 'trace-letter',
    title: 'Обведи букву',
    emoji: '✏️',
    logo: require('../../assets/images/logos/webp/trace-letter.webp'),
    color: APP_THEME.accentEmerald,
    route: '/trace-letter',
  },
  {
    id: 'snake',
    title: 'Змейка',
    emoji: '🐍',
    logo: require('../../assets/images/logos/webp/snake.webp'),
    color: APP_THEME.accentSeaGreen,
    route: '/snake',
  },
  {
    id: 'mosaic',
    title: 'Мозаика',
    emoji: '🧩',
    logo: require('../../assets/images/logos/webp/mosaic.webp'),
    color: APP_THEME.accentIndigo,
    route: '/mosaic',
  },
  {
    id: 'zaitsev-cubes',
    title: 'Кубики Зайцева',
    emoji: '🎲',
    logo: require('../../assets/images/logos/webp/zaitsev.webp'),
    color: APP_THEME.accentAmber,
    route: '/zaitsev-cubes',
  },
];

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

/** Зазор сетки категорий (styles.categoriesGrid.gap — держим в одной константе, чтобы ширина 2×2 сходилась). */
const CATEGORY_GAP = 12;

/** Запись уровня «категории» — реальная категория или статическая «Трофеи». */
type MenuEntry = {
  emoji: string;
  label: string;
  gameIds: string[];
  borderColor: string;
  /** Логотип на всю карточку (как GameEntry.logo у игр); нет файла — эмодзи-фолбэк. */
  logo?: number;
  /** Ежедневный подарок доступен — показать 🎁 (только «Трофеи»). */
  showGiftBadge?: boolean;
};

const GAME_CATEGORIES: CategoryDef[] = [
  { emoji: '📚', label: 'Учимся', gameIds: ['study', 'game', 'missing-letter', 'trace-letter'] },
  { emoji: '🎮', label: 'Играем', gameIds: ['bubbles', 'match3', 'mosaic', 'memory', 'snake'] },
  { emoji: '📖', label: 'Читаем', gameIds: ['build-word', 'build-sentence', 'zaitsev-cubes'] },
];

// Цвет рамки карточки категории (GAME_CATEGORIES данные не трогаем — карта рядом)
const CATEGORY_BORDER: Record<string, string> = {
  Учимся: APP_THEME.accentBlue,
  Играем: APP_THEME.accentPurple,
  Читаем: APP_THEME.accentGreen,
};
// Категория без списка игр (у нас одна — «Трофеи») — золотая
const CATEGORY_FALLBACK_BORDER = APP_THEME.accentGold;

// Логотипы карточек категорий (categoryIcons.ts: тот же арт из print-исходников,
// webp ~3× меньше; нет файла — эмодзи-фолбэк)
const CATEGORY_LOGOS: Record<string, number | undefined> = {
  Учимся: CATEGORY_ICONS.study,
  Играем: CATEGORY_ICONS.play,
  Читаем: CATEGORY_ICONS.read,
  Трофеи: CATEGORY_ICONS.trophies,
};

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
            {/* Логотип: картинка на всю кнопку. Плейсхолдер закрывает «дыру», пока webp грузится */}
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
              contentFit="cover"
              placeholder={APP_THEME.surfaceMuted}
              placeholderContentFit="cover"
              transition={reduceMotion ? 0 : 200}
              priority="high"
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
                  // Подпись слева внизу, отступы не трогаем (крупный шрифт ребёнку)
                  textAlign: 'left',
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
            {/* Подпись слева внизу — та же раскладка, что у кнопок с логотипом */}
            <Text
              style={[
                styles.buttonText,
                {
                  fontSize: textSize,
                  alignSelf: 'flex-start',
                  marginTop: 'auto',
                  paddingHorizontal: SIZES.paddingSm,
                  textAlign: 'left',
                  opacity: isLocked ? 0.5 : 1,
                },
              ]}
            >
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

// ─── Крупная кнопка-категория для стартового уровня ─────
function CategoryButton({
  category,
  onPress,
  isWeb,
  isSmall,
  isTablet,
  webScale,
  rsScale,
  reduceMotion,
}: {
  category: MenuEntry;
  onPress: () => void;
  isWeb: boolean;
  isSmall: boolean;
  isTablet: boolean;
  webScale: number;
  /** Тот же множитель, что у r.s() на мобильных. */
  rsScale: number;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = useCallback(() => {
    if (!reduceMotion) scale.value = withSpring(0.96, { damping: 14, stiffness: 320 });
    // Один click на нажатие — ровно как в GameButton: playSfx в handlePressIn,
    // а не в onPress, чтобы звук не дублировался.
    playSfx('click');
  }, [reduceMotion, scale]);
  const handlePressOut = useCallback(() => {
    if (!reduceMotion) scale.value = withSpring(1, { damping: 14, stiffness: 320 });
  }, [reduceMotion, scale]);

  const emojiSize = isWeb
    ? Math.round(72 * webScale)
    : Math.round((isSmall ? 44 : isTablet ? 64 : 54) * rsScale);
  const labelSize = isWeb
    ? Math.round(26 * webScale)
    : Math.round((isSmall ? 18 : 22) * rsScale);
  const countSize = isWeb
    ? Math.round(16 * webScale)
    : Math.round((isSmall ? 13 : 15) * rsScale);
  const badgeTextSize = isWeb ? Math.round(16 * webScale) : Math.round(11 * rsScale);

  return (
    <Reanimated.View style={[animatedStyle, styles.categoryButtonWrap]}>
      <TouchableOpacity
        style={[styles.categoryButton, { borderColor: category.borderColor }]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={category.label}
        accessibilityHint={
          category.gameIds.length > 0
            ? `Список игр категории «${category.label}»`
            : 'Посмотри свои достижения и рекорды'
        }
      >
        {category.logo ? (
          <>
            {/* Логотип: картинка на всю карточку — как у игровых кнопок */}
            <Image
              source={category.logo}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                borderRadius: SIZES.radiusXl,
              }}
              contentFit="cover"
              placeholder={APP_THEME.surfaceMuted}
              placeholderContentFit="cover"
              transition={reduceMotion ? 0 : 200}
              priority="high"
            />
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
                height: '45%',
                borderBottomLeftRadius: SIZES.radiusXl,
                borderBottomRightRadius: SIZES.radiusXl,
              }}
            />
            {/* Подпись поверх картинки — слева внизу, крупный шрифт */}
            <Text
              style={[
                {
                  position: 'absolute',
                  left: SIZES.paddingMd,
                  right: SIZES.paddingMd,
                  bottom: SIZES.paddingMd,
                  fontSize: labelSize,
                  fontWeight: 'bold',
                  color: APP_THEME.surface,
                  textAlign: 'left',
                },
                textShadowStyle(0, 1, 3, APP_THEME.overlayDeep),
              ]}
            >
              {category.label}
            </Text>
          </>
        ) : (
          <>
            {/* Иконка: эмодзи-фолбэк (логотипа нет) */}
            <Text style={{ fontSize: emojiSize }}>{category.emoji}</Text>
            {/* Подпись + счётчик — внизу слева, как у карточек с логотипом */}
            <View style={styles.categoryFallbackLabel}>
              <Text
                style={{
                  fontSize: labelSize,
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  textAlign: 'left',
                }}
              >
                {category.label}
              </Text>
              {category.gameIds.length > 0 && (
                <Text
                  style={{
                    fontSize: countSize,
                    color: APP_THEME.textSecondary,
                    textAlign: 'left',
                  }}
                >
                  {category.gameIds.length}{' '}
                  {category.gameIds.length === 1
                    ? 'игра'
                    : category.gameIds.length < 5
                      ? 'игры'
                      : 'игр'}
                </Text>
              )}
            </View>
          </>
        )}
        {category.showGiftBadge && (
          <View style={[styles.giftBadge, { zIndex: 2 }]}>
            <Text style={{ fontSize: badgeTextSize }}>🎁</Text>
          </View>
        )}
      </TouchableOpacity>
    </Reanimated.View>
  );
}

// ─── Фоновый декор главного экрана (часть D) ────────────
// Облако/солнце/звёзды — webp-иллюстрации из menuDecor, мягкие (0.15–0.18)
// поверх градиента и пузырьков, под контентом. Варианты облака и звёзд
// фиксируются на монтирование (pickVariant в useState — при каждом заходе
// в меню могут быть разными), солнце — без вариантов. «Уменьшить движение»:
// всё статично, значения сразу в конечном состоянии.
const BackgroundDecor = React.memo(function BackgroundDecor({
  width,
  height,
  reduceMotion,
}: {
  width: number;
  height: number;
  reduceMotion: boolean;
}) {
  // Случайные варианты, зафиксированные на монтирование компонента
  const cloudSrc = React.useState(() =>
    MENU_DECOR_AVAILABLE.cloud ? pickVariant(MENU_DECOR.cloud) : null,
  )[0];
  const starsSrc = React.useState(() =>
    MENU_DECOR_AVAILABLE.stars ? pickVariant(MENU_DECOR.stars) : null,
  )[0];

  const cloudDrift = useSharedValue(0);
  const sunPulse = useSharedValue(1);
  const starsTwinkle = useSharedValue(0.2);

  React.useEffect(() => {
    if (reduceMotion) {
      cloudDrift.value = 0;
      sunPulse.value = 1;
      starsTwinkle.value = 0.2;
      return;
    }
    cloudDrift.value = withRepeat(
      withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    sunPulse.value = withRepeat(
      withTiming(1.06, { duration: 4000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    starsTwinkle.value = withRepeat(
      withTiming(0.35, { duration: 3000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [reduceMotion, cloudDrift, sunPulse, starsTwinkle]);

  const cloudStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(cloudDrift.value, [0, 1], [-15, 15]) }],
  }));
  const sunStyle = useAnimatedStyle(() => ({ transform: [{ scale: sunPulse.value }] }));
  const starsStyle = useAnimatedStyle(() => ({ opacity: starsTwinkle.value }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {cloudSrc !== null && (
        <Reanimated.View
          style={[
            { position: 'absolute', left: -width * 0.05, top: height * 0.08, opacity: 0.18 },
            cloudStyle,
          ]}
        >
          <Image
            source={cloudSrc}
            style={{ width: width * 0.28, height: width * 0.28 }}
            contentFit="contain"
            // Внутри Reanimated-контейнера (opacity дрейфует) — без fade, иначе мигание
            transition={0}
            priority="low"
          />
        </Reanimated.View>
      )}
      {MENU_DECOR_AVAILABLE.sun && (
        <Reanimated.View
          style={[
            { position: 'absolute', right: -width * 0.02, top: height * 0.03, opacity: 0.15 },
            sunStyle,
          ]}
        >
          <Image
            source={MENU_DECOR.sun}
            style={{ width: width * 0.18, height: width * 0.18 }}
            contentFit="contain"
            transition={0}
            priority="low"
          />
        </Reanimated.View>
      )}
      {starsSrc !== null && (
        <Reanimated.View
          style={[
            { position: 'absolute', left: width * 0.02, bottom: height * 0.06 },
            starsStyle,
          ]}
        >
          <Image
            source={starsSrc}
            style={{ width: width * 0.15, height: width * 0.15 }}
            contentFit="contain"
            transition={0}
            priority="low"
          />
        </Reanimated.View>
      )}
    </View>
  );
});

export default function HomeScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  // ─── Двухуровневое меню: категории → игры категории ────
  type MenuView = 'categories' | 'games';
  const [view, setView] = useState<MenuView>('categories');
  const [activeCategory, setActiveCategory] = useState<string>('');
  /** 0 = категории, 1 = игры выбранной категории. */
  const transition = useSharedValue(0);
  /**
   * Категория, из которой была открыта игра: BackButton на игровом экране
   * делает router.back(), а меню по фокусу восстанавливает сетку именно
   * этой категории, а не стартовый уровень.
   */
  const lastGameCategoryRef = useRef<string | null>(null);
  /** Ref сетки игр — для веб-замера площади (ResizeObserver). */
  const gamesGridRef = useRef<View>(null);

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

  // На вебе — крупные элементы, на мобильных — как было.
  // Размеры кнопок уровня «игры» считаются не константами, а по измеренной
  // площади сетки (см. gamesSizing ниже), поэтому кнопки растягиваются.

  const buttonMargin = r.isWeb ? Math.round(10 * webScale) : r.isSmall ? 3 : 4;

  const buttonBorderRadius = r.isWeb ? Math.round(24 * webScale) : r.s(18);

  const buttonEmojiSize = r.isWeb ? Math.round(52 * webScale) : r.s(r.isSmall ? 22 : 28);

  const buttonTextSize = r.isWeb ? Math.round(20 * webScale) : r.s(r.isSmall ? 12 : 14);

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

  // ─── Размеры уровня «категории» ───────────────────────
  // Очень узкий экран — категории в одну колонку.
  const singleColumn = !r.isWeb && r.width < 320;

  // ─── Сетка игр уровня 2: кнопки растягиваются на всю площадь ────
  // Площадь измеряется onLayout (высота уже без баннера: AdBanner — flex-сиблинг
  // вне ScrollView, ничего не накрывает), размеры кнопок подбираются так,
  // чтобы ряды заполняли её целиком, без пустот и обрезаний.
  const [gamesArea, setGamesArea] = useState({ w: 0, h: 0 });
  const onGamesAreaLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setGamesArea((prev) =>
      Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5
        ? { w: width, h: height }
        : prev,
    );
  }, []);
  /** Спейсер для центрирования заголовка категории (компенсация BackButton слева). */
  const backBtnSize = r.s(r.isSmall ? 44 : 52);
  /**
   * Синхронный замер площади сетки на вебе (DOM-rect). Вызывается в момент
   * смены уровня и после анимации: RO/resize-наблюдение может отстать от
   * лейаута, а размеры нужны уже на первом кадре анимации.
   * Компенсация scale: слой игр во время перехода анимируется 0.9→1,
   * getBoundingClientRect учитывает этот масштаб — делим на него.
   * На нативе onLayout работает штатно — замер не нужен.
   */
  const measureGamesArea = useCallback(() => {
    if (!r.isWeb) return;
    const node = gamesGridRef.current as unknown as HTMLElement | null;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scale = 0.9 + 0.1 * transition.value; // interpolate 0.9→1 по transition
    const width = rect.width / scale;
    const height = rect.height / scale;
    setGamesArea((prev) =>
      Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5
        ? { w: width, h: height }
        : prev,
    );
  }, [r.isWeb, transition]);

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
      // Возврат из игры: если игра была открыта с уровня «игры» — показать
      // сетку той же категории, иначе (трофеи/родители/старт) — категории.
      const fromCategory = lastGameCategoryRef.current;
      lastGameCategoryRef.current = null;
      measureGamesArea(); // окно могло сместиться, пока игра была открыта
      if (fromCategory && GAME_CATEGORIES.some((c) => c.label === fromCategory)) {
        setActiveCategory(fromCategory);
        setView('games');
        transition.value = 1; // без анимации: игрок уже был на этом уровне
      } else {
        setView('categories');
        setActiveCategory('');
        transition.value = 0;
      }
      refreshAll();
    }, [refreshAll, transition, measureGamesArea]),
  );

  // ─── Анимации перехода между уровнями меню ────────────
  const categoriesStyle = useAnimatedStyle(() => ({
    opacity: interpolate(transition.value, [0, 1], [1, 0]),
    transform: [
      { translateX: interpolate(transition.value, [0, 1], [0, -80]) },
      { scale: interpolate(transition.value, [0, 1], [1, 0.9]) },
    ],
  }));

  const gamesStyle = useAnimatedStyle(() => ({
    opacity: interpolate(transition.value, [0, 1], [0, 1]),
    transform: [
      { translateX: interpolate(transition.value, [0, 1], [80, 0]) },
      { scale: interpolate(transition.value, [0, 1], [0.9, 1]) },
    ],
  }));

  // Дожимающий замер после смены уровня: первый рендер сетки игр может пройти
  // по размерам, снятым до того как лейаут (шрифты/заголовок) устаканился.
  // Мерим несколько кадров подряд — размеры кнопок сходятся точными.
  React.useEffect(() => {
    if (!r.isWeb) return;
    measureGamesArea();
    let raf = 0;
    let attempts = 0;
    const step = () => {
      measureGamesArea();
      if (++attempts < 8) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [r.isWeb, view, activeCategory, measureGamesArea]);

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
  const handleCategoryPress = (pathCategory: CategoryDef) => {
    measureGamesArea(); // размеры сетки — на первый же кадр анимации
    setActiveCategory(pathCategory.label);
    setView('games');
    if (reduceMotion) {
      transition.value = 1;
    } else {
      transition.value = withTiming(1, { duration: 400, easing: Easing.inOut(Easing.cubic) });
      // страх на случай, если дожимающие кадры попали на серёдку анимации
      schedule(measureGamesArea, 450);
    }
  };

  const handleBackToCategories = () => {
    measureGamesArea();
    if (reduceMotion) {
      transition.value = 0;
      setView('categories');
    } else {
      transition.value = withTiming(0, { duration: 400, easing: Easing.inOut(Easing.cubic) });
      // view переключаем после окончания анимации — pointerEvents уже
      // определяется view (см. разметку), тапы не проскакивают.
      schedule(() => setView('categories'), 420);
      schedule(measureGamesArea, 450);
    }
  };

  // «Трофеи» — без перехода на второй уровень
  const handleTrophiesPress = () => {
    router.push('/trophies');
  };

  const handleGamePress = (game: GameEntry) => {
    // BackButton в игре вернёт нас сюда через router.back() — запоминаем,
    // с какого уровня открыли, чтобы восстановить сетку категории.
    lastGameCategoryRef.current = view === 'games' ? activeCategory : null;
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
    // Модалка открыта с текущего уровня — тот же ref, что и в handleGamePress
    lastGameCategoryRef.current = view === 'games' ? activeCategory : null;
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

  // ─── Записи стартового уровня меню ────────────────────
  const menuEntries: MenuEntry[] = useMemo(
    () => [
      ...GAME_CATEGORIES.map((pathCategory) => ({
        ...pathCategory,
        borderColor: CATEGORY_BORDER[pathCategory.label] ?? CATEGORY_FALLBACK_BORDER,
        logo: CATEGORY_LOGOS[pathCategory.label],
      })),
      {
        emoji: '🏆',
        label: 'Трофеи',
        gameIds: [],
        borderColor: CATEGORY_FALLBACK_BORDER,
        logo: CATEGORY_LOGOS['Трофеи'],
        showGiftBadge: dailyGiftAvailable,
      },
    ],
    [dailyGiftAvailable],
  );

  // Строки уровня «категории»: 2×2 (по две карточки в ряду), на очень узком
  // экране (r.width < 320) — одна колонка на всю ширину.
  const categoryRows = useMemo(() => {
    const perRow = singleColumn ? 1 : 2;
    const rows: MenuEntry[][] = [];
    for (let i = 0; i < menuEntries.length; i += perRow) {
      rows.push(menuEntries.slice(i, i + perRow));
    }
    return rows;
  }, [menuEntries, singleColumn]);

  const activeCategoryDef = GAME_CATEGORIES.find((c) => c.label === activeCategory);
  const activeCategoryEmoji = activeCategoryDef?.emoji ?? '';
  const activeCategoryGames = useMemo(
    () => activeCategoryDef?.gameIds ?? [],
    [activeCategoryDef],
  );

  // Раскладка сетки игр по измеренной площади: подбираем число колонок так,
  // чтобы кнопки заполняли всё место (ширина × высота) без пустот и без
  // выхода за границы — тогда ничего не обрезается и баннер не накрывает.
  const gamesSizing = useMemo(() => {
    const count = activeCategoryGames.length;
    const { w, h } = gamesArea;
    if (!count || w <= 0 || h <= 0) return null;

    const m2 = buttonMargin * 2; // у каждой кнопки margin со всех сторон
    const target = 1.25; // привычная пропорция кнопки (близко к прежней 180×150)

    type Sizing = { bw: number; bh: number; score: number; ok: boolean };
    const candidates: Sizing[] = [];
    for (let cols = 1; cols <= count; cols++) {
      const rows = Math.ceil(count / cols);
      const bw = (w - cols * m2) / cols;
      const bh = (h - rows * m2) / rows;
      // Детские минимумы: тап-зона с запасом; не проходят — кандидат отбрасываем
      const ok = bw >= 64 && bh >= 56;
      const aspect = bw / bh;
      // Максимизируем ограничивающее измерение при целевой пропорции:
      // лёгкий штраф за уход от неё, чтобы веб/планшет не выбирали уродливое
      candidates.push({
        bw,
        bh,
        ok,
        score: Math.min(bw / target, bh) - Math.abs(Math.log2(aspect / target)) * 8,
      });
    }

    const passing = candidates.filter((c) => c.ok);
    const best = (passing.length ? passing : candidates).reduce((a, b) =>
      b.score > a.score ? b : a,
    );
    return { buttonW: Math.round(best.bw), buttonH: Math.round(best.bh) };
  }, [activeCategoryGames, gamesArea, buttonMargin]);

  /** Тот же рендер кнопки игры, что был в плоском списке; размеры — из gamesSizing. */
  const renderGameButton = (gameId: string) => {
    if (!gamesSizing) return null;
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
        width={gamesSizing.buttonW}
        height={gamesSizing.buttonH}
        margin={buttonMargin}
        borderRadius={buttonBorderRadius}
        emojiSize={buttonEmojiSize}
        textSize={buttonTextSize}
        reduceMotion={reduceMotion}
      />
    );
  };

  return (
    <GradientBackground>
      <BackgroundDecor width={r.width} height={r.height} reduceMotion={reduceMotion} />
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
            {/* Логотип приложения (прозрачная webp-копия исходника — рисуется на градиенте) */}
            <Image
              source={require('../../assets/images/logos/webp/main-logo-splash.webp')}
              style={{
                width: headerEmojiSize * 1.6,
                height: headerEmojiSize * 1.6,
                marginRight: headerGapSmall,
              }}
              contentFit="contain"
              placeholder={APP_THEME.surfaceMuted}
              transition={200}
              priority="high"
              accessibilityIgnoresInvertColors
            />
            <View style={{ marginRight: headerGapSmall }}>
              <Text style={[styles.title, { fontSize: titleSize }]}>Буквоша</Text>
              <Text style={[styles.subtitle, { fontSize: subtitleSize }]}>
                От буквы к слову — играя!
              </Text>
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
                  UI_ICONS_AVAILABLE.ad ? (
                    <Image
                      source={pickPrimary(UI_ICONS.ad)}
                      style={{ width: '100%', height: '100%', borderRadius: actionButtonRadius }}
                      contentFit="cover"
                      placeholder={APP_THEME.surfaceMuted}
                      transition={200}
                      priority="high"
                      accessibilityIgnoresInvertColors
                    />
                  ) : (
                    <Text style={{ fontSize: actionIconSize }}>🎬</Text>
                  )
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
              {UI_ICONS_AVAILABLE.settings ? (
                <Image
                  source={pickPrimary(UI_ICONS.settings)}
                  style={{ width: '100%', height: '100%', borderRadius: actionButtonRadius }}
                  contentFit="cover"
                  placeholder={APP_THEME.surfaceMuted}
                  transition={200}
                  priority="high"
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <Text style={{ fontSize: actionIconSize }}>⚙️</Text>
              )}
            </TouchableOpacity>

            {/* Музыка всего приложения — та же кнопка, что в шапках игр */}
            <MusicButton size={actionButtonSize} />
          </View>

          {/* ─── Двухуровневое меню: категории → игры ──────── */}
          <View style={[styles.body, { maxWidth: menuMaxWidth, alignSelf: 'center', flex: 1 }]}>
            {/* Уровень 1: категории — flex-ряды заполняют всё пространство */}
            <Reanimated.View
              style={[
                StyleSheet.absoluteFill,
                categoriesStyle,
                // pointerEvents в style: props-вариант с RN 0.81 deprecated и сыпет
                // предупреждение в консоль на каждом рендере
                { pointerEvents: view === 'categories' ? 'auto' : 'none' },
              ]}
            >
              <View style={styles.categoriesFill}>
                {categoryRows.map((row) => (
                  <View key={row[0].label} style={styles.categoryRow}>
                    {row.map((entry) => (
                      <CategoryButton
                        key={entry.label}
                        category={entry}
                        onPress={
                          entry.label === 'Трофеи'
                            ? handleTrophiesPress
                            : () => handleCategoryPress(entry)
                        }
                        isWeb={r.isWeb}
                        isSmall={r.isSmall}
                        isTablet={r.isTablet}
                        webScale={webScale}
                        rsScale={r.scale}
                        reduceMotion={reduceMotion}
                      />
                    ))}
                  </View>
                ))}
              </View>
            </Reanimated.View>

            {/* Уровень 2: игры выбранной категории */}
            <Reanimated.View
              style={[
                StyleSheet.absoluteFill,
                gamesStyle,
                { pointerEvents: view === 'games' ? 'auto' : 'none' },
              ]}
            >
              <View style={styles.gamesWrap}>
                <View style={styles.gamesHeader}>
                  {/* Та же кнопка назад, что на игровых экранах (router.back() не зовётся — переход уровня меню) */}
                  <BackButton
                    noBack
                    label="Назад к категориям"
                    onPress={handleBackToCategories}
                  />
                  <Text
                    style={[
                      styles.gamesTitle,
                      { fontSize: r.s(r.isSmall ? 20 : r.isTablet ? 26 : 24) },
                    ]}
                  >
                    {activeCategoryEmoji} {activeCategory}
                  </Text>
                  {/* Спейсер: заголовок центрируется относительно всей шапки, а не остатка */}
                  <View style={{ width: backBtnSize }} />
                </View>
                {/* Площадь измеряется без баннера (AdBanner — сиблинг вне Scroll),
                    кнопки растягиваются ровно на неё → ничего не обрезается */}
                <View ref={gamesGridRef} style={styles.gamesGrid} onLayout={onGamesAreaLayout}>
                  {gamesSizing && (
                    <View style={styles.buttonsRow}>
                      {activeCategoryGames.map(renderGameButton)}
                    </View>
                  )}
                </View>
              </View>
            </Reanimated.View>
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
                      {UI_ICONS_AVAILABLE.ad ? (
                        <Image
                          source={pickPrimary(UI_ICONS.ad)}
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: SIZES.radiusSm,
                            marginRight: 8,
                          }}
                          contentFit="cover"
                          placeholder={APP_THEME.surfaceMuted}
                          transition={200}
                          priority="high"
                        />
                      ) : (
                        <Text style={styles.modalDoubleEmoji}>🎬</Text>
                      )}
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

  // ─── Двухуровневое меню ─────────────────────────────────
  body: {
    flex: 1,
    width: '100%',
  },
  // Уровень 1: категории растягиваются по всему пространству (2×2 flex-рядов)
  categoriesFill: {
    flex: 1,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    gap: CATEGORY_GAP,
  },
  categoryRow: {
    flex: 1,
    flexDirection: 'row',
    gap: CATEGORY_GAP,
  },
  categoryButtonWrap: {
    flex: 1,
  },
  categoryButton: {
    flex: 1,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    padding: SIZES.paddingMd,
    ...SIZES.shadowMd,
    position: 'relative',
  },
  // Подпись фолбэк-карточки (без логотипа): внизу слева, отступы карточки сохранены
  categoryFallbackLabel: {
    alignSelf: 'stretch',
    marginTop: 'auto',
  },
  // Уровень 2: шапка категории + сетка игр, заполняющая остаток высоты
  gamesWrap: {
    flex: 1,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    gap: CATEGORY_GAP,
  },
  gamesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  gamesTitle: {
    flex: 1,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  gamesGrid: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    ...SIZES.shadowMd,
    position: 'relative',
  },
  buttonEmoji: {},
  buttonText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'left',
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
