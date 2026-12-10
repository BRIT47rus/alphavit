import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';

export type PxPoint = { x: number; y: number };

type SegmentProps = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  color: string;
};

/** Отрезок штриха: прямоугольник с закруглёнными концами, повёрнутый на угол. */
const Segment = memo(function Segment({ x1, y1, x2, y2, width, color }: SegmentProps) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  return (
    <View
      style={{
        position: 'absolute',
        left: (x1 + x2) / 2 - (len + width) / 2,
        top: (y1 + y2) / 2 - width / 2,
        width: len + width,
        height: width,
        borderRadius: width / 2,
        backgroundColor: color,
        transform: [{ rotate: `${angle}rad` }],
      }}
    />
  );
});

type StrokeProps = {
  /** Точки штриха в пикселях холста */
  points: PxPoint[];
  color: string;
  width: number;
};

/**
 * Штрих из обычных View (без SVG и Skia). Сегменты мемоизированы по значениям:
 * при росте живого штриха перерисовывается только новый отрезок.
 */
export const StrokeLine = memo(function StrokeLine({ points, color, width }: StrokeProps) {
  if (points.length === 0) return null;
  if (points.length === 1) {
    const p = points[0];
    return <Segment x1={p.x} y1={p.y} x2={p.x + 0.01} y2={p.y} width={width} color={color} />;
  }
  return (
    <>
      {points.slice(1).map((p, i) => (
        <Segment
          key={i}
          x1={points[i].x}
          y1={points[i].y}
          x2={p.x}
          y2={p.y}
          width={width}
          color={color}
        />
      ))}
    </>
  );
});

/** Слой поверх SVG-шаблона: штрихи не получают касаний. */
export const strokeLayerStyle = StyleSheet.absoluteFill;
