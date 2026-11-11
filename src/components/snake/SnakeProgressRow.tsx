import { TouchableOpacity, Text, View } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { SIZES } from '../../utils/sharedStyles';

/**
 * 4.1/4.3: справа — входы в «Альбом слов» и родительскую зону.
 * Полоса прогресса до награды и 🎁 убраны (2026-11-11, решение владельца: экономия места).
 */
export default function SnakeProgressRow({
  statFontSize,
  onAlbum,
  onParent,
}: {
  statFontSize: number;
  onAlbum: () => void;
  onParent: () => void;
}) {
  const r = useResponsive();

  return (
    <View
      style={{
        paddingHorizontal: r.padding,
        paddingTop: SIZES.paddingXs,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: SIZES.paddingSm,
      }}
    >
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
