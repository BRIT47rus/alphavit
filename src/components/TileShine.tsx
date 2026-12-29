import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../utils/theme';

/** Небольшой блик на цветной плитке. Не перехватывает нажатия. */
export default function TileShine() {
  if (Platform.OS !== 'web') return null;
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Path d="M7 23 Q13 10 29 6" fill="none" stroke={APP_THEME.white}
          strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
