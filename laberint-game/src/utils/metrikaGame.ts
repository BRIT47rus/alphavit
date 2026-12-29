import { YM_COUNTER_ID } from './metrikaConfig';
import { isGameSite } from './rsyConfig';

type Tags = Record<string, string | boolean | number>;
type Tracker = (id: number, method: string, ...args: unknown[]) => void;

// В отчёты попадают только собственные маршруты. Параметры URL,
// раскладка конструктора и пользовательский ввод не нужны даже для первого hit.
const routes = new Set(['menu', 'maze', 'maze-run', 'letters', 'words', 'house', 'album', 'expedition']);
let currentRoute = 'index';
let previous = '';

function send(method: string, ...args: unknown[]) {
  if (!isGameSite()) return;
  try {
    (window as Window & { ym?: Tracker }).ym?.(YM_COUNTER_ID, method, ...args);
  } catch {
    // Блокировщик или сбой счётчика не влияет на игру.
  }
}

export function setMetrikaRoute(pathname: string) {
  const page = pathname.split(/[?#]/)[0].replace(/^\/(laberint\/)?/, '').split('/')[0];
  currentRoute = routes.has(page) ? page : 'index';
  if (!isGameSite()) return;
  const url = window.location.origin + '/laberint/' + (currentRoute === 'index' ? '' : currentRoute);
  if (previous === url) return;
  send('hit', url, { title: 'Лабиринты · ' + currentRoute, referer: previous });
  previous = url;
}

export function ymReachGoal(goal: string, params: Tags = {}) {
  send('reachGoal', goal, { game: 'laberint', route: currentRoute, ...params });
}

export function ymGameStart(params?: Tags) {
  ymReachGoal('game_start', params);
}

export function ymGameWin(params?: Tags) {
  ymReachGoal('game_win', params);
}
