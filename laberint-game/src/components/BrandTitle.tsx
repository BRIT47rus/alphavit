import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Text as Letter } from 'react-native-svg';
import { APP_THEME as t } from '../utils/theme';

import { brandLetters } from '../utils/brandTitle';

export default function BrandTitle({ size = 28, showSlogan = true }: { size?: number; showSlogan?: boolean }) {
  return (
    <View style={styles.block}>
      <View accessible accessibilityLabel="Лабиринты" accessibilityRole="text">
        <Svg width={size * 7.6} height={size * 1.36} viewBox="0 0 760 136">
          {[8, 3, 0].map((dy) => (
            <G key={dy} transform={`translate(0 ${dy})`}>
              {brandLetters.map(({ char, x, y, color, transform }, i) => {
                return (
                  <Letter key={i} x={x} y={y} textAnchor="middle" fontSize={100} fontWeight="900"
                    fontFamily="Arial" transform={transform}
                    strokeLinejoin="round" strokeWidth={dy === 8 ? 18 : dy ? 11 : 2}
                    stroke={dy === 8 ? t.lagoonEdge : dy ? t.surface : color}
                    fill={dy ? t.lagoonEdge : color}>{char}</Letter>
                );
              })}
            </G>
          ))}
        </Svg>
      </View>
      {showSlogan && <Text style={[styles.slogan, { fontSize: Math.max(13, size * 0.42) }]}>Проведи котёнка к звезде</Text>}
    </View>
  );
}
const styles = StyleSheet.create({
  block: { alignItems: 'center' },
  slogan: { color: t.lagoonEdge, fontWeight: '800' },
});
