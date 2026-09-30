import AsyncStorage from '@react-native-async-storage/async-storage';
import { getStars, spendStars } from './storage';

const SUBSCRIPTION_KEY = '@alphabet_subscription';
const UNLOCKS_KEY = '@alphabet_game_unlocks';

// ─── Список премиум-игр ─────────────────────────────────
// Эти игры недоступны без подписки или временного открытия
export const PREMIUM_GAMES: string[] = [
  'match3',
  'memory',
  'build-word',
  'missing-letter',
  'trace-letter',
];

// ─── Настройки цен ──────────────────────────────────────
export const STAR_UNLOCK_COST = 30; // Звёзд за одну игру
export const STAR_UNLOCK_DAYS = 3; // На сколько дней
export const SUBSCRIPTION_PRICE = 150; // Рублей
export const SUBSCRIPTION_DAYS = 3650; // ~10 лет (по сути, навсегда)

// ─── Типы ───────────────────────────────────────────────
type SubscriptionData = {
  isActive: boolean;
  purchasedAt?: string;
  expiresAt?: string;
};

type UnlocksMap = {
  [gameId: string]: number; // timestamp (ms), до которого открыта игра
};

// ─── Подписка ───────────────────────────────────────────
export async function getSubscription(): Promise<SubscriptionData> {
  try {
    const raw = await AsyncStorage.getItem(SUBSCRIPTION_KEY);
    if (!raw) return { isActive: false };
    const data: SubscriptionData = JSON.parse(raw);
    // Проверяем срок годности
    if (data.expiresAt && new Date(data.expiresAt) < new Date()) {
      await AsyncStorage.removeItem(SUBSCRIPTION_KEY);
      return { isActive: false };
    }
    return data;
  } catch {
    return { isActive: false };
  }
}

export async function activateSubscription(days: number = SUBSCRIPTION_DAYS): Promise<void> {
  const now = new Date();
  const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  await AsyncStorage.setItem(
    SUBSCRIPTION_KEY,
    JSON.stringify({
      isActive: true,
      purchasedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    } as SubscriptionData),
  );
}

/** Только для тестирования — сбросить подписку */
export async function resetSubscription(): Promise<void> {
  await AsyncStorage.removeItem(SUBSCRIPTION_KEY);
}

// ─── Временные открытия за звёзды ───────────────────────
export async function getUnlocks(): Promise<UnlocksMap> {
  try {
    const raw = await AsyncStorage.getItem(UNLOCKS_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/** Возвращает timestamp до которого открыта игра, или null */
export async function getGameUnlockExpiry(gameId: string): Promise<number | null> {
  const unlocks = await getUnlocks();
  const ts = unlocks[gameId];
  if (!ts) return null;
  if (ts < Date.now()) return null; // уже истёк
  return ts;
}

/** Проверяет, доступна ли игра (учитывает подписку и временное открытие) */
export async function isGameUnlocked(gameId: string): Promise<boolean> {
  if (!PREMIUM_GAMES.includes(gameId)) return true;

  const sub = await getSubscription();
  if (sub.isActive) return true;

  const expiry = await getGameUnlockExpiry(gameId);
  return expiry !== null;
}

/**
 * Открывает игру за звёзды.
 * Если игра уже открыта — продлевает срок от текущей даты окончания.
 */
export async function unlockGameWithStars(
  gameId: string,
): Promise<{ success: boolean; error?: string; expiresAt?: number }> {
  if (!PREMIUM_GAMES.includes(gameId)) {
    return { success: false, error: 'not_premium' };
  }

  const sub = await getSubscription();
  if (sub.isActive) {
    return { success: false, error: 'already_subscribed' };
  }

  const current = await getStars();
  if (current < STAR_UNLOCK_COST) {
    return { success: false, error: 'not_enough_stars' };
  }

  // Списываем звёзды
  await spendStars(STAR_UNLOCK_COST);

  const unlocks = await getUnlocks();
  const existingExpiry =
    unlocks[gameId] && unlocks[gameId] > Date.now() ? unlocks[gameId] : Date.now();
  const newExpiry = existingExpiry + STAR_UNLOCK_DAYS * 24 * 60 * 60 * 1000;
  unlocks[gameId] = newExpiry;

  await AsyncStorage.setItem(UNLOCKS_KEY, JSON.stringify(unlocks));

  return { success: true, expiresAt: newExpiry };
}

/** Форматирует дату окончания: "3 дня", "2 часа" */
export function formatUnlockTime(expiresAt: number): string {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'истёк';

  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

  if (days >= 1) return `${days} дн.`;
  if (hours >= 1) return `${hours} ч.`;
  return 'меньше часа';
}
