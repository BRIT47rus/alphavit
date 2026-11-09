// ─── Фоновый декор главного экрана (часть D) ────────────
// Облако/солнце/звёзды — webp-иллюстрации из menuDecor, мягкие (0.15–0.18)
// поверх градиента и пузырьков, под контентом. Варианты облака и звёзд
// фиксируются на монтирование (pickVariant в useState — при каждом заходе
// в меню могут быть разными), солнце — без вариантов. «Уменьшить движение»:
// всё статично, значения сразу в конечном состоянии.
// Перенос из src/app/index.tsx без изменений поведения.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { MENU_DECOR, MENU_DECOR_AVAILABLE } from '../../utils/menuDecor';
import { pickVariant } from '../../utils/pickVariant';

export const BackgroundDecor = React.memo(function BackgroundDecor({
  width,
  height,
  reduceMotion,
}: {
  width: number;
  height: number;
  reduceMotion: boolean;
}) {
  // Случайные варианты, зафиксированные на монтирование компонента
  const cloudSrc = React.useState(() =>
    MENU_DECOR_AVAILABLE.cloud ? pickVariant(MENU_DECOR.cloud) : null,
  )[0];
  const starsSrc = React.useState(() =>
    MENU_DECOR_AVAILABLE.stars ? pickVariant(MENU_DECOR.stars) : null,
  )[0];

  const cloudDrift = useSharedValue(0);
  const sunPulse = useSharedValue(1);
  const starsTwinkle = useSharedValue(0.2);

  React.useEffect(() => {
    if (reduceMotion) {
      cloudDrift.value = 0;
      sunPulse.value = 1;
      starsTwinkle.value = 0.2;
      return;
    }
    cloudDrift.value = withRepeat(
      withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    sunPulse.value = withRepeat(
      withTiming(1.06, { duration: 4000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    starsTwinkle.value = withRepeat(
      withTiming(0.35, { duration: 3000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [reduceMotion, cloudDrift, sunPulse, starsTwinkle]);

  const cloudStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(cloudDrift.value, [0, 1], [-15, 15]) }],
  }));
  const sunStyle = useAnimatedStyle(() => ({ transform: [{ scale: sunPulse.value }] }));
  const starsStyle = useAnimatedStyle(() => ({ opacity: starsTwinkle.value }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {cloudSrc !== null && (
        <Reanimated.View
          style={[
            { position: 'absolute', left: -width * 0.05, top: height * 0.08, opacity: 0.18 },
            cloudStyle,
          ]}
        >
          <Image
            source={cloudSrc}
            style={{ width: width * 0.28, height: width * 0.28 }}
            contentFit="contain"
            // Внутри Reanimated-контейнера (opacity дрейфует) — без fade, иначе мигание
            transition={0}
            priority="low"
          />
        </Reanimated.View>
      )}
      {MENU_DECOR_AVAILABLE.sun && (
        <Reanimated.View
          style={[
            { position: 'absolute', right: -width * 0.02, top: height * 0.03, opacity: 0.15 },
            sunStyle,
          ]}
        >
          <Image
            source={MENU_DECOR.sun}
            style={{ width: width * 0.18, height: width * 0.18 }}
            contentFit="contain"
            transition={0}
            priority="low"
          />
        </Reanimated.View>
      )}
      {starsSrc !== null && (
        <Reanimated.View
          style={[
            { position: 'absolute', left: width * 0.02, bottom: height * 0.06 },
            starsStyle,
          ]}
        >
          <Image
            source={starsSrc}
            style={{ width: width * 0.15, height: width * 0.15 }}
            contentFit="contain"
            transition={0}
            priority="low"
          />
        </Reanimated.View>
      )}
    </View>
  );
});
