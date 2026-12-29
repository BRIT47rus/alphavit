import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Награда «+5 ⭐ за видео» (порт `adRewards.ts` корневой Буквоши).
 * Ключи - свои, `@laberint_*`: игры живут на одном домене, и общий
 * ключ делил бы кулдаун и звёзды с Буквошей.
 *
 * Звёзды за видео копятся отдельным счётчиком и прибавляются к звёздам
 * уровней (рейтинг 1–4 за слова) - они же идут в гардероб котика.
 */

const STAR_REWARD_COOLDOWN_KEY = '@laberint_star_reward_cooldown';
const VIDEO_STARS_KEY = '@laberint_video_stars';

export const STAR_REWARD_VALUE = 5;
/** Кулдаун между наградами - 1 минута (как в Буквоше). */
export const STAR_REWARD_COOLDOWN_MS = 60 * 1000;

/** Доступна ли награда и сколько ждать, если нет. */
export async function getStarRewardStatus(): Promise<{ available: boolean; remainingMs: number }> {
  try {
    const raw = await AsyncStorage.getItem(STAR_REWARD_COOLDOWN_KEY);
    if (!raw) return { available: true, remainingMs: 0 };
    const lastClaim = parseInt(raw, 10);
    if (isNaN(lastClaim)) return { available: true, remainingMs: 0 };
    const elapsed = Date.now() - lastClaim;
    if (elapsed >= STAR_REWARD_COOLDOWN_MS) return { available: true, remainingMs: 0 };
    return { available: false, remainingMs: STAR_REWARD_COOLDOWN_MS - elapsed };
  } catch {
    return { available: true, remainingMs: 0 };
  }
}

/** Отмечает получение награды (старт кулдауна). */
export async function markStarRewardClaimed(): Promise<void> {
  await AsyncStorage.setItem(STAR_REWARD_COOLDOWN_KEY, Date.now().toString());
}

/** Короткий таймер кулдауна на кнопке: «60с», «45с». */
export function formatShortTimer(ms: number): string {
  if (ms <= 0) return '0с';
  return `${Math.ceil(ms / 1000)}с`;
}

/** Звёзды, заработанные за видео. */
export async function loadVideoStars(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(VIDEO_STARS_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Прибавляет звёзды за видео и возвращает новый итог. */
export async function addVideoStars(count: number): Promise<number> {
  const next = (await loadVideoStars()) + count;
  await AsyncStorage.setItem(VIDEO_STARS_KEY, String(next));
  return next;
}
