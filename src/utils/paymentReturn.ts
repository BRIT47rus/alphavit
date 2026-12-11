import { Platform } from 'react-native';
import { PAYMENT_CLAIM_URL } from '../config';
import { restoreSubscriptionByCode } from './subscription';

export type PaymentReturnResult = 'none' | 'active' | 'pending' | 'canceled' | 'error';

const POLL_INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 20;

type ClaimAnswer = { status: 'paid'; code: string } | { status: 'pending' | 'canceled' };

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function claim(ref: string): Promise<ClaimAnswer | 'not_found' | 'error'> {
  try {
    const res = await fetch(PAYMENT_CLAIM_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref }),
    });
    if (res.status === 404) return 'not_found';
    if (!res.ok) return 'error';
    const data = (await res.json()) as ClaimAnswer;
    if (data.status === 'paid' && typeof data.code === 'string') return data;
    if (data.status === 'pending' || data.status === 'canceled') return data;
    return 'error';
  } catch {
    return 'error';
  }
}

/**
 * Возврат с оплаты ЮKassa: адрес игры содержит ?ref=… Игра забирает код у сервера
 * и включает подписку сама. Только веб: в приложении ref не приходит.
 */
export async function activateFromPaymentReturn(): Promise<PaymentReturnResult> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'none';

  const ref = new URLSearchParams(window.location.search).get('ref');
  if (!ref || !/^[0-9a-f]{32,64}$/i.test(ref)) return 'none';

  window.history.replaceState(null, '', window.location.pathname);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const answer = await claim(ref.toLowerCase());
    if (answer === 'not_found' || answer === 'error') return 'error';
    if (answer.status === 'canceled') return 'canceled';
    if (answer.status === 'paid') {
      const result = await restoreSubscriptionByCode(answer.code);
      if (result === 'active') return 'active';
      // device_limit при возврате с оплаты — это аномалия (только что оплатил).
      // Всё равно не активируем, но возвращаем 'error' — не 'active'.
      return 'error';
    }
    await wait(POLL_INTERVAL_MS);
  }
  return 'pending';
}
