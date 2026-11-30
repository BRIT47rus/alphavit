/**
 * Экран «Сказка раунда»: слова раунда - персонажи, каждый хвастается своей
 * фразой-ассоциацией. Строки появляются поочерёдно (stagger), декор - те же
 * Skia-пузыри, что и на карточке-знакомстве.
 *
 * «Уменьшить движение»: строки видны сразу, без анимаций.
 */
import React, { Suspense, useEffect, lazy, useMemo } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import WordWithTricky from './WordWithTricky';
import { useSkiaLoaded } from './skiaLoad';
import { capitalizeWord } from '../../data/vocabWords';
import { storyLineText, storyToSpeech, type VocabStory } from '../../utils/vocabStory';
import { useResponsive } from '../../utils/responsive';
import { SIZES } from '../../utils/sharedStyles';
import { Speech } from '../../utils/speech';
import { useReduceMotion } from '../../utils/motion';
import { APP_THEME } from '../../utils/theme';

// Лениво: модуль skia оценивается только после загрузки CanvasKit (см. skiaLoad).
const SkiaCardBubbles = lazy(() => import('./SkiaCardBubbles'));

const SPEECH_OPTS = { language: 'ru-RU', pitch: 1.05, rate: 0.9 } as const;

const LINE_STAGGER_MS = 170;
const LINE_DURATION_MS = 260;

export default function VocabStoryView({
  story,
  onBack,
}: {
  story: VocabStory;
  onBack: () => void;
}) {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const skiaReady = useSkiaLoaded();
  const isPhone = r.isSmall || r.isMobilePhone;

  // Поочерёдное появление: опенинг, строки, концовка.
  const lineValues = useMemo(() => {
    const count = story.lines.length + 2; // + опенинг и концовка
    return Array.from({ length: count }, () => new Animated.Value(reduceMotion ? 1 : 0));
  }, [reduceMotion, story]);

  useEffect(() => {
    if (reduceMotion) return;
    const animations = lineValues.map((value) =>
      Animated.timing(value, {
        toValue: 1,
        duration: LINE_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );
    const stagger = Animated.stagger(LINE_STAGGER_MS, animations);
    stagger.start();
    return () => stagger.stop();
  }, [lineValues, reduceMotion]);

  useEffect(
    () => () => {
      Speech.stop();
    },
    [],
  );

  const listen = () => {
    Speech.stop();
    Speech.speak(storyToSpeech(story), SPEECH_OPTS);
  };

  const renderRow = (index: number, node: React.ReactNode) => {
    const value = lineValues[index] ?? lineValues[0];
    return (
      <Animated.View
        style={[
          { opacity: value },
          {
            transform: [
              {
                translateY: value.interpolate({
                  inputRange: [0, 1],
                  outputRange: [r.s(12), 0],
                }),
              },
            ],
          },
        ]}
      >
        {node}
      </Animated.View>
    );
  };

  const renderLine = (line: (typeof story.lines)[number], index: number) =>
    renderRow(
      index + 1,
      <View
        style={[
          styles.lineCard,
          { borderRadius: SIZES.radiusLg, padding: SIZES.paddingSm },
        ]}
      >
        <Text style={styles.lineIcon}>🗨️</Text>
        <View style={styles.lineTextWrap}>
          <View style={styles.lineHead}>
            <Text style={[styles.lineWord, { fontSize: r.s(isPhone ? 16 : 19) }]}>
              {storyLineText(line)}
            </Text>
            <WordWithTricky
              word={capitalizeWord(line.word.word)}
              tricky={line.word.tricky}
              fontSize={r.s(isPhone ? 16 : 19)}
            />
          </View>
          <Text style={[styles.linePhrase, { fontSize: r.s(isPhone ? 13 : 15) }]}>
            {line.phrase}
          </Text>
        </View>
      </View>,
    );

  return (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { paddingHorizontal: r.padding, paddingBottom: r.s(24) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageInner}>
        <View style={[styles.storyCard, { borderRadius: SIZES.radiusXl, padding: SIZES.paddingMd }]}>
          {/* Живой фон на Skia - как на карточке-знакомстве. */}
          {skiaReady === true && (
            <View style={styles.skiaLayer} pointerEvents="none">
              <Suspense fallback={null}>
                <SkiaCardBubbles />
              </Suspense>
            </View>
          )}

          <Text style={[styles.title, { fontSize: r.s(isPhone ? 20 : 26) }]}>
            📖 Сказка раунда
          </Text>
          <Text style={[styles.hint, { fontSize: r.s(isPhone ? 12 : 14) }]}>
            Слова расскажут свои секреты - слушай и запоминай
          </Text>

          <TouchableOpacity
            onPress={listen}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Послушать сказку"
            style={[styles.listenButton, { minHeight: r.s(48), borderRadius: SIZES.radiusRound }]}
          >
            <Text style={[styles.listenText, { fontSize: r.s(15) }]}>🔊 Слушать сказку</Text>
          </TouchableOpacity>

          {renderRow(
            0,
            <Text style={[styles.opener, { fontSize: r.s(isPhone ? 15 : 17) }]}>
              {story.opener}...
            </Text>,
          )}
          {story.lines.map((line, i) => renderLine(line, i))}
          {renderRow(
            story.lines.length + 1,
            <Text style={[styles.ending, { fontSize: r.s(isPhone ? 15 : 17) }]}>
              {story.ending}
            </Text>,
          )}

          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Вернуться к словам"
            style={[styles.backButton, { minHeight: r.s(52), borderRadius: SIZES.radiusLg }]}
          >
            <Text style={[styles.backText, { fontSize: r.s(17) }]}>К словам ▶</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    alignItems: 'center',
  },
  pageInner: {
    width: '100%',
    maxWidth: 640,
  },
  storyCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
    overflow: 'hidden',
    ...SIZES.shadowMd,
  },
  skiaLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  hint: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  listenButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentSky,
    paddingHorizontal: SIZES.paddingLg,
  },
  listenText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  opener: {
    alignSelf: 'stretch',
    fontWeight: '600',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  lineCard: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SIZES.paddingSm,
    backgroundColor: APP_THEME.surfaceLight,
  },
  lineIcon: {
    fontSize: 18,
  },
  lineTextWrap: {
    flex: 1,
  },
  lineHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingXs,
    flexWrap: 'wrap',
  },
  lineWord: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  linePhrase: {
    color: APP_THEME.textSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
  ending: {
    alignSelf: 'stretch',
    fontWeight: '600',
    color: APP_THEME.goldTextDark,
    textAlign: 'center',
    lineHeight: 21,
  },
  backButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGold,
    marginTop: SIZES.paddingXs,
  },
  backText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
});
