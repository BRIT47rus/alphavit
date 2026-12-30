// ─────────────────────────────────────────────────────────
// «Первый тап уже был» - общий гейт звуков на монтировании.
//
// Правило проекта (AGENTS, «Детская доступность»): запуск приложения -
// молча, первый звук только по осознанному действию ребёнка.
//
// Замер 2026-10-30 (docs/startup-audio-fix.md): `router.prefetch` в меню
// (index.tsx греет чанки игровых экранов) на web МОНТИРУЕТ экраны, и их
// mount-эффекты («Собери слово…», задания и т.п.) начинают говорить при
// старте - без единого жеста. Лечится на источниках: любое место, которое
// может сработать при prefetch-монтировании, проверяет `hasUserGesture()`.
//
// Гейт - ПО МАРШРУТУ (2026-11-19, фантом в меню): «жест был когда-либо»
// открывал звук для всех смонтированных в фоне экранов. Теперь звук на
// маршруте разрешён, если маршрут открыт тапом (markRouteChanged) или
// ребёнок тапнул на нём самом. Prefetch-монтаж меню без жеста - молчит.
// ─────────────────────────────────────────────────────────

/** 0 - жестов ещё не было; иначе - время первого жеста (для меню: prefetch-лесенка). */
let firstGestureAt = 0;
/** Время последнего жеста - чтобы понять, что смена маршрута случилась по тапу. */
let lastGestureAt = 0;
/** Был ли жест на ТЕКУЩЕМ маршруте (сбрасывается при смене маршрута). */
let routeGesture = false;
/** Маршрут открыт тапом: переход по кнопке/карточке, жест был незадолго до смены. */
let routeArmed = false;
/** Путь текущего маршрута: меню («/») греет игровые экраны prefetch-ом - их звук закрыт. */
let currentPath: string | null = null;
// Одно продолжение озвученного раунда. За время похвалы окно тапа может закрыться.
let trainerDestination: string | null = null;
const MENU_PATH = '/';

export function continueTrainerVoice(from: string, to: string): void {
  if (currentPath === from && (from === '/trainer' || to === '/trainer') &&
      to !== MENU_PATH && hasUserGesture()) {
    trainerDestination = to;
  }
}

function hasDomGestures(): boolean {
  return typeof window !== 'undefined' && typeof window.addEventListener === 'function';
}

/** Окно между тапом и сменой маршрута: переход из меню ждёт голос до 1.5 с + фейд. */
const NAV_TAP_WINDOW_MS = 4000;

function markGesture(): void {
  const now = Date.now();
  if (firstGestureAt === 0) firstGestureAt = now;
  lastGestureAt = now;
  routeGesture = true;
}

/**
 * Смена маршрута (вызывает `_layout` по pathname). Раньше гейт был «жест был
 * когда-либо на этой загрузке страницы» - и любой отложенный или prefetch-
 * монтаж экрана звучал в меню после первого тапа там. Теперь:
 * - переход, открытый тапом (жест ≤ 4 с назад), - экран может говорить сразу;
 * - иначе экран молчит, пока ребёнок не тапнул на самом этом маршруте.
 */
export function markRouteChanged(pathname?: string): void {
  currentPath = pathname ?? null;
  routeArmed = (lastGestureAt > 0 && Date.now() - lastGestureAt <= NAV_TAP_WINDOW_MS)
    || (trainerDestination !== null && trainerDestination === currentPath);
  trainerDestination = null;
  routeGesture = false;
}

/** Был ли хоть один жест в приложении (кроме тапов, нужных для гейта маршрута). */
export function hasAnyGesture(): boolean {
  return firstGestureAt > 0;
}

/**
 * Звук самого меню («Нажми сюда»): разрешён после первого тапа в приложении.
 * Не путать с hasUserGesture: тот на меню всегда закрыт (см. ниже).
 */
export function hasMenuGesture(): boolean {
  if (!hasDomGestures()) return true;
  return firstGestureAt > 0;
}

// Слушатели ставятся при первом import модуля (раньше любых эффектов экранов).
// window есть не всегда: на native его нет, а в jest-окружении он подменён
// без DOM-методов - потому дополнительная проверка на addEventListener.
if (hasDomGestures()) {
  window.addEventListener('pointerdown', markGesture, { passive: true });
  window.addEventListener('touchstart', markGesture, { passive: true });
  window.addEventListener('keydown', markGesture);
}

/**
 * true - звук на текущем маршруте можно: маршрут открыт тапом или ребёнок
 * уже тапнул на нём. false - mount/отложенный звук не играет (prefetch-
 * монтирование, экран под стеком после ухода по тапу).
 *
 * На native prefetch-монтирований нет (нет async-чанков), экраны монтируются
 * только через навигацию (по тапу) - гейт всегда открыт.
 */
export function hasUserGesture(): boolean {
  // Меню: здесь греются игровые экраны (prefetch монтирует их без жеста на
  // своём маршруте). Тап в меню или вход в категорию не должен открывать их звук.
  if (currentPath === MENU_PATH) return false;
  // window без DOM-методов (jest) - как native: гейт открыт.
  if (!hasDomGestures()) return true;
  return routeArmed || routeGesture;
}
