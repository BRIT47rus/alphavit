/**
 * Проверка подписки «Буквоша+» (utils/subscription.ts): кэш, check.php,
 * сбой сети, троттлинг, восстановление по коду.
 */
import type AsyncStorageType from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../config', () => ({ SUBSCRIPTION_CHECK_URL: 'https://test.local/payment/check.php' }));
jest.mock('./errors', () => ({ reportError: jest.fn() }));

type Sub = typeof import('./subscription');

const URL = 'https://test.local/payment/check.php';
const DAY = 24 * 60 * 60 * 1000;

let sub: Sub;
let storage: typeof AsyncStorageType;
const fetchMock = jest.fn();

function answer(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

async function seed(values: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(values)) {
    await storage.setItem(key, value);
  }
}

async function stored(key: string): Promise<string | null> {
  return storage.getItem(key);
}

beforeEach(async () => {
  jest.resetModules();
  jest.clearAllMocks();
  storage = require('@react-native-async-storage/async-storage');
  await storage.clear();
  sub = require('./subscription');
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

describe('loadSubscriptionCache — кэш без сети', () => {
  it('активная и не истёкшая подписка с кодом → true, сети нет', async () => {
    await seed({
      '@alphabet_en_subscription_active': '1',
      '@alphabet_en_subscription_expires_at': String(Date.now() + DAY),
      '@alphabet_en_subscription_code': 'ABC123',
    });
    await sub.loadSubscriptionCache();
    expect(sub.isSubscriptionActive()).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('истёкшая подписка → false даже с флагом «1»', async () => {
    await seed({
      '@alphabet_en_subscription_active': '1',
      '@alphabet_en_subscription_expires_at': String(Date.now() - 1000),
      '@alphabet_en_subscription_code': 'ABC123',
    });
    await sub.loadSubscriptionCache();
    expect(sub.isSubscriptionActive()).toBe(false);
  });

  it('без кода и e-mail → false', async () => {
    await seed({ '@alphabet_en_subscription_active': '1' });
    await sub.loadSubscriptionCache();
    expect(sub.isSubscriptionActive()).toBe(false);
  });
});

describe('checkSubscription — проверка при входе', () => {
  it('кэш активен, сеть упала → true (ребёнок не теряет подписку из-за Wi-Fi)', async () => {
    await seed({
      '@alphabet_en_subscription_active': '1',
      '@alphabet_en_subscription_expires_at': String(Date.now() + DAY),
      '@alphabet_en_subscription_code': 'ABC123',
    });
    await sub.loadSubscriptionCache();
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await sub.checkSubscription()).toBe(true);
    expect(await stored('@alphabet_en_subscription_active')).toBe('1');
  });

  it('кэш истёк, check.php access: true → true, expires_at сохранён', async () => {
    const expires = Date.now() + 30 * DAY;
    await seed({
      '@alphabet_en_subscription_active': '0',
      '@alphabet_en_subscription_code': 'ABC123',
    });
    fetchMock.mockResolvedValueOnce(answer({ access: true, expires_at: expires }));
    expect(await sub.checkSubscription()).toBe(true);
    expect(sub.isSubscriptionActive()).toBe(true);
    expect(await stored('@alphabet_en_subscription_active')).toBe('1');
    expect(await stored('@alphabet_en_subscription_expires_at')).toBe(String(expires));
    expect(fetchMock).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ code: 'ABC123' }) }),
    );
  });

  it('check.php access: false → false и флаг сбрасывается в «0»', async () => {
    await seed({
      '@alphabet_en_subscription_active': '1',
      '@alphabet_en_subscription_expires_at': String(Date.now() + DAY),
      '@alphabet_en_subscription_code': 'ABC123',
    });
    await sub.loadSubscriptionCache();
    fetchMock.mockResolvedValueOnce(answer({ access: false }));
    expect(await sub.checkSubscription()).toBe(false);
    expect(sub.isSubscriptionActive()).toBe(false);
    expect(await stored('@alphabet_en_subscription_active')).toBe('0');
  });

  it('HTTP 500 → верим кэшу, флаг не трогаем', async () => {
    await seed({
      '@alphabet_en_subscription_active': '1',
      '@alphabet_en_subscription_expires_at': String(Date.now() + DAY),
      '@alphabet_en_subscription_code': 'ABC123',
    });
    await sub.loadSubscriptionCache();
    fetchMock.mockResolvedValueOnce(answer({}, 500));
    expect(await sub.checkSubscription()).toBe(true);
    expect(await stored('@alphabet_en_subscription_active')).toBe('1');
  });

  it('нет кода и e-mail → false без сетевого запроса', async () => {
    expect(await sub.checkSubscription()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('по e-mail, если кода нет: тело запроса содержит email', async () => {
    await seed({ '@alphabet_en_subscription_email': 'parent@example.ru' });
    fetchMock.mockResolvedValueOnce(answer({ access: true, expires_at: Date.now() + DAY }));
    expect(await sub.checkSubscription()).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({ body: JSON.stringify({ email: 'parent@example.ru' }) }),
    );
  });

  it('троттлинг: повторные вызовы в течение 5 минут не ходят в сеть', async () => {
    await seed({ '@alphabet_en_subscription_code': 'ABC123' });
    fetchMock.mockResolvedValue(answer({ access: true }));
    await sub.checkSubscription();
    await sub.checkSubscription();
    await Promise.all([sub.checkSubscription(), sub.checkSubscription()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('срок подписки: без expires_at доступа нет', () => {
  it('access: true без expires_at → false, флаг «0», reportError subscription-no-expires', async () => {
    const { reportError } = require('./errors');
    await seed({ '@alphabet_en_subscription_code': 'ABC123' });
    fetchMock.mockResolvedValueOnce(answer({ access: true }));
    expect(await sub.checkSubscription()).toBe(false);
    expect(sub.isSubscriptionActive()).toBe(false);
    expect(await stored('@alphabet_en_subscription_active')).toBe('0');
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ code: 'subscription-no-expires' }));
  });

  it('access: true с expires_at = 0 → тоже false (не «навсегда»)', async () => {
    await seed({ '@alphabet_en_subscription_code': 'ABC123' });
    fetchMock.mockResolvedValueOnce(answer({ access: true, expires_at: 0 }));
    expect(await sub.checkSubscription()).toBe(false);
  });

  it('кэш с флагом «1» и сроком 0 (старая бессрочная запись) → false без сети', async () => {
    await seed({
      '@alphabet_en_subscription_active': '1',
      '@alphabet_en_subscription_expires_at': '0',
      '@alphabet_en_subscription_code': 'ABC123',
    });
    await sub.loadSubscriptionCache();
    expect(sub.isSubscriptionActive()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('восстановление по коду без expires_at → inactive, код не сохраняется', async () => {
    fetchMock.mockResolvedValueOnce(answer({ access: true }));
    expect(await sub.restoreSubscriptionByCode('XYZ789')).toBe('inactive');
    expect(await stored('@alphabet_en_subscription_code')).toBeNull();
  });
});

describe('restoreSubscriptionByCode — ввод кода', () => {
  it('код верный → активна, код сохранён', async () => {
    fetchMock.mockResolvedValueOnce(answer({ access: true, expires_at: Date.now() + DAY }));
    expect(await sub.restoreSubscriptionByCode('  XYZ789 ')).toBe('active');
    expect(sub.isSubscriptionActive()).toBe(true);
    expect(await stored('@alphabet_en_subscription_code')).toBe('XYZ789');
  });

  it('код неверный → inactive, кэш не меняется', async () => {
    fetchMock.mockResolvedValueOnce(answer({ access: false }));
    expect(await sub.restoreSubscriptionByCode('NOPE')).toBe('inactive');
    expect(sub.isSubscriptionActive()).toBe(false);
    expect(await stored('@alphabet_en_subscription_code')).toBeNull();
  });

  it('сеть упала → error, ничего не сохранено', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await sub.restoreSubscriptionByCode('XYZ789')).toBe('error');
    expect(await stored('@alphabet_en_subscription_code')).toBeNull();
  });
});
