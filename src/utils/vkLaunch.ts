/**
 * Признак запуска как VK Mini App (`vk_app_id` в query/hash).
 *
 * Важно: SPA-роутер (expo-router) при переходе на игровой экран делает
 * pushState на `/study`, `/game` и т.п. и СБРАСЫВАЕТ query/hash запуска.
 * Если проверять `window.location` каждый раз заново, то после первого же
 * перехода `isVkPlatform()/isVkLaunch()` становится false: перестают
 * работать VK Storage (прогресс не уходит с vk.ru на Android, п. 2.3.8),
 * баннер и реклама VK. Поэтому запоминаем факт запуска один раз - при
 * загрузке модуля (и на всякий случай при первом вызове, если модуль
 * подгрузился позже).
 */
const VK_LAUNCH_RE = /(?:^|[?#&])vk_app_id=/;

let latchedVkLaunch = false;

export function hasVkLaunchParams(search: string, hash: string): boolean {
  return VK_LAUNCH_RE.test(search) || VK_LAUNCH_RE.test(hash);
}

/** Запомнить launch-параметры, если они есть в адресе (не сбрасывает true). */
export function rememberVkLaunch(search: string, hash: string): void {
  if (!latchedVkLaunch) latchedVkLaunch = hasVkLaunchParams(search, hash);
}

/** Был ли запуск из VK: флаг залипает на true на весь сеанс. */
export function isVkLaunchSession(): boolean {
  if (!latchedVkLaunch && typeof window !== 'undefined' && window.location) {
    rememberVkLaunch(window.location.search || '', window.location.hash || '');
  }
  return latchedVkLaunch;
}

// Фиксируем launch-параметры до того, как роутер успеет их стереть.
if (typeof window !== 'undefined' && window.location) {
  rememberVkLaunch(window.location.search || '', window.location.hash || '');
}

/** Только для тестов: сброс залипшего флага. */
export function __resetVkLaunchForTests(): void {
  latchedVkLaunch = false;
}
