import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { type VideoPlayer } from 'expo-video';
import { Image } from 'expo-image';
// постер вместо чёрного прямоугольника, пока буквенное mp4 грузится
import VideoWithPoster from '../video/VideoWithPoster';
import SkiaErrorBoundary from '../skia/SkiaErrorBoundary';
import { posterForLetter } from '../../utils/videoPosters';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SKY_KEY, SKY_LETTER } from '../../utils/sharedStyles';
import TileShine from '../TileShine';
import type { BoxLayout, SparkState } from './types';

type Props = {
  letter: string;
  index: number;
  perRow: number;
  size: number;
  /** Высота клетки; по умолчанию квадрат (size). Нужна, чтобы заполнять площадь. */
  height?: number;
  font: number;
  radius: number;
  gap: number;
  hitSlop: number;
  baseColor: string;
  darkColor: string;
  isActive: boolean;
  isStudied: boolean;
  hasVideo: boolean;
  flip: Animated.Value | null;
  player: VideoPlayer;
  showVideo: boolean;
  showSparks: boolean;
  sparks: SparkState[];
  sparkSize: number;
  sparkTravel: number;
  reduceMotion: boolean;
  /** Живой режим: анимация-ассоциация внутри силуэта буквы (тап, ~2 с). */
  living: boolean;
  onPress: (letter: string) => void;
  onCellLayout: (letter: string, layout: BoxLayout) => void;
  registerCell: (letter: string, node: View | null) => void;
};

function LetterCell({
  letter,
  index,
  perRow,
  size,
  height: heightProp,
  font,
  radius,
  gap,
  hitSlop,
  baseColor,
  darkColor,
  isActive,
  isStudied,
  hasVideo,
  flip,
  player,
  showVideo,
  showSparks,
  sparks,
  sparkSize,
  sparkTravel,
  reduceMotion,
  living,
  onPress,
  onCellLayout,
  registerCell,
}: Props) {
  const h = heightProp ?? size;
  const entrance = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const activeScale = useRef(new Animated.Value(1)).current;
  const halo = useRef(new Animated.Value(0)).current;
  const badge = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      entrance.setValue(1);
      return;
    }
    entrance.setValue(0);
    const row = Math.floor(index / perRow);
    const col = index % perRow;
    const t = setTimeout(() => {
      Animated.spring(entrance, {
        toValue: 1,
        friction: 5,
        tension: 90,
        useNativeDriver: true,
      }).start();
    }, (row + col) * 35);
    return () => clearTimeout(t);
  }, [index, perRow, reduceMotion, entrance]);

  useEffect(() => {
    if (reduceMotion) {
      activeScale.setValue(isActive ? 1.12 : 1);
      return;
    }
    Animated.spring(activeScale, {
      toValue: isActive ? 1.12 : 1,
      friction: 5,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [isActive, reduceMotion, activeScale]);

  useEffect(() => {
    if (!isActive || reduceMotion) {
      halo.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(halo, {
          toValue: 0,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, reduceMotion, halo]);

  useEffect(() => {
    if (!isStudied) return;
    if (reduceMotion) {
      badge.setValue(1);
      return;
    }
    badge.setValue(0);
    Animated.spring(badge, {
      toValue: 1,
      friction: 4,
      tension: 140,
      useNativeDriver: true,
    }).start();
  }, [isStudied, reduceMotion, badge]);

  const setNode = useCallback(
    (node: View | null) => registerCell(letter, node),
    [letter, registerCell],
  );
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => onCellLayout(letter, e.nativeEvent.layout),
    [letter, onCellLayout],
  );
  const handlePress = useCallback(() => onPress(letter), [letter, onPress]);
  const pressIn = useCallback(() => {
    Animated.spring(press, { toValue: 0.9, friction: 6, tension: 200, useNativeDriver: true }).start();
  }, [press]);
  const pressOut = useCallback(() => {
    Animated.spring(press, { toValue: 1, friction: 4, tension: 150, useNativeDriver: true }).start();
  }, [press]);

  // В веб-версии изученную букву отмечает звезда, цвет клавиши остаётся прежним.
  const finalBg = isStudied && !SKY_LETTER ? darkColor : baseColor;
  const scale = useMemo(
    () => Animated.multiply(Animated.multiply(entrance, press), activeScale),
    [entrance, press, activeScale],
  );
  // Живая буква (Skia): модуль вычисляется ТОЛЬКО в живом режиме (веб:
  // CanvasKit уже загружен - см. LivingAlphabetLetter про порядок require).
  const LivingLetter = useMemo(
    () => (living ? require('../skia/LivingAlphabetLetter').default : null),
    [living],
  );
  const haloOpacity = useMemo(
    () => halo.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.55] }),
    [halo],
  );
  const haloScale = useMemo(() => halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }), [halo]);
  const badgeSize = Math.max(16, Math.round(size * 0.36));
  const frontRotate = useMemo(
    () => flip?.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }),
    [flip],
  );
  const backRotate = useMemo(
    () => flip?.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] }),
    [flip],
  );

  const sparkNodes = useMemo(() => (showSparks
    ? sparks.map((spark, si) => {
        const dx = Math.cos(spark.angle) * sparkTravel;
        const dy = Math.sin(spark.angle) * sparkTravel;
        return (
          <Animated.Text
            key={si}
            pointerEvents="none"
            style={{
              position: 'absolute',
              fontSize: sparkSize,
              opacity: spark.progress.interpolate({
                inputRange: [0, 0.6, 1],
                outputRange: [1, 0.9, 0],
              }),
              transform: [
                {
                  translateX: spark.progress.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }),
                },
                {
                  translateY: spark.progress.interpolate({ inputRange: [0, 1], outputRange: [0, dy] }),
                },
                {
                  scale: spark.progress.interpolate({
                    inputRange: [0, 0.4, 1],
                    outputRange: [0.4, 1.2, 0.6],
                  }),
                },
              ],
            }}
          >
            ✨
          </Animated.Text>
        );
      })
    : null), [showSparks, sparks, sparkSize, sparkTravel]);

  return (
    <View
      ref={setNode}
      onLayout={handleLayout}
      style={[
        styles.cell,
        { width: size, height: h, margin: gap / 2, zIndex: showVideo ? 100 : 1 },
      ]}
    >
      {sparkNodes}
      <Animated.View style={[styles.inner, { width: size, height: h, transform: [{ scale }] }]}>
        {isActive && !reduceMotion && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.halo,
              {
                width: size,
                height: h,
                borderRadius: radius,
                backgroundColor: baseColor,
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
        )}

        {hasVideo && flip ? (
          <>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.flipFace,
                SKY_KEY,
                {
                  width: size,
                  height: h,
                  borderRadius: radius,
                  backgroundColor: finalBg,
                  transform: [{ rotateY: frontRotate ?? '0deg' }],
                },
                isActive && styles.letterButtonActive,
              ]}
            >
              <TileShine />
              {LivingLetter ? (
                <SkiaErrorBoundary fallback={<Text style={[styles.letterText, { fontSize: font }, isStudied && styles.letterTextStudied]}>{letter}</Text>}>
                  <LivingLetter letter={letter} width={size} height={h} font={font} reduceMotion={reduceMotion} />
                </SkiaErrorBoundary>
              ) : (
                <Text style={[styles.letterText, { fontSize: font }, isStudied && styles.letterTextStudied]}>{letter}</Text>
              )}
            </Animated.View>

            <Animated.View
              pointerEvents="none"
              style={[
                styles.flipFace,
                styles.flipBack,
                {
                  width: size,
                  height: h,
                  borderRadius: radius,
                  transform: [{ rotateY: backRotate ?? '180deg' }],
                },
              ]}
            >
              {showVideo ? (
                <VideoWithPoster
                  player={player}
                  poster={posterForLetter(letter)}
                  style={{ width: size, height: h }}
                  contentFit="cover"
                  accessibilityLabel={`Буква ${letter}`}
                />
              ) : SKY_LETTER && isActive ? (
                <Image source={posterForLetter(letter)} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : null}
            </Animated.View>

            <Pressable
              onPress={handlePress}
              onPressIn={pressIn}
              onPressOut={pressOut}
              hitSlop={hitSlop}
              accessibilityRole="button"
              // P2-5 (2026-11-12): состояние клетки для VoiceOver - выбрана
              // (активная) и изучена (⭐-бейдж читается как часть label).
              accessibilityLabel={`Буква ${letter}${isStudied ? ', изучена' : ''}`}
              accessibilityState={{ selected: isActive }}
              aria-selected={isActive}
              style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
            />
          </>
        ) : (
          <Pressable
            onPress={handlePress}
            onPressIn={pressIn}
            onPressOut={pressOut}
            hitSlop={hitSlop}
            accessibilityRole="button"
            // P2-5 (2026-11-12): состояние клетки для VoiceOver - выбрана
            // (активная) и изучена (⭐-бейдж читается как часть label).
            accessibilityLabel={`Буква ${letter}${isStudied ? ', изучена' : ''}`}
            accessibilityState={{ selected: isActive }}
            aria-selected={isActive}
            style={[
              styles.letterButton,
              SKY_KEY,
              {
                width: size,
                height: h,
                borderRadius: radius,
                backgroundColor: finalBg,
              },
              isActive && styles.letterButtonActive,
            ]}
          >
            <TileShine />
            {LivingLetter ? (
              <SkiaErrorBoundary fallback={<Text style={[styles.letterText, { fontSize: font }, isStudied && styles.letterTextStudied]}>{letter}</Text>}>
                <LivingLetter letter={letter} width={size} height={h} font={font} reduceMotion={reduceMotion} />
              </SkiaErrorBoundary>
            ) : (
              <Text style={[styles.letterText, { fontSize: font }, isStudied && styles.letterTextStudied]}>{letter}</Text>
            )}
          </Pressable>
        )}

        {isStudied && (
          <Animated.View
            pointerEvents="none"
            accessible={false}
            style={[
              styles.badge,
              {
                width: badgeSize,
                height: badgeSize,
                borderRadius: badgeSize / 2,
                // Волна 3: бейдж ВНУТРИ клетки (был -0.3·size за угол - у
                // последней колонки/верхнего ряда его срезал overflow
                // контейнера сетки; вылет 0.108·клетки). Внутри - не режется
                // ни на одном размере, layout не меняет.
                top: badgeSize * 0.15,
                right: badgeSize * 0.15,
                transform: [{ scale: badge }],
              },
            ]}
          >
            <Text style={{ fontSize: badgeSize * 0.6 }}>⭐</Text>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

export default memo(LetterCell);

const styles = StyleSheet.create({
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  inner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  halo: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  letterButton: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  letterButtonActive: {
    boxShadow: [{ offsetX: 0, offsetY: 3, blurRadius: 12, color: APP_THEME.shadowGlowColor }],
  },
  letterText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
    ...SKY_LETTER,
  },
  // Только на нативной тёмной подложке нужна белая надпись.
  letterTextStudied: {
    color: SKY_LETTER?.color ?? APP_THEME.white,
  },
  flipFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
    ...SIZES.shadowMd,
  },
  flipBack: {
    backgroundColor: APP_THEME.playerBg,
  },
  badge: {
    position: 'absolute',
    zIndex: 5,
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
});
