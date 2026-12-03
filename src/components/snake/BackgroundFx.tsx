import React, { useEffect } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { WEATHER_ICONS, WEATHER_ICONS_AVAILABLE } from '../../utils/weatherIcons';
import { pickVariant } from '../../utils/pickVariant';

/**
 * 4.1 Фоновые элементы холста: 2 облака ☁️ (плывут по горизонтали; только
 * на коротких словах - не задирать хвост при долгих сборах) и 1 бабочка 🦋
 * (кружит у края). При reduceMotion - статичные декорации.
 */
export default function BackgroundFx({
  boardSize,
  smallWord,
  reduceMotion,
}: {
  boardSize: number;
  smallWord: boolean;
  reduceMotion: boolean;
}) {
  const cloud1 = useSharedValue(-boardSize * 0.25);
  const cloud2 = useSharedValue(-boardSize * 0.25);
  const fly = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cloud1.value = boardSize * 0.08;
      cloud2.value = boardSize * 0.55;
      fly.value = 0;
      return;
    }
    if (smallWord) {
      // Облака «пила»: плывут справа налево, при выезде - снова справа
      cloud1.value = withRepeat(
        withTiming(-boardSize * 0.25, { duration: 9000, easing: Easing.inOut(Easing.quad) }),
        -1,
        false,
      );
      cloud2.value = withRepeat(
        withTiming(-boardSize * 0.25, { duration: 14000, easing: Easing.inOut(Easing.quad) }),
        -1,
        false,
      );
    }
    // Бабочка: покачивается по вертикали и «привязана» к правому краю,
    // лёгкий полёт по кругу через фазовый interpolate
    fly.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [cloud1, cloud2, fly, boardSize, smallWord, reduceMotion]);

  const cloud1Style = useAnimatedStyle(() => ({ translateX: cloud1.value }));
  const cloud2Style = useAnimatedStyle(() => ({ translateX: cloud2.value }));
  // Полёт через translate: left/top в worklet пересчитывали бы раскладку каждый кадр
  const flyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: fly.value * boardSize * 0.18 },
      { translateY: fly.value * boardSize * 0.18 },
    ],
  }));

  const cloudFont = Math.max(16, boardSize * 0.07);
  // Декоративные облака - картинки из weatherIcons (фоновый декор, P1):
  // варианты размешиваются при монтировании поля (pickVariant)
  const cloud1Src = React.useState(() =>
    WEATHER_ICONS_AVAILABLE.cloud ? pickVariant(WEATHER_ICONS.cloud) : null,
  )[0];
  const cloud2Src = React.useState(() =>
    WEATHER_ICONS_AVAILABLE.cloud ? pickVariant(WEATHER_ICONS.cloud) : null,
  )[0];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {smallWord && (
        <>
          <Animated.View style={[{ position: 'absolute', left: boardSize, top: boardSize * 0.1, width: cloudFont, height: cloudFont }, cloud1Style]}>
            {cloud1Src !== null && (
              <Image source={cloud1Src} style={{ width: cloudFont, height: cloudFont }} contentFit="contain" transition={0} priority="low" />
            )}
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', left: boardSize, top: boardSize * 0.05, width: cloudFont * 0.8, height: cloudFont * 0.8 }, cloud2Style]}>
            {cloud2Src !== null && (
              <Image source={cloud2Src} style={{ width: cloudFont * 0.8, height: cloudFont * 0.8 }} contentFit="contain" transition={0} priority="low" />
            )}
          </Animated.View>
        </>
      )}
      <Animated.Text style={[{ position: 'absolute', left: boardSize * 0.7, top: boardSize * 0.12, fontSize: cloudFont * 0.75 }, flyStyle]}>
        🦋
      </Animated.Text>
    </View>
  );
}
