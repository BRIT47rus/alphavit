import { hasRouteWarmSet, isRoutePreloaded } from './mediaPreloader';

// Оверлей загрузки игры (GameLoadingOverlay, _layout) снимается ПОСЛЕ эффектов
// экрана под ним: экран монтируется раньше, чем закроется гейт. Задание
// (голос буквы) не должно звучать, пока ребёнок не видит поле - поэтому
// голос ждёт готовности маршрута.

const releasedRoutes = new Set<string>();
const listeners = new Set<() => void>();

function notify(): void {
  Array.from(listeners).forEach((listener) => listener());
}

/** _layout: оверлей маршрута снят (пакет готов или сработал потолок ожидания). */
export function releaseRouteGate(route: string): void {
  releasedRoutes.add(route);
  notify();
}

export function isRouteReady(route: string): boolean {
  return !hasRouteWarmSet(route) || isRoutePreloaded(route) || releasedRoutes.has(route);
}

/**
 * Вызывает fn, когда маршрут готов (сразу, если гейта нет). Возвращает отмену -
 * её звать при размонтировании экрана и смене задания, иначе голос дозвучит
 * на чужом экране.
 */
export function whenRouteReady(route: string, fn: () => void): () => void {
  if (isRouteReady(route)) {
    fn();
    return () => {};
  }
  let active = true;
  const check = () => {
    if (!active || !isRouteReady(route)) return;
    active = false;
    listeners.delete(check);
    fn();
  };
  listeners.add(check);
  return () => {
    active = false;
    listeners.delete(check);
  };
}
