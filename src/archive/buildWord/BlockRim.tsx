import TileShine from '../../components/TileShine';
import { StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SKY_KEY } from '../../utils/sharedStyles';

/** Цвет закреплён за слогом при перемешивании, перелёте и возврате. */
export function tileColor(id: number) {
  const colors = [APP_THEME.accentOrange, APP_THEME.accentCyan, APP_THEME.accentRose,
    APP_THEME.accentGreen, APP_THEME.accentBlue];
  return colors[(id - 1) % colors.length];
}

export default function BlockRim({ color, radius, edge = APP_THEME.white }: {
  color: string; radius: number; edge?: string;
}) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, color === APP_THEME.sky.empty ? SIZES.shadowTile : SKY_KEY, {
      backgroundColor: color, borderRadius: radius, borderColor: edge, borderWidth: 3,
    }]}>
      <TileShine />
    </View>
  );
}
