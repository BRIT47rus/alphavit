import { Text, TouchableOpacity, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { SNAKE_STYLES as styles } from './snakeStyles';
import EventCubePulse from './EventCubePulse';

/**
 * Правка C + 2.5: кубик-молния ⚡ — СИНИЙ РОМБ (тап = ускорение ×2 на 5 с).
 * Рендерится в зелёной панели (широкие экраны) и во floating-колонке (узкие),
 * поэтому все размеры приходят снаружи — разметка в обоих местах своя.
 */
export default function LightningCube({
  size,
  diamond,
  radius,
  emojiSize,
  reduceMotion,
  onPress,
}: {
  size: number;
  diamond: number;
  radius: number;
  emojiSize: number;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.lightningCube, { width: size, height: size }]}
      accessibilityRole="button"
      accessibilityLabel="Кубик молнии. Нажми, чтобы змейка помчалась быстрее"
    >
      <EventCubePulse reduceMotion={reduceMotion}>
        <View
          style={{
            width: diamond,
            height: diamond,
            borderRadius: radius,
            backgroundColor: APP_THEME.accentBlue,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: '45deg' }],
            ...SIZES.shadowMd,
          }}
        >
          <Text style={{ fontSize: emojiSize, transform: [{ rotate: '-45deg' }] }}>⚡</Text>
        </View>
      </EventCubePulse>
    </TouchableOpacity>
  );
}
