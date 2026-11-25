/**
 * Slot - слот «Кубиков Зайцева» (zaitsev-cubes.tsx).
 *
 * Пустой слот явно показывает, кубик какого склада сюда идёт (цвет - по
 * методике: золотой/синий/зелёный, CUBE_COLORS):
 *  - фон = лёгкий тинт цвета склада (15 %);
 *  - пунктирная рамка цвета склада;
 *  - круг-индикатор цвета в левом верхнем углу;
 *  - крупный номер слота по центру;
 *  - полоса цвета по нижнему краю.
 * Следующий пустой слот пульсирует (масштаб 1↔1.06); при «Уменьшить
 * движение» пульса нет - цветная подсветка остаётся.
 *
 * Победа: заполненные слоты делают «хоровод»-волну (scale 1↔1.15, слева
 * направо - index*100 мс); reduceMotion - без волны.
 *
 * Заполненный слот: сплошная рамка, без тинта, внутри - кубик (приподнят на
 * depth, чтобы «крыша» смотрела вверх; выступает за бокс слота - поэтому у
 * бокса нет overflow: hidden).
 *
 * 💡 Подсказка: золотая рамка вместо цветной (как раньше).
 *
 * Цвета - CUBE_COLORS/APP_THEME из utils/theme.ts (hex только там).
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { hexToRgba } from '../../utils/studyColors';
import { APP_THEME, CUBE_COLORS, type SyllableKind } from '../../utils/theme';
import type { ZaitsevSyllable } from '../../data/zaitsevData';
import Cube from './Cube';

export type SlotProps = {
  /** Тип склада, который сюда идёт (word.syllables[i].kind) */
  kind: SyllableKind;
  /** Номер слота (1-based) - крупно по центру */
  index: number;
  /** Заполнен ли слот (кубик уже стоит) */
  syllable: ZaitsevSyllable | null;
  /** Следующий пустой - пульсирует */
  isNext: boolean;
  /** 💡 - золотая рамка у этого слота */
  hinted: boolean;
  /** Победа: пульс не нужен */
  celebrating: boolean;
  /** Сторона слота */
  size: number;
  /** «Глубина» кубика - подъём заполненного, чтобы крыша смотрела вверх */
  depth: number;
  reduceMotion: boolean;
  /** Регистрация хоста для measureInWindow (полёт по тапу) */
  slotRef: (el: View | null) => void;
};

export default function Slot({
  kind,
  index,
  syllable,
  isNext,
  hinted,
  celebrating,
  size,
  depth,
  reduceMotion,
  slotRef,
}: SlotProps) {
  const colors = CUBE_COLORS[kind];
  const radius = Math.round(size * 0.14);
  const dot = size < 56 ? 8 : 10; // на маленьком экране индикатор мельче
  const filled = syllable !== null;

  // Пульс «сюда кладём» - только у следующего пустого и без reduceMotion
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!isNext || filled || hinted || celebrating || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 600, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [isNext, filled, hinted, celebrating, reduceMotion, pulse]);

  // Волна «хоровода» при победе: слева направо, два качка у каждого слота
  // (как в build-word). reduceMotion - статично (celebrate остаётся 1)
  const celebrate = useSharedValue(1);
  useEffect(() => {
    if (!celebrating || !syllable) return;
    if (reduceMotion) {
      cancelAnimation(celebrate);
      celebrate.value = 1;
      return;
    }
    celebrate.value = withDelay(
      index * 100,
      withSequence(
        withTiming(1.15, { duration: 260 }),
        withTiming(1, { duration: 260 }),
        withDelay(140, withTiming(1.15, { duration: 260 })),
        withTiming(1, { duration: 260 }),
      ),
    );
    return () => cancelAnimation(celebrate);
  }, [celebrating, syllable, index, reduceMotion, celebrate]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * celebrate.value }],
  }));

  // «Всасывание»: слот принимает кубик - scale 0.85 → 1 (кубик «падает» на
  // место) + короткая вспышка белым. Запускается по смене слога (null → текст);
  // у ZaitsevSyllable нет id, текст слога уникален в рамках раунда.
  const fill = useSharedValue(1);
  const flash = useSharedValue(0);
  const prevTextRef = useRef<string | null>(null);
  useEffect(() => {
    const text = syllable?.text ?? null;
    const appeared = text !== null && prevTextRef.current !== text;
    prevTextRef.current = text;
    if (!appeared) return;
    if (reduceMotion) {
      fill.value = 1;
      return;
    }
    fill.value = 0.85;
    fill.value = withSpring(1, { damping: 12, stiffness: 200 });
    flash.value = withSequence(
      withTiming(0.55, { duration: 90 }),
      withTiming(0, { duration: 260 }),
    );
  }, [syllable?.text, reduceMotion, fill, flash]);
  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fill.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  const borderColor = hinted ? APP_THEME.accentGold : colors.border;

  return (
    // Внешний View - статичный: на нём ref для measureInWindow (полёт по тапу
    // меряет ровно геометрию слота, пульс на масштаб не влияет)
    <View
      ref={slotRef}
      style={{ width: size, height: size }}
      accessibilityLabel={filled ? `Слог ${syllable.text} на месте` : `Пустой слот ${index}`}
    >
      {/* pulseStyle применяется всегда: у заполненного слота pulse пересчитывается
          в 1 эффектом, а celebrate.value накапливает волну победы */}
      <Reanimated.View style={[styles.fill, pulseStyle]}>
        <View
          style={[
            styles.box,
            {
              borderRadius: radius,
              borderWidth: 3,
              borderStyle: filled ? 'solid' : 'dashed',
              borderColor,
              backgroundColor: filled ? 'transparent' : hexToRgba(colors.bg, 0.15),
            },
          ]}
        >
          {filled ? (
            // Кубик в слоте: приподнят на depth, чтобы передняя грань легла ровно
            // в контур слота, а «крыша» смотрела вверх (как у настоящего кубика).
            // entrance={false}: появление ведёт «всасывание» (fillStyle) - без
            // повторного входа поверх него
            <Reanimated.View style={[{ marginTop: -depth }, fillStyle]}>
              <Cube
                syllable={syllable}
                size={size}
                disabled
                reduceMotion={reduceMotion}
                entrance={false}
                a11yRole="image"
                accessibilityLabel={`Слог ${syllable.text} на месте`}
              />
            </Reanimated.View>
          ) : (
            <>
              {/* Круг-индикатор цвета склада (верхний левый угол) */}
              <View
                style={[
                  styles.dot,
                  {
                    top: 6,
                    left: 6,
                    width: dot,
                    height: dot,
                    borderRadius: dot / 2,
                    backgroundColor: colors.bg,
                    borderColor: colors.bgDark,
                  },
                ]}
              />
              {/* Номер слота по центру (border - самый тёмный оттенок склада) */}
              <Text style={[styles.number, { fontSize: size * 0.32, color: colors.border }]}>
                {index}
              </Text>
              {/* Полоса цвета по нижнему краю */}
              <View
                style={[
                  styles.strip,
                  {
                    height: 5,
                    backgroundColor: colors.bg,
                    borderBottomLeftRadius: Math.max(0, radius - 3),
                    borderBottomRightRadius: Math.max(0, radius - 3),
                  },
                ]}
              />
              {/* 💡 - золотая рамка поверх цветной подсветки */}
              {hinted && (
                <View
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, styles.outline, { borderRadius: radius, borderColor: APP_THEME.accentGold }]}
                />
              )}
            </>
          )}
          {/* Вспышка «слот принял кубик» - поверх содержимого, гаснет за 350 мс */}
          <Reanimated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: APP_THEME.surface }, flashStyle]}
          />
        </View>
      </Reanimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  box: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    borderWidth: 1,
  },
  number: {
    fontWeight: 'bold',
  },
  strip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  outline: {
    borderWidth: 3,
  },
});
