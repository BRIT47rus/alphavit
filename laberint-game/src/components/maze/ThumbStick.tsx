import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t } from '../../utils/theme';
import type { Dir } from '../../utils/mazeEngine';
import { stickDirection } from '../../utils/catControl';

export function StickToggle({ enabled, onPress }: { enabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: enabled }}
      accessibilityLabel={enabled ? 'Скрыть джойстик' : 'Показать джойстик'}
      style={({ pressed }) => [styles.toggle, enabled && styles.enabled, pressed && styles.pressed]}>
      <Svg viewBox="0 0 42 36" width={34} height={30}>
        <Path d="M5 11Q7 6 13 6H29Q35 6 37 12L41 27Q40 35 33 31L26 25H16L9 31Q1 35 1 27Z"
          fill={enabled ? t.honey : t.lagoon} stroke={t.lagoonEdge} strokeWidth="1.8" />
        <Path d="M8 16H18M13 11V21" stroke={enabled ? t.lagoonEdge : t.surface} strokeWidth="3" strokeLinecap="round" />
        <Circle cx="27" cy="18" r="2.6" fill={t.surface} /><Circle cx="32" cy="13" r="2.6" fill={t.accentRose} />
      </Svg>
    </Pressable>
  );
}

type Props = { size: number; onChange: (dir: Dir | null) => void };

export default function ThumbStick({ size, onChange }: Props) {
  const grip = useRef(new Animated.ValueXY()).current;
  const direction = useRef<Dir | null>(null);
  const [active, setActive] = useState<Dir | null>(null);
  const base = useRef<{ x: number; y: number } | null>(null);
  const move = (event: GestureResponderEvent) => {
    if (!base.current) return;
    const dx = (event.nativeEvent.pageX - base.current.x) / size;
    const dy = (event.nativeEvent.pageY - base.current.y) / size;
    const scale = size * Math.min(1, 0.24 / Math.max(0.01, Math.hypot(dx, dy)));
    grip.setValue({ x: dx * scale, y: dy * scale });
    const next = stickDirection(dx, dy, direction.current);
    if (next === direction.current) return;
    direction.current = next;
    setActive(next);
    onChange(next);
  };
  const clear = useCallback(() => {
    base.current = null;
    grip.setValue({ x: 0, y: 0 });
    if (direction.current) { onChange(null); setActive(null); }
    direction.current = null;
  }, [grip, onChange]);
  useEffect(() => {
    if (typeof window !== 'undefined') window.addEventListener('blur', clear);
    return () => {
      if (typeof window !== 'undefined') window.removeEventListener('blur', clear);
      clear();
    };
  }, [clear, size]);

  return (
    <View accessible accessibilityLabel="Джойстик котёнка" accessibilityRole="adjustable"
      accessibilityHint="Веди лапку в нужную сторону" style={[styles.track, { width: size, height: size }]}
      onStartShouldSetResponder={e => (e.nativeEvent.touches?.length ?? 1) <= 1}
      onResponderTerminationRequest={() => false}
      onResponderGrant={event => {
        const { pageX, pageY, locationX, locationY } = event.nativeEvent;
        // Внутри лапки смещение пальца отсчитываем от касания, а у стрелки
        // оставляем быстрый шаг простым тапом по краю.
        const center = size / 2;
        const onPaw = Math.hypot(locationX - center, locationY - center) < size * 0.19;
        base.current = onPaw ? { x: pageX, y: pageY } : { x: pageX - locationX + center, y: pageY - locationY + center };
        move(event);
      }}
      onResponderMove={move} onResponderRelease={clear} onResponderTerminate={clear}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r="48" stroke={active ? t.brightGold : t.surface} strokeWidth="4" fill={t.shell} />
          <Circle cx="50" cy="50" r="33" fill={t.lagoon} opacity={0.25} />
          {(['up', 'right', 'down', 'left'] as const).map((dir, i) =>
            <Path key={dir} d={active === dir ? 'M34 16L50 4 66 16 50 12Z' : 'M40 16L50 7 60 16Z'}
              transform={`rotate(${i * 90} 50 50)`} fill={active === dir ? t.toffee : t.lagoon} />)}
        </Svg>
        <Animated.View style={[styles.knob, { transform: grip.getTranslateTransform() }]}>
          <Svg width={size / 2} height={size / 2} viewBox="0 0 50 50">
            <Rect x="1" y="3" width="48" height="47" rx="23" fill={t.toffee} />
            <Circle cx="25" cy="23" r="22" fill={t.honey} stroke={t.surface} strokeWidth="2" />
            <Path d="M13 31Q14 26 21 22Q27 18 35 28Q41 38 29 35Q25 33 20 35Q11 38 13 31" fill={t.cocoa} />
            {[12, 21, 30, 38].map(x => <Circle key={x} cx={x} cy={x < 15 || x > 34 ? 20 : 14} r="3.6" fill={t.cocoa} />)}
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { width: 48, height: 44, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center',
    borderRadius: SIZES.radiusLg, ...SIZES.shadowSm },
  enabled: { backgroundColor: t.lagoon },
  pressed: { opacity: 0.8 },
  track: { borderRadius: SIZES.radiusRound, touchAction: 'none', ...SIZES.shadowMd },
  knob: { position: 'absolute', top: '25%', left: '25%' },
});
