import { Platform } from 'react-native';

import { YM_ALL_COUNTER_IDS } from './metrikaConfig';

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

/** Вызов метода во ВСЕ счётчики (основной + РСЯ-аудитории, см. metrikaConfig). */
function ymCall(method: string, ...args: unknown[]): void {
  const fn = ym();
  if (!fn) return;
  for (const id of YM_ALL_COUNTER_IDS) {
    try {
      fn(id, method, ...args);
    } catch {
      // статистика не должна ломать приложение
    }
  }
}

/** Текущий маршрут (ширина без параметров, без ведущего '/'): устанавливается
 * в _layout по pathname. Используется для целей - имя игрового маршрута. */
let currentRoute = '';

/** Просмотр экрана SPA-приложения: вызывать по каждому маршруту. */
/** Последний URL, за который уже отвечает Метрика (init или предыдущий хит). */
let lastHitUrl: string | null = null;

/** Просмотр экрана SPA: полный URL, referer - предыдущий экран игры.
 *  Первый вызов - текущая страница: init каждого счётчика её уже засчитал. */
export function ymHit(pathname: string): void {
  if (!ym()) return;
  const url = window.location.origin + pathname;
  if (lastHitUrl === null) {
    lastHitUrl = url;
    return;
  }
  if (url === lastHitUrl) return;
  const referer = lastHitUrl;
  lastHitUrl = url;
  ymCall('hit', url, { title: document.title, referer });
}

/** Тихий no-op без счётчика/окна; сохраняет актуальный маршрут для целей. */
export function setMetrikaRoute(pathname: string): void {
  currentRoute = pathname.replace(/^\//, '').split('/')[0] ?? '';
  ymHit(pathname);
}

/** Старт игрового маршрута (вход в игру). */
export function ymGameStart(): void {
  ymCall('reachGoal', 'game_start', { route: currentRoute });
}

/** Победа в игровом маршруте (вызывать из handleWin экранов игр). */
export function ymGameWin(): void {
  ymCall('reachGoal', 'game_win', { route: currentRoute });
}

/** Кастомная цель (reachGoal) с произвольным именем - например
 *  open_coloring / finish_coloring экрана «Раскраски». Цели создаются
 *  в интерфейсе Метрики; без счётчика (натив/локально) - тихий no-op. */
export function ymReachGoal(goal: string, params?: Record<string, unknown>): void {
  ymCall('reachGoal', goal, params ?? {});
}
