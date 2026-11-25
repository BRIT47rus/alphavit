import { Platform } from 'react-native';

import { YM_COUNTER_ID } from './metrikaConfig';

/**
 * Яндекс.Метрика для game.bukwosha.ru (Expo web).
 *
 * SPA-архитектура: переходы между экранами/играми не перезагружают страницу,
 * поэтому код из `+html.tsx` видит только первый вход - в Метрике «только главная»
 * и один просмотр на визит. Вызываем `ym('hit')` по смене маршрута и кастомные
 * цели по старту/победам игр. На нативе и no-op: `window.ym` там нет.
 *
 * Стеблер (`window.ym` до загрузки скрипта) в `+html.tsx` запоминает вызовы
 * в очередь - предупреждения о том, что вызов сделан до инита, нет.
 */

type YandexMetrika = (id: number, method: string, ...args: unknown[]) => void;

function ym(): YandexMetrika | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const fn = (window as unknown as { ym?: YandexMetrika }).ym;
  return typeof fn === 'function' ? fn : null;
}

/** Текущий маршрут (ширина без параметров, без ведущего '/'): устанавливается
 * в _layout по pathname. Используется для целей - имя игрового маршрута. */
let currentRoute = '';

/** Просмотр экрана SPA-приложения: вызывать по каждому маршруту. */
export function ymHit(pathname: string): void {
  const fn = ym();
  if (!fn) return;
  try {
    fn(YM_COUNTER_ID, 'hit', pathname, {});
  } catch {
    // статистика не должна ломать приложение
  }
}

/** Тихий no-op без счётчика/окна; сохраняет актуальный маршрут для целей. */
export function setMetrikaRoute(pathname: string): void {
  currentRoute = pathname.replace(/^\//, '').split('/')[0] ?? '';
  ymHit(pathname);
}

/** Старт игрового маршрута (вход в игру). */
export function ymGameStart(): void {
  const fn = ym();
  if (!fn) return;
  try {
    fn(YM_COUNTER_ID, 'reachGoal', 'game_start', { route: currentRoute });
  } catch {
    // no-op
  }
}

/** Победа в игровом маршруте (вызывать из handleWin экранов игр). */
export function ymGameWin(): void {
  const fn = ym();
  if (!fn) return;
  try {
    fn(YM_COUNTER_ID, 'reachGoal', 'game_win', { route: currentRoute });
  } catch {
    // no-op
  }
}
