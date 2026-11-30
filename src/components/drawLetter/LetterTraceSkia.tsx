import React from 'react';
import { StyleSheet } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { smoothTrailD } from '../skia/particles';
import { TRACK_WIDTH } from '../../utils/drawLetterGeometry';

/**
 * Skia-слой холста «Нарисуй букву» (волна 4). Монтируется только когда
 * CanvasKit готов (useSkiaLoaded в LetterTrace) - модуль со статическим
 * импортом Skia вычисляется в момент require(), поэтому LetterTrace тянет
 * его через require() внутри useMemo по готовности (паттерн vocab).
 *
 * Отличия от SVG-фолбэка: сглаженные пути (quadratic по средним точкам -
 * без углов при быстрой ручке), круглые окончания, мягкое свечение штрихов
 * и «магические искры» на кончике живого штриха. Живой штрих приходит
 * SharedValue - перерисовка без setState на каждое движение пальца.
 */

type Props = {
  /** SVG-путь шаблона буквы (тот же, что у SVG-фолбэка). */
  templateD: string;
  /** Завершённые штрихи в нормализованных координатах [0..1]. */
  strokes: Array<Array<{ x: number; y: number }>>;
  /** Живой штрих - плоский нормализованный массив [x0,y0,x1,y1,...]. */
  liveStroke: SharedValue<number[]>;
  size: number;
};

/** Цвет штриха по индексу - радуга темы (как в SVG-фолбэке). */
const RAINBOW = APP_THEME.rainbowStops;

function toD(stroke: Array<{ x: number; y: number }>, size: number): string {
  return smoothTrailD(stroke.map((p) => ({ x: p.x * size, y: p.y * size })));
}

function LiveSpark({
  liveStroke,
  size,
  index,
  total,
  color,
}: {
  liveStroke: SharedValue<number[]>;
  size: number;
  index: number;
  total: number;
  color: string;
}) {
  const tail = 1 - index / total;
  const cx = useDerivedValue(() => {
    const arr = liveStroke.value;
    const len = arr.length;
    if (len < 2) return -100;
    const idx = Math.max(0, len - 2 * (index + 1));
    return (arr[idx] ?? -100) * size;
  });
  const cy = useDerivedValue(() => {
    const arr = liveStroke.value;
    const len = arr.length;
    if (len < 2) return -100;
    const idx = Math.max(0, len - 2 * (index + 1));
    return (arr[idx + 1] ?? -100) * size;
  });
  const opacity = useDerivedValue(() => (liveStroke.value.length >= 2 ? 0.5 + 0.5 * tail : 0));
  return <Circle cx={cx} cy={cy} r={2 + tail * 3} color={color} opacity={opacity} />;
}

export default function LetterTraceSkia({ templateD, strokes, liveStroke, size }: Props) {
  const templateW = TRACK_WIDTH * size;

  // Сглаженные d завершённых штрихов (строятся редко - только по commitStroke).
  const strokeDs = strokes.map((s, i) => ({ d: toD(s, size), color: RAINBOW[i % RAINBOW.length] }));
  const liveD = useDerivedValue(() => {
    const arr = liveStroke.value;
    if (arr.length < 4) return '';
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i + 1 < arr.length; i += 2) pts.push({ x: arr[i] * size, y: arr[i + 1] * size });
    return smoothTrailD(pts);
  });
  const liveColor = RAINBOW[strokes.length % RAINBOW.length];

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {/* Шаблон буквы - дорожка под штрихами ребёнка */}
      <Path
        path={templateD}
        style="stroke"
        strokeWidth={templateW}
        strokeCap="round"
        strokeJoin="round"
        color={APP_THEME.surfaceMuted}
      />
      {/* Завершённые штрихи: сглаженные, с круглыми окончаниями и свечением */}
      {strokeDs.map((s, i) => (
        <Group key={`sk-${i}`}>
          <Path
            path={s.d}
            style="stroke"
            strokeWidth={TRACK_WIDTH * size * 0.85}
            strokeCap="round"
            strokeJoin="round"
            color={s.color}
            opacity={0.9}
          >
            <BlurMask blur={TRACK_WIDTH * size * 0.18} style="normal" />
          </Path>
          <Path
            path={s.d}
            style="stroke"
            strokeWidth={TRACK_WIDTH * size * 0.85}
            strokeCap="round"
            strokeJoin="round"
            color={s.color}
          />
        </Group>
      ))}
      {/* Живой штрих: светится и сыплет искрами с кончика */}
      <Group>
        <Path
          path={liveD}
          style="stroke"
          strokeWidth={TRACK_WIDTH * size * 0.85}
          strokeCap="round"
          strokeJoin="round"
          color={liveColor}
        >
          <BlurMask blur={TRACK_WIDTH * size * 0.3} style="normal" />
        </Path>
        {Array.from({ length: 4 }, (_, i) => (
          <LiveSpark key={i} liveStroke={liveStroke} size={size} index={i} total={4} color={APP_THEME.accentGold} />
        ))}
      </Group>
    </Canvas>
  );
}
