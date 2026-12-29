/**
 * Карточка-знакомство «Словарных слов»: мнемотехника перед тренировкой.
 *
 * Методика (эйдетика + фонетическая ассоциация + матрёшка + этимология):
 * перед первым заданием нового слова ребёнок видит крупное слово с
 * подсвеченными «опасными» буквами, эмодзи-образ, образ «буква = картинка»,
 * слушает фразу-ассоциацию и продолжает к игре кнопкой.
 *
 * Звук: автоозвучка только после жеста (правило 16 Web/Яндекс) и по кнопке
 * 🔊. Компонент сам останавливает речь при размонтировании.
 */
import React, { useCallback, useEffect, lazy, useMemo, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WordArt } from './VocabScene';
import WordWithTricky from './WordWithTricky';
import SkiaSuspense from './SkiaSuspense';
import { useSkiaLoaded } from './skiaLoad';
import { getVocabAssociation } from '../../data/vocabAssociations';
import { hasUserGesture } from '../../utils/firstGesture';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { SIZES } from '../../utils/sharedStyles';
import { speakVocabWord, stopVocabVoice } from '../../utils/vocabVoice';
import { APP_THEME } from '../../utils/theme';
import { capitalizeWord, type VocabWord } from '../../data/vocabWords';

// Skia-компоненты грузятся лениво (документация Skia): модуль @shopify/react-native-skia
// обязан оцениваться ПОСЛЕ загрузки CanvasKit на вебе, иначе глобальный `Skia`
// инициализируется с undefined и рисование падает. useSkiaLoaded уже дожидается
// CanvasKit - по его true рендерим Suspense с lazy-импортом.
const SkiaTrickyBadge = lazy(() => import('./SkiaTrickyBadge'));
const SkiaCardBubbles = lazy(() => import('./SkiaCardBubbles'));

export default function VocabIntroCard({
  word,
  onClose,
}: {
  word: VocabWord;
  onClose: () => void;
}) {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const skiaReady = useSkiaLoaded();
  const association = getVocabAssociation(word.word);
  const badgeLetter = (word.word[word.tricky[0] ?? 0] ?? '').toUpperCase();

  // Анимации (встроенный Animated - web + Android по правилам репозитория):
  // появление карточки, «поп» бейджа буквы, лёгкое «дыхание» эмодзи.
  // «Уменьшить движение» - всё статично, без лупа.
  const appear = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const enterOffset = r.s(18);
  const appearY = useMemo(
    () => appear.interpolate({ inputRange: [0, 1], outputRange: [enterOffset, 0] }),
    [appear, enterOffset],
  );
  const appearScale = useMemo(
    () => appear.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }),
    [appear],
  );
  const breatheScale = useMemo(
    () => breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }),
    [breathe],
  );

  useEffect(() => {
    if (reduceMotion) {
      appear.setValue(1);
      badgeScale.setValue(1);
      breathe.setValue(0);
      return;
    }
    const entrance = Animated.timing(appear, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const pop = Animated.spring(badgeScale, {
      toValue: 1,
      delay: 180,
      friction: 5,
      tension: 140,
      useNativeDriver: true,
    });
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    entrance.start();
    if (association) {
      pop.start();
      loop.start();
    }
    return () => {
      entrance.stop();
      pop.stop();
      loop.stop();
    };
  }, [appear, badgeScale, association, breathe, reduceMotion]);

  const speakIntro = useCallback((delay = 0) => {
    speakVocabWord(word.word, { hint: association?.phrase, delay });
  }, [association, word.word]);

  useEffect(() => {
    if (!hasUserGesture()) return;
    speakIntro(350);
    return stopVocabVoice;
  }, [speakIntro]);

  const isPhone = r.isSmall || r.isMobilePhone;
  const shallow = r.height < 440;
  const wordFontSize = Math.max(
    18,
    Math.min(shallow ? 28 : r.s(46), Math.floor((r.width - r.padding * 2 - SIZES.paddingMd * 2) / Math.max(4, word.word.length) / 0.62)),
  );

  return (
    <View style={styles.overlay}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.card,
            {
              borderRadius: SIZES.radiusXl,
              padding: shallow ? SIZES.paddingSm : SIZES.paddingMd,
              gap: shallow ? 4 : SIZES.paddingSm,
              opacity: appear,
              overflow: 'hidden',
              transform: [
                {
                  translateY: appearY,
                },
                {
                  scale: appearScale,
                },
              ],
            },
          ]}
        >
          {/* Живой фон на Skia: мягкие пузыри (готовность CanvasKit - see skiaLoad). */}
          {!reduceMotion && skiaReady === true && (
            <View style={styles.skiaLayer} pointerEvents="none">
              <SkiaSuspense>
                <SkiaCardBubbles />
              </SkiaSuspense>
            </View>
          )}
          {!shallow && <View style={styles.chipRow}>
            <View style={styles.chip}>
              <Text style={[styles.chipText, { fontSize: r.s(13) }]}>Знакомство</Text>
            </View>
          </View>}

          {r.height > 480 && <WordArt word={word.word} size={isPhone ? 74 : 120} />}
          <View style={styles.wordBlock}>
            <WordWithTricky
              word={capitalizeWord(word.word)}
              tricky={word.tricky}
              fontSize={wordFontSize}
            />
          </View>

          {association ? (
            <>
              {association.image && (
                <View style={styles.imageRow}>
                  <Animated.Text
                    style={[
                      styles.imageEmoji,
                      { fontSize: r.s(isPhone ? 52 : 68) },
                      {
                        transform: [
                          {
                            scale: breatheScale,
                          },
                        ],
                      },
                    ]}
                  >
                    {association.emoji}
                  </Animated.Text>
                  {skiaReady === true ? (
                    <Animated.View style={{ transform: [{ scale: badgeScale }] }}>
                      <SkiaSuspense
                        fallback={
                          <View style={[styles.letterBadge, { borderRadius: SIZES.radiusRound }]}>
                            <Text style={[styles.letterBadgeText, { fontSize: r.s(26) }]}>
                              {badgeLetter}
                            </Text>
                          </View>
                        }
                      >
                        <SkiaTrickyBadge size={r.s(48)} letter={badgeLetter} />
                      </SkiaSuspense>
                    </Animated.View>
                  ) : (
                    <Animated.View
                      style={[
                        styles.letterBadge,
                        { borderRadius: SIZES.radiusRound },
                        {
                          transform: [{ scale: badgeScale }],
                        },
                      ]}
                    >
                      <Text style={[styles.letterBadgeText, { fontSize: r.s(26) }]}>
                        {badgeLetter}
                      </Text>
                    </Animated.View>
                  )}
                  <Text style={[styles.imageText, { fontSize: r.s(isPhone ? 13 : 15) }]}>
                    {association.image}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                onPress={() => speakIntro()}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Послушать ассоциацию"
                style={[styles.phraseCard, { borderRadius: SIZES.radiusLg, padding: SIZES.paddingSm, minHeight: 44 }]}
              >
                <Text style={styles.phraseIcon}>🔊</Text>
                <Text style={[styles.phraseText, { fontSize: r.s(isPhone ? 14 : 16) }]}>
                  {association.phrase}
                </Text>
              </TouchableOpacity>

              {association.nest && (
                <View style={styles.extraRow}>
                  <Text style={[styles.extraIcon, { fontSize: r.s(18) }]}>🎁</Text>
                  <View style={styles.extraTextWrap}>
                    <Text style={[styles.extraTitle, { fontSize: r.s(14) }]}>
                      Внутри спряталось слово: «{association.nest}»
                    </Text>
                    {association.nestHint && (
                      <Text style={[styles.extraHint, { fontSize: r.s(12) }]}>
                        {association.nestHint}
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {association.etym && (
                <View style={styles.extraRow}>
                  <Text style={[styles.extraIcon, { fontSize: r.s(18) }]}>📜</Text>
                  <View style={styles.extraTextWrap}>
                    <Text style={[styles.extraTitle, { fontSize: r.s(14) }]}>Откуда слово</Text>
                    <Text style={[styles.extraHint, { fontSize: r.s(12) }]}>{association.etym}</Text>
                  </View>
                </View>
              )}
            </>
          ) : (
            <View style={styles.fallbackRow}>
              <Text style={[styles.fallbackEmoji, { fontSize: r.s(44) }]}>✨</Text>
              <Text style={[styles.fallbackText, { fontSize: r.s(15) }]}>
                Запомни, как пишется это слово. «Опасные» буквы выделены.
              </Text>
            </View>
          )}

          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Играть со словом"
            style={[styles.playButton, { minHeight: r.s(54), borderRadius: SIZES.radiusLg }]}
          >
            <Text style={[styles.playButtonText, { fontSize: r.s(18) }]}>Играть ▶</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingMd,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    borderBottomWidth: 7,
    borderColor: APP_THEME.vocab.shadow,
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    gap: SIZES.paddingSm,
    ...SIZES.shadowXl,
  },
  chipRow: {
    flexDirection: 'row',
  },
  chip: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingXs,
  },
  chipText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  wordBlock: {
    alignSelf: 'stretch',
    alignItems: 'center',
    flexWrap: 'wrap',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  imageRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  skiaLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  imageEmoji: {},
  letterBadge: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 3,
    borderColor: APP_THEME.danger,
  },
  letterBadgeText: {
    fontWeight: 'bold',
    color: APP_THEME.danger,
  },
  imageText: {
    flex: 1,
    color: APP_THEME.textSecondary,
    lineHeight: 19,
  },
  phraseCard: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    backgroundColor: APP_THEME.accentSky,
  },
  phraseIcon: {
    fontSize: 22,
  },
  phraseText: {
    flex: 1,
    fontWeight: '600',
    color: APP_THEME.textDark,
    lineHeight: 20,
  },
  extraRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SIZES.paddingSm,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.paddingSm,
  },
  extraIcon: {},
  extraTextWrap: {
    flex: 1,
  },
  extraTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  extraHint: {
    color: APP_THEME.textSecondary,
    lineHeight: 17,
    marginTop: 1,
  },
  fallbackRow: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    padding: SIZES.paddingSm,
  },
  fallbackEmoji: {},
  fallbackText: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  playButton: {
    borderBottomWidth: 5,
    borderColor: APP_THEME.vocab.grades[2].edge,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGold,
    marginTop: SIZES.paddingXs,
  },
  playButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
});
