import AsyncStorage from '@react-native-async-storage/async-storage';

const STAR_REWARD_COOLDOWN_KEY = '@alphabet_star_reward_cooldown';

// ─── Настройки награды ──────────────────────────────────
export const STAR_REWARD_VALUE = 5; // +5 ⭐ за видео
export const STAR_REWARD_COOLDOWN_MS = 30 * 60 * 1000; // 30 минут

/**
 * Проверяет, доступна ли награда за просмотр видео.
 * Возвращает { available, remainingMs } — если available=false,
 * remainingMs показывает, сколько миллисекунд осталось ждать.
 */
export async function getStarRewardStatus(): Promise<{
  available: boolean;
  remainingMs: number;
}> {
  try {
    const raw = await AsyncStorage.getItem(STAR_REWARD_COOLDOWN_KEY);
    if (!raw) return { available: true, remainingMs: 0 };

    const lastClaim = parseInt(raw, 10);
    if (isNaN(lastClaim)) return { available: true, remainingMs: 0 };

    const elapsed = Date.now() - lastClaim;
    if (elapsed >= STAR_REWARD_COOLDOWN_MS) {
      return { available: true, remainingMs: 0 };
    }
    return {
      available: false,
      remainingMs: STAR_REWARD_COOLDOWN_MS - elapsed,
    };
  } catch {
    return { available: true, remainingMs: 0 };
  }
}

/** Отмечает, что награда за видео была получена */
export async function markStarRewardClaimed(): Promise<void> {
  await AsyncStorage.setItem(STAR_REWARD_COOLDOWN_KEY, Date.now().toString());
}

/** Форматирует остаток времени: "12 мин." / "1 ч. 5 мин." */
export function formatCooldown(ms: number): string {
  if (ms <= 0) return '';
  const totalMinutes = Math.ceil(ms / 60000);
  if (totalMinutes < 60) return `${totalMinutes} мин.`;
  const hours = Math.floor(totalMinutes / 60);
  const remMin = totalMinutes % 60;
  if (remMin === 0) return `${hours} ч.`;
  return `${hours} ч. ${remMin} мин.`;
}
