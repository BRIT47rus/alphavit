import { Platform } from 'react-native';

import { YM_COUNTER_ID } from './metrikaConfig';

/**
 * Яндекс.Метрика: отправка ошибок рендера как цели `client_error`.
 *
 * Номер счётчика - в `metrikaConfig.ts`. Счётчик на странице ставит `+html.tsx`
 * (без карты кликов и вебвизора); здесь только цели. Без `window.ym` - тихий no-op.
 */

type YandexMetrika = (id: number, method: string, goal: string, params?: Record<string, unknown>) => void;

/** Общая отправка цели: без счётчика - тихий no-op. */
function sendGoal(goal: string, params?: Record<string, unknown>): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  try {
    const ym = (window as unknown as { ym?: YandexMetrika }).ym;
    if (YM_COUNTER_ID === null || typeof ym !== 'function') return;
    ym(YM_COUNTER_ID, 'reachGoal', goal, params);
  } catch {
    // аналитика не должна ломать обработку ошибки
  }
}

function errorParams(error: unknown): Record<string, unknown> {
  const isError = error instanceof Error;
  return {
    message: isError ? error.message : String(error),
    stack: isError ? error.stack?.slice(0, 500) : undefined,
  };
}

/** Не роняет приложение и не шумит вне веба. */
export function trackClientError(error: unknown): void {
  console.error('[UI] Ошибка рендера:', error);
  sendGoal('client_error', errorParams(error));
}

/** Сбой локального хранилища: читать прогресс не удалось. */
export function trackStorageError(error: unknown): void {
  console.error('[Storage] Ошибка чтения сохранений:', error);
  sendGoal('storage_error', errorParams(error));
}
