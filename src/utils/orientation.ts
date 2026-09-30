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

/**
 * Хук, который принудительно держит конкретный экран в landscape.
 * Используется на сложных экранах (3 в ряд, Мемори, Обведи букву),
 * где важна горизонтальная раскладка с 3 колонками.
 *
 * На планшетах в портрете такие экраны могут выглядеть сжато, но
 * они не сломаются — просто клетки будут меньше.
 */
export function useForceLandscape() {
  useEffect(() => {
    if (Platform.OS === 'web') return;

    (async () => {
      try {
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      } catch (e) {
        // Игнорируем — на некоторых устройствах не поддерживается
      }
    })();

    // Не возвращаем устройство в исходное состояние — это делает
    // useOrientationLock при следующем монтировании.
    return () => {};
  }, []);
}
