import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

// Только необязательные эффекты. Отсутствие API в Safari ничего не отключает.
export function lightDecorNeeded() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (navigator.hardwareConcurrency || 8) <= 2 || (memory ?? 8) <= 2;
}

export function useReduceMotion(): boolean {
  const [media] = useState(() => Platform.OS === 'web' && typeof window !== 'undefined'
    ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined);
  const [reduce, setReduce] = useState(media?.matches ?? false);

  useEffect(() => {
    // В RN Web 0.21 несколько setState получают один строковый ключ в
    // AccessibilityInfo. Снимаем с запроса именно свой обработчик.
    if (Platform.OS === 'web') {
      if (!media) return;
      const sync = () => setReduce(media.matches);
      sync();
      if (media.addEventListener) {
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
      }
      media.addListener?.(sync);
      return () => media.removeListener?.(sync);
    }

    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduce(value);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      active = false;
      sub.remove();
    };
  }, [media]);

  return reduce;
}
