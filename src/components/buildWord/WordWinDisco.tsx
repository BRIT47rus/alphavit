// Фон-«дискотека» на победе «Собери слово» (волна v2, блок C): цветные
// градиентные пятна всплывают на заднем плане, пока летит WordWinBurst.
// Слой рендерится ДО карточки в дереве (paint ниже) и pointerEvents="none" —
// карточка и слово остаются читаемыми и кликабельными.
//
// Тайминг согласован с WordWinBurst: полёт эмодзи 1200 мс + стаггер ≈ 1650 мс,
// дискотека — fade-in 200 → вращение 1200 → fade-out 400 (итого 1600 < 1650,
// unmount не режет затухание). ReduceMotion — статичный градиентный слой,
// fade 400 мс, без вращения.
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { hexToRgba } from '../../utils/studyColors';

/** Цвета пятен — только токены темы (§Q4): 5-й в теме есть, дублировать не надо. */
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentYellow,
];
/** Пиковая плотность пятна (слой пульсирует 0→1→0 поверх этих альф) */
const BLOB_ALPHA = 0.25;
/** Радиус орбиты и размер пятна — доли меньшей стороны экрана */
const ORBIT_FACTOR = 0.28;
const BLOB_FACTOR = 0.55;
const SPIN_MS = 1200;
const FADE_IN_MS = 200;
const HOLD_MS = 1000;
const FADE_OUT_MS = 400;
const TOTAL_MS = FADE_IN_MS + HOLD_MS + FADE_OUT_MS;

/** Статичная ветка reduceMotion: один мягкий градиентный слой, fade 400 мс */
function StaticGlow({ onDone }: { onDone?: () => void }) {
  const fade = useSharedValue(0);
  useEffect(() => {
    fade.value = withSequence(
      withTiming(1, { duration: 150 }),
      withTiming(1, { duration: 100 }),
      withTiming(0, { duration: 150 }),
    );
    if (!onDone) return;
    const t = setTimeout(onDone, 450);
    return () => {
      cancelAnimation(fade);
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fade]);
  const style = useAnimatedStyle(() => ({ opacity: fade.value }));
  return (
    <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient
        style={StyleSheet.absoluteFill}
        colors={[
          hexToRgba(APP_THEME.accentBlue, 0.1),
          hexToRgba(APP_THEME.accentPurple, 0.1),
          hexToRgba(APP_THEME.accentGold, 0.1),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
    </Reanimated.View>
  );
}

export default function WordWinDisco({
  bounds,
  reduceMotion,
  onDone,
}: {
  bounds: { width: number; height: number };
  reduceMotion: boolean;
  onDone?: () => void;
}) {
  const layerOpacity = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    layerOpacity.value = withSequence(
      withTiming(1, { duration: FADE_IN_MS }),
      withTiming(1, { duration: HOLD_MS }),
      withTiming(0, { duration: FADE_OUT_MS }),
    );
    return () => cancelAnimation(layerOpacity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layerOpacity]);

  useEffect(() => {
    if (reduceMotion) return;
    spin.value = withTiming(360, { duration: SPIN_MS, easing: Easing.linear });
    return () => cancelAnimation(spin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, spin]);

  useEffect(() => {
    if (!onDone) return undefined;
    const t = setTimeout(onDone, TOTAL_MS + 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onDone]);

  if (reduceMotion) return <StaticGlow onDone={onDone} />;

  const side = Math.min(bounds.width, bounds.height);
  const orbit = side * ORBIT_FACTOR;
  const blob = side * BLOB_FACTOR;

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const layerStyle = useAnimatedStyle(() => ({ opacity: layerOpacity.value }));

  return (
    <Reanimated.View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, layerStyle]}
    >
      {/* Вращающийся центр: пятна разложены по окружности вокруг середины */}
      <Reanimated.View style={[styles.center, spinStyle]}>
        {DISCO_COLORS.map((color, i) => {
          const angle = (i / DISCO_COLORS.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <View
              key={color}
              style={[
                styles.blob,
                {
                  width: blob,
                  height: blob,
                  left: Math.cos(angle) * orbit - blob / 2,
                  top: Math.sin(angle) * orbit - blob / 2,
                },
              ]}
            >
              <LinearGradient
                style={StyleSheet.absoluteFill}
                colors={[hexToRgba(color, BLOB_ALPHA), hexToRgba(color, 0)]}
                start={{ x: 0.2, y: 0.2 }}
                end={{ x: 0.9, y: 0.9 }}
              />
            </View>
          );
        })}
      </Reanimated.View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  center: {
    // Вращающийся контейнер-точка в центре экрана; пятна — absolute вокруг неё
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 0,
    height: 0,
  },
  blob: {
    position: 'absolute',
    borderRadius: SIZES.radiusRound,
    overflow: 'hidden',
  },
});
