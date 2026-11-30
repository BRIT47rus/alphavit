import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { smoothTrailD, sparklePathD } from './particles';

export type SkiaTrailPointer = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** Палец на экране (след проявляется только когда true). */
  down: SharedValue<boolean>;
};

export type SkiaMagicTrailProps = {
  /**
   * Свой источник координат (например, PanResponder экрана рисования).
   * Без него на вебе слушаются window pointerdown/move/up.
   */
  pointer?: SkiaTrailPointer;
  /** Монтировать ли канвас шлейфа. */
  enabled: boolean;
  /** Цвет шлейфа; по умолчанию - золото. */
  color?: string;
  /**
   * «Уменьшить движение»: мерцание пыльцы выключается, шлейф остаётся -
   * это отклик на жест ребёнка, его глушить нельзя.
   */
  reduceMotion?: boolean;
};

const DOTS = 24;

/**
 * Состояние указателя с слушателями window (веб). На нативе экраны
 * скармливают свои SV из PanResponder/Gesture - там window-событий нет.
 */
export function useSkiaTrailPointer(enabled: boolean): SkiaTrailPointer {
  const x = useSharedValue(-100);
  const y = useSharedValue(-100);
  const down = useSharedValue(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const move = (e: PointerEvent) => {
      x.value = e.clientX;
      y.value = e.clientY;
    };
    const downHandler = (e: PointerEvent) => {
      down.value = true;
      x.value = e.clientX;
      y.value = e.clientY;
    };
    const upHandler = () => {
      down.value = false;
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', downHandler, { passive: true });
    window.addEventListener('pointerup', upHandler, { passive: true });
    window.addEventListener('pointercancel', upHandler, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', downHandler);
      window.removeEventListener('pointerup', upHandler);
      window.removeEventListener('pointercancel', upHandler);
    };
  }, [enabled, x, y, down]);

  return { x, y, down };
}

/**
 * Одна точка шлейфа. История хвоста - единый SV<number[]> (плоский массив
 * [x0,y0,x1,y1,...]), пишется раз в кадр в useFrameCallback родителя;
 * точка читает свою позицию аналитически - setState нет вообще.
 */
function TrailDot({
  history,
  down,
  index,
  total,
  color,
  accent,
  reduceMotion,
  t,
}: {
  history: SharedValue<number[]>;
  down: SharedValue<boolean>;
  index: number;
  total: number;
  color: string;
  accent: string;
  reduceMotion: boolean;
  t: SharedValue<number>;
}) {
  const k = 1 - index / total;
  const cx = useDerivedValue(() => history.value[index * 2] ?? -100);
  const cy = useDerivedValue(() => history.value[index * 2 + 1] ?? -100);
  const opacity = useDerivedValue(() => {
    if (!down.value) return 0;
    const x = history.value[index * 2] ?? 0;
    const y = history.value[index * 2 + 1] ?? 0;
    return reduceMotion
      ? 0.3 + 0.7 * k
      : (0.3 + 0.7 * k) * (0.7 + 0.3 * Math.sin(x * 0.25 + y * 0.25 + index));
  });
  // Каждая четвёртая точка - вращающаяся четырёхконечная искра
  const rotation = useDerivedValue(() => (reduceMotion ? 0.6 : t.value * 2.4 + index));
  const transform = useDerivedValue(() => [{ translateX: cx.value }, { translateY: cy.value }, { rotate: rotation.value }]);

  if (index % 4 === 3) {
    return (
      <Group transform={transform} opacity={opacity}>
        <Path path={sparklePathD(6 + k * 10)} color={accent} />
      </Group>
    );
  }
  return (
    <Circle cx={cx} cy={cy} r={2 + k * 6} color={index % 4 === 0 ? accent : color} opacity={opacity}>
      <BlurMask blur={4 + k * 6} style="normal" />
    </Circle>
  );
}

/**
 * Волшебный светящийся шлейф из звёздочек и пыльцы за пальцем/курсором.
 * Точки догоняют палец цепочкой (экспоненциальное сглаживание) - чем дальше
 * по хвосту, тем инертнее. Все записи - в SharedValues, React-дерево
 * перекрашивается по derived-значениям, setState нет.
 */
export default function SkiaMagicTrail({ pointer, enabled, color, reduceMotion = false }: SkiaMagicTrailProps) {
  const trailColor = color ?? APP_THEME.accentGold;
  const { width, height } = useWindowDimensions();
  // Если источник не передан - свой слушатель окна (веб).
  const own = useSkiaTrailPointer(enabled);
  const src = pointer ?? own;

  // История хвоста: плоский массив координат [x0,y0,x1,y1,...]
  const history = useSharedValue<number[]>(Array.from({ length: DOTS * 2 }, () => -100));
  // Общее время - для вращения искр-звёздочек хвоста
  const t = useSharedValue(0);
  // Мягкая подложка-росчерк по первым точкам хвоста
  const pathD = useDerivedValue(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 10; i++) {
      const x = history.value[i * 2] ?? -100;
      const y = history.value[i * 2 + 1] ?? -100;
      if (x > -50) pts.push({ x, y });
    }
    return pts.length > 1 ? smoothTrailD(pts) : '';
  });

  // Яркая сердцевина росчерка (белая нить внутри свечения)
  const coreOpacity = useDerivedValue(() => (src.down.value ? 0.7 : 0));

  useFrameCallback(
    (frame) => {
      t.value = frame.timeSinceFirstFrame / 1000;
      const active = src.down.value && src.x.value > -50;
      const next: number[] = new Array(DOTS * 2);
      for (let i = 0; i < DOTS; i++) {
        const tx = i === 0 ? src.x.value : next[(i - 1) * 2];
        const ty = i === 0 ? src.y.value : next[(i - 1) * 2 + 1];
        // Инертность растёт к хвосту; при отпускании точки стекаются и гаснут
        const k = active ? 0.55 - i * 0.014 : 0.12;
        const px = history.value[i * 2] ?? tx;
        const py = history.value[i * 2 + 1] ?? ty;
        next[i * 2] = px + (tx - px) * Math.max(0.05, k);
        next[i * 2 + 1] = py + (ty - py) * Math.max(0.05, k);
      }
      history.value = next;
    },
    enabled,
  );

  // Без включённого шлейфа канвас не нужен - экономим WebGL-контекст.
  if (!enabled) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Явные размеры экрана: веб-рендерер снимает clientWidth в момент
          onLayout (см. комментарий в SkiaConfetti). */}
      <Canvas style={{ position: 'absolute', top: 0, left: 0, width: width + 1, height: height + 1 }}>
        <Group>
            {/* Мягкое свечение всего хвоста */}
            <Path path={pathD} color={trailColor} style="stroke" strokeWidth={14} opacity={0.25}>
              <BlurMask blur={16} style="normal" />
            </Path>
            {/* Яркая белая нить внутри свечения */}
            <Path path={pathD} color={APP_THEME.surface} style="stroke" strokeWidth={5} opacity={coreOpacity} />
            {/* Пыльца: цепочка убывающих светящихся точек, каждая четвёртая -
                вращающаяся искра-звёздочка */}
            {Array.from({ length: DOTS }, (_, i) => (
              <TrailDot
                key={i}
                history={history}
                down={src.down}
                index={i}
                total={DOTS}
                color={trailColor}
                accent={APP_THEME.surface}
                reduceMotion={reduceMotion}
                t={t}
              />
            ))}
          </Group>
      </Canvas>
    </View>
  );
}
