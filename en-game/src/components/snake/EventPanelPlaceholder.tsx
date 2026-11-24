import { Text, View } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { SNAKE_STYLES as styles } from './snakeStyles';

/**
 * Плейсхолдер пустой левой панели событий.
 * На мобильных размеры уменьшены — шрифт и иконка не опускаются
 * ниже читаемого минимума.
 */
export default function EventPanelPlaceholder() {
  const r = useResponsive();
  const iconSize = r.isSmall ? 16 : 24;
  const fontSize = r.isSmall ? 10 : 12;

  return (
    <View style={styles.eventPanelPlaceholder}>
      <Text style={{ fontSize: iconSize, opacity: 0.6 }}>🍃</Text>
      <Text style={[styles.eventPanelPlaceholderText, { fontSize: fontSize }]}>
        Пока тихо
      </Text>
    </View>
  );
}
