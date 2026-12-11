import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { playSfx } from '../../utils/sounds';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';
import { useLang } from '../../i18n/language';

export type FilterKey = 'all' | 'vowels' | 'consonants';

const OPTIONS_RU: { key: FilterKey; label: string; emoji: string }[] = [
  { key: 'all', label: 'Все', emoji: '🔤' },
  { key: 'vowels', label: 'Гласные', emoji: '🅰️' },
  { key: 'consonants', label: 'Согласные', emoji: '🔡' },
];

const OPTIONS_EN: { key: FilterKey; label: string; emoji: string }[] = [
  { key: 'all', label: 'All', emoji: '🔤' },
  { key: 'vowels', label: 'Vowels', emoji: '🅰️' },
  { key: 'consonants', label: 'Consonants', emoji: '🔡' },
];

/** Параметры пружинки нажатия - как у GameButton/ControlButton (волна 2026-11-16). */
const PRESS_SPRING = { damping: 14, stiffness: 320 };

type Props = {
  value: FilterKey;
  onChange: (key: FilterKey) => void;
  paddingH: number;
  reduceMotion: boolean;
};

type OptionProps = {
  emoji: string;
  label: string;
  active: boolean;
  hideEmoji: boolean;
  compact: boolean;
  onPress: () => void;
  onOptionLayout: (x: number, width: number) => void;
};

/**
 * Один пункт фильтра: пружинка нажатия (Reanimated, damping 14 / stiffness 320).
 * Фокус с клавиатуры на web подсвечивает глобальное правило `:focus-visible`
 * из `+html.tsx` (обводка accentBlue).
 *
 * ВАЖНО (фикс волны 2, 2026-11-16): onLayout висит на Reanimated.View-обёртке -
 * ПРЯМОМ ребёнке track. Раньше (волна 1) замер стоял на TouchableOpacity ВНУТРИ
 * обёртки, и layout.x был относителен обёртке (≈0 у каждого сегмента) -
 * подложка всегда уезжала на «Все». Обёртка и кнопка заполняют друг друга,
 * поэтому её замер = геометрии кнопки в track (как до рефакторинга).
 * Свой transform (scale при нажатии) на layout не влияет.
 */
function FilterOption({ emoji, label, active, hideEmoji, compact, onPress, onOptionLayout }: OptionProps) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pressIn = useCallback(() => {
    scale.value = withSpring(0.94, PRESS_SPRING);
  }, [scale]);
  const pressOut = useCallback(() => {
    scale.value = withSpring(1, PRESS_SPRING);
  }, [scale]);

  return (
    <Reanimated.View
      style={pressStyle}
      onLayout={(e) => {
        const { x, width } = e.nativeEvent.layout;
        onOptionLayout(x, width);
      }}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={[styles.button, compact && styles.buttonCompact]}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
      >
        {!hideEmoji && <Text style={[styles.emoji, compact && styles.emojiCompact]}>{emoji}</Text>}
        <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
      </TouchableOpacity>
    </Reanimated.View>
  );
}

export default function FilterBar({ value, onChange, paddingH, reduceMotion }: Props) {
  const r = useResponsive();
  const lang = useLang();
  const options = lang === 'en' ? OPTIONS_EN : OPTIONS_RU;
  const compact = r.width < 1024;
  // Лестница переполнения компактной шапки (волна 2026-11-16): на узком
  // телефоне в landscape сначала уходят эмодзи (декор), подписи 12 px остаются.
  const hideEmoji = r.isMobilePhone && r.isLandscape && r.width < 500;
  const [layouts, setLayouts] = useState<Partial<Record<FilterKey, { x: number; width: number }>>>(
    {},
  );
  const pillX = useRef(new Animated.Value(0)).current;
  const pillW = useRef(new Animated.Value(0)).current;
  const pillScale = useRef(new Animated.Value(1)).current;
  // Первый замер выбранного сегмента - ставим подложку мгновенно (без слайда
  // из x=0 при монтировании); «поп» тоже только со второго переключения.
  const placedRef = useRef<FilterKey | null>(null);

  useEffect(() => {
    const target = layouts[value];
    // Не анимируем, пока измерения сегмента не готовы (ширина 0 - сегмент ещё
    // не отlayoutился, например сразу после смены hideEmoji/ориентации).
    if (!target || target.width <= 0) return;
    const first = placedRef.current === null;
    placedRef.current = value;
    const duration = reduceMotion || first ? 0 : 240;
    const animations = [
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
    ];
    // «Поп» подложки при переключении (волна 2): 1 → 1.04 → 1 за 220 мс,
    // не на первой установке (иначе дёргается при монтировании) и не при
    // «Уменьшить движение».
    // ВАЖНО (Android, 2026-12-10): здесь ТОЛЬКО JS-драйвер. pillX/pillW живут
    // в том же стиле и анимируются useNativeDriver:false (left/width нельзя
    // нативно); при useNativeDriver:true RN помечает нативным весь стиль, и
    // следующее переключение фильтра падает «run JS driven animation on
    // animated node that has been moved to native» (вылет по тапу на
    // «Гласные»/«Согласные», ловится только на Android, веб это прощал).
    if (!first && !reduceMotion) {
      animations.push(
        Animated.sequence([
          Animated.timing(pillScale, { toValue: 1.04, duration: 110, useNativeDriver: false }),
          Animated.timing(pillScale, { toValue: 1, duration: 110, useNativeDriver: false }),
        ]),
      );
    }
    Animated.parallel(animations).start();
  }, [value, layouts, pillX, pillW, pillScale, reduceMotion]);

  return (
    <View style={[styles.container, { paddingHorizontal: paddingH }]}>
      <View style={styles.track}>
        <Animated.View
          pointerEvents="none"
          style={[styles.pill, { left: pillX, width: pillW, transform: [{ scale: pillScale }] }]}
        />
        {options.map((f) => {
          const active = value === f.key;
          return (
            <FilterOption
              key={f.key}
              emoji={f.emoji}
              label={f.label}
              active={active}
              hideEmoji={hideEmoji}
              compact={compact}
              onPress={() => {
                playSfx('click');
                onChange(f.key);
              }}
              onOptionLayout={(x, width) =>
                setLayouts((prev) => ({ ...prev, [f.key]: { x, width } }))
              }
            />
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
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.accentBlue,
    ...SIZES.shadowMd,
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
    color: APP_THEME.textSecondary,
  },
  labelActive: {
    // Активный сегмент лежит на accentBlue: тёмный textOnAccent даёт
    // 4.5–8.2:1 (белый на синем - всего ~2.6:1). Размер не меняем - сдвиг
    // layout переклинил бы замеры подложки.
    color: APP_THEME.textOnAccent,
  },
});
