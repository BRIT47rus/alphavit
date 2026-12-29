import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type PointerEvent } from 'react-native';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';

type Direction = 'left' | 'right' | 'jump' | 'leap';
export type RunPadInput = Record<Direction, boolean> & { jumpPressed: boolean };
export function newPadInput(): RunPadInput {
  return { left: false, right: false, jump: false, leap: false, jumpPressed: false };
}

const buttons = {
  left: ['←', 'Бежать влево'],
  right: ['→', 'Бежать вправо'],
  jump: ['↑', 'Прыгнуть'],
  leap: ['↗', 'Бежать и прыгать вправо'],
} as const;

/** У клавиш разные указатели. В частности, можно держать бег одним
 * пальцем, вторым нажимать прыжок или зажать одну диагональную кнопку. */
export default function RunControls({ side, input }: {
  side?: 'left' | 'right';
  input: React.RefObject<RunPadInput>;
}) {
  const keys: Direction[] = side === 'left' ? ['left', 'right'] : side === 'right' ? ['jump', 'leap'] : ['left', 'right', 'jump', 'leap'];
  return (
    <View style={[styles.row, side && styles.column]}>
      {keys.map((direction) => <RunKey key={direction} input={input} direction={direction} compact={!!side} />)}
    </View>
  );
}

function RunKey({ direction, input, compact }: { direction: Direction; input: React.RefObject<RunPadInput>; compact: boolean }) {
  const [down, setDown] = useState(false);
  const held = useRef<number | null>(null);
  const [glyph, label] = buttons[direction];
  const jump = direction === 'jump' || direction === 'leap';
  const engage = (active: boolean) => {
    if (jump && active && !input.current[direction]) input.current.jumpPressed = true;
    input.current[direction] = active;
    setDown(active);
  };
  useEffect(() => {
    const state = input.current;
    return () => { state[direction] = false; };
  }, [direction, input]);
  const release = (e: PointerEvent) => {
    if (e.nativeEvent.pointerId !== held.current) return;
    held.current = null;
    engage(false);
  };
  const keyStyle = [styles.key, compact && styles.compact, jump && styles.jump, down && styles.down];
  const text = <Text style={styles.glyph}>{glyph}</Text>;

  if (Platform.OS === 'web') {
    return (
      <View accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: down }}
        style={[...keyStyle, { touchAction: 'none', cursor: 'pointer' }]}
        onPointerDown={(e) => {
          if (held.current !== null || e.nativeEvent.button !== 0) return;
          held.current = e.nativeEvent.pointerId;
          e.currentTarget.setPointerCapture?.(held.current);
          engage(true);
        }}
        onPointerCancel={release} onPointerUp={release}>
        {text}
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={keyStyle}
      onPressIn={() => engage(true)} onPressOut={() => engage(false)}>
      {text}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SIZES.paddingSm, paddingVertical: SIZES.paddingSm },
  column: { flexDirection: 'column', paddingVertical: 0 },
  key: {
    width: 62, height: 58, alignItems: 'center', justifyContent: 'center',
    backgroundColor: T.shell, borderRadius: SIZES.radiusLg, borderWidth: 2,
    borderBottomWidth: 5, borderColor: T.lagoon, ...SIZES.shadowSm,
  },
  compact: { width: 54, height: 50 },
  jump: { backgroundColor: T.honey, borderColor: T.toffee },
  down: { transform: [{ scale: 0.94 }], backgroundColor: T.surfaceLight },
  glyph: { color: T.lagoonEdge, fontSize: 32, lineHeight: 34, fontWeight: '900' },
});
