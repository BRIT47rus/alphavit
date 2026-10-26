import { Text, TouchableOpacity } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { SNAKE_STYLES as styles } from './snakeStyles';
import type { ViewStyle } from 'react-native';

/**
 * 1.5/3.1 Модалка наград — поверх карточки победы, тап = закрыть:
 * «Уровень N!» (повышение сложности) или «10 слов!» (максимальная награда).
 */
export default function SnakeBonusModal({
  kind,
  wordLevel,
  wordsBonusStars,
  cardStyle,
  onClose,
}: {
  kind: 'words' | 'level';
  wordLevel: number;
  wordsBonusStars: number;
  cardStyle: AnimatedStyle<ViewStyle>;
  onClose: () => void;
}) {
  const r = useResponsive();

  return (
    <TouchableOpacity
      style={styles.cardOverlay}
      activeOpacity={1}
      onPress={onClose}
      accessibilityRole="button"
      accessibilityLabel="Закрыть награду"
    >
      <Animated.View style={[styles.card, cardStyle]}>
        <Text style={{ fontSize: r.s(64) }}>{kind === 'level' ? '🚀' : '🎉'}</Text>
        <Text
          style={{
            fontSize: r.s(26),
            fontWeight: 'bold',
            color: APP_THEME.textPrimary,
            textAlign: 'center',
            marginTop: SIZES.paddingSm,
          }}
        >
          {kind === 'level' ? `Уровень ${wordLevel}! Сложнее слова!` : 'Ты собрал 10 слов!'}
        </Text>
        <Text
          style={{
            fontSize: r.s(22),
            // gold на белой карточке — 1.73:1, текст читался хуже иконки ⭐
            color: APP_THEME.textPrimary,
            fontWeight: 'bold',
            marginTop: r.s(8),
          }}
        >
          {kind === 'level' ? '+3 ⭐' : `+${wordsBonusStars} ⭐`}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}
