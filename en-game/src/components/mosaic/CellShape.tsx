import { useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { generatePiecePath, tabDepthFor } from '../../utils/mosaicPath';

/** Пустая ячейка холста: пунктирный пазловый контур (или заливка/вспышка) */
function CellShape({
  n,
  row,
  col,
  size,
  fill,
  stroke,
  strokeWidth = 2,
  dashed = false,
}: {
  n: number;
  row: number;
  col: number;
  size: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
}) {
  const tab = tabDepthFor(size);
  const box = size + tab * 2;
  const path = useMemo(() => generatePiecePath(row, col, n, size), [row, col, n, size]);
  const dash = Math.max(4, Math.round(size * 0.07));
  const dashGap = Math.max(3, Math.round(size * 0.05));
  return (
    <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
      <Path
        d={path}
        transform={`translate(${tab}, ${tab})`}
        fill={fill ?? 'none'}
        stroke={stroke ?? 'none'}
        strokeWidth={stroke ? strokeWidth : 0}
        strokeDasharray={dashed ? `${dash},${dashGap}` : undefined}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default CellShape;
