import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import AnimatedWord from './AnimatedWord';
import type { BoxLayout } from './types';
import type { LetterVariant } from '../../data/alphabet';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { hexToRgba } from '../../utils/studyColors';

export type DisplayCardHandle = {
  flash: () => void;
  cycle: (onSwitch: () => void, onDone: () => void) => void;
};

export type DisplayCardSizes = {
  flex: number;
  marginRight: number;
  borderWidth: number;
  corner: number;
  cornerThickness: number;
  emoji: number;
  bigLetter: number;
  bigWord: number;
  dot: number;
  dotGap: number;
  placeholderEmoji: number;
};

type Props = {
  activeLetter: string | null;
  activeColor: string;
  variants: LetterVariant[];
  variantIdx: number;
  wordText: string;
  wordKey: number;
  reduceMotion: boolean;
  sizes: DisplayCardSizes;
  onLayout: (layout: BoxLayout) => void;
  onPress: () => void;
};

const DisplayCard = forwardRef<DisplayCardHandle, Props>(function DisplayCard(
  {
    activeLetter,
    activeColor,
    variants,
    variantIdx,
    wordText,
    wordKey,
    reduceMotion,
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
          Animated.sequence([
            Animated.timing(pulse, { toValue: 1.03, duration: 120, useNativeDriver: true }),
            Animated.spring(pulse, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
          ]).start();
          onDone();
        });
      },
    }),
    [flashAnim, pulse, carouselX, carouselOpacity, reduceMotion],
  );

  const flashBg = flashAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [APP_THEME.surface, APP_THEME.surfaceLight],
  });
  const breathScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  const floatY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  const t = sizes.cornerThickness;
  const corners = [
    { key: 'tl', pos: styles.cornerTL, borders: { borderTopWidth: t, borderLeftWidth: t } },
    { key: 'tr', pos: styles.cornerTR, borders: { borderTopWidth: t, borderRightWidth: t } },
    { key: 'bl', pos: styles.cornerBL, borders: { borderBottomWidth: t, borderLeftWidth: t } },
    { key: 'br', pos: styles.cornerBR, borders: { borderBottomWidth: t, borderRightWidth: t } },
  ];

  return (
    <Animated.View
      onLayout={(e) => onLayout(e.nativeEvent.layout)}
      style={[
        styles.displayColumn,
        {
          flex: sizes.flex,
          marginRight: sizes.marginRight,
          backgroundColor: flashBg,
          borderColor: hexToRgba(activeColor, 0.5),
          borderWidth: sizes.borderWidth,
          transform: [{ scale: pulse }],
        },
      ]}
    >
      {corners.map((c) => (
        <View
          key={c.key}
          style={[
            styles.corner,
            c.pos,
            { width: sizes.corner, height: sizes.corner, borderColor: activeColor },
            c.borders,
          ]}
        />
      ))}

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
                <Image source={data.emoji} style={styles.image} resizeMode="contain" />
              )}
            </Animated.View>

            <Animated.View
              style={[
                styles.textZone,
                { opacity: carouselOpacity, transform: [{ translateX: carouselX }] },
              ]}
            >
              <Animated.Text
                style={[
                  styles.bigLetter,
                  {
                    fontSize: sizes.bigLetter,
                    color: activeColor,
                    lineHeight: sizes.bigLetter * 1.05,
                    transform: [{ scale: breathScale }],
                  },
                ]}
              >
                {activeLetter}
              </Animated.Text>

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
        ) : (
          <Animated.View style={{ transform: [{ translateY: floatY }] }}>
            <Text style={{ fontSize: sizes.placeholderEmoji }}>👆</Text>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
});

export default DisplayCard;

const styles = StyleSheet.create({
  displayColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
    ...SIZES.shadowMd,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    zIndex: 3,
  },
  cornerTL: { top: 6, left: 6 },
  cornerTR: { top: 6, right: 6 },
  cornerBL: { bottom: 6, left: 6 },
  cornerBR: { bottom: 6, right: 6 },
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
    textShadowColor: APP_THEME.letterGlow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
});
