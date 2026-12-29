import { BadgeIcon, BadgeLabel, PhraseIcon, StarMeter } from '../components/BadgeIcon';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import { RUN_SENTENCES, dailyRun } from '../data/wordMaze';
import { playSfx } from '../utils/sounds';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { loadRunCompleted, loadRunStars } from '../utils/storage';
import { loadMazeLaunch, runParams, type MazeLaunch } from '../utils/launch';
import MenuBanner from '../components/ads/MenuBanner';


// ─────────────────────────────────────────────────────────
// Категория «Лабиринты слов»: выбор предложения «Словарного
// лабиринта» (слоги → слова → предложение). Переехало из модалки
// главного меню при его перестройке под Буквошу: ребёнок выбирает
// категорию на главном экране, список открывается здесь.
//
// Забег дня - одно и то же предложение в этот день на всех устройствах.
// ─────────────────────────────────────────────────────────

export default function WordsScreen() {
  const router = useRouter();
  const r = useResponsive();
  /** Пройденные предложения: `{ id }`-набор. */
  const [runCompleted, setRunCompleted] = useState<Set<string>>(new Set());
  /** Звёзды: `{ [id]: 1–3 }`. */
  const [runStars, setRunStars] = useState<Record<string, number>>({});
  /** Настройки запуска (пёсик/голос/вибрация - из шестерёнки главного экрана). */
  const [launch, setLaunch] = useState<MazeLaunch | null>(null);
  const reduceMotion = useReduceMotion();
  /** Мягкое «дыхание» карточки «Забег дня» - приглашение нажать. */
  const dailyPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      dailyPulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(dailyPulse, { toValue: 1.025, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(dailyPulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [dailyPulse, reduceMotion]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadRunCompleted().then((list) => {
        if (alive) setRunCompleted(new Set(list));
      });
      void loadRunStars().then((map) => {
        if (alive) setRunStars(map);
      });
      void loadMazeLaunch().then((l) => {
        if (alive) setLaunch(l);
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  /**
   * Анти-даблтап навигации: без замка быстрые тапы кладут в стек
   * несколько одинаковых раундов.
   */
  const navLockRef = useRef(0);
  const navUnlockAt = useCallback(() => {
    const now = Date.now();
    if (now - navLockRef.current < 600) return false;
    navLockRef.current = now;
    return true;
  }, []);

  const startRun = useCallback(
    (id: string) => {
      if (!navUnlockAt() || !launch) return;
      playSfx('click');
      router.push({ pathname: '/maze-run', params: { id, ...runParams(launch) } });
    },
    [launch, navUnlockAt, router],
  );


  const runStarTotal = Object.values(runStars).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: «Назад» + заголовок категории */}
        <View style={[styles.topBar, { paddingHorizontal: r.padding }]}>
          <BackButton />
          <BadgeLabel symbol="🏃" style={[styles.topTitle, { fontSize: r.s(r.isSmall ? 16 : 20) }]} accessibilityRole="header" numberOfLines={1}>Лабиринты слов</BadgeLabel>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: r.padding }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.total}>
            <Text style={styles.counter} accessibilityRole="text">Собери {runCompleted.size} из {RUN_SENTENCES.length} фраз</Text>
            {runStarTotal > 0 && <BadgeLabel symbol="⭐" style={styles.counter}>{runStarTotal}</BadgeLabel>}
          </View>

          {/* Забег дня: короткий повод зайти ещё раз */}
          <Animated.View style={{ width: '100%', maxWidth: 560, transform: [{ scale: dailyPulse }] }}>
            <Pressable
              onPress={() => startRun(dailyRun().id)}
              accessibilityRole="button"
              accessibilityLabel={`Забег дня: ${dailyRun().text}`}
              style={({ pressed }) => [styles.dailyRunRow, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
            >
              <BadgeIcon symbol="🎁" size={27} />
              <View style={{ flex: 1 }}>
                <Text style={styles.dailyRunTitle}>Забег дня</Text>
                <BadgeLabel symbol={Array.from(dailyRun().emoji)[0]} style={styles.runRowText}>{dailyRun().text}</BadgeLabel>
              </View>
              <BadgeIcon symbol="▶" size={21} />
            </Pressable>
          </Animated.View>

          {/* Список предложений: прогресс и звёзды видны до старта */}
          <View style={styles.runList}>
            {RUN_SENTENCES.map((s) => {
              const done = runCompleted.has(s.id);
              const st = Math.max(0, Math.min(3, runStars[s.id] ?? 0));
              return (
                <Pressable
                  key={s.id}
                  onPress={() => startRun(s.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.text}${done ? `, пройдено, ${st} из 3 звёзд` : ', ещё не пройдено'}`}
                  style={({ pressed }) => [
                    styles.runRow,
                    done && styles.runRowDone,
                    { transform: [{ scale: pressed ? 0.98 : 1 }] },
                  ]}
                >
                  <PhraseIcon symbols={s.emoji} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.runRowText}>{s.text}</Text>
                    <Text style={styles.runRowSub}>{done ? 'Пройдено' : 'Ещё не пройдено'}</Text>
                  </View>
                  <StarMeter value={Math.min(3, st)} total={3} size={15} />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <MenuBanner contentWidth={620} />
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
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  counter: {
    color: APP_THEME.textSecondary,
    fontWeight: '800',
    fontSize: 14,
    textAlign: 'center',
  },
  dailyRunRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    minHeight: 56,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
    width: '100%',
  },
  dailyRunTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.goldTextDark,
  },
  runList: {
    alignSelf: 'stretch',
    maxWidth: 560,
    width: '100%',
    gap: SIZES.paddingSm,
  },
  runRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    minHeight: 56,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  runRowDone: {
    borderColor: APP_THEME.accentGreen,
    backgroundColor: APP_THEME.surfaceLight,
  },
  runRowText: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  runRowSub: {
    marginTop: 1,
    fontSize: 11,
    fontWeight: '700',
    color: APP_THEME.textMuted,
  },
});
