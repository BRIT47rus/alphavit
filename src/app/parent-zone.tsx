/**
 * Родительская зона «Змейки» (этап 4.3).
 *
 * Защита от ребёнка - «нажми звезду 3 раза» (без клавиатуры и цифр).
 * Внутри: статистика (слова/альбом/звёзды/бейджи), скорость, скин, категория
 * слов, тумблеры механик (кот/кубики/погода) и сброс прогресса именно
 * «Змейки».
 *
 * Все настройки сохраняются сразу в `@alphabet_snake_*` - экран «Змейка»
 * перечитывает их на фокусе (см. `useFocusEffect` в `app/snake.tsx`).
 */
import React, { useCallback, useRef, useState } from 'react';
import { Speech } from '../utils/speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Switch,
} from 'react-native';
// expo-image: PIN-звезда и иконки без «дыр»
import { Image } from 'expo-image';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import ColoredWord from '../components/ColoredWord';
import { useResponsive } from '../utils/responsive';
import { useTimers } from '../hooks/useTimers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { playSfx, playActionSound, stopActionSound } from '../utils/sounds';
import { getBestScores, getStars } from '../utils/storage';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../utils/uiIcons';
import { WEATHER_ICONS, WEATHER_ICONS_AVAILABLE } from '../utils/weatherIcons';
import { pickPrimary } from '../utils/pickVariant';
import {
  SNAKE_BADGES,
} from '../data/snakeBadges';
import {
  SNAKE_CATEGORIES,
  type SnakeCategory,
} from '../data/snakeCategories';
import {
  DEFAULT_SNAKE_PARENT,
  SNAKE_SPEED_FACTOR,
  SNAKE_SPEED_LABELS,
  getCollectedWords,
  getSnakeBadgeIds,
  getSnakeDailyLastDate,
  loadSnakeCategory,
  loadSnakeParentSettings,
  resetSnakeProgress,
  saveSnakeCategory,
  saveSnakeLevelSetting,
  saveSnakeParentSettings,
  saveSnakeSkinSetting,
  type SnakeParentSettings,
  type SnakeSkin,
  type SnakeSpeed,
} from '../utils/snakeStorage';

const SKINS: { key: SnakeSkin; label: string; emoji: string }[] = [
  { key: 'classic', label: 'Классика', emoji: '🟢' },
  { key: 'rainbow', label: 'Радуга', emoji: '🌈' },
  { key: 'fire', label: 'Огонь', emoji: '🔥' },
  { key: 'ice', label: 'Лёд', emoji: '❄️' },
];

const SPEEDS: SnakeSpeed[] = ['slow', 'normal', 'fast'];

/** Локальная дата YYYY-MM-DD - так же её пишет snakeStorage */
function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

/** Сколько нажатий на звезду и за какое время открывается зона */
/** DEV-предупреждение: записи нет - тишина, TTS-подмены нет (политика snake/memory/build-word). */
function reportMissingVoice(kind: 'action', key: string): void {
  if (__DEV__) console.warn(`[parent-zone] нет mp3: ${kind}/${key}`);
}

const UNLOCK_TAPS = 3;
const UNLOCK_WINDOW_MS = 2000;

export default function ParentZoneScreen() {
  const r = useResponsive();
  const { schedule } = useTimers();

  const [unlocked, setUnlocked] = useState(false);
  const [taps, setTaps] = useState(0);
  const tapsRef = useRef(0);
  const tapTokenRef = useRef(0);

  const [cfg, setCfg] = useState<SnakeParentSettings>(DEFAULT_SNAKE_PARENT);
  const [category, setCategory] = useState<SnakeCategory>('all');
  const [skin, setSkin] = useState<SnakeSkin>('classic');
  const [bestWords, setBestWords] = useState(0);
  const [albumSize, setAlbumSize] = useState(0);
  const [stars, setStars] = useState(0);
  const [badgeIds, setBadgeIds] = useState<string[]>([]);
  const [dailyDate, setDailyDate] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const loadAll = useCallback(async () => {
    const [p, c, collected, scores, total, badgeList, daily] = await Promise.all([
      loadSnakeParentSettings(),
      loadSnakeCategory(),
      getCollectedWords(),
      getBestScores(),
      getStars(),
      getSnakeBadgeIds(),
      getSnakeDailyLastDate(),
    ]);
    setCfg(p);
    setCategory(c);
    setAlbumSize(collected.length);
    setBestWords(scores.snakeWords ?? 0);
    setStars(total);
    setBadgeIds(badgeList);
    setDailyDate(daily);
  }, []);

  /** Экран в фокусе? (RuStore-волна 2): родзона остаётся смонтированной под
   *  push (смена скина и т.п.) - фон под стеком ставим на паузу. */
  const [screenFocused, setScreenFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      void loadAll();
      // Скин хранится отдельным ключом - читаем напрямую
      (async () => {
        try {
          const v = await AsyncStorage.getItem('@alphabet_snake_skin');
          if (v === 'classic' || v === 'rainbow' || v === 'fire' || v === 'ice') {
            setSkin(v);
          }
        } catch {}
      })();
      Speech.stop();
      void playActionSound('razdeldlyaroditeleynajminazvezdu3raza').then((played) => {
        if (!played) reportMissingVoice('action', 'razdeldlyaroditeleynajminazvezdu3raza');
      });
      return () => {
        Speech.stop();
        stopActionSound();
      };
    }, [loadAll]),
  );

  // ─── Замок «звезда 3 раза» ─────────────────────────────
  const handleStarTap = () => {
    if (unlocked) return;
    playSfx('click');
    tapsRef.current += 1;
    setTaps(tapsRef.current);
    if (tapsRef.current >= UNLOCK_TAPS) {
      tapsRef.current = 0;
      setTaps(0);
      setUnlocked(true);
      playSfx('star');
      Speech.stop();
      void playActionSound('dobropojalovat').then((played) => {
        if (!played) reportMissingVoice('action', 'dobropojalovat');
      });
      return;
    }
    // Окно сбрасывается, если медлить: токен - чтобы новый тап продлевал окно
    tapTokenRef.current += 1;
    const token = tapTokenRef.current;
    schedule(() => {
      if (tapTokenRef.current !== token) return;
      tapsRef.current = 0;
      setTaps(0);
    }, UNLOCK_WINDOW_MS);
  };

  // ─── Изменение настроек ────────────────────────────────
  const updateCfg = (patch: Partial<SnakeParentSettings>) => {
    playSfx('toggle'); // тихий «тугл» (2026-10-30; раньше был клик)
    const next = { ...cfg, ...patch };
    setCfg(next);
    void saveSnakeParentSettings(next);
  };

  const pickCategory = (c: SnakeCategory) => {
    playSfx('click');
    setCategory(c);
    void saveSnakeCategory(c);
  };

  const pickSkin = (s: SnakeSkin) => {
    playSfx('click');
    setSkin(s);
    void saveSnakeSkinSetting(s);
  };

  const doReset = async () => {
    playSfx('wrong');
    await resetSnakeProgress();
    // Уровень - на первый; скин оставляем (это внешний вид, не прогресс)
    await saveSnakeLevelSetting(1);
    setConfirmReset(false);
    await loadAll();
    Speech.stop();
    void playActionSound('progreszmeikisbroshen').then((played) => {
      if (!played) reportMissingVoice('action', 'progreszmeikisbroshen');
    });
  };

  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const rowGap = SIZES.paddingSm;
  const titleSize = r.s(r.isSmall ? 16 : 20);
  const bodySize = r.s(r.isSmall ? 13 : 15);

  const renderChips = <T extends string>(
    items: { key: T; label: string; emoji?: string }[],
    active: T,
    onPick: (key: T) => void,
    a11yPrefix: string,
  ) => (
    <View style={[styles.chipsRow, { gap: rowGap }]}>
      {items.map((it) => {
        const isActive = it.key === active;
        return (
          <TouchableOpacity
            key={it.key}
            onPress={() => onPick(it.key)}
            activeOpacity={0.8}
            hitSlop={{ top: 6, bottom: 6 }}
            style={[
              styles.chipBtn,
              {
                backgroundColor: isActive ? APP_THEME.accentBlue : APP_THEME.surface,
                borderColor: isActive ? APP_THEME.accentBlue : APP_THEME.surfaceLight,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${a11yPrefix}: ${it.label}`}
          >
            <Text
              style={{
                fontSize: bodySize,
                fontWeight: 'bold',
                // Контраст (2026-12-04): тёмный на активном синем чипе
                color: isActive ? APP_THEME.textDark : APP_THEME.textPrimary,
              }}
            >
              {it.emoji ? `${it.emoji} ` : ''}
              {it.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <ScreenBackground preset="parentZone" paused={!screenFocused} decorActive={screenFocused}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: r.padding }]}>
          <BackButton />
          <ColoredWord text="🛡️ Родителям" style={[styles.title, { fontSize: titleSize }]} withShadow />

          <View style={{ flex: 1 }} />

          <MusicButton hideOnPhone />
        </View>

        {!unlocked ? (
          <View style={styles.lockWrap}>
            <Text style={[styles.lockTitle, { fontSize: r.s(r.isSmall ? 18 : 22) }]}>
              Только для взрослых
            </Text>
            <Text
              style={{
                fontSize: bodySize,
                color: APP_THEME.textSecondary,
                marginTop: SIZES.paddingSm,
                textAlign: 'center',
              }}
            >
              Нажми на звёздочку {UNLOCK_TAPS} раза
            </Text>
            <TouchableOpacity
              onPress={handleStarTap}
              activeOpacity={0.85}
              style={styles.lockStar}
              accessibilityRole="button"
              accessibilityLabel="Звёздочка"
              accessibilityHint={`Нажми ${UNLOCK_TAPS} раза, чтобы открыть настройки`}
            >
              {/* Звезда входа - картинка из weatherIcons (pickPrimary, стабильный
                  вариант); файла нет - эмодзи-фолбэк */}
              {WEATHER_ICONS_AVAILABLE.star ? (
                <Image
                  source={pickPrimary(WEATHER_ICONS.star)}
                  style={{
                    width: r.s(76),
                    height: r.s(76),
                    // Подложка цветом в стиле: строка в placeholder ломается в Glide
                    backgroundColor: APP_THEME.surfaceMuted,
                  }}
                  contentFit="contain"
                  transition={200}
                />
              ) : (
                <Text style={{ fontSize: r.s(76) }}>⭐</Text>
              )}
            </TouchableOpacity>
            <View style={styles.dotsRow}>
              {Array.from({ length: UNLOCK_TAPS }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        i < taps ? APP_THEME.accentGold : APP_THEME.surfaceLight,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: r.padding,
              paddingBottom: r.s(30),
              gap: SIZES.paddingMd,
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* ─── Статистика ───────────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>📊 Прогресс</Text>
              <View style={styles.statsRow}>
                {[
                  { label: 'Слов собрано', value: bestWords, emoji: '✅' },
                  { label: 'В альбоме', value: albumSize, emoji: '📖' },
                  { label: 'Звёзд', value: stars, emoji: '⭐' },
                ].map((s) => (
                  <View key={s.label} style={styles.statCard}>
                    <Text style={{ fontSize: r.s(r.isSmall ? 18 : 22), fontWeight: 'bold' }}>
                      {s.emoji} {s.value}
                    </Text>
                    <Text
                      style={{
                        fontSize: r.s(r.isSmall ? 11 : 12),
                        color: APP_THEME.textSecondary,
                        marginTop: SIZES.paddingXs,
                      }}
                    >
                      {s.label}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={{ fontSize: r.s(12), color: APP_THEME.textSecondary, marginTop: rowGap }}>
                🎁 Ежедневная награда (+5 ⭐):{' '}
                {dailyDate === localToday() ? 'получена сегодня' : 'ждёт в игре'}
              </Text>
            </View>

            {/* ─── Скорость ─────────────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>⏱ Скорость змейки</Text>
              {renderChips(
                SPEEDS.map((s) => ({ key: s, label: SNAKE_SPEED_LABELS[s] })),
                cfg.speed,
                (s) => updateCfg({ speed: s }),
                'Скорость',
              )}
              <Text style={{ fontSize: r.s(12), color: APP_THEME.textSecondary }}>
                Текущий шаг: ×{SNAKE_SPEED_FACTOR[cfg.speed]} к обычному
              </Text>
            </View>

            {/* ─── Механики ─────────────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>🧩 Механики</Text>
              {(
                [
                  { key: 'cat' as const, label: 'Кот-погоня', hint: 'Кот идёт к голове' },
                  { key: 'cubes' as const, label: 'Кубики-события', hint: '⭐ / ⚡ / 🎈 на поле' },
                  { key: 'weather' as const, label: 'Погода', hint: 'Смена фона и темпа' },
                ]
              ).map((m) => (
                <View key={m.key} style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: bodySize, fontWeight: 'bold', color: APP_THEME.textPrimary }}>
                      {m.label}
                    </Text>
                    <Text style={{ fontSize: r.s(12), color: APP_THEME.textSecondary }}>
                      {m.hint}
                    </Text>
                  </View>
                  <Switch
                    value={cfg[m.key]}
                    onValueChange={(v) => updateCfg({ [m.key]: v } as Partial<SnakeParentSettings>)}
                    trackColor={{
                      false: APP_THEME.surfaceLight,
                      true: APP_THEME.accentGreen,
                    }}
                    thumbColor={APP_THEME.surface}
                    accessibilityLabel={m.label}
                  />
                </View>
              ))}
            </View>

            {/* ─── Категория слов ───────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>🗂 Категория слов</Text>
              {renderChips(
                SNAKE_CATEGORIES.map((c) => ({ key: c.key, label: c.label, emoji: c.emoji })),
                category,
                pickCategory,
                'Категория',
              )}
            </View>

            {/* ─── Скин ─────────────────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>🎨 Скин змейки</Text>
              {renderChips(
                SKINS.map((s) => ({ key: s.key, label: s.label, emoji: s.emoji })),
                skin,
                pickSkin,
                'Скин',
              )}
            </View>

            {/* ─── Бейджи ───────────────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>🏅 Бейджи</Text>
              <View style={{ gap: rowGap }}>
                {SNAKE_BADGES.map((b) => {
                  const has = badgeIds.includes(b.id);
                  return (
                    <View
                      key={b.id}
                      style={[
                        styles.badgeRow,
                        {
                          backgroundColor: has ? APP_THEME.surface : APP_THEME.surfaceLight,
                          borderColor: has ? APP_THEME.accentGold : APP_THEME.hairline,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: r.s(22), opacity: has ? 1 : 0.4 }}>
                        {has ? b.emoji : '🔒'}
                      </Text>
                      <View style={{ flex: 1, marginLeft: SIZES.paddingSm }}>
                        <Text
                          style={{
                            fontSize: bodySize,
                            fontWeight: 'bold',
                            color: has ? APP_THEME.textPrimary : APP_THEME.textMuted,
                          }}
                        >
                          {b.title}
                        </Text>
                        <Text style={{ fontSize: r.s(12), color: APP_THEME.textSecondary }}>
                          {b.hint}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* ─── Сброс ────────────────────────────────── */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>♻️ Сброс</Text>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  if (!confirmReset) {
                    setConfirmReset(true);
                    return;
                  }
                  void doReset();
                }}
                activeOpacity={0.85}
                style={[
                  styles.resetBtn,
                  {
                    backgroundColor: confirmReset ? APP_THEME.danger : APP_THEME.surface,
                    borderColor: APP_THEME.danger,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={confirmReset ? 'Подтвердить сброс' : 'Сбросить прогресс змейки'}
              >
                <Text
                  style={{
                    fontSize: bodySize,
                    fontWeight: 'bold',
                    color: confirmReset ? APP_THEME.surface : APP_THEME.danger,
                  }}
                >
                  {confirmReset ? 'Точно сбросить? Нажми ещё раз' : 'Сбросить прогресс змейки'}
                </Text>
              </TouchableOpacity>
              <Text style={{ fontSize: r.s(12), color: APP_THEME.textSecondary }}>
                Удалятся альбом слов, бейджи, уровень, категория и рекорд змейки. Звёзды и
                остальные игры не затрагиваются.
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/word-album')}
              activeOpacity={0.8}
              style={styles.albumLink}
              accessibilityRole="button"
              accessibilityLabel="Открыть альбом слов"
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {UI_ICONS_AVAILABLE.album && (
                  <Image
                    source={UI_ICONS.album}
                    style={{
                      width: r.s(16),
                      height: r.s(16),
                      borderRadius: 4,
                      marginRight: 5,
                      // Подложка цветом в стиле: строка в placeholder ломается в Glide
                      backgroundColor: APP_THEME.surfaceMuted,
                    }}
                    contentFit="contain"
                    transition={200}
                    priority="high"
                  />
                )}
                <Text style={{ fontSize: bodySize, color: APP_THEME.accentBlue, fontWeight: 'bold' }}>
                  {UI_ICONS_AVAILABLE.album ? 'Открыть альбом слов' : '📖 Открыть альбом слов'}
                </Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        )}
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar },
  title: {
    flex: 1,
    textAlign: 'center',
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginHorizontal: SIZES.paddingSm,
  },
  lockWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  lockTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  lockStar: {
    marginTop: SIZES.paddingLg,
    width: 120,
    height: 120,
    borderRadius: SIZES.radiusRound,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowLg,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingLg,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: SIZES.radiusRound,
  },
  section: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    gap: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  sectionTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
  },
  statCard: {
    flex: 1,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    paddingVertical: SIZES.paddingSm,
    alignItems: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chipBtn: {
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingXs + 2,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    padding: SIZES.paddingSm,
  },
  resetBtn: {
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    paddingVertical: SIZES.paddingSm,
    alignItems: 'center',
  },
  albumLink: {
    alignSelf: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
  },
});
