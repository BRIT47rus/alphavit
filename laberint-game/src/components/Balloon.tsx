import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../utils/theme';

export function Balloon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d="M17 29 L20 40 H28 L31 29" stroke={t.cocoa} strokeWidth={2} fill="none" />
      <Path d="M17 33 Q6 23 7 15 C9 -3 39 -3 41 15 Q42 23 31 33Z"
        fill={t.accentRed} stroke={t.cocoa} strokeWidth={2} />
      <Path d="M20 33 C9 15 18 2 24 2 C32 2 39 15 28 33Z" fill={t.honey} />
      <Path d="M7 17 Q14 24 18 17 Q24 24 30 17 Q35 24 41 17"
        fill="none" stroke={t.parchment} strokeWidth={3} />
      <Circle cx={15} cy={10} r={3} fill={t.parchment} />
      <Rect x={16} y={31} width={16} height={4} rx={2} fill={t.lagoon} />
      <Rect x={18} y={38} width={12} height={8} rx={3} fill={t.accentOrange} stroke={t.cocoa} strokeWidth={2} />
    </Svg>
  );
}
