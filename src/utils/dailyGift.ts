import AsyncStorage from '@react-native-async-storage/async-storage';
import { scheduleCloudSync } from './cloudSave';

const DAILY_GIFT_KEY = '@alphabet_daily_gift';

// ─── Настройки ──────────────────────────────────────────
export const DAILY_GIFT_VALUE = 3; // +3 ⭐ за подарок

type GiftData = {
  lastDate: string; // YYYY-MM-DD - когда последний раз получали
};

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Проверяет, доступен ли ежедневный подарок.
 * Возвращает { available } - доступен ли сегодня.
 */
export async function getDailyGiftStatus(): Promise<{
  available: boolean;
}> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_GIFT_KEY);
    if (!raw) return { available: true };
    const data: GiftData = JSON.parse(raw);
    return { available: data.lastDate !== todayStr() };
  } catch {
    return { available: true };
  }
}

/** Отмечает, что подарок получен сегодня */
export async function markDailyGiftClaimed(): Promise<void> {
  const data: GiftData = { lastDate: todayStr() };
  await AsyncStorage.setItem(DAILY_GIFT_KEY, JSON.stringify(data));
  scheduleCloudSync();
}
