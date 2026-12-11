/**
 * «Альбом слов» (этап 4.1–4.2).
 *
 * Ребёнок видит все слова «Змейки»: собранные - с картинкой и словом, ещё
 * не собранные - закрыты «?» с видимой первой буквой («К···»). Тап по
 * собранной карточке озвучивает слово записью (WORD_AUDIO, покрытие пула
 * 34/34), по несобранной - mp3 «Это слово ещё не собрано»; альбом работает
 * и как «карточки для повторения».
 *
 * TTS на экране нет (волна 2026-11-05, голосовое API не используется):
 * нет записи - тишина + reportMissingVoice (DEV-предупреждение).
 *
 * Категории (4.2) - те же, что фильтруют слова в игре: выбор сохраняется в
 * `@alphabet_snake_category` и подхватывается экраном «Змейка» на фокусе.
 * Смена категории - mp3-название (готовые записи vse/jivotnye/eda/predmetu).
 */
import React, { useCallback, useState } from 'react';
import { Speech } from '../utils/speech';
import { router, useFocusEffect } from 'expo-router';
// expo-image: карточки альбома и пустой стейт без «дыр»
import { Image } from 'expo-image';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import ScreenBackground from '../components/ScreenBackground';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import FadeIn from '../components/FadeIn';
import { EMPTY, EMPTY_AVAILABLE } from '../utils/emptyIllustrations';
import { pickVariant } from '../utils/pickVariant';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { playSfx, playWordSound, stopLetterSound, stopWordSound, playActionSound, stopActionSound } from '../utils/sounds';
import {
  SNAKE_CATEGORIES,
  wordsForCategoryFor,
  type SnakeCategory,
} from '../data/snakeCategories';
import { useLang } from '../i18n/language';
import {
  getCollectedWords,
  loadSnakeCategory,
  saveSnakeCategory,
} from '../utils/snakeStorage';

/**
 * Категория → ключ mp3-названия в ACTION_AUDIO (assets/audio/actions/).
 * Целевых kategoriya* не записано; играем существующие записи владельца
 * (`vse`/`jivotnye`/`eda`/`predmetu` - в карте есть и нигде не использовались).
 * Слуховая приёмка за владельцем: если содержание не соответствует -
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
  // Портрет телефона: короткий заголовок, иначе «📖 Альбом слов» не влезает между кнопками шапки
  const shortTitle = r.isSmall || (r.isMobilePhone && r.height > r.width);
  const reduceMotion = useReduceMotion();
  const [category, setCategory] = useState<SnakeCategory>('all');
  const [collected, setCollected] = useState<string[]>([]);

  // Пустой стейт: вариант картинки фиксируется на монтирование (правило F3)
  const emptyAlbumSrc = React.useState(() =>
    EMPTY_AVAILABLE.album ? pickVariant(EMPTY.album) : null,
  )[0];

  /** Экран в фокусе? (RuStore-волна 2): альбом остаётся смонтированным под
   *  push (список слов - под «Змейкой») - фон под стеком ставим на паузу. */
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

  /** Нет записи/движка - TTS-подмены нет, тишина (паттерн memory/trophies). */
  const reportMissingVoice = useCallback((kind: 'word' | 'action', key: string) => {
    if (__DEV__) console.warn(`[word-album] нет mp3: ${kind}/${key}`);
  }, []);

  const pickCategory = (c: SnakeCategory) => {
    playSfx('click');
    setCategory(c);
    void saveSnakeCategory(c);
    // Категория меняет набор слов - проговариваем её название записью
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    void playActionSound(CATEGORY_VOICE_KEY[c]).then((played) => {
      if (!played) reportMissingVoice('action', CATEGORY_VOICE_KEY[c]);
    });
  };

  const lang = useLang();
  const words = wordsForCategoryFor(lang, category);
  const collectedSet = new Set(collected);
  const collectedInCategory = words.filter((w) => collectedSet.has(w.word)).length;

  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  // Сетка 3–6 колонок: целевая ширина карточки подобрана так, чтобы в
  // ландшафте телефона влезало 4–5 карточек в ряд (высота ограничена)
  const gap = SIZES.paddingSm;
  const targetW = r.s(r.isSmall ? 82 : 100);
  // Резина (2026-12-04): на широких окнах до 7 колонок - иначе на 4K
  // карточки разрастаются до ~600 px.
  const colsCap = r.width >= 1600 ? 7 : 6;
  const cols = Math.max(
    3,
    Math.min(colsCap, Math.floor((r.width - r.padding * 2 + gap) / (targetW + gap))),
  );
  const cardW = Math.floor((r.width - r.padding * 2 - gap * (cols - 1)) / cols);
  // Подпись с эмодзи на 82 px картах обрезалась (numberOfLines 1) - теперь
  // допускаем 2 строки, высота карточки выше на ~15 % (аудит C6, 2026-11-05)
  const cardH = Math.round(cardW * 1.17);

  const handleWordPress = (word: string, isCollected: boolean) => {
    playSfx('click');
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    if (isCollected) {
      // Слово - записью из words/ (пул 34/34); нет записи - тишина
      void playWordSound(word).then((played) => {
        if (!played) reportMissingVoice('word', word);
      });
    } else {
      // «Это слово ещё не собрано» записью; нет записи - тишина
      void playActionSound('etoslovoeshenesobrano').then((played) => {
        if (!played) reportMissingVoice('action', 'etoslovoeshenesobrano');
      });
    }
  };

  return (
    <ScreenBackground preset="wordAlbum" paused={!screenFocused} decorActive={screenFocused}>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад + заголовок + счётчик */}
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: r.padding }]}>
          <BackButton />
          {/* На узком экране - короткий заголовок (не сжать «📖 Альбом слов»
              счётчиком и кнопкой музыки), полный текст - в a11y-лейбле (C7) */}
          {!shortTitle && (
            <ColoredWord text="📖 Альбом слов" style={[styles.title, { fontSize: r.s(22) }]} withShadow />
          )}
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

          <MusicButton hideOnPhone />
        </View>

        {shortTitle && (
          <ColoredWord
            text="📖 Альбом слов"
            style={[styles.title, { fontSize: r.s(18), flex: 0, marginTop: 2 }]}
            withShadow
          />
        )}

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
                    // Контраст (2026-12-04): тёмный на активном зелёном чипе
                    color: active ? APP_THEME.textDark : APP_THEME.textPrimary,
                  }}
                >
                  {c.emoji} {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Пустой стейт (F3): ни одного слова не собрано - картинка, подсказка
            и выход в «Змейку» (выход есть всегда, не надо «заслуживать»).
            Сетка карточек рендерится только когда собран хотя бы)<< один. */}
        {collected.length === 0 ? (
          <FadeIn reduceMotion={reduceMotion} style={{ flex: 1 }}>
            <View
              style={[
                styles.emptyAlbum,
                {
                  paddingHorizontal: r.padding,
                  marginTop: r.s(r.isSmall ? 4 : 16),
                },
              ]}
              accessible
              accessibilityRole="text"
              accessibilityLabel="Альбом пока пуст. Собери первое слово в Змейке - оно появится здесь"
            >
              {emptyAlbumSrc !== null && (
                <Image
                  source={emptyAlbumSrc}
                  style={{
                    width: r.s(r.isSmall ? 96 : 140),
                    height: r.s(r.isSmall ? 96 : 140),
                  }}
                  contentFit="contain"
                  priority="low"
                  // Внутри FadeIn (opacity анимирует контейнер) - без вторoй фады
                  transition={0}
                />
              )}
              <Text style={[styles.emptyAlbumTitle, { fontSize: r.s(18) }]}>
                Альбом пока пуст
              </Text>
              <Text style={[styles.emptyAlbumHint, { fontSize: r.s(13) }]}>
                Собери первое слово в «Змейке» - оно появится здесь
              </Text>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  router.push('/snake');
                }}
                activeOpacity={0.85}
                style={styles.emptyAlbumButton}
                accessibilityRole="button"
                accessibilityLabel="Играть в Змейку"
              >
                <Text style={[styles.emptyAlbumButtonText, { fontSize: r.s(15) }]}>
                  Играть в Змейку
                </Text>
              </TouchableOpacity>
            </View>
          </FadeIn>
        ) : (
          <ScrollView
            accessibilityLabel={`Сетка слов, ${words.length} карточек`}
            // 2026-12-11 (QA-3, аудит): без flex:1 альбом слов (сотни
            // карточек) уезжает за вьюпорт на native без скролла.
            style={{ flex: 1 }}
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
          >{words.map((w) => {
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
                      contentFit="contain"
                      style={{
                        width: cardW * 0.6,
                        height: cardW * 0.6,
                        // Подложка цветом в стиле: строка в placeholder ломается в Glide
                        backgroundColor: APP_THEME.surfaceMuted,
                      }}
                      // Сетка большая - картинки не в кадре грузятся последними
                      priority="low"
                      transition={200}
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
                    {/* C5: первая буква вместо «· · ·» - ребёнок видит, что
                        за слово можно собрать («К···») */}
                    {isCollected ? `${w.emoji} ${w.word}` : `${w.word[0]}···`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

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
  // Пустой стейт альбома (F3): картинка + подсказка + кнопка «Играть в Змейку»
  emptyAlbum: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  emptyAlbumTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingMd,
  },
  emptyAlbumHint: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 16,
    maxWidth: 420,
  },
  emptyAlbumButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  emptyAlbumButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  parentsLink: {
    alignSelf: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
  },
});
