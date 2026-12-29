import { BadgeIcon, BadgeLabel } from '../components/BadgeIcon';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import { LEVELS, STAGES, dailyLevel, firstIncompleteStage, firstUncompleted, isStageComplete, stageDoneCount, stageLevels, type LevelInfo } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { LETTER_SOLID_DARK, LETTER_BASE } from '../data/letterColors';
import { playSfx } from '../utils/sounds';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { loadCompleted, loadStars } from '../utils/storage';
import { loadMazeLaunch, mazeParams, type MazeLaunch } from '../utils/launch';
import MenuBanner from '../components/ads/MenuBanner';


// ─────────────────────────────────────────────────────────
// Категория «Лабиринты букв»: карта миров, кнопка «Играть» и сетка
// 30 букв (уровней). Переехало из главного меню при его перестройке
// под Буквошу (шапка + две категории): ребёнок сначала выбирает
// категорию, алфавит уровней открывается внутри.
//
// Буквы окрашены палитрой азбуки (гласные тёплые, согласные холодные),
// пройденные - тёмная подложка, белая буква и ⭐-бейдж внутри клетки.
// ─────────────────────────────────────────────────────────

/**
 * Плитка буквы: однотонная цветная клетка как LetterCell Буквоши.
 * Плавное «желейное» нажатие (spring) и лёгкий подъём при наведении
 * на десктопе; «Уменьшить движение» гасит обе анимации.
 */
function LetterTile({
  level,
  done,
  starCount,
  cell,
  font,
  cellRadius,
  badge,
  onPress,
}: {
  level: LevelInfo;
  done: boolean;
  starCount: number;
  cell: number;
  font: number;
  cellRadius: number;
  badge: number;
  onPress: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!reduceMotion) return;
    scale.setValue(1);
    lift.setValue(0);
  }, [reduceMotion, scale, lift]);

  const down = () => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 0.92, speed: 30, bounciness: 5, useNativeDriver: true }).start();
  };
  const up = () => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 1, speed: 20, bounciness: 10, useNativeDriver: true }).start();
  };
  const hoverIn = () => {
    if (reduceMotion) return;
    Animated.timing(lift, { toValue: 1, duration: 140, useNativeDriver: true }).start();
  };
  const hoverOut = () => {
    if (reduceMotion) return;
    Animated.timing(lift, { toValue: 0, duration: 140, useNativeDriver: true }).start();
  };

  const base = LETTER_BASE[level.letter] ?? APP_THEME.accentBlue;
  const bg = done ? (LETTER_SOLID_DARK[level.letter] ?? APP_THEME.accentBlueDark) : base;
  const translateY = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });

  return (
    <Animated.View style={{ transform: [{ scale }, { translateY }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={down}
        onPressOut={up}
        onHoverIn={hoverIn}
        onHoverOut={hoverOut}
        accessibilityRole="button"
        accessibilityLabel={`Буква ${level.letter}, слово ${level.word}${done ? `, пройдено, рейтинг ${starCount} из 4` : ''}${level.hasDog ? ', с пёсиком' : ''}`}
        style={[
          styles.letterCell,
          {
            width: cell,
            height: cell,
            borderRadius: cellRadius,
            backgroundColor: bg,
          },
        ]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.letter, { fontSize: font }, done && styles.letterDone]}
        >
          {level.letter}
        </Text>
        {done && (
          <View
            style={[
              styles.doneBadge,
              { width: badge, height: badge, borderRadius: badge / 2, top: badge * 0.15, right: badge * 0.15 },
            ]}
          >
            <BadgeIcon symbol="⭐" size={badge * 0.7} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function LettersScreen() {
  const router = useRouter();
  const r = useResponsive();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  /** Рейтинг уровней ★1–4: `{ [slug]: звёзды }` — показываем на карточках. */
  const [stars, setStars] = useState<Record<string, number>>({});
  /** Настройки запуска уровня (шестерёнка на главном экране). */
  const [launch, setLaunch] = useState<MazeLaunch | null>(null);
  const [playPulse] = useState(() => new Animated.Value(1));
  const reduceMotion = useReduceMotion();
  /**
   * Фильтр сетки по стадии. `null` - «авто»: показываем мир следующего
   * непройденного уровня; число - конкретный мир; `'all'` - все 30 букв.
   */
  const [stageFilter, setStageFilter] = useState<number | null | 'all'>(null);

  // Прогресс читаем при каждом возврате фокуса (после победы экран
  // остаётся смонтированным - mount-effect видел бы только нули).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadCompleted().then((list) => {
        if (alive) setCompleted(new Set(list));
      });
      void loadStars().then((map) => {
        if (alive) setStars(map);
      });
      void loadMazeLaunch().then((l) => {
        if (alive) setLaunch(l);
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  /** Пульс большой кнопки «Играть» (глушится при «Уменьшить движение»). */
  useEffect(() => {
    if (reduceMotion) {
      playPulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(playPulse, { toValue: 1.04, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(playPulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playPulse, reduceMotion]);

  /**
   * Анти-даблтап навигации: ребёнок 2–7 лет тычет в карточку дважды-трижды
   * подряд, и без замка в стеке оказываются два одинаковых экрана.
   */
  const navLockRef = useRef(0);
  const navUnlockAt = useCallback(() => {
    const now = Date.now();
    if (now - navLockRef.current < 600) return false;
    navLockRef.current = now;
    return true;
  }, []);

  const startLevel = useCallback(
    (level: LevelInfo) => {
      if (!navUnlockAt() || !launch) return;
      playSfx('click');
      router.push({ pathname: '/maze', params: { slug: level.slug, ...mazeParams(launch) } });
    },
    [launch, navUnlockAt, router],
  );


  const next = firstUncompleted(completed);
  const currentStage = firstIncompleteStage(completed);
  const allDone = completed.size >= LEVELS.length;
  /**
   * Стадия, чьи карточки сейчас в сетке. По умолчанию («авто») - мир
   * следующего непройденного уровня. Алфавит пройден - все.
   */
  const gridStage: number | null =
    stageFilter === 'all'
      ? null
      : stageFilter !== null
        ? stageFilter
        : allDone
          ? null
          : next.stage;
  const visibleLevels = gridStage === null ? LEVELS : stageLevels(gridStage);
  // ─── Сетка однотонных букв - как алфавит Буквоши (/study) ────
  // Крупные цветные клетки (гласные тёплые, согласные холодные), шрифт
  // и радиус - той же пропорцией, что у LetterCell Буквоши (0.55 / 0.28).
  const lettersMax = r.width < 1024 ? 640 : 720;
  const gridAvail = Math.min(lettersMax, r.width - r.padding * 2);
  const gap = r.s(10);
  const targetCell = r.isWeb ? (r.width < 1024 ? 92 : 150) : r.isTablet ? 100 : 84;
  const perRow = Math.max(2, Math.min(10, Math.floor((gridAvail + gap) / (targetCell + gap))));
  const cell = Math.min(targetCell, Math.floor((gridAvail - (perRow - 1) * gap) / perRow));
  const font = Math.floor(cell * 0.55);
  const cellRadius = Math.round(cell * 0.28);
  /** Бейдж пройденной карточки ⭐ - 36 % клетки, внутри (как в Буквоше). */
  const badge = Math.max(16, Math.round(cell * 0.36));

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: «Назад» + заголовок категории */}
        <View style={[styles.topBar, { paddingHorizontal: r.padding }]}>
          <BackButton />
          <BadgeLabel symbol="🔤" style={[styles.topTitle, { fontSize: r.s(r.isSmall ? 16 : 20) }]} accessibilityRole="header" numberOfLines={1}>Лабиринты букв</BadgeLabel>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: r.padding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Карта путешествия: миры-карточки. Ребёнок видит «где я
              сейчас» (🐱), прогресс мира и полученные наклейки. */}
          <View style={styles.journey}>
            <Pressable
              onPress={() => { playSfx('click'); setStageFilter('all'); }}
              accessibilityRole="button"
              accessibilityLabel="Показать все 30 букв"
              accessibilityState={{ selected: stageFilter === 'all' }}
              style={[styles.journeyAll, stageFilter === 'all' && styles.journeyAllActive]}
            >
              <BadgeIcon symbol="🗺️" size={24} />
              <Text style={[styles.journeyAllText, stageFilter === 'all' && styles.journeyAllTextActive]}>Все</Text>
            </Pressable>
            {STAGES.map((s) => {
              const done = stageDoneCount(completed, s.index);
              const complete = isStageComplete(completed, s.index);
              const active = gridStage === s.index;
              const current = s.index === currentStage && !complete;
              return (
                <Pressable
                  key={s.index}
                  onPress={() => { playSfx('click'); setStageFilter(s.index); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Мир ${s.name}: ${done} из 6 уровней${complete ? ', наклейка получена' : ''}`}
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.journeyCard,
                    active && styles.journeyCardActive,
                    complete && styles.journeyCardDone,
                    { transform: [{ scale: pressed ? 0.96 : 1 }] },
                  ]}
                >
                  <BadgeIcon symbol={s.icon} size={26} />
                  <Text style={styles.journeyName} numberOfLines={2}>{s.name}</Text>
                  {complete ? <BadgeIcon symbol={s.sticker} size={19} /> : <Text style={styles.journeyProgress}>{done}/6</Text>}
                  {current && <View style={styles.journeyCat}><BadgeIcon symbol="🐱" size={22} /></View>}
                </Pressable>
              );
            })}
          </View>

          {/* Большая кнопка «Играть» — первое действие для ребёнка */}
          <Animated.View style={{ transform: [{ scale: playPulse }], width: '100%', maxWidth: 560 }}>
            <Pressable
              onPress={() => startLevel(allDone ? dailyLevel() : next)}
              accessibilityRole="button"
              accessibilityLabel={allDone ? 'Все слова собраны. Играть в лабиринт дня' : `Играть: буква ${next.letter}, слово ${next.word}`}
              style={({ pressed }) => [
                styles.playButton,
                { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.9 : 1 },
              ]}
            >
              {allDone ? (
                <BadgeIcon symbol="👑" size={38} />
              ) : WORD_ART[next.slug]?.image ? (
                <Image
                  source={WORD_ART[next.slug]!.image!}
                  style={styles.playWordArt}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <BadgeIcon symbol="▶" size={38} />
              )}
              <View style={styles.playTexts}>
                <Text style={styles.playText}>{allDone ? 'Все слова собраны!' : 'Играть'}</Text>
                <BadgeLabel symbol={allDone ? '🎁' : undefined} size={16} style={styles.playSub}>
                  {allDone
                    ? 'Лабиринт дня ждёт'
                    : `Буква ${next.letter} · ${next.word}${next.hasDog ? ' · с пёсиком' : ''}`}
                </BadgeLabel>
              </View>
            </Pressable>
          </Animated.View>

          {/* Сетка букв: крупные однотонные карточки (как в алфавите Буквоши) */}
          <BadgeLabel symbol={gridStage === null ? undefined : STAGES[gridStage]!.icon} style={styles.gridTitle}>
            {gridStage === null ? 'Или выбери букву' : STAGES[gridStage]!.name}
          </BadgeLabel>
          <View style={[styles.grid, { width: perRow * (cell + gap), gap }]}>
            {visibleLevels.map((level) => (
              <LetterTile
                key={level.slug}
                level={level}
                done={completed.has(level.slug)}
                starCount={Math.max(1, Math.min(4, stars[level.slug] ?? 1))}
                cell={cell}
                font={font}
                cellRadius={cellRadius}
                badge={badge}
                onPress={() => startLevel(level)}
              />
            ))}
          </View>
        </ScrollView>

        <MenuBanner contentWidth={760} />
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    paddingTop: SIZES.paddingSm,
    paddingBottom: SIZES.paddingXs,
  },
  topTitle: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    flexShrink: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: SIZES.paddingXl,
    gap: SIZES.paddingMd,
  },
  journey: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'stretch',
    gap: SIZES.paddingSm,
    width: '100%',
    maxWidth: 640,
  },
  journeyAll: {
    minHeight: 44,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  journeyAllActive: {
    backgroundColor: APP_THEME.accentBlue,
    borderColor: APP_THEME.accentBlue,
  },
  journeyAllText: {
    color: APP_THEME.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  journeyAllTextActive: {
    color: APP_THEME.textOnColor,
  },
  journeyCard: {
    position: 'relative',
    width: 102,
    minHeight: 92,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingXs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  journeyCardActive: {
    borderColor: APP_THEME.accentBlue,
    backgroundColor: APP_THEME.glassLight,
  },
  journeyCardDone: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
  },
  journeyName: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 13,
  },
  journeyProgress: {
    color: APP_THEME.textSecondary,
    fontWeight: '800',
    fontSize: 12,
  },
  journeyCat: {
    position: 'absolute',
    top: -10,
    right: -8,
  },
  playWordArt: {
    width: 54,
    height: 54,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingMd,
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingXl,
    width: '100%',
    maxWidth: 560,
    borderWidth: 3,
    borderColor: APP_THEME.surface,
    ...SIZES.shadowLg,
  },
  playTexts: {
    alignItems: 'flex-start',
  },
  playText: {
    color: APP_THEME.textOnColor,
    fontSize: 22,
    fontWeight: 'bold',
  },
  playSub: {
    color: APP_THEME.textOnColor,
    opacity: 0.85,
    fontSize: 13,
    marginTop: 2,
  },
  gridTitle: {
    ...TEXT_STYLES.subtitle,
    fontSize: 14,
    alignSelf: 'center',
    marginTop: SIZES.paddingXs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  letterCell: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  letter: {
    fontWeight: 'bold',
    color: APP_THEME.textOnColor,
  },
  letterDone: {
    color: APP_THEME.surface,
  },
  doneBadge: {
    position: 'absolute',
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
});
