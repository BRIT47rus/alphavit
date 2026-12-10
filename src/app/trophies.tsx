import ScreenBackground from '../components/ScreenBackground';
import Confetti from '../components/study/Confetti';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import BackButton from '../components/BackButton';
import React, { useCallback, useRef, useState } from 'react';
import { Speech } from '../utils/speech';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { wordsForCategoryFor } from '../data/snakeCategories';
import { useLang } from '../i18n/language';
import { showRewardedAd } from '../utils/ads';
import { useSubscriptionActive } from '../utils/subscription';
import { showKidAlert } from '../utils/kidAlert';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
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
import FadeIn from '../components/FadeIn';
import CelebrateIcon from '../components/CelebrateIcon';
// expo-image: иконки и пустые стейты без «дыр»
import { Image } from 'expo-image';
import { EMPTY, EMPTY_AVAILABLE } from '../utils/emptyIllustrations';
import { pickVariant } from '../utils/pickVariant';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../utils/uiIcons';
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
import { getCollectedWords } from '../utils/snakeStorage';
import { playActionSound, stopActionSound, playSfx } from '../utils/sounds';

/** Слов в альбоме «Змейки» - весь пул (для подзаголовка блока альбома) */

// ─── Карточки рекордов ─────────────────────────────────
// Аудит 2026-11-05: раньше «Личные рекорды» показывали только 8 полей
// (memoryMoves…traceLetters) - рекорды «Змейки», «Мозаики», «Кубиков
// Зайцева» и серия «Буквы потерялась» существовали, но блок оставался
// пустым («hasAnyRecord = false»). Карточки и hasAnyRecord строятся
// из одного списка, новые поля больше не забудутся.
// Порядок: игры в порядке меню, счётные («собрано») - после очковых.
const RECORD_CARDS: {
  field: keyof BestScores;
  emoji: string;
  label: string;
  player: string;
}[] = [
  { field: 'memoryMoves', emoji: '🎴', label: 'Мемори - ходов', player: 'Мемори' },
  { field: 'gameStreak', emoji: '🎮', label: 'Найди букву - серия', player: 'Найди букву' },
  { field: 'match3Score', emoji: '🧩', label: '3 в ряд - очки', player: '3 в ряд' },
  { field: 'bubblesScore', emoji: '🫧', label: 'Шарики - очки', player: 'Шарики' },
  { field: 'snakeWords', emoji: '🐍', label: 'Змейка - слов', player: 'Змейка' },
  { field: 'mosaicWords', emoji: '🎨', label: 'Мозаика - картин', player: 'Мозаика' },
  { field: 'buildWords', emoji: '🧱', label: 'Слов собрано', player: 'Собери слово' },
  { field: 'buildSentences', emoji: '📝', label: 'Предложений собрано', player: 'Собери предложение' },
  { field: 'zaitsevWords', emoji: '🧊', label: 'Кубики - слов', player: 'Кубики Зайцева' },
  { field: 'missingLetters', emoji: '❓', label: 'Букв угадано', player: 'Буква потерялась' },
  { field: 'missingStreak', emoji: '🔥', label: 'Буква - серия', player: 'Буква потерялась' },
  { field: 'traceLetters', emoji: '✏️', label: 'Букв обведено', player: 'Нарисуй и угадай' },
  { field: 'spotItRounds', emoji: '🔍', label: 'Найди и покажи - раундов', player: 'Найди и покажи' },
  { field: 'drawLetters', emoji: '✏️', label: 'Букв оживлено', player: 'Нарисуй букву' },
];

/**
 * Трофеи. Маршрут /trophies - обычный экран; на телефоне главное меню открывает
 * тот же экран модалкой (embedded + onClose): «Назад» тогда закрывает модалку,
 * а не уходит по стеку роутера.
 */
export default function TrophiesScreen({
  embedded = false,
  onClose,
}: {
  embedded?: boolean;
  onClose?: () => void;
} = {}) {
  const r = useResponsive();
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const lang = useLang();
  const TOTAL_ALBUM_WORDS = wordsForCategoryFor(lang, 'all').length;

  // Пустой стейт рекордов: вариант картинки фиксируется при монтировании
  // и не пересчитывается на рендерах (правило F1).
  const emptyTrophiesSrc = React.useState(() =>
    EMPTY_AVAILABLE.trophies ? pickVariant(EMPTY.trophies) : null,
  )[0];

  const [stars, setStars] = useState(0);
  const [streak, setStreak] = useState(0);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [best, setBest] = useState<BestScores>({});
  const subscriptionActive = useSubscriptionActive();
  const [giftAvailable, setGiftAvailable] = useState(true);
  const [giftBusy, setGiftBusy] = useState(false);
  // Волна стилистики 2026-12-04: залп конфетти при получении подарка.
  const [giftBurst, setGiftBurst] = useState(0);
  /** Сколько слов собрано в альбоме «Змейки» - подзаголовок блока альбома */
  const [collectedCount, setCollectedCount] = useState(0);
  /** Синхронный двойник giftBusy: state обновляется не сразу, двойной тап проскакивал. */
  const giftBusyRef = useRef(false);

  /** Экран в фокусе? (RuStore-волна 2): трофеи остаются смонтированными под
   *  push - фон под стеком ставим на паузу. */
  const [screenFocused, setScreenFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, []),
  );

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
        // Альбом перечитывается на фокусе: вернулись из «Змейки» - счётчик свежий
        const cw = await getCollectedWords();
        setCollectedCount(cw.length);
      })();

      return () => {
        // Защита: чужой TTS из предыдущего экрана не дочитывается здесь.
        Speech.stop();
        // mp3-фраза тапа по достижению не доигрывается в меню.
        stopActionSound();
      };
    }, []),
  );

  // Тап по достижению: mp3-фраза (записи владельца 2026-11-05) + лёгкая
  // вибрация, не зависящая от тумблера «озвучка». Названия и условия так же
  // целиком в accessibilityLabel - их читает screen reader без тапа.
  // Запись играет в actionChannel; TTS-подмены нет (голос = 0 робота):
  // нет файла/звук недоступен - тишина + reportMissingVoice (DEV).
  const reportMissingVoice = useCallback((kind: string, key: string) => {
    if (__DEV__) console.warn(`[trophies] нет mp3: ${kind}/${key}`);
  }, []);

  const handleAchievementPress = useCallback((isUnlocked: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    void playActionSound(isUnlocked ? 'dostizhenieotkryto' : 'dostizheniezakryto').then((played) => {
      if (!played) {
        reportMissingVoice(
          'action',
          isUnlocked ? 'dostizhenieotkryto' : 'dostizheniezakryto',
        );
      }
    });
  }, [reportMissingVoice]);

  const handleReset = async () => {
    // Звёзды - награда ребёнка, и сброс уходит в облако (resetStars →
    // markResetAt + scheduleCloudSync). Один случайный тап стирать их не должен.
    showKidAlert(
      'Сбросить звёзды?',
      'Сбросятся только звёзды. Достижения и рекорды останутся. Игры и прогресс не тронем.',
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
        showKidAlert('🎁 Уже получено', 'Возвращайся завтра за новым подарком!', undefined, ['podarokuzePoluchenovozvrashchaisya']);
        setGiftAvailable(false);
        return;
      }

      setGiftBusy(true);
      // Подписка «Буквоша+»: реклама выключена - подарок без видео (решение
      // владельца, см. docs/subscription-check-2026-11-18.md)
      if (!subscriptionActive) {
        const adResult = await showRewardedAd();

        if (!adResult.success) {
          if (adResult.error === 'closed') {
            showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы получить подарок.', undefined, ['vidioneudosmotrenopoluchitpodarok']);
          } else {
            showKidAlert('Реклама недоступна', 'Попробуй позже.', undefined, ['reklamanedostupnapoprobuypozzhe']);
          }
          return;
        }
      }

      const newTotal = await addStars(DAILY_GIFT_VALUE);
      try {
        await markDailyGiftClaimed();
      } catch (e) {
        // Звёзды уже начислены - не откатываем, но сбой фиксируем.
        console.warn('[Gift] Не удалось отметить подарок:', e);
      }

      setStars(newTotal);
      setGiftAvailable(false);
      // Праздник получения (волна стилистики 2026-12-04): конфетти к алерту.
      setGiftBurst((n) => n + 1);

      showKidAlert(`+${DAILY_GIFT_VALUE} ⭐`, `Подарок получен! Теперь у тебя ${newTotal} звёзд.`, undefined, ['podarokpoluchen']);
    } finally {
      giftBusyRef.current = false;
      setGiftBusy(false);
    }
  };

  const unlockedCount = unlocked.size;
  const totalAchievements = ACHIEVEMENTS.length;

  // hasAnyRecord - из того же списка, что и карточки: рекорды «Змейки»,
  // «Мозаики», «Кубиков» и missingStreak тоже считаются (баг аудита 2026-11-05).
  const hasAnyRecord = RECORD_CARDS.some(({ field }) => (best[field] ?? 0) > 0);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  // Отступы шапки (паттерн game v2 / memory-волны, ревью 2026-11-17 P1-1):
  // полоса была ровно высотой с кнопку (topBarH = 44/52) и «Назад»/«Музыка»
  // заполняли её целиком - прилепали к верхнему краю экрана (y = 0/1 px).
  // Теперь воздух сверху и снизу, кнопки центрированы по вертикали.
  // ⚠ paddingVertical в общие BackButton/MusicButton не добавлять - прижим снаружи.
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  // Высота круглых кнопок шапки - совпадает с дефолтом BackButton
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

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

  // Крупная цифра звёзд вместо мини-сетки (аудит 2026-11-05 - её дубль
  // есть в карточке ⭐ статистики; отдельный блок удалён по решению
  // владельца 2026-11-05).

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
  const achTitleSize = r.s(r.isSmall ? 11 : r.isTablet ? 18 : 13);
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
  // Узкий экран: подарок и кнопка «Получить» друг под другом, иначе текст сжимается в колонку по слову
  const giftStacked = r.width < 400;

  return (
    <ScreenBackground preset="trophies" paused={!screenFocused} decorActive={screenFocused}>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка */}
        <View
          style={[
            styles.topBar,
            {
              height: topBarH,
              paddingTop: topBarPadTop,
              paddingBottom: r.s(6),
              paddingHorizontal: paddingH,
            },
          ]}
        >
          <BackButton noBack={embedded} onPress={embedded ? onClose : undefined} />

          <ColoredWord text="🏆 Трофеи" style={[styles.topTitle, { fontSize: topTitleSize }]} withShadow />

          <MusicButton hideOnPhone />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: paddingH, paddingBottom: r.s(30) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* ─── Блок «Альбом слов» (вход в коллекцию «Змейки») ──
              Стили giftCard/giftLeft - те же, что у подарка; цвет -
              accentBlue, чтобы блок отличался от «Ежедневного подарка». */}
          <TouchableOpacity
            onPress={() => {
              playSfx('click');
              router.push('/word-album');
            }}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Альбом слов. Собрано ${collectedCount} из ${TOTAL_ALBUM_WORDS}. Нажми, чтобы открыть`}
            style={[
              styles.giftCard,
              {
                paddingVertical: r.s(r.isSmall ? 12 : 16),
                paddingHorizontal: r.s(r.isSmall ? 12 : 18),
                borderRadius: statCardRadius,
                marginTop: r.s(6),
                marginBottom: r.s(6),
                borderColor: APP_THEME.accentBlue,
              },
            ]}
          >
            <View style={styles.giftLeft}>
              {/* Иконка альбома - картинка из uiIcons (P2, стабильный первый вариант) */}
              {UI_ICONS_AVAILABLE.album ? (
                <Image
                  source={UI_ICONS.album}
                  style={{
                    width: giftIconSize,
                    height: giftIconSize,
                    borderRadius: SIZES.radiusSm,
                    // Подложка цветом в стиле: строка в placeholder ломается в Glide
                    backgroundColor: APP_THEME.surfaceMuted,
                  }}
                  contentFit="contain"
                  transition={200}
                  priority="high"
                />
              ) : (
                <Text style={{ fontSize: giftIconSize }}>📖</Text>
              )}
              <View style={{ marginLeft: r.s(12), flexShrink: 1 }}>
                <Text style={[styles.giftTitle, { fontSize: giftTitleSize }]}>
                  Альбом слов
                </Text>
                <Text
                  style={[styles.giftSubtitle, { fontSize: giftSubtitleSize, marginTop: r.s(2) }]}
                >
                  {collectedCount === 0
                    ? `0 из ${TOTAL_ALBUM_WORDS} · заходи в «Змейку» - собирай слова`
                    : `${collectedCount} из ${TOTAL_ALBUM_WORDS} · тап - открыть`}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.giftButton,
                {
                  paddingHorizontal: r.s(16),
                  paddingVertical: giftButtonPaddingV,
                  borderRadius: r.s(16),
                  backgroundColor: APP_THEME.accentBlue,
                },
              ]}
            >
              {UI_ICONS_AVAILABLE.album ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image
                    source={UI_ICONS.album}
                    style={{
                      width: r.s(16),
                      height: r.s(16),
                      borderRadius: SIZES.radiusSm,
                      marginRight: 5,
                      // Подложка цветом в стиле: строка в placeholder ломается в Glide
                      backgroundColor: APP_THEME.surfaceMuted,
                    }}
                    contentFit="contain"
                    transition={200}
                    priority="high"
                  />
                  <Text style={[styles.giftButtonText, { fontSize: giftButtonTextSize }]}>
                    {/* Иконка альбома картинкой - эмодзи из текста убран */}
                    Открыть
                  </Text>
                </View>
              ) : (
                <Text style={[styles.giftButtonText, { fontSize: giftButtonTextSize }]}>
                  📖 Открыть
                </Text>
              )}
            </View>
          </TouchableOpacity>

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
              giftStacked && { flexDirection: 'column', alignItems: 'stretch' },
            ]}
          >
            <View style={[styles.giftLeft, giftStacked && { marginRight: 0, marginBottom: r.s(10) }]}>
              {/* Получено - праздничная картинка (popper); не получено - 🎁:
                  картинки-подарка нет, эмодзи остаётся */}
              {giftAvailable ? (
                <Text style={{ fontSize: giftIconSize }}>🎁</Text>
              ) : (
                <CelebrateIcon
                  kind="popper"
                  size={giftIconSize}
                  reduceMotion={reduceMotion}
                  animate="pop"
                />
              )}
              <View style={{ marginLeft: r.s(12), flexShrink: 1 }}>
                <Text style={[styles.giftTitle, { fontSize: giftTitleSize }]}>
                  {giftAvailable ? 'Ежедневный подарок' : 'Подарок получен!'}
                </Text>
                <Text
                  style={[styles.giftSubtitle, { fontSize: giftSubtitleSize, marginTop: r.s(2) }]}
                >
                  {giftAvailable
                    ? subscriptionActive
                      ? `Подписка «Буквоша+»: +${DAILY_GIFT_VALUE} ⭐ без видео`
                      : `Посмотри видео и получи +${DAILY_GIFT_VALUE} ⭐`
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
                  giftStacked && { alignSelf: 'stretch', paddingVertical: r.s(12) },
                ]}
                onPress={handleDailyGift}
                disabled={giftBusy}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={
                  giftBusy
                    ? 'Получаю подарок'
                    : subscriptionActive
                      ? 'Получить подарок'
                      : 'Получить подарок, посмотри видео'
                }
                accessibilityState={{ disabled: giftBusy }}
                aria-disabled={giftBusy || undefined}
              >
                {giftBusy ? (
                  <ActivityIndicator color={APP_THEME.surface} />
                ) : UI_ICONS_AVAILABLE.ad && !subscriptionActive ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Image
                      source={UI_ICONS.ad}
                      style={{
                        width: r.s(18),
                        height: r.s(18),
                        borderRadius: 4,
                        marginRight: 6,
                        // Подложка цветом в стиле: строка в placeholder ломается в Glide
                        backgroundColor: APP_THEME.surfaceMuted,
                      }}
                      contentFit="contain"
                      transition={200}
                      priority="high"
                    />
                    <Text style={[styles.giftButtonText, { fontSize: giftButtonTextSize }]}>
                      {/* Иконка видео картинкой (ui-icons, pickPrimary) */}
                      Получить
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.giftButtonText, { fontSize: giftButtonTextSize }]}>
                    {subscriptionActive ? 'Получить' : '🎬 Получить'}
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

            {/* Волна стилистики 2026-12-04: праздник получения подарка -
                залп конфетти (кроссплатформенный RN-Animated, как в study;
                pointerEvents none внутри компонента). */}
            <Confetti trigger={giftBurst} reduceMotion={reduceMotion} />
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
                    color: APP_THEME.redTextDark,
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
                    color: APP_THEME.greenTextDark,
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
              {RECORD_CARDS.map(({ field, emoji, label, player }) => {
                const value = best[field] ?? 0;
                if (value <= 0) return null;
                return (
                  <View
                    key={field}
                    accessibilityRole="text"
                    accessibilityLabel={`${player}, лучший результат: ${value}`}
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
                    <Text style={{ fontSize: recordEmojiSize }}>{emoji}</Text>
                    <Text
                      style={[styles.recordValue, { fontSize: recordValueSize, marginTop: r.s(2) }]}
                    >
                      {value}
                    </Text>
                    <Text
                      style={[styles.recordLabel, { fontSize: recordLabelSize }]}
                      numberOfLines={2}
                    >
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <FadeIn reduceMotion={reduceMotion}>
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
                {emptyTrophiesSrc !== null && (
                  <Image
                    source={emptyTrophiesSrc}
                    style={{
                      width: r.s(120),
                      height: r.s(120),
                      opacity: 0.85,
                      marginBottom: r.s(8),
                      borderRadius: SIZES.radiusMd,
                      // Подложка цветом в стиле: строка в placeholder ломается в Glide
                      backgroundColor: APP_THEME.surfaceMuted,
                    }}
                    contentFit="contain"
                    priority="low"
                    // Внутри FadeIn - без второй фады
                    transition={0}
                  />
                )}
                <Text style={[styles.emptyRecordsText, { fontSize: emptyTextSize }]}>
                  Играй - здесь появятся твои рекорды!
                </Text>
              </View>
            </FadeIn>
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
          {/* Все достижения закрыты - баннер с картинкой над сеткой (правило F2) */}
          {unlockedCount === 0 && EMPTY_AVAILABLE.records && (
            <FadeIn reduceMotion={reduceMotion} style={{ alignItems: 'center', marginBottom: r.s(8) }}>
              <Image
                source={pickVariant(EMPTY.records)}
                style={{
                  width: r.s(80),
                  height: r.s(80),
                  opacity: 0.8,
                  borderRadius: SIZES.radiusMd,
                  // Подложка цветом в стиле: строка в placeholder ломается в Glide
                  backgroundColor: APP_THEME.surfaceMuted,
                }}
                contentFit="contain"
                priority="low"
                transition={0}
              />
              <Text style={[styles.sectionSubtitle, { fontSize: r.s(12), marginTop: 4 }]}>
                Собери все достижения - они появятся здесь!
              </Text>
            </FadeIn>
          )}
          <View style={styles.achievementsGrid}>
            {ACHIEVEMENTS.map((a) => {
              const isUnlocked = unlocked.has(a.id);
              return (
                <TouchableOpacity
                  key={a.id}
                  onPress={() => handleAchievementPress(isUnlocked)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isUnlocked
                      ? `${a.title}. ${a.description}`
                      : `${a.title}. Пока закрыто. ${a.description}`
                  }
                  style={[
                    styles.achievementCard,
                    // На планшете/вебе - 3 колонки (аудит D-4, 2026-11-05)
                    r.isTablet && { width: '31%' },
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
                        // textPrimary в обеих ветках: на surfaceMuted закрытых
                        // карточек textSecondary давал 4.15:1 < 4.5
                        // (ревью 2026-11-17 P2-3)
                        color: APP_THEME.textPrimary,
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {a.title}
                  </Text>
                  <Text
                    style={[
                      styles.achievementDesc,
                      {
                        fontSize: achDescSize,
                        marginTop: r.s(2),
                        // Контраст (ревью 2026-11-17 P2-3): textSoft давал
                        // 2.13:1 на surfaceMuted / 2.61:1 на белом. Открытые -
                        // textSecondary на белом (5.13:1), закрытые -
                        // textPrimary на surfaceMuted (7.20:1)
                        color: isUnlocked ? APP_THEME.textSecondary : APP_THEME.textPrimary,
                      },
                    ]}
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
              accessibilityRole="button"
              accessibilityLabel="Сбросить звёзды"
              // Тап-зона: на 568×320 кнопка была 106×35 (< 44 по высоте,
              // ревью 2026-11-17 P2-6); hitSlop добирает без роста визуала
              hitSlop={{ top: 8, bottom: 8 }}
            >
              <Text style={[styles.resetText, { fontSize: resetTextSize }]}>Сбросить звёзды</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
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
    // textOnAccent вместо белого: на accentPurple белый давал 3.65:1,
    // на accentBlue (кнопка альбома) - 2.95:1 (ревью 2026-11-17 P2-2)
    color: APP_THEME.textOnAccent,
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
    // Тёмный золотой вместо accentGold: белый фон карточки давал 1.73:1
    // (ревью 2026-11-17 P2-1/P2-7); теперь 5.30:1
    color: APP_THEME.goldTextDark,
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
  sectionSubtitle: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SIZES.paddingLg,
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
    // Тёмный золотой на белой карточке рекорда (был accentGold - 1.73:1)
    color: APP_THEME.goldTextDark,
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
    // Цвет задаётся на месте использования (открытые/закрытые карточки -
    // разные подложки); токены - textSecondary/textPrimary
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
