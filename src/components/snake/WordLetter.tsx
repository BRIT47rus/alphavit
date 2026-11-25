import { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { APP_THEME } from '../../utils/theme';

/**
 * 2.9: буква победного слова - вылетает пружиной (withSpring, damping 8,
 * stiffness 160) со сдвигом 60 мс от предыдущей. При reduceMotion - сразу 1.
 */
export default function WordLetter({
  ch,
  index,
  size,
  reduceMotion,
}: {
  ch: string;
  index: number;
  size: number;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withDelay(index * 60, withSpring(1, { damping: 8, stiffness: 160, mass: 0.7 }));
  }, [scale, index, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.Text
      style={[
        // Карточка победы белая → тёмный оттенок палитры (≥6:1), не сам пастельный цвет
        { fontSize: size, fontWeight: 'bold', color: DEEP_LETTER_COLORS[ch] ?? APP_THEME.textPrimary },
        style,
      ]}
    >
      {ch}
    </Animated.Text>
  );
}
