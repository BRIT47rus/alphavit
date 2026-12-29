import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';

/** Передняя стенка рисуется поверх лап, пока котёнок в коробке. */
function HideBox({ size, occupied = false }: { size: number; occupied?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Ellipse cx="32" cy="54" rx="26" ry="6" fill={t.cocoa} opacity={0.2} />
      {!occupied && <>
        <Path d="M10 28 L18 9 H46 L54 28 V42 H10Z" fill={t.biscuit} stroke={t.toffee} strokeWidth={2} strokeLinejoin="round" />
        <Path d="M10 28 L20 19 H44 L54 28 V40 H10Z" fill={t.cocoa} />
        <Path d="M10 28 L20 19 L12 13 L3 23Z M54 28 L44 19 L52 13 L61 23Z"
          fill={t.brightGold} stroke={t.toffee} strokeWidth={2} strokeLinejoin="round" />
        <Path d="M19 11 H45" stroke={t.parchment} strokeWidth={2} strokeLinecap="round" />
      </>}
      <G transform={occupied ? 'translate(0 10) scale(1 .84)' : undefined}>
        <Path d="M9 29 H55 L52 53 Q32 60 12 53Z" fill={t.honey} stroke={t.toffee} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M10 29 H54 L60 39 H4Z" fill={t.brightGold} stroke={t.toffee} strokeWidth={2} strokeLinejoin="round" />
        <Circle cx="32" cy="42" r="13" fill={occupied ? t.softMint : t.parchment} />
        <Path d="M24 47 Q25 44 29 41 Q32 38 35 41 Q42 47 39 49 Q37 51 32 49 Q23 52 24 47Z"
          fill={occupied ? t.lagoonEdge : t.toffee} />
        <G fill={occupied ? t.lagoonEdge : t.toffee}>
          <Circle cx="25" cy="39" r="2.6" />
          <Circle cx="32" cy="35.5" r="2.9" />
          <Circle cx="39" cy="39" r="2.6" />
        </G>
      </G>
    </Svg>
  );
}

export default memo(HideBox);
