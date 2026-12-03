/**
 * Экран «Сказка раунда»: слова раунда - персонажи, каждый хвастается своей
 * фразой-ассоциацией. Строки появляются поочерёдно (stagger), декор - те же
 * Skia-пузыри, что и на карточке-знакомстве.
 *
 * Озвучка: сказка играется ПОСТРОЧНО - каждая строка отдельным Speech.speak,
 * текущая строка подсвечивается и автоскроллится (по onDone переходим к
 * следующей). «Уменьшить движение»: строки видны сразу, скролл мгновенный.
 * Если озвучка выключена родителем - кнопка «Слушать» скрыта.
 *
 * Звук: последовательное воспроизведение стартует только после жеста
 * (правило 16 Web/Яндекс); при остановке токен сбрасывается, чтобы
 * onDone остановленной фразы не двигал подсветку.
 */
import React, { useCallback, useEffect, lazy, useMemo, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import WordWithTricky from './WordWithTricky';
import SkiaSuspense from './SkiaSuspense';
import { useSkiaLoaded } from './skiaLoad';
import { hasUserGesture } from '../../utils/firstGesture';
import { isSoundEnabled, playSfx } from '../../utils/sounds';
import { capitalizeWord } from '../../data/vocabWords';
import { storyLineText, type VocabStory } from '../../utils/vocabStory';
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
  const soundOn = isSoundEnabled();

  // Шаги озвучки: опенинг, строки, концовка.
  const steps = useMemo(() => {
    const list: { text: string; lineIndex: number | null }[] = [
      { text: `${story.opener}.`, lineIndex: null },
    ];
    story.lines.forEach((line) => {
      list.push({
        text: `Слово ${capitalizeWord(line.word.word)} ${line.mood}: ${line.phrase}`,
        lineIndex: story.lines.indexOf(line),
      });
    });
    list.push({ text: `${story.ending}`, lineIndex: null });
    return list;
  }, [story]);

  // Текущий шаг озвучки: null - не играет.
  const [speakingStep, setSpeakingStep] = useState<number | null>(null);
  const playToken = useRef(0);
  const scrollRef = useRef<ScrollView | null>(null);
  const rowY = useRef(new Map<number, number>());

  const stopStory = useCallback(() => {
    playToken.current += 1;
    setSpeakingStep(null);
    Speech.stop();
  }, []);

  const playStep = useCallback(
    (token: number, step: number) => {
      if (token !== playToken.current) return;
      setSpeakingStep(step);
      // Подсветили - проследили, чтобы строка была на виду.
      const lineIndex = steps[step].lineIndex;
      if (lineIndex !== null && lineIndex !== undefined) {
        const y = rowY.current.get(lineIndex);
        if (y !== undefined) {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - 90), animated: !reduceMotion });
        }
      }
      Speech.speak(steps[step].text, {
        ...SPEECH_OPTS,
        onDone: () => {
          if (token !== playToken.current) return;
          if (step + 1 < steps.length) {
            playStep(token, step + 1);
          } else {
            setSpeakingStep(null);
          }
        },
      });
    },
    [reduceMotion, steps],
  );

  const playStory = useCallback(() => {
    if (steps.length === 0) return;
    Speech.stop();
    playToken.current += 1;
    const token = playToken.current;
    // Небольшая пауза: подсветка успевает показать первую строку.
    const id = setTimeout(() => playStep(token, 0), 260);
    return () => clearTimeout(id);
  }, [playStep, steps.length]);

  const startOrStop = useCallback(() => {
    void playSfxClick();
    if (speakingStep !== null) {
      stopStory();
      return;
    }
    void playStory();
  }, [playStory, speakingStep, stopStory]);

  // Автоигра при открытии: открытие сказки - действие по кнопке (жест есть).
  useEffect(() => {
    if (!soundOn || !hasUserGestureNow()) return;
    playStory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Уход с экрана: голос не дочитывает.
  useEffect(
    () => () => {
      playToken.current += 1;
      Speech.stop();
    },
    [],
  );

  // Поочерёдное появление строк.
  const lineValues = useMemo(() => {
    const count = story.lines.length + 2; // + опенинг и концовка
    return Array.from({ length: count }, () => new Animated.Value(reduceMotion ? 1 : 0));
  }, [reduceMotion, story]);

  const rowOffset = r.s(12);
  const rowStyles = useMemo(
    () =>
      lineValues.map((value) => ({
        transform: [
          { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [rowOffset, 0] }) },
        ],
      })),
    [lineValues, rowOffset],
  );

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

  const isRowActive = (rowIndex: number) => {
    if (speakingStep === null) return false;
    const step = steps[speakingStep];
    if (!step) return false;
    if (step.lineIndex === null) return rowIndex === 0 || rowIndex === story.lines.length + 1;
    return rowIndex === step.lineIndex + 1;
  };

  const renderRow = (index: number, node: React.ReactNode, onLayout?: (y: number) => void) => {
    const value = lineValues[index] ?? lineValues[0];
    const active = isRowActive(index);
    return (
      <Animated.View
        onLayout={
          onLayout
            ? (e) => {
                onLayout(e.nativeEvent.layout.y);
              }
            : undefined
        }
        style={[{ opacity: value }, rowStyles[index] ?? rowStyles[0]]}
      >
        {active ? <View style={styles.activeGlow}>{node}</View> : node}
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
      (y) => rowY.current.set(index, y),
    );

  return (
    <ScrollView
      ref={scrollRef}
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
              <SkiaSuspense>
                <SkiaCardBubbles />
              </SkiaSuspense>
            </View>
          )}

          <Text style={[styles.title, { fontSize: r.s(isPhone ? 20 : 26) }]}>
            📖 Сказка раунда
          </Text>
          <Text style={[styles.hint, { fontSize: r.s(isPhone ? 12 : 14) }]}>
            Слова расскажут свои секреты - слушай и запоминай
          </Text>

          {soundOn && (
            <TouchableOpacity
              onPress={startOrStop}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={speakingStep === null ? 'Послушать сказку' : 'Остановить сказку'}
              style={[styles.listenButton, { minHeight: r.s(48), borderRadius: SIZES.radiusRound }]}
            >
              <Text style={[styles.listenText, { fontSize: r.s(15) }]}>
                {speakingStep === null ? '🔊 Слушать сказку' : '⏹ Остановить'}
              </Text>
            </TouchableOpacity>
          )}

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

function hasUserGestureNow(): boolean {
  return hasUserGesture();
}

function playSfxClick(): void {
  playSfx('click');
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
    alignItems: 'center',
    justifyContent: 'center',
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
  activeGlow: {
    alignSelf: 'stretch',
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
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
