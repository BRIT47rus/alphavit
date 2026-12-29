import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
// expo-image: плейсхолдер вместо «дыры» при загрузке картинок слов
import { Image } from 'expo-image';
import SkiaErrorBoundary from '../skia/SkiaErrorBoundary';
import AnimatedWord from './AnimatedWord';
import type { BoxLayout } from './types';
import type { LetterVariant } from '../../data/alphabet';
import { APP_THEME } from '../../utils/theme';
import { SIZES, textShadowStyle } from '../../utils/sharedStyles';
import { hexToRgba } from '../../utils/studyColors';
import PemuchkaButton from '../PemuchkaButton';

export type DisplayCardHandle = {
  flash?: () => void;
  cycle: (onSwitch: () => void, onDone: () => void) => void;
};

export type DisplayCardSizes = {
  flex: number;
  marginRight: number;
  borderWidth: number;
  emoji: number;
  bigLetter: number;
  bigWord: number;
  dot: number;
  dotGap: number;
};

export type DisplayCardProps = {
  activeLetter: string | null;
  activeColor: string;
  /** Цвет большой буквы - глубокая палитра «буква как текст» (контраст 6.1-10.9:1). */
  deepColor: string;
  variants: LetterVariant[];
  variantIdx: number;
  wordText: string;
  wordKey: number;
  reduceMotion: boolean;
  /** CanvasKit готов (веб) - большая буква карточки «живёт» постоянно. */
  skiaReady: boolean;
  sizes: DisplayCardSizes;
  onLayout: (layout: BoxLayout) => void;
  onPress: () => void;
  onPrevious?: () => void;
};

const DisplayCard = forwardRef<DisplayCardHandle, DisplayCardProps>(function DisplayCard(
  {
    activeLetter,
    activeColor,
    deepColor,
    variants,
    variantIdx,
    wordText,
    wordKey,
    reduceMotion,
    skiaReady,
    sizes,
    onLayout,
    onPress,
  },
  ref,
) {
  const data = variants[variantIdx] ?? null;
  const hasMultiple = variants.length > 1;

  const flashAnim = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const carouselX = useRef(new Animated.Value(0)).current;
  const carouselOpacity = useRef(new Animated.Value(1)).current;
  const imageScale = useRef(new Animated.Value(1)).current;
  const imageOpacity = useRef(new Animated.Value(1)).current;
  const float = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      float.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, reduceMotion]);

  useEffect(() => {
    if (!activeLetter || reduceMotion) {
      breath.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [activeLetter, breath, reduceMotion]);

  useEffect(() => {
    if (!activeLetter) return;
    if (reduceMotion) {
      imageScale.setValue(1);
      imageOpacity.setValue(1);
      return;
    }
    imageScale.setValue(0.7);
    imageOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(imageScale, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
      Animated.timing(imageOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [activeLetter, variantIdx, reduceMotion, imageScale, imageOpacity]);

  useImperativeHandle(
    ref,
    () => ({
      flash: () => {
        flashAnim.setValue(0);
        if (reduceMotion) return;
        Animated.sequence([
          Animated.timing(flashAnim, { toValue: 1, duration: 150, useNativeDriver: false }),
          Animated.timing(flashAnim, { toValue: 0, duration: 400, useNativeDriver: false }),
        ]).start();
      },
      cycle: (onSwitch, onDone) => {
        if (reduceMotion) {
          onSwitch();
          onDone();
          return;
        }
        Animated.parallel([
          Animated.timing(carouselX, {
            toValue: -100,
            duration: 220,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(carouselOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
        ]).start(() => {
          onSwitch();
          carouselX.setValue(100);
          Animated.parallel([
            Animated.timing(carouselX, {
              toValue: 0,
              duration: 280,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(carouselOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
          ]).start();
          pulse.setValue(1);
          // JS-драйвер (как flashAnim): pulse живёт в КОРНЕВОМ стиле карточки
          // вместе с backgroundColor:flashBg (left/width/bg нельзя нативно) -
          // useNativeDriver:true пометил бы весь стиль нативным и flash()
          // упал бы «JS driven animation on animated node moved to native»
          // (Android, 2026-12-10 - тот же класс бага, что у FilterBar).
          Animated.sequence([
            Animated.timing(pulse, { toValue: 1.03, duration: 120, useNativeDriver: false }),
            Animated.spring(pulse, { toValue: 1, friction: 4, tension: 100, useNativeDriver: false }),
          ]).start();
          onDone();
        });
      },
    }),
    [flashAnim, pulse, carouselX, carouselOpacity, reduceMotion],
  );

  // Вспышка карточки - отдельный слой с opacity (раньше анимировали цвет
  // через Animated.interpolate; на вебе поверхность - CSS-переменная, её
  // нельзя интерполировать в JS).
  const flashOverlayOpacity = useMemo(
    () =>
      flashAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      }),
    [flashAnim],
  );
  // Живая буква карточки (Skia): модуль вычисляется только по готовности
  // CanvasKit - статическим импортом его в стартовый граф пускать нельзя.
  const LivingLetter = useMemo(
    () => (skiaReady && !reduceMotion ? require('../skia/LivingAlphabetLetter').default : null),
    [skiaReady, reduceMotion],
  );
  const breathScale = useMemo(
    () => breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }),
    [breath],
  );
  const floatY = useMemo(
    () => float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }),
    [float],
  );

  return (
    <Animated.View
      onLayout={(e) => onLayout(e.nativeEvent.layout)}
      style={[
        styles.displayColumn,
        {
          flex: sizes.flex,
          marginRight: sizes.marginRight,
          backgroundColor: APP_THEME.surface,
          borderColor: hexToRgba(activeColor, 0.5),
          borderWidth: sizes.borderWidth,
          transform: [{ scale: pulse }],
          // Рамка приглушена, пока ребёнок не выбрал ни одной буквы
          opacity: activeLetter ? 1 : 0.35,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: APP_THEME.surfaceLight, opacity: flashOverlayOpacity }]}
      />
      <Pressable
        onPress={onPress}
        disabled={!hasMultiple}
        accessibilityRole="button"
        accessibilityLabel={hasMultiple ? 'Другая картинка на эту букву' : 'Картинка'}
        style={styles.tapArea}
      >
        {data && activeLetter ? (
          <>
            <Animated.View
              style={[
                styles.imageZone,
                {
                  opacity: imageOpacity,
                  transform: [{ scale: imageScale }, { translateY: floatY }],
                },
              ]}
            >
              {typeof data.emoji === 'string' ? (
                <Text style={{ fontSize: sizes.emoji, textAlign: 'center' }}>{data.emoji}</Text>
              ) : (
                <Image
                  source={data.emoji}
                  // Подложка цветом в стиле: строка в placeholder ломается в Glide
                  style={[styles.image, { backgroundColor: APP_THEME.surfaceMuted }]}
                  contentFit="contain"
                  // Родительский Animated.View уже ведёт opacity - двойной fade даст мигание
                  transition={0}
                />
              )}
            </Animated.View>

            <Animated.View
              style={[
                styles.textZone,
                { opacity: carouselOpacity, transform: [{ translateX: carouselX }] },
              ]}
            >
              {LivingLetter && activeLetter ? (
                // Живая буква занимает ту же зону, что и кегль текста;
                // ремоунт по букве - пружинка и анимация с нуля
                <View key={activeLetter} style={{ width: sizes.bigLetter * 1.06, height: sizes.bigLetter * 1.06 }}>
                  <SkiaErrorBoundary
                    fallback={
                      <Text style={[styles.bigLetter, { fontSize: sizes.bigLetter, color: deepColor, lineHeight: sizes.bigLetter * 1.05 }]}>
                        {activeLetter}
                      </Text>
                    }
                  >
                    <LivingLetter letter={activeLetter} width={sizes.bigLetter * 1.06} height={sizes.bigLetter * 1.06} font={sizes.bigLetter} reduceMotion={reduceMotion} />
                  </SkiaErrorBoundary>
                </View>
              ) : (
                <Animated.Text
                  style={[
                    styles.bigLetter,
                    {
                      fontSize: sizes.bigLetter,
                      // Глубокая палитра вместо светлой (2026-12-07): буква
                      // остаётся «своего» цвета, но контраст на светлом фоне
                      // карточки проходит (6.1-10.9:1).
                      color: deepColor,
                      lineHeight: sizes.bigLetter * 1.05,
                      transform: [{ scale: breathScale }],
                    },
                  ]}
                >
                  {activeLetter}
                </Animated.Text>
              )}


              <AnimatedWord
                text={wordText}
                runKey={wordKey}
                fontSize={sizes.bigWord}
                reduceMotion={reduceMotion}
              />

              {hasMultiple && (
                <View style={styles.dots}>
                  {variants.map((_, i) => (
                    <View
                      key={i}
                      style={{
                        width: sizes.dot,
                        height: sizes.dot,
                        borderRadius: sizes.dot / 2,
                        marginHorizontal: sizes.dotGap / 2,
                        backgroundColor: i === variantIdx ? activeColor : APP_THEME.borderWarm,
                      }}
                    />
                  ))}
                </View>
              )}
            </Animated.View>
          </>
        ) : null}
      </Pressable>

      {data && activeLetter && <PemuchkaButton key={variantIdx} word={data.word} accent={activeColor} />}
    </Animated.View>
  );
});

export default Platform.OS === 'web'
  ? (require('./CloudCard.web') as typeof import('./CloudCard.web')).default
  : DisplayCard;

const styles = StyleSheet.create({
  displayColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
    // Волна 2026-11-16: мягче и заметнее - карточка и сетка на shadowLg
    ...SIZES.shadowLg,
    position: 'relative',
  },
  tapArea: {
    flex: 1,
    width: '100%',
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageZone: {
    flex: 0.55,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textZone: {
    flex: 0.45,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  bigLetter: {
    fontWeight: 'bold',
    textAlign: 'center',
    ...textShadowStyle(0, 2, 4, APP_THEME.letterGlow),
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
});
