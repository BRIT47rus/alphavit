import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useResponsive } from './responsive';

/**
 * Управляет ориентацией приложения в зависимости от типа устройства:
 * - Телефоны (small-phone / phone / large-phone) → только landscape
 * - Планшеты (tablet) → обе ориентации (пользователь сам выбирает)
 *
 * Хук нужно вызвать один раз в корневом layout приложения.
 */
export function useOrientationLock() {
  const r = useResponsive();

  useEffect(() => {
    // На веб-платформе ScreenOrientation не работает — пропускаем
    if (Platform.OS === 'web') return;

    let cancelled = false;

    (async () => {
      try {
        if (r.isTablet) {
          // Планшет — позволяем пользователю вращать
          await ScreenOrientation.unlockAsync();
        } else {
          // Телефон — жёстко блокируем landscape
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
        }
      } catch (e) {
        // На некоторых устройствах вызов может не сработать — молча игнорируем
        if (!cancelled) {
          console.warn('Orientation lock error:', e);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [r.isTablet]);
}

