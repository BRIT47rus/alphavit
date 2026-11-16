import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { playSfx } from '../../utils/sounds';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

export type FilterKey = 'all' | 'vowels' | 'consonants';

const OPTIONS: { key: FilterKey; label: string; emoji: string }[] = [
  { key: 'all', label: 'Все', emoji: '🔤' },
  { key: 'vowels', label: 'Гласные', emoji: '🅰️' },
  { key: 'consonants', label: 'Согласные', emoji: '🔡' },
];

type Props = {
  value: FilterKey;
  onChange: (key: FilterKey) => void;
  paddingH: number;
  reduceMotion: boolean;
};

export default function FilterBar({ value, onChange, paddingH, reduceMotion }: Props) {
  const r = useResponsive();
  const compact = r.width < 1024;
  // Лестница переполнения компактной шапки (волна 2026-11-16): на узком
  // телефоне в landscape сначала уходят эмодзи (декор), подписи 12 px остаются.
  const hideEmoji = r.isMobilePhone && r.isLandscape && r.width < 500;
  const [layouts, setLayouts] = useState<Partial<Record<FilterKey, { x: number; width: number }>>>(
    {},
  );
  const pillX = useRef(new Animated.Value(0)).current;
  const pillW = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = layouts[value];
    if (!target) return;
    const duration = reduceMotion ? 0 : 260;
    Animated.parallel([
      Animated.timing(pillX, {
        toValue: target.x,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(pillW, {
        toValue: target.width,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [value, layouts, pillX, pillW, reduceMotion]);

  return (
    <View style={[styles.container, { paddingHorizontal: paddingH }]}>
      <View style={styles.track}>
        <Animated.View pointerEvents="none" style={[styles.pill, { left: pillX, width: pillW }]} />
        {OPTIONS.map((f) => {
          const active = value === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onLayout={(e) => {
                const { x, width } = e.nativeEvent.layout;
                setLayouts((prev) => ({ ...prev, [f.key]: { x, width } }));
              }}
              onPress={() => {
                playSfx('click');
                onChange(f.key);
              }}
              style={[styles.button, compact && styles.buttonCompact]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={f.label}
              accessibilityState={{ selected: active }}
            >
              {!hideEmoji && <Text style={[styles.emoji, compact && styles.emojiCompact]}>{f.emoji}</Text>}
              <Text style={[styles.label, active && styles.labelActive]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.glassLight,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  pill: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    borderRadius: SIZES.radiusSm,
    backgroundColor: APP_THEME.accentYellow,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  buttonCompact: {
    paddingHorizontal: 8,
  },
  emoji: {
    fontSize: 14,
    marginRight: 4,
  },
  emojiCompact: {
    fontSize: 12,
    marginRight: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  labelActive: {
    color: APP_THEME.textDark,
  },
});
