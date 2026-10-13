/**
 * Централизованная обработка ошибок приложения.
 */

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export type AppError = {
  message: string;
  code?: string;
  severity: ErrorSeverity;
  context?: Record<string, unknown>;
};

const errorListeners: Set<(error: AppError) => void> = new Set();

/**
 * Подписаться на ошибки приложения.
 * Возвращает функцию отписки.
 */
export function onError(listener: (error: AppError) => void): () => void {
  errorListeners.add(listener);
  return () => errorListeners.delete(listener);
}

/**
 * Записать ошибку в лог и уведомить подписчиков.
 */
export function reportError(error: AppError): void {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${error.severity.toUpperCase()}]`;

  switch (error.severity) {
    case 'info':
      console.log(prefix, error.message, error.context ?? '');
      break;
    case 'warning':
      console.warn(prefix, error.message, error.context ?? '');
      break;
    case 'error':
    case 'critical':
      console.error(prefix, error.message, error.context ?? '', error.code ?? '');
      break;
  }

  errorListeners.forEach((listener) => {
    try {
      listener(error);
    } catch (e) {
      console.error('[errors] Ошибка в обработчике ошибок:', e);
    }
  });
}

/**
 * Безопасно выполнить функцию с перехватом ошибок.
 */
export async function tryCatch<T>(
  fn: () => T | Promise<T>,
  fallback: T,
  context?: string,
): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    reportError({
      message: e instanceof Error ? e.message : String(e),
      severity: 'error',
      context: context ? { context } : undefined,
    });
    return fallback;
  }
}
