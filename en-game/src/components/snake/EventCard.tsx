import { Text, TouchableOpacity, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import EventCubePulse from './EventCubePulse';

/**
 * Волна v4 (A): карточка события в левой панели - тап выводит событие на холст.
 * Тот же пульс, что у кубика-молнии (EventCubePulse); при «Уменьшить движение»
 * пульс статичный. Зона нажатия - не меньше 44 px (hitSlop добирает до минимума).
 */
export default function EventCard({
  emoji,
  bg,
  size,
  reduceMotion,
  label,
  onPress,
}: {
  emoji: string;
  /** Токен APP_THEME - цвет подложки карточки */
  bg: string;
  size: number;
  reduceMotion: boolean;
  /** a11y-подпись: что произойдёт по тапу */
  label: string;
  onPress: () => void;
}) {
  const slop = Math.max(0, (44 - size) / 2);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      hitSlop={{ top: slop, bottom: slop, left: slop, right: slop }}
      style={{ width: size, height: size }}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <EventCubePulse reduceMotion={reduceMotion}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size * 0.22,
            backgroundColor: bg,
            alignItems: 'center',
            justifyContent: 'center',
            ...SIZES.shadowMd,
          }}
        >
          <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
        </View>
      </EventCubePulse>
    </TouchableOpacity>
  );
}
