import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { SUBSCRIPTION_CHECK_URL } from '../config';
import { reportError } from './errors';

/**
 * Подписка «Буквоша+». Оформляется на сайте (оплата ЮKassa), в игре только
 * проверяется: по коду/e-mail через check.php или по локальному кэшу.
 * Активна - реклама отключена, premium-игры открыты (см. index.tsx, AdBanner, ads.ts).
 *
 * Кэш в AsyncStorage: `@alphabet_subscription_active` ('1'|'0'),
 * `@alphabet_subscription_expires_at` (ms; 0 - срок не получен, доступа нет),
 * `@alphabet_subscription_code`, `@alphabet_subscription_email`.
 */

const ACTIVE_KEY = '@alphabet_subscription_active';
const EXPIRES_KEY = '@alphabet_subscription_expires_at';
const CODE_KEY = '@alphabet_subscription_code';
const EMAIL_KEY = '@alphabet_subscription_email';
const DEVICE_ID_KEY = '@alphabet_device_id';

/** Игра не ждёт сеть дольше - иначе меню стоит на старте. */
export const CHECK_TIMEOUT_MS = 5_000;
/** Сетевая проверка не чаще раза в 5 минут (фокус меню, возвраты из фона). */
export const CHECK_THROTTLE_MS = 5 * 60_000;

export type RestoreResult = 'active' | 'inactive' | 'error' | 'device_limit';

type Cache = {
  flag: boolean;
  expiresAt: number;
  code: string | null;
  email: string | null;
};

type ServerAnswer = { kind: 'ok'; access: boolean; expiresAt: number; error?: string } | { kind: 'error' };

let active = false;
let lastNetworkCheckAt = 0;
let inFlight: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function setActive(next: boolean): void {
  if (active === next) return;
  active = next;
  listeners.forEach((cb) => cb());
}

export function isSubscriptionActive(): boolean {
  return active;
}

export function subscribeSubscription(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Подписка активна - перерисовывает экран при смене статуса. */
export function useSubscriptionActive(): boolean {
  return useSyncExternalStore(subscribeSubscription, isSubscriptionActive, isSubscriptionActive);
}

function hasCredentials(cache: Cache): boolean {
  return Boolean(cache.code || cache.email);
}

/** Подписка действует только до срока из check.php. Без срока (0) доступа нет - не «навсегда». */
function isStillValid(flag: boolean, expiresAt: number): boolean {
  return flag && expiresAt > 0 && Date.now() < expiresAt;
}

async function readCache(): Promise<Cache> {
  try {
    const [flag, expires, code, email] = await Promise.all([
      AsyncStorage.getItem(ACTIVE_KEY),
      AsyncStorage.getItem(EXPIRES_KEY),
      AsyncStorage.getItem(CODE_KEY),
      AsyncStorage.getItem(EMAIL_KEY),
    ]);
    return {
      flag: flag === '1',
      expiresAt: parseInt(expires ?? '0', 10) || 0,
      code,
      email,
    };
  } catch {
    return { flag: false, expiresAt: 0, code: null, email: null };
  }
}

/**
 * Только локальный кэш, без сети. Вызывается до первого экрана, чтобы меню
 * не показало закрытые игры и рекламу на время сетевой проверки.
 */
export async function loadSubscriptionCache(): Promise<void> {
  const cache = await readCache();
  setActive(hasCredentials(cache) && isStillValid(cache.flag, cache.expiresAt));
}

async function askServer(body: { code: string; device_id?: string } | { email: string }): Promise<ServerAnswer> {
  // Адрес не задан (заглушка до развёртывания бэкенда) - сети нет, верим кэшу.
  if (!SUBSCRIPTION_CHECK_URL) return { kind: 'error' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await fetch(SUBSCRIPTION_CHECK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      reportError({
        message: 'subscription check: HTTP error',
        severity: 'warning',
        code: 'subscription-check-failed',
        context: { status: res.status },
      });
      return { kind: 'error' };
    }
    const data = (await res.json()) as {
      access?: unknown;
      expires_at?: unknown;
      error?: unknown;
    };
    if (typeof data.access !== 'boolean') return { kind: 'error' };
    const expiresAt = typeof data.expires_at === 'number' ? data.expires_at : 0;
    if (data.access && expiresAt <= 0) {
      // Сервер подтвердил доступ, но без срока: бессрочной подписки не существует
      reportError({
        message: 'subscription check: access without expires_at',
        severity: 'warning',
        code: 'subscription-no-expires',
      });
      return { kind: 'ok', access: false, expiresAt: 0 };
    }
    return {
      kind: 'ok',
      access: data.access,
      expiresAt,
      error: typeof data.error === 'string' ? data.error : undefined,
    };
  } catch (e) {
    reportError({
      message: 'subscription check: network error',
      severity: 'warning',
      code: controller.signal.aborted ? 'subscription-check-timeout' : 'subscription-check-failed',
      context: { error: e instanceof Error ? e.message : String(e) },
    });
    return { kind: 'error' };
  } finally {
    clearTimeout(timer);
  }
}

async function saveAnswer(answer: { access: boolean; expiresAt: number }): Promise<void> {
  await AsyncStorage.setItem(ACTIVE_KEY, answer.access ? '1' : '0');
  await AsyncStorage.setItem(EXPIRES_KEY, String(answer.expiresAt));
}

async function runCheck(): Promise<boolean> {
  const cache = await readCache();
  const body = cache.code ? { code: cache.code } : cache.email ? { email: cache.email } : null;
  if (!body) {
    setActive(false);
    return false;
  }

  // Кэш применяем сразу, не дожидаясь сети
  const cachedActive = isStillValid(cache.flag, cache.expiresAt);
  setActive(cachedActive);

  const answer = await askServer(body);
  // Сеть упала или сервер ошибся - верим кэшу, флаг не сбрасываем
  if (answer.kind === 'error') return cachedActive;

  await saveAnswer(answer);
  setActive(answer.access);
  return answer.access;
}

/**
 * Проверка подписки по сохранённому коду/e-mail. Сетевой запрос не чаще
 * раза в CHECK_THROTTLE_MS; параллельные вызовы делят один запрос.
 * Возвращает актуальный статус.
 */
export function checkSubscription(): Promise<boolean> {
  if (inFlight) return inFlight;
  const now = Date.now();
  if (lastNetworkCheckAt && now - lastNetworkCheckAt < CHECK_THROTTLE_MS) {
    return Promise.resolve(active);
  }
  lastNetworkCheckAt = now;
  inFlight = runCheck().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/**
 * device_id — UUID для привязки подписки к устройству. Генерируется один раз,
 * хранится в AsyncStorage. При активации кода отправляется на сервер; сервер
 * проверяет, что устройство ещё не зарегистрировано и лимит не исчерпан.
 */
async function getDeviceId(): Promise<string> {
  try {
    let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      // Генерируем UUID v4
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
              const r = (Math.random() * 16) | 0;
              const v = c === 'x' ? r : (r & 0x3) | 0x8;
              return v.toString(16);
            });
      await AsyncStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

/**
 * Ввод кода из письма («Восстановить подписку»). Код сохраняется только при
 * успешной проверке; при `inactive`/`error` кэш не меняется.
 * Отправляет device_id на сервер для привязки устройства к подписке.
 * Если лимит устройств исчерпан — возвращает 'device_limit'.
 */
export async function restoreSubscriptionByCode(rawCode: string): Promise<RestoreResult> {
  const code = rawCode.trim();
  if (!code) return 'inactive';

  const deviceId = await getDeviceId();
  const answer = await askServer({ code, device_id: deviceId });
  if (answer.kind === 'error') return 'error';
  if (!answer.access) {
    return answer.error === 'device_limit' ? 'device_limit' : 'inactive';
  }

  await AsyncStorage.setItem(CODE_KEY, code);
  await saveAnswer(answer);
  setActive(true);
  return 'active';
}
