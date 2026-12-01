import AsyncStorage from '@react-native-async-storage/async-storage';
import { RATING_URL, TRIAL_REQUEST_URL } from '../config';

/**
 * Пробный период «Буквоша+» за оценку сайта (только веб, Яндекс Браузер).
 * Честного способа проверить оценку у нас нет: отзыв уходит на модерацию и
 * виден только в Яндексе. Поэтому ребёнку/родителю дают 7 дней по e-mail:
 * код приходит на почту, дальше - обычная активация (restoreSubscriptionByCode).
 * Один пробный период на e-mail - решает бэкенд (ответ 409 → used).
 */

export const TRIAL_STATE_KEY = '@alphabet_trial_state';

/** dismissed - «Не сейчас»; claimed - пробный период активирован. */
export type TrialState = 'dismissed' | 'claimed';

export type TrialRequestResult = 'sent' | 'used' | 'error';

/** Таймаут запроса кода - как у проверки подписки (5 с). */
const REQUEST_TIMEOUT_MS = 5_000;

export function isYandexBrowserUA(userAgent: string): boolean {
  return /YaBrowser/i.test(userAgent);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export type TrialOfferInput = {
  isWeb: boolean;
  userAgent: string;
  subscriptionActive: boolean;
  state: TrialState | null;
};

/**
 * Показывать ли плашку. Выключена, пока не заданы адреса бэкенда и оценки,
 * вне веба, не в Яндекс Браузере, у уже подписанных и после «Не сейчас»/активации.
 */
export function isTrialOfferVisible(input: TrialOfferInput): boolean {
  if (!TRIAL_REQUEST_URL || !RATING_URL) return false;
  if (!input.isWeb) return false;
  if (!isYandexBrowserUA(input.userAgent)) return false;
  if (input.subscriptionActive) return false;
  return input.state === null;
}

export async function readTrialState(): Promise<TrialState | null> {
  try {
    const value = await AsyncStorage.getItem(TRIAL_STATE_KEY);
    return value === 'dismissed' || value === 'claimed' ? value : null;
  } catch {
    return null;
  }
}

export async function saveTrialState(state: TrialState): Promise<void> {
  try {
    await AsyncStorage.setItem(TRIAL_STATE_KEY, state);
  } catch {
    // Не сохранили - плашка появится снова в следующий раз, это допустимо
  }
}

/** Запрос кода на e-mail. Бэкенд решает, был ли уже пробный период. */
export async function requestTrialCode(email: string): Promise<TrialRequestResult> {
  if (!TRIAL_REQUEST_URL) return 'error';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(TRIAL_REQUEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim() }),
      signal: controller.signal,
    });
    if (res.status === 409) return 'used';
    if (!res.ok) return 'error';
    const data = (await res.json()) as { sent?: unknown };
    return data.sent === true ? 'sent' : 'error';
  } catch {
    return 'error';
  } finally {
    clearTimeout(timer);
  }
}
