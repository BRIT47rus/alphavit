/**
 * Cube — слоговый кубик для игры «Кубики Зайцева» (zaitsev-cubes.tsx).
 *
 * Выглядит как 3D-кубик из трёх граней (без WebGL/Skia — чистые View):
 *
 *      ┌────────────────┐ ← верхняя грань (bgLight, skewX −45°)
 *      │  ╱───────────╱ │
 *      │ ╱ передняя  ╱  │ ← правая грань (bgDark, skewY −45°)
 *      ││   (слог)  │╱  │
 *      ││           │   │
 *      │└───────────┘   │
 *      └────────────────┘
 *
 * Геометрия: хост (size + depth)², передняя грань size×size в левом нижнем
 * углу. Верхняя грань — прямоугольник size×depth со skewX(−45°) (низ грани
 * совпадает с верхом передней), правая — depth×size со skewY(−45°) (левое
 * ребро совпадает с правым ребром передней). Хост меряется measureInWindow
 * ровно по своим границам — «летящий» кубик и drag-математика считают центр
 * по хосту (смещение передней грани на depth/2 в пределах порога слота).
 *
 * Углы граней — ОСТРЫЕ (без border-radius): скруглённая передняя грань не
 * стыковалась со скошенными верхней/правой — в углах были «щели» и нахлёсты.
 * У настоящего деревянного кубика углы острые; 3D-ощущение дают три оттенка
 * граней и тень «приземления».
 *
 * Жесты: Gesture.Pan (drag в лотке — только когда переданы drag-пропсы)
 * снаружи, Pressable (тап — fallback для малышей) внутри. Пан активируется
 * только после ~10 px движения, чистый тап доходит до Pressable.
 *
 * Цвета — CUBE_COLORS из utils/theme.ts (правило дизайн-системы: hex только там).
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Reanimated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { hexToRgba } from '../../utils/studyColors';
import { APP_THEME, CUBE_COLORS, type SyllableKind } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { ZaitsevSyllable } from '../../data/zaitsevData';

export type CubeProps = {
  syllable: ZaitsevSyllable;
  /** Сторона передней грани (56–80, адаптив); хост на depth больше */
  size: number;
  /** id кубика в раунде — нужен для drag-колбэков */
  cubeId?: number;
  /** Тап — полёт в первый подходящий слот (fallback для малышей) */
  onPress?: () => void;
  /** Долгий тап — медленно произнести склад */
  onLongPress?: () => void;
  /** Не интерактивен (кубик уже стоит в слоте) */
  disabled?: boolean;
  /** Кубик в полёте: сам в лотке спрятан/приглушён */
  dimmed?: boolean;
  /** 💡 — золотая обводка + двойной пульс */
  hinted?: boolean;
  /** Токен тряски при промахе (инкремент → translateX ±8 → 0) */
  wrongToken?: number;
  reduceMotion: boolean;
  /** Пружинное появление при монтировании (у «летящего» кубика выключается) */
  entrance?: boolean;
  /** Drag — только у кубиков в лотке (shared values экрана, один drag за раз) */
  dragEnabled?: boolean;
  dragLock?: SharedValue<number>;
  dragTX?: SharedValue<number>;
  dragTY?: SharedValue<number>;
  dragScale?: SharedValue<number>;
  onDragBegin?: (id: number) => void;
  onDragDrop?: (id: number, tx: number, ty: number) => void;
  onDragFinalize?: (id: number) => void;
  /** Переопределить a11y-лейбл (кубик в слоте: «Слог МА на месте») */
  accessibilityLabel?: string;
  /** Роль для a11y: в лотке — button, в слоте — image */
  a11yRole?: 'button' | 'image';
  /** Регистрация хоста для measureInWindow (старт drag/полёта) */
  innerRef?: (el: View | null) => void;
};

export default function Cube({
  syllable,
  size,
  cubeId,
  onPress,
  onLongPress,
  disabled = false,
  dimmed = false,
  hinted = false,
  wrongToken = 0,
  reduceMotion,
  entrance = true,
  dragEnabled = false,
  dragLock,
  dragTX,
  dragTY,
  dragScale,
  onDragBegin,
  onDragDrop,
  onDragFinalize,
  accessibilityLabel,
  a11yRole = 'button',
  innerRef,
}: CubeProps) {
  const colors = CUBE_COLORS[syllable.kind as SyllableKind];
  const depth = Math.round(size * 0.16);
  // Длинные склады (ВЕДЬ, ГВИН) — мельче, чтобы не вылезали за грань
  const font = Math.round(size * (syllable.text.length > 2 ? 0.34 : 0.42));

  const enter = useSharedValue(entrance && !reduceMotion ? 0 : 1);
  const press = useSharedValue(1);
  const shake = useSharedValue(0);
  const hintPulse = useSharedValue(1);
  const longPressedRef = useRef(false);

  // Появление при монтировании: scale 0.85 → 1, opacity 0 → 1 (reduceMotion — сразу)
  useEffect(() => {
    if (!entrance || reduceMotion) {
      enter.value = 1;
      return;
    }
    enter.value = withSpring(1, { damping: 10, stiffness: 220 });
  }, [entrance, reduceMotion, enter]);

  // 💡 Подсказка: 2 пульса и стоп (не бесконечно — не отвлекать); reduceMotion — статичный контур
  useEffect(() => {
    if (!hinted || reduceMotion) {
      cancelAnimation(hintPulse);
      hintPulse.value = 1;
      return;
    }
    hintPulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 260 }),
        withTiming(1, { duration: 260 }),
      ),
      2,
      true,
    );
    return () => cancelAnimation(hintPulse);
  }, [hinted, reduceMotion, hintPulse]);

  // Тряска при промахе (по токену — повторные промахи тоже трясут)
  useEffect(() => {
    if (!wrongToken || reduceMotion) return;
    shake.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-5, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  }, [wrongToken, reduceMotion, shake]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: enter.value * (dimmed ? 0.3 : 1),
    transform: [
      { scale: enter.value * press.value * hintPulse.value * (dimmed ? 0.9 : 1) },
      { translateX: shake.value },
    ],
  }));

  const setRef = (el: View | null) => {
    innerRef?.(el);
  };

  // Drag-жест (как в mosaic: блокировка через общий dragLock экрана)
  const gesture = useMemo(() => {
    if (!dragEnabled || !dragLock || !dragTX || !dragTY || !dragScale) return null;
    const id = cubeId ?? -1;
    const begin = onDragBegin;
    const drop = onDragDrop;
    const finalize = onDragFinalize;
    if (!begin || !drop || !finalize) return null;
    return Gesture.Pan()
      .enabled(!disabled && !dimmed)
      .maxPointers(1)
      .shouldCancelWhenOutside(false)
      .onStart(() => {
        'worklet';
        // одновременен только один drag
        if (dragLock.value >= 0) return;
        dragLock.value = id;
        dragTX.value = 0;
        dragTY.value = 0;
        dragScale.value = 1.1;
        runOnJS(begin)(id);
      })
      .onUpdate((e) => {
        'worklet';
        if (dragLock.value !== id) return;
        dragTX.value = e.translationX;
        dragTY.value = e.translationY;
      })
      .onEnd((e) => {
        'worklet';
        if (dragLock.value !== id) return;
        runOnJS(drop)(id, e.translationX, e.translationY);
      })
      .onFinalize(() => {
        'worklet';
        if (dragLock.value !== id) return;
        // сюда доходим при отмене жеста: после onDrop lock держится
        // до конца анимации, а JS-guard в onDragFinalize различает случаи
        runOnJS(finalize)(id);
      });
  }, [
    dragEnabled,
    disabled,
    dimmed,
    cubeId,
    dragLock,
    dragTX,
    dragTY,
    dragScale,
    onDragBegin,
    onDragDrop,
    onDragFinalize,
  ]);

  const frontStyle: StyleProp<ViewStyle> = {
    width: size,
    height: size,
    borderRadius: 0, // острые углы: грани стыкуются без щелей и нахлёстов
    backgroundColor: colors.bg,
    borderWidth: hinted ? 3 : 1,
    borderColor: hinted ? APP_THEME.accentGold : hexToRgba(colors.border, 0.45),
  };

  const body = (
    <Pressable
      ref={setRef}
      disabled={disabled || dimmed}
      onPress={() => {
        if (longPressedRef.current) return;
        onPress?.();
      }}
      onLongPress={() => {
        longPressedRef.current = true;
        onLongPress?.();
      }}
      delayLongPress={500}
      onPressIn={() => {
        longPressedRef.current = false;
        press.value = withSpring(0.95, { damping: 8, stiffness: 220 });
      }}
      onPressOut={() => {
        press.value = withSpring(1, { damping: 8, stiffness: 160 });
      }}
      accessibilityRole={a11yRole}
      accessibilityLabel={accessibilityLabel ?? `Кубик ${syllable.text}`}
      style={styles.host}
    >
      <View style={{ width: size + depth, height: size + depth }}>
        {/* Верхняя грань: skewX(−45°), низ грани совпадает с верхом передней */}
        <View
          style={[
            styles.side,
            {
              left: depth / 2,
              top: 0,
              width: size,
              height: depth,
              backgroundColor: colors.bgLight,
              transform: [{ skewX: '-45deg' }],
            },
          ]}
        />
        {/* Правая грань: skewY(−45°), левое ребро совпадает с правым ребром передней */}
        <View
          style={[
            styles.side,
            {
              left: size,
              top: depth / 2,
              width: depth,
              height: size,
              backgroundColor: colors.bgDark,
              transform: [{ skewY: '-45deg' }],
            },
          ]}
        />
        {/* Передняя грань со слогом */}
        <View style={[styles.front, frontStyle, { top: depth }]}>
          <Text
            style={[styles.text, { fontSize: font, color: colors.text }]}
            numberOfLines={1}
          >
            {syllable.text}
          </Text>
        </View>
        {/* Тень-«приземление» под кубиком */}
        <View
          pointerEvents="none"
          style={[styles.ground, { width: size, height: Math.max(3, depth / 3), top: size + depth + 2 }]}
        />
      </View>
    </Pressable>
  );

  return (
    <Reanimated.View style={animStyle}>
      {gesture ? (
        <GestureDetector gesture={gesture}>{body}</GestureDetector>
      ) : (
        body
      )}
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    // Хост сам по центру содержимого; размеры задаёт внутренний бокс
  },
  front: {
    position: 'absolute',
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  side: {
    position: 'absolute',
  },
  text: {
    fontWeight: 'bold',
  },
  ground: {
    position: 'absolute',
    left: 2,
    borderRadius: 4,
    backgroundColor: APP_THEME.shadowSmColor,
  },
});
