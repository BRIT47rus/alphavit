/**
 * Яндекс Метрика «Рисуй-ки» — счётчик сайта (114364041).
 *
 * Сниппет ставится в <head> из index.html и только на домене сайта
 * (game.bukwosha.ru) — локальная разработка и офлайн-запуск счётчик
 * не грузят, визиты в отчётах не мусорят.
 *
 * SPA — один документ на все экраны, поэтому переходы по меню/режимам
 * дублируем метрическим «hit» (см. useMetrikaHits в App.tsx): владелец
 * видит, в какие режимы играют.
 */

/** Счётчик Яндекс Метрики — общий с сайтом bukwosha.ru (src/config.mjs). */
export const YM_COUNTER_ID = 114364041;

/** Домен, на котором счётчик активен (совпадает с гейтом рекламы). */
const SITE_HOST = /(^|\.)bukwosha\.ru$/i;

declare global {
  interface Window {
    ym?: (
      counterId: number,
      action: 'init' | 'hit',
      ...args: unknown[]
    ) => void;
  }
}

/** Активна ли Метрика на этом хосте. */
export function isMetrikaHost(): boolean {
  return SITE_HOST.test(window.location.hostname);
}

/** Зарегистрировать просмотр маршрута SPA (только на домене сайта). */
export function metrikaHit(path: string): void {
  if (!isMetrikaHost()) return;
  window.ym?.(YM_COUNTER_ID, 'hit', path);
}
