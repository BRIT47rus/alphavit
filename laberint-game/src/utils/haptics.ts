import * as Haptics from 'expo-haptics';

// ─────────────────────────────────────────────────────────
// Единая вибрация «Лабиринтов»: настройка «Вибрация» в меню
// выключает её во всех экранах, а на вебе это тихий no-op
// (expo-haptics без поддержки - catch обязателен).
// ─────────────────────────────────────────────────────────

let enabled = true;

/** Применить настройку «Вибрация» (из параметров экрана). */
export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

export function haptic(kind: 'light' | 'success' | 'warning'): void {
  if (!enabled) return;
  const run = () => {
    if (kind === 'light') return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (kind === 'success') return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };
  run().catch(() => {});
}
