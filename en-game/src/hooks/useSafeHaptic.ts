import { useCallback, useRef } from 'react';
import * as Haptics from 'expo-haptics';

/**
 * Хук для безопасных вызовов вибрации с throttle.
 * Предотвращает "пулемётную" вибрацию при быстрых тапах.
 * 
 * @param throttleMs - Минимальный интервал между вызовами (по умолчанию 80ms)
 * @returns Функция для вызова вибрации
 */
export function useSafeHaptic(throttleMs = 80) {
  const lastCallRef = useRef(0);

  return useCallback(
    (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) => {
      const now = Date.now();
      if (now - lastCallRef.current < throttleMs) {
        return; // Пропускаем вызов, если слишком часто
      }
      lastCallRef.current = now;
      Haptics.impactAsync(style).catch(() => {
        // Игнорируем ошибки на web или при недоступности
      });
    },
    [throttleMs]
  );
}
