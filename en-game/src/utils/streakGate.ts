export type StreakPhase = 'unknown' | 'open' | 'idle';

let phase: StreakPhase = 'unknown';
const listeners = new Set<() => void>();

/**
 * Фаза ежедневной награды «С возвращением!» (index.tsx):
 * unknown - решение ещё не принято; open - модалка открыта; idle - награды нет или закрыта.
 * Нужна OrientationHint (глобальный слой), чтобы не перекрывать награду подсказкой.
 */
export function setStreakPhase(next: StreakPhase): void {
  if (next === phase) return;
  phase = next;
  listeners.forEach((listener) => listener());
}

export function getStreakPhase(): StreakPhase {
  return phase;
}

export function subscribeStreakPhase(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
