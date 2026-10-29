/**
 * «Альбом слов» (этап 4.1–4.2).
 *
 * Ребёнок видит все слова «Змейки»: собранные — с картинкой и цветом, ещё
 * не собранные — закрыты «?». Тап по собранной карточке озвучивает слово
 * (TTS ru-RU) — альбом работает и как «карточки для повторения».
 *
 * Категории (4.2) — те же, что фильтруют слова в игре: выбор сохраняется в
 * `@alphabet_snake_category` и подхватывается экраном «Змейка» на фокусе.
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

  const pickCategory = (c: SnakeCategory) => {
    playSfx('click');
    setCategory(c);
    void saveSnakeCategory(c);
    // Категория меняет набор слов — проговариваем её название
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    const def = SNAKE_CATEGORIES.find((x) => x.key === c);
    if (def) Speech.speak(def.label, { language: 'ru-RU', pitch: 1.2, rate: 0.95 });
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
  const cardH = Math.round(cardW * 1.02);

  const handleWordPress = (word: string, isCollected: boolean) => {
    playSfx('click');
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    if (isCollected) {
      // Слово — записью из words/, если она есть, иначе TTS (как было)
      void playWordSound(word).then((played) => {
        if (!played) {
          Speech.speak(word, { language: 'ru-RU', pitch: 1.15, rate: 0.85 });
        }
      });
    } else {
      void playActionSound('etoslovoeshenesobrano').then((played) => {
        if (!played) {
          Speech.speak('Это слово ещё не собрано', {
            language: 'ru-RU',
            pitch: 1.1,
            rate: 0.95,
          });
        }
      });
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад + заголовок + счётчик */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: r.padding }]}>
          <BackButton />
          <Text style={[styles.title, { fontSize: r.s(r.isSmall ? 18 : 22) }]}>
            📖 Альбом слов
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
                    fontSize: r.s(r.isSmall ? 12 : 14),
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

        <ScrollView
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
          {words.map((w) => {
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
                  isCollected ? `Слово ${w.word}. Нажми, чтобы услышать` : 'Слово не собрано'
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
                  numberOfLines={1}
                  style={{
                    fontSize: r.s(r.isSmall ? 12 : 14),
                    fontWeight: 'bold',
                    color: isCollected ? APP_THEME.textPrimary : APP_THEME.textMuted,
                    marginTop: SIZES.paddingXs,
                  }}
                >
                  {isCollected ? `${w.emoji} ${w.word}` : '· · ·'}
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
  parentsLink: {
    alignSelf: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
  },
});
