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
 * Веб-политика поворота (волна D): мобильный телефон в портрете показывает
 * оверлей «Поверни телефон!» (см. `OrientationGate`), планшет/десктоп — нет.
 *
 * Натив залочен `useOrientationLock` выше, здесь только веб: Screen Orientation
 * API в iframe Яндекса обычно запрещён, поэтому lock пробуем, но обещаем
 * только graceful fallback на оверлей (никаких ошибок наружу).
 * Оверлей сам скрывается, когда `useWindowDimensions` видит landscape —
 * отдельной подписки на `orientationchange` не нужно.
 */
export function useOrientationGate() {
  const r = useResponsive();
  const shouldRotate = r.isMobilePhone && r.isPortrait;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (!r.isMobilePhone) return;
    const orientationApi = (
      window.screen as { orientation?: { lock?: (o: string) => Promise<void> } } | undefined
    )?.orientation;
    const lock = orientationApi?.lock;
    if (!lock) return;
    // В iframe Яндекса lock кидает NotAllowedError — глушим, оверлей и есть план Б.
    void Promise.resolve()
      .then(() => lock('landscape') as unknown)
      .catch(() => {});
  }, [r.isMobilePhone]);

  return { shouldRotate, isMobilePhone: r.isMobilePhone, isPortrait: r.isPortrait };
}

/**
 * Хук, который принудительно держит конкретный экран в landscape.
 * Используется на сложных экранах (3 в ряд, Мемори, Рисовалка),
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
      } catch {
        // Игнорируем — на некоторых устройствах не поддерживается
      }
    })();

    // Не возвращаем устройство в исходное состояние — это делает
    // useOrientationLock при следующем монтировании.
    return () => {};
  }, []);
}
