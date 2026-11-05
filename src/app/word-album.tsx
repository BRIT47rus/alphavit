/**
 * «Альбом слов» (этап 4.1–4.2).
 *
 * Ребёнок видит все слова «Змейки»: собранные — с картинкой и словом, ещё
 * не собранные — закрыты «?» с видимой первой буквой («К···»). Тап по
 * собранной карточке озвучивает слово записью (WORD_AUDIO, покрытие пула
 * 34/34), по несобранной — mp3 «Это слово ещё не собрано»; альбом работает
 * и как «карточки для повторения».
 *
 * TTS на экране нет (волна 2026-11-05, голосовое API не используется):
 * нет записи — тишина + reportMissingVoice (DEV-предупреждение).
 *
 * Категории (4.2) — те же, что фильтруют слова в игре: выбор сохраняется в
 * `@alphabet_snake_category` и подхватывается экраном «Змейка» на фокусе.
 * Смена категории — mp3-название (готовые записи vse/jivotnye/eda/predmetu).
 */
import React, { useCallback, useState } from 'react';
import { Speech } from '../utils/speech';
import { router, useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import GradientBackground from '../components/GradientBackground';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { playSfx, playWordSound, stopLetterSound, stopWordSound, playActionSound, stopActionSound } from '../utils/sounds';
import {
  SNAKE_CATEGORIES,
  wordsForCategory,
  type SnakeCategory,
} from '../data/snakeCategories';
import {
  getCollectedWords,
  loadSnakeCategory,
  saveSnakeCategory,
} from '../utils/snakeStorage';

/**
 * Категория → ключ mp3-названия в ACTION_AUDIO (assets/audio/actions/).
 * Целевых kategoriya* не записано; играем существующие записи владельца
 * (`vse`/`jivotnye`/`eda`/`predmetu` — в карте есть и нигде не использовались).
 * Слуховая приёмка за владельцем: если содержание не соответствует —
 * записать kategoriya{All,Animals,Food,Objects}.mp3 и заменить ключи здесь.
 */
const CATEGORY_VOICE_KEY: Record<SnakeCategory, string> = {
  all: 'vse',
  animals: 'jivotnye',
  food: 'eda',
  things: 'predmetu',
};

export default function WordAlbumScreen() {
  const r = useResponsive();
  const [category, setCategory] = useState<SnakeCategory>('all');
  const [collected, setCollected] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setCollected(await getCollectedWords());
        setCategory(await loadSnakeCategory());
      })();
      return () => {
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
      };
    }, []),
  );

  /** Нет записи/движка — TTS-подмены нет, тишина (паттерн memory/trophies). */
  const reportMissingVoice = useCallback((kind: 'word' | 'action', key: string) => {
    if (__DEV__) console.warn(`[word-album] нет mp3: ${kind}/${key}`);
  }, []);

  const pickCategory = (c: SnakeCategory) => {
    playSfx('click');
    setCategory(c);
    void saveSnakeCategory(c);
    // Категория меняет набор слов — проговариваем её название записью
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    void playActionSound(CATEGORY_VOICE_KEY[c]).then((played) => {
      if (!played) reportMissingVoice('action', CATEGORY_VOICE_KEY[c]);
    });
  };

  const words = wordsForCategory(category);
  const collectedSet = new Set(collected);
  const collectedInCategory = words.filter((w) => collectedSet.has(w.word)).length;

  const topBarH = r.s(r.isSmall ? 44 : 52);
  // Сетка 3–6 колонок: целевая ширина карточки подобрана так, чтобы в
  // ландшафте телефона влезало 4–5 карточек в ряд (высота ограничена)
  const gap = SIZES.paddingSm;
  const targetW = r.s(r.isSmall ? 82 : 100);
  const cols = Math.max(
    3,
    Math.min(6, Math.floor((r.width - r.padding * 2 + gap) / (targetW + gap))),
  );
  const cardW = Math.floor((r.width - r.padding * 2 - gap * (cols - 1)) / cols);
  // Подпись с эмодзи на 82 px картах обрезалась (numberOfLines 1) — теперь
  // допускаем 2 строки, высота карточки выше на ~15 % (аудит C6, 2026-11-05)
  const cardH = Math.round(cardW * 1.17);

  const handleWordPress = (word: string, isCollected: boolean) => {
    playSfx('click');
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    if (isCollected) {
      // Слово — записью из words/ (пул 34/34); нет записи — тишина
      void playWordSound(word).then((played) => {
        if (!played) reportMissingVoice('word', word);
      });
    } else {
      // «Это слово ещё не собрано» записью; нет записи — тишина
      void playActionSound('etoslovoeshenesobrano').then((played) => {
        if (!played) reportMissingVoice('action', 'etoslovoeshenesobrano');
      });
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад + заголовок + счётчик */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: r.padding }]}>
          <BackButton />
          {/* На узком экране — короткий заголовок (не сжать «📖 Альбом слов»
              счётчиком и кнопкой музыки), полный текст — в a11y-лейбле (C7) */}
          <Text
            style={[styles.title, { fontSize: r.s(r.isSmall ? 18 : 22) }]}
            accessibilityLabel={r.isSmall ? 'Альбом слов' : undefined}
          >
            {r.isSmall ? '📖 Альбом' : '📖 Альбом слов'}
          </Text>
          <View
            style={[styles.countBadge, { backgroundColor: APP_THEME.surfaceLight }]}
            accessible
            accessibilityLabel={`Собрано ${collectedInCategory} из ${words.length} слов`}
          >
            <Text
              style={{
                fontSize: r.s(r.isSmall ? 12 : 14),
                fontWeight: 'bold',
                color: APP_THEME.textPrimary,
              }}
            >
              {collectedInCategory}/{words.length}
            </Text>
          </View>

          <View style={{ flex: 1 }} />

          <MusicButton />
        </View>

        {/* 4.2: категории слов */}
        <View style={[styles.chipsRow, { paddingHorizontal: r.padding, gap: SIZES.paddingSm }]}>
          {SNAKE_CATEGORIES.map((c) => {
            const active = c.key === category;
            return (
              <TouchableOpacity
                key={c.key}
                onPress={() => pickCategory(c.key)}
                activeOpacity={0.8}
                hitSlop={{ top: 8, bottom: 8 }}
                style={[
                  styles.chip,
                  {
                    // На isSmall уплотняем: 4 чипа должны встать в один ряд (C8)
                    paddingHorizontal: r.isSmall ? SIZES.paddingSm : SIZES.paddingMd,
                    backgroundColor: active ? APP_THEME.accentGreen : APP_THEME.surface,
                    borderColor: active ? APP_THEME.accentGreen : APP_THEME.surfaceLight,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={c.label}
              >
                <Text
                  style={{
                    fontSize: r.s(r.isSmall ? 11 : 14),
                    fontWeight: 'bold',
                    color: active ? APP_THEME.surface : APP_THEME.textPrimary,
                  }}
                >
                  {c.emoji} {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Пустой стейт (C4): ни одного слова ещё не собрано — подсказка,
            где их взять. В категории ≠ all баннер вместо сетки, во «Всех» —
            компактный над сеткой (пул виден, первые буквы мотивируют). */}
        {collected.length === 0 && (
          <View
            style={[
              styles.emptyBanner,
              {
                marginHorizontal: r.padding,
                marginTop: SIZES.paddingSm,
                marginBottom: category === 'all' ? SIZES.paddingXs : 0,
                paddingVertical: category === 'all' ? SIZES.paddingSm : r.s(20),
              },
            ]}
            accessibilityRole="text"
            accessibilityLabel="Собери первое слово в «Змейке» — тогда оно появится здесь"
          >
            <Text style={{ fontSize: category === 'all' ? r.s(r.isSmall ? 18 : 24) : r.s(r.isSmall ? 28 : 36) }}>
              📖
            </Text>
            <Text
              style={{
                fontSize: r.s(r.isSmall ? 11 : 13),
                fontWeight: 'bold',
                color: APP_THEME.textPrimary,
              }}
            >
              Собери первое слово в «Змейке»
            </Text>
            {category !== 'all' && (
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 11 : 13),
                  color: APP_THEME.textSecondary,
                }}
              >
                — тогда оно появится здесь
              </Text>
            )}
          </View>
        )}

        <ScrollView
          accessibilityLabel={`Сетка слов, ${words.length} карточек`}
          contentContainerStyle={{
            paddingHorizontal: r.padding,
            paddingTop: SIZES.paddingSm,
            paddingBottom: r.s(28),
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap,
            alignContent: 'flex-start',
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Категория ≠ all и ничего не собрано — вместо стены «?» баннер (C4) */}
          {!(collected.length === 0 && category !== 'all') &&
            words.map((w) => {
              const isCollected = collectedSet.has(w.word);
              return (
                <TouchableOpacity
                  key={w.word}
                  onPress={() => handleWordPress(w.word, isCollected)}
                  activeOpacity={0.8}
                  style={[
                    styles.card,
                    {
                      width: cardW,
                      height: cardH,
                      backgroundColor: isCollected ? APP_THEME.surface : APP_THEME.surfaceLight,
                      borderColor: isCollected ? APP_THEME.accentGold : APP_THEME.hairline,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isCollected
                      ? `Слово ${w.word}. Нажми, чтобы услышать`
                      : `Слово не собрано, начинается на ${w.word[0]}`
                  }
                >
                  {isCollected ? (
                    <Image
                      source={w.image}
                      resizeMode="contain"
                      style={{ width: cardW * 0.6, height: cardW * 0.6 }}
                    />
                  ) : (
                    <Text
                      style={{
                        fontSize: cardW * 0.42,
                        fontWeight: 'bold',
                        color: APP_THEME.textMuted,
                      }}
                    >
                      ?
                    </Text>
                  )}
                  <Text
                    numberOfLines={2}
                    style={{
                      fontSize: r.s(r.isSmall ? 12 : 14),
                      fontWeight: 'bold',
                      color: isCollected ? APP_THEME.textPrimary : APP_THEME.textMuted,
                      marginTop: SIZES.paddingXs,
                    }}
                  >
                    {/* C5: первая буква вместо «· · ·» — ребёнок видит, что
                        за слово можно собрать («К···») */}
                    {isCollected ? `${w.emoji} ${w.word}` : `${w.word[0]}···`}
                  </Text>
                </TouchableOpacity>
              );
            })}
        </ScrollView>

        {/* Вход в родительскую зону (и подсказка для взрослых) */}
        <TouchableOpacity
          onPress={() => {
            playSfx('click');
            router.push('/parent-zone');
          }}
          activeOpacity={0.8}
          style={[styles.parentsLink, { marginHorizontal: r.padding }]}
          accessibilityRole="button"
          accessibilityLabel="Для родителей"
          accessibilityHint="Скорость, механики и сброс прогресса змейки"
        >
          <Text style={{ fontSize: r.s(r.isSmall ? 13 : 15), color: APP_THEME.textSecondary }}>
            🛡️ Для родителей
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    </GradientBackground>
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
  countBadge: {
    minWidth: 52,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    borderRadius: SIZES.radiusRound,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: SIZES.paddingSm,
  },
  chip: {
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingXs + 2,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    ...SIZES.shadowSm,
  },
  card: {
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingXs,
    ...SIZES.shadowSm,
  },
  // Баннер пустого стейта (C4): 0 собранных — подсказка, где взять слова
  emptyBanner: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    gap: SIZES.paddingXs,
    paddingHorizontal: SIZES.paddingMd,
    ...SIZES.shadowSm,
  },
  parentsLink: {
    alignSelf: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
  },
});
