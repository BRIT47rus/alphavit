import { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/**
 * Волна v4 (B): центрирование спрайта-помощника по пиксельным SharedValue.
 * Спрайт - абсолютный блок size×size в углу холста; сдвиг по transform, без
 * перерасчёта left/top на каждом кадре (движение только через transform).
 */
export function useCenteredStyle(
  x: SharedValue<number>,
  y: SharedValue<number>,
  size: number,
) {
  return useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - size / 2 }, { translateY: y.value - size / 2 }],
  }));
}
