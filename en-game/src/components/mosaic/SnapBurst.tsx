import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { tabDepthFor } from '../../utils/mosaicPath';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';

/**
 * Мини-взрыв искр из центра ячейки, когда кусочек встал на место.
 *
 * 6 частиц разлетаются по кругу (с лёгким разбросом углов), гаснут и
 * сжимаются - ~450 мс, one-shot: компонент монтируется вместе с кусочком
 * (`placed → true`) и анимируется на mount. Уменьшить движение - не
 * рендерится вовсе (гейт в BoardCell).
 */
const SPARK_COLORS = [APP_THEME.accentGold, APP_THEME.flashWhite, APP_THEME.accentGreen];
const SPARK_COUNT = 6;
const SPARK_MS = 450;

type SparkProps = {
  index: number;
  /** Разлёт от центра, px */
  distance: number;
  /** Центр ячейки в боксе (box/2) */
  center: number;
  /** Задержка старта, мс */
  delay: number;
};

function Spark({ index, distance, center, delay }: SparkProps) {
  const angle = (index / SPARK_COUNT) * Math.PI * 2 + 0.35;
  const tx = Math.cos(angle) * distance;
  const ty = Math.sin(angle) * distance;
  const color = SPARK_COLORS[index % SPARK_COLORS.length];

  const move = useSharedValue(0);
  const fade = useSharedValue(0);
  const grow = useSharedValue(0.5);

  useEffect(() => {
    move.value = withDelay(
      delay,
      withTiming(1, { duration: SPARK_MS, easing: Easing.out(Easing.cubic) }),
    );
    fade.value = withDelay(
      delay,
      withSequence(withTiming(1, { duration: 70 }), withTiming(0, { duration: SPARK_MS - 70 })),
    );
    grow.value = withDelay(
      delay,
      withSequence(
        withTiming(1.2, { duration: 160, easing: Easing.out(Easing.quad) }),
        withTiming(0.5, { duration: SPARK_MS - 160 }),
      ),
    );
  }, [delay, move, fade, grow, tx, ty]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx * move.value }, { translateY: ty * move.value }],
    opacity: fade.value,
    scale: grow.value,
  }));

  return (
    <Reanimated.View
      pointerEvents="none"
      style={[styles.spark, style, { left: center - styles.spark.width / 2, top: center - styles.spark.height / 2, backgroundColor: color }]}
    />
  );
}

function SnapBurst({ size }: { size: number }) {
  const tab = tabDepthFor(size);
  const box = size + tab * 2;
  const center = box / 2;
  const distance = size * 0.8;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: SPARK_COUNT }, (_, i) => (
        <Spark key={i} index={i} distance={distance} center={center} delay={i * 18} />
      ))}
    </View>
  );
}

export default SnapBurst;

const styles = StyleSheet.create({
  spark: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: SIZES.radiusRound,
  },
});
