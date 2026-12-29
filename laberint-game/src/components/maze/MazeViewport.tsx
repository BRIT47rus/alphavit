import React, { useMemo } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { cameraRange, type mazeLayout } from '../../utils/mazeLayout';
import type { Cell } from '../../utils/mazeEngine';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Layout = ReturnType<typeof mazeLayout>;
type Props = { frame: Layout; cat: Animated.ValueXY };

export default function MazeViewport({ frame, cat, lead, children }: React.PropsWithChildren<Props & { lead: Animated.ValueXY }>) {
  const { side, boardWidth, width, height, cell, zoom } = frame;
  const transform = useMemo(() => {
    const x = cameraRange(boardWidth, cell, width);
    const y = cameraRange(side, cell, height);
    return [{ translateX: x ? Animated.add(cat.x, lead.x).interpolate(x) : 0 }, { translateY: y ? Animated.add(cat.y, lead.y).interpolate(y) : 0 }];
  }, [boardWidth, cat, cell, height, lead, side, width]);
  return (
    <View style={[{ width, height }, zoom && styles.clip]}>
      <Animated.View style={{ width: boardWidth, height: side, transform }}>
        {children}
      </Animated.View>
      {zoom && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.rim]} />}
    </View>
  );
}

// Точка следует за котом, звезда отмечает текущую цель, даже когда
// она за границей окна. Стены скрытых коридоров ночью не раскрываем.
export function MapToggle({ frame, cat, dog, target, onPress, low }: Props & {
  dog?: Animated.ValueXY; target: Cell; onPress: () => void; low: boolean;
}) {
  const { side, boardWidth, cell, zoom } = frame;
  const dot = (v: Animated.Value, length = side) => v.interpolate({
    inputRange: [0, length - cell], outputRange: [1, 21], extrapolate: 'clamp',
  });
  const x = 5 + target.x * 20 / (boardWidth / cell - 1);
  const y = 5 + target.y * 20 / (side / cell - 1);
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={zoom ? 'Показать весь лабиринт' : 'Приблизить котёнка'}
      style={({ pressed }) => [styles.toggle, low && styles.vertical, pressed && styles.pressed]}>
      <View style={styles.icon}>
        <Svg width={30} height={30} viewBox="0 0 30 30">
          {zoom ? <>
            <Rect x={1} y={1} width={28} height={28} rx={5} fill={t.surfaceLight} stroke={t.borderWarm} />
            <Path d="M1 12H10V19H19V12H29 M15 1V7 M15 29V24" fill="none" stroke={t.borderWarm} strokeWidth={2} />
            <Path d="M0-5L1.6-1.6 5-1 2.4 1.4 3 4.7 0 3-3 4.7-2.4 1.4-5-1-1.6-1.6Z"
              transform={`translate(${x} ${y})`} fill={t.accentYellow} stroke={t.goldTextDark} />
          </> : <>
            <Circle cx={12} cy={12} r={9} fill={t.surfaceLight} stroke={t.accentBlueDark} strokeWidth={3} />
            <Path d="M19 19L27 27M8 12H16M12 8V16" stroke={t.accentBlueDark} strokeWidth={3} strokeLinecap="round" />
          </>}
        </Svg>
        {zoom && dog && <Animated.View style={[styles.dot, { backgroundColor: t.danger,
          transform: [{ translateX: dot(dog.x, boardWidth) }, { translateY: dot(dog.y) }] }]} />}
        {zoom && <Animated.View style={[styles.dot, { transform: [{ translateX: dot(cat.x, boardWidth) }, { translateY: dot(cat.y) }] }]} />}
      </View>
      <Text style={styles.label}>{zoom ? 'Карта' : 'Ближе'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', borderRadius: SIZES.radiusLg, ...SIZES.shadowMd },
  rim: { borderWidth: 3, borderColor: t.surface, borderRadius: SIZES.radiusLg },
  toggle: { alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingHorizontal: 7,
    borderRadius: SIZES.radiusMd, backgroundColor: t.surface, flexDirection: 'row', gap: 4, ...SIZES.shadowSm },
  vertical: { flexDirection: 'column', minHeight: 64, width: 64, paddingHorizontal: 2 },
  pressed: { backgroundColor: t.surfaceLight },
  label: { fontWeight: '800', color: t.textPrimary, fontSize: 12 },
  icon: { width: 30, height: 30 },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: SIZES.radiusRound,
    left: 0, top: 0, borderWidth: 1, borderColor: t.surface, backgroundColor: t.accentBlueDark },
});
