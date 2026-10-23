import { Platform } from 'react-native';

/**
 * Яндекс.Метрика: отправка ошибок рендера как цели `client_error`.
 *
 * ID счётчика задаётся здесь. Пока он `null`, отправка выключена (счётчика в
 * проекте ещё нет) — остаётся только `console.error`, чтобы ошибку было видно
 * в консоли и в отчётах площадки.
 */
const YM_COUNTER_ID: number | null = null;

type YandexMetrika = (id: number, method: string, goal: string, params?: Record<string, unknown>) => void;

/** Не роняет приложение и не шумит вне веба. */
export function trackClientError(error: unknown): void {
  console.error('[UI] Ошибка рендера:', error);

  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  try {
    const ym = (window as unknown as { ym?: YandexMetrika }).ym;
    if (YM_COUNTER_ID === null || typeof ym !== 'function') return;

    const isError = error instanceof Error;
    ym(YM_COUNTER_ID, 'reachGoal', 'client_error', {
      message: isError ? error.message : String(error),
      stack: isError ? error.stack?.slice(0, 500) : undefined,
    });
  } catch {
    // аналитика не должна ломать обработку ошибки
  }
}
