/**
 * Радужная кисть рисовалки trace-letter: перелив цвета ВДОЛЬ штриха.
 * Рендерит SVG-сегменты (<G>/<Path>) — JSX, поэтому компонент, а не utils.
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import type { ReactNode } from 'react';
import { G, Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { resamplePoints } from '../../utils/traceShapes';

// Опорные точки спектра для радужной кисти — в APP_THEME.rainbowStops (AGENTS пр. 1).
// Штрих разбивается на ~24 сегмента, каждый — своего цвета из этих опорных точек.
const RAINBOW_STOPS = APP_THEME.rainbowStops;

// Штрих радужной кисти — сегменты, каждый своего цвета из RAINBOW_STOPS
// по положению вдоль штриха (начало — красный, конец — фиолетовый).
// Сегментов немного (≤25), SVG остаётся лёгким.
export function renderRainbowStroke(
  points: number[][],
  width: number,
  w: number,
  h: number,
  keyPrefix: string,
): ReactNode {
  // Одиночный тап: короткая «капля» первого цвета — как в strokePath
  if (points.length === 1) {
    const x = points[0][0] * w;
    const y = points[0][1] * h;
    return (
      <G key={keyPrefix}>
        <Path
          d={`M ${x} ${y} L ${x + 0.5} ${y}`}
          stroke={RAINBOW_STOPS[0]}
          strokeWidth={width}
          fill="none"
          strokeLinecap="round"
        />
      </G>
    );
  }
  if (points.length < 2) return null;
  // Сэмплируем до 25 точек — достаточно для плавной радуги
  const pts = resamplePoints(points, 25);
  const segs = pts.length - 1;
  const elements: ReactNode[] = [];
  for (let i = 0; i < segs; i++) {
    const t = segs === 1 ? 0.5 : i / (segs - 1);
    const stopIdx = Math.min(RAINBOW_STOPS.length - 1, Math.floor(t * RAINBOW_STOPS.length));
    const color = RAINBOW_STOPS[stopIdx];
    const x1 = pts[i][0] * w;
    const y1 = pts[i][1] * h;
    const x2 = pts[i + 1][0] * w;
    const y2 = pts[i + 1][1] * h;
    elements.push(
      <Path
        key={`${keyPrefix}-${i}`}
        d={`M ${x1} ${y1} L ${x2} ${y2}`}
        stroke={color}
        strokeWidth={width}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    );
  }
  return <G key={keyPrefix}>{elements}</G>;
}
