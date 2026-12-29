import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Cell, Dir, jumpOptions } from '../../utils/mazeEngine';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t } from '../../utils/theme';

type Choices = {
  options: ReturnType<typeof jumpOptions>;
  onChoose: (dir: Dir) => void;
  onCancel: () => void;
};

const rotations = { left: 180, up: -90, down: 90, right: 0 };

function Arrow({ dir, size }: { dir: Dir; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 12H21M13 4L21 12L13 20" fill="none" stroke={t.accentBlueDark}
        strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" transform={`rotate(${rotations[dir]} 12 12)`} />
    </Svg>
  );
}
const direction = { left: 'влево', up: 'вверх', down: 'вниз', right: 'вправо' };

export function JumpTargets({ origin, cell, options, onChoose, onCancel }: Choices & { origin: Cell; cell: number }) {
  const box = ({ x, y }: Cell) => ({ left: x * cell, top: y * cell, width: cell, height: cell });
  const size = Math.min(34, cell * 0.52);
  // Частично вынесенная на стену стрелка и вся клетка — одна зона нажатия.
  const targetBox = (to: Cell) => {
    const dx = (origin.x - to.x) * cell * 0.18;
    const dy = (origin.y - to.y) * cell * 0.18;
    return {
      left: to.x * cell + Math.min(0, dx), top: to.y * cell + Math.min(0, dy),
      width: cell + Math.abs(dx), height: cell + Math.abs(dy),
    };
  };
  return (
    <View style={[StyleSheet.absoluteFill, styles.shade]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Остаться на месте"
        onPress={onCancel} style={[styles.target, box(origin)]} />
      {options.map(({ dir, to }) => (
        <Pressable key={dir} accessibilityRole="button" accessibilityLabel={'Выбрать клетку ' + direction[dir]}
          onPress={() => onChoose(dir)} style={[styles.target, targetBox(to)]}>
          <View pointerEvents="none" style={[styles.marker, {
            width: size, height: size, borderWidth: size >= 24 ? 2 : 1,
            transform: [
              { translateX: (origin.x - to.x) * cell * 0.3 },
              { translateY: (origin.y - to.y) * cell * 0.3 },
            ],
          }]}>
            <Arrow dir={dir} size={size * 0.62} />
          </View>
        </Pressable>
      ))}
    </View>
  );
}

// На мелких полях отдельный ряд кнопок сохраняет крупные зоны касания.
export function JumpControls({ options, onChoose, onCancel }: Choices) {
  return (
    <>
      {options.map(({ dir }) => (
        <Pressable key={dir} accessibilityRole="button" accessibilityLabel={'Прыгнуть ' + direction[dir]}
          onPress={() => onChoose(dir)} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
          <Arrow dir={dir} size={24} />
        </Pressable>
      ))}
      <Pressable accessibilityRole="button" accessibilityLabel="Отменить прыжок" onPress={onCancel}
        style={({ pressed }) => [styles.key, styles.cancel, pressed && styles.pressed]}>
        <Text style={styles.cross}>×</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: t.overlayLight, borderRadius: SIZES.radiusLg },
  target: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  marker: {
    justifyContent: 'center', alignItems: 'center', backgroundColor: t.surface,
    borderRadius: SIZES.radiusRound, borderColor: t.accentSeaGreen, ...SIZES.shadowSm,
  },
  key: {
    width: 46, height: 46, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.surface, borderRadius: SIZES.radiusLg, borderWidth: 2,
    borderBottomWidth: 4, borderColor: t.accentSeaGreen, ...SIZES.shadowSm,
  },
  cross: { fontWeight: '900', fontSize: 28, lineHeight: 34, color: t.textPrimary, textAlign: 'center' },
  pressed: { backgroundColor: t.surfaceLight },
  cancel: { borderColor: t.accentRed },
});
