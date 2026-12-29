import React, { memo, useImperativeHandle, useState } from 'react';
import { Circle, G, Path } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import type { Point } from '../../utils/mazeEngine';

// Во время рисования обновляется только слой с линией. Остальная сцена
// не перерисовывается при каждом пересечении границы клетки.
export type InkHandle = { update: (points: Point[] | null) => void };

export default memo(React.forwardRef<InkHandle>(function DrawnPath(_, ref) {
  const [points, update] = useState<Point[] | null>(null);
  useImperativeHandle(ref, () => ({ update }), []);
  if (!points || points.length < 2) return null;
  const d = points.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
  const end = points[points.length - 1]!;
  return <G pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Path d={d} stroke={t.surface} strokeWidth={.18} opacity={.88}/>
    <Path d={d} stroke={t.lagoon} strokeWidth={.105}/>
    <Path d={d} stroke={t.brightGold} strokeWidth={.065} strokeDasharray=".055 .19"/>
    <Circle cx={end.x} cy={end.y} r={.21} stroke={t.surface} strokeWidth={.095}/>
    <Circle cx={end.x} cy={end.y} r={.21} stroke={t.lagoon} strokeWidth={.047} fill={t.honey}/>
  </G>;
}));
