import AsyncStorage from '@react-native-async-storage/async-storage';
import { scheduleCloudSync } from './cloudSave';

const STAR_REWARD_COOLDOWN_KEY = '@alphabet_star_reward_cooldown';

// ─── Настройки награды ──────────────────────────────────
export const STAR_REWARD_VALUE = 5; // +5 ⭐ за видео
export const STAR_REWARD_COOLDOWN_MS = 60 * 1000; // 1 минута (2026-11-11, было 30 минут)

/**
 * Проверяет, доступна ли награда за просмотр видео.
 * Возвращает { available, remainingMs } - если available=false,
 * remainingMs показывает, сколько миллисекунд осталось ждать.
 *
 * Миграция старого кулдауна (2026-11-11): в ключе хранится timestamp
 * ПОСЛЕДНЕГО ЗАБРАННОГО НАГРАД (`markStarRewardClaimed`), а не время
 * разблокировки, поэтому остаток всегда считается от текущего порога
 * STAR_REWARD_COOLDOWN_MS. Старые 30-минутные записи автоматически
 * дают remaining ≤ 60 с - специальные миграции не требуется.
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
  scheduleCloudSync();
}

/** Форматирует остаток времени: «45 с.» / «1 ч. 5 мин.» (кулдаун 2026-11-11 - 1 минута). */
export function formatCooldown(ms: number): string {
  if (ms <= 0) return '';
  const totalSeconds = Math.ceil(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds} с.`;
  const hours = Math.floor(totalSeconds / 60);
  const remMin = totalSeconds % 60;
  if (remMin === 0) return `${hours} ч.`;
  return `${hours} ч. ${remMin} мин.`;
}
