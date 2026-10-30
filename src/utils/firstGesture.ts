// ─────────────────────────────────────────────────────────
// «Первый тап уже был» — общий гейт звуков на монтировании.
//
// Правило проекта (AGENTS, «Детская доступность»): запуск приложения —
// молча, первый звук только по осознанному действию ребёнка.
//
// Замер 2026-10-30 (docs/startup-audio-fix.md): `router.prefetch` в меню
// (index.tsx греет чанки игровых экранов) на web МОНТИРУЕТ экраны, и их
// mount-эффекты («Собери слово…», задания и т.п.) начинают говорить при
// старте — без единого жеста. Лечится на источниках: любое место, которое
// может сработать при prefetch-монтировании, проверяет `hasUserGesture()`.
//
// «Первый тап» — ЛЮБОЙ тап/клавиша в приложении, а не ровно та кнопка,
// что запустила звук. Меню нельзя открыть без тапа, поэтому звуки на
// настоящих переходах между экранами всегда проходят.
// ─────────────────────────────────────────────────────────

/** 0 — жестов ещё не было; иначе — время первого жеста. */
let firstGestureAt = 0;

function markGesture(): void {
  if (firstGestureAt === 0) firstGestureAt = Date.now();
}

// Слушатели ставятся при первом import модуля (раньше любых эффектов экранов).
// window есть не всегда: на native его нет, а в jest-окружении он подменён
// без DOM-методов — потому дополнительная проверка на addEventListener.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pointerdown', markGesture, { passive: true });
  window.addEventListener('touchstart', markGesture, { passive: true });
  window.addEventListener('keydown', markGesture);
}

/**
 * true — приложение уже трогали (звук можно): настоящая навигация
 * (тап по кнопке меню) и последующие переходы всегда дают true.
 * false — звуков на монтировании быть не должно: prefetch-монтирование меню
 * разогреет чанки и экраны без ребёнка.
 *
 * На native prefetch-монтирований нет (нет async-чанков), экраны монтируются
 * только через навигацию (по тапу) — гейт всегда открыт.
 */
export function hasUserGesture(): boolean {
  if (firstGestureAt > 0) return true;
  // window без DOM-методов (jest) — как native: гейт открыт.
  return typeof window === 'undefined' || typeof window.addEventListener !== 'function';
}
