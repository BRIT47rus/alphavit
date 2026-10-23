import { TouchableOpacity, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useResponsive } from '../../utils/responsive';
import { SIZES } from '../../utils/sharedStyles';
import { SNAKE_STYLES as styles } from './snakeStyles';

/**
 * 1.5 → 2.3: полоса прогресса до награды (ширина анимируется из экрана)
 * + иконка 🎁. 4.1/4.3: справа — входы в «Альбом слов» и родительскую зону.
 * Текст «N/10 слов» убран: ребёнок не читает, полоса и 🎁 несут смысл.
 */
export default function SnakeProgressRow({
  progress,
  sessionCount,
  statFontSize,
  wordsForBonus,
  onAlbum,
  onParent,
}: {
  /** 0..1 — прогресс до награды (анимируется в экране через withTiming) */
  progress: SharedValue<number>;
  sessionCount: number;
  statFontSize: number;
  wordsForBonus: number;
  onAlbum: () => void;
  onParent: () => void;
}) {
  const r = useResponsive();
  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(interpolate(progress.value, [0, 1], [0, 100]))}%`,
  }));

  return (
    <View
      style={{
        paddingHorizontal: r.padding,
        paddingTop: SIZES.paddingXs,
        flexDirection: 'row',
        alignItems: 'center',
        gap: SIZES.paddingSm,
      }}
    >
      <View style={[styles.wordBarTrack, { flex: 1 }]} pointerEvents="none">
        <Animated.View style={[styles.wordBarFill, fillStyle]} />
      </View>
      <Text
        style={{ fontSize: Math.max(12, statFontSize) }}
        accessibilityLabel={`Собрано ${sessionCount % wordsForBonus} из ${wordsForBonus} слов до награды`}
      >
        🎁
      </Text>
      <TouchableOpacity
        onPress={onAlbum}
        activeOpacity={0.75}
        hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel="Альбом слов"
        accessibilityHint="Посмотреть все собранные слова"
      >
        <Text style={{ fontSize: Math.max(18, statFontSize + 4) }}>📖</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onParent}
        activeOpacity={0.75}
        hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel="Для родителей"
        accessibilityHint="Настройки змейки: скорость, механики, сброс прогресса"
      >
        <Text style={{ fontSize: Math.max(18, statFontSize + 4) }}>🛡️</Text>
      </TouchableOpacity>
    </View>
  );
}
