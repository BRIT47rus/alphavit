/**
 * Иконка формочки штампов рисовалки trace-letter - только обводка.
 * Используется и как превью в палитре, и как штамп на холсте.
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import Svg, { Path, Rect, Ellipse, Circle } from 'react-native-svg';
import {
  crossPath,
  heartPath,
  regularPolygonPath,
  semicirclePath,
  starPath,
  trapezoidPath,
} from '../../utils/traceShapePaths';
import type { ShapeKind } from '../../data/traceStamps';

// Иконка формочки (и превью в палитре, и штамп на холсте) - только обводка
export default function ShapeGlyph({ shape, size, color, strokeWidth }: {
  shape: ShapeKind;
  size: number;
  color: string;
  strokeWidth: number;
}) {
  const inset = strokeWidth / 2 + 1;
  return (
    <Svg width={size} height={size}>
      {shape === 'square' && (
        <Rect
          x={inset}
          y={inset}
          width={size - inset * 2}
          height={size - inset * 2}
          rx={size * 0.12}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      )}
      {shape === 'circle' && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - inset}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      )}
      {shape === 'oval' && (
        <Ellipse
          cx={size / 2}
          cy={size / 2}
          rx={size / 2 - inset}
          ry={(size / 2 - inset) * 0.72}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      )}
      {shape === 'triangle' && (
        <Path
          d={regularPolygonPath(size, 3)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'diamond' && (
        <Path
          d={regularPolygonPath(size, 4)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'hexagon' && (
        <Path
          d={regularPolygonPath(size, 6)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'star' && (
        <Path d={starPath(size)} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" />
      )}
      {shape === 'heart' && (
        <Path d={heartPath(size)} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" />
      )}
      {shape === 'pentagon' && (
        <Path
          d={regularPolygonPath(size, 5)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'cross' && (
        <Path
          d={crossPath(size)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'trapezoid' && (
        <Path
          d={trapezoidPath(size)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
      {shape === 'semicircle' && (
        <Path
          d={semicirclePath(size)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}
