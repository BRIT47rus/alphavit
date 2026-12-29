import AsyncStorage from '@react-native-async-storage/async-storage';
import { collectPaws, type PreviousStreak } from '../data/kittenCollection';

export const DAILY_PAWS_KEY = '@laberint_daily_paws';

export async function loadDailyPaws(streak: PreviousStreak): Promise<string[]> {
  let saved: unknown;
  try {
    const raw = await AsyncStorage.getItem(DAILY_PAWS_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {}
  return collectPaws(saved, streak);
}

export async function earnDailyPaw(day: string, previous: PreviousStreak) {
  const paws = await loadDailyPaws(previous);
  const result = collectPaws(paws, previous, day);
  try { await AsyncStorage.setItem(DAILY_PAWS_KEY, JSON.stringify(result)); } catch {}
  return result.length;
}
