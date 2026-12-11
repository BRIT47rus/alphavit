import { Platform } from 'react-native';

const AUTH_BASE = 'https://bukwosha.ru/auth';
const STATUS_URL = `${AUTH_BASE}/status.php`;
const PROGRESS_URL = `${AUTH_BASE}/progress.php`;
const LOGOUT_URL = `${AUTH_BASE}/logout.php`;
const DELETE_URL = `${AUTH_BASE}/delete.php`;
const STATUS_TTL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 5_000;

export type WebsiteAccountStatus = {
  available: boolean;
  reachable: boolean;
  authenticated: boolean;
  csrf: string | null;
  accountKey: string | null;
};

export type WebsiteSaveSnapshot = {
  v: number;
  savedAt: number;
  resetAt?: number;
  data: Record<string, string>;
};

let cachedStatus: WebsiteAccountStatus | null = null;
let cachedAt = 0;
let statusRequest: Promise<WebsiteAccountStatus> | null = null;

/** Website login is only enabled on the direct first-party game domain. */
export function isDirectBukwoshaGameWeb(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return window.location.hostname.toLowerCase() === 'game.bukwosha.ru' && window.parent === window;
}

async function fetchJson(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function getWebsiteAccountStatus(force = false): Promise<WebsiteAccountStatus> {
  if (!isDirectBukwoshaGameWeb()) {
    return { available: false, reachable: false, authenticated: false, csrf: null, accountKey: null };
  }
  if (!force && cachedStatus && Date.now() - cachedAt < STATUS_TTL_MS) return cachedStatus;
  if (statusRequest) return statusRequest;

  statusRequest = (async () => {
    try {
      const response = await fetchJson(STATUS_URL);
      if (!response.ok) throw new Error(`Account status HTTP ${response.status}`);
      const body = (await response.json()) as {
        authenticated?: unknown;
        csrf?: unknown;
        account_key?: unknown;
      };
      const next: WebsiteAccountStatus = {
        available: true,
        reachable: true,
        authenticated: body.authenticated === true,
        csrf: typeof body.csrf === 'string' ? body.csrf : null,
        accountKey: typeof body.account_key === 'string' ? body.account_key : null,
      };
      cachedStatus = next;
      cachedAt = Date.now();
      return next;
    } catch {
      const unavailable = { available: true, reachable: false, authenticated: false, csrf: null, accountKey: null };
      cachedStatus = null;
      cachedAt = 0;
      return unavailable;
    } finally {
      statusRequest = null;
    }
  })();
  return statusRequest;
}

export function startYandexLogin(returnTo: 'site' | 'game' = 'game'): void {
  if (!isDirectBukwoshaGameWeb()) return;
  window.location.assign(`${AUTH_BASE}/yandex/start.php?return_to=${returnTo}`);
}

export async function readWebsiteProgress(): Promise<WebsiteSaveSnapshot | null> {
  const status = await getWebsiteAccountStatus();
  if (!status.available || !status.authenticated) {
    if (status.available && !status.reachable) throw new Error('Website account status unavailable');
    return null;
  }
  const response = await fetchJson(PROGRESS_URL);
  if (response.status === 401) {
    cachedStatus = { available: true, reachable: true, authenticated: false, csrf: null, accountKey: null };
    cachedAt = Date.now();
    return null;
  }
  if (!response.ok) throw new Error(`Progress read HTTP ${response.status}`);
  const body = (await response.json()) as { snapshot?: unknown };
  if (body.snapshot == null) return null;
  if (!body.snapshot || typeof body.snapshot !== 'object') throw new Error('Invalid progress snapshot');
  const snapshot = body.snapshot as Partial<WebsiteSaveSnapshot>;
  if (typeof snapshot.savedAt !== 'number' || !snapshot.data || typeof snapshot.data !== 'object') {
    throw new Error('Invalid progress snapshot');
  }
  return {
    v: typeof snapshot.v === 'number' ? snapshot.v : 1,
    savedAt: snapshot.savedAt,
    resetAt: typeof snapshot.resetAt === 'number' ? snapshot.resetAt : undefined,
    data: Object.fromEntries(
      Object.entries(snapshot.data).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    ),
  };
}

export async function writeWebsiteProgress(snapshot: WebsiteSaveSnapshot): Promise<number> {
  const status = await getWebsiteAccountStatus();
  if (!status.authenticated || !status.csrf) throw new Error('Website account is not signed in');
  const response = await fetchJson(PROGRESS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Bukwosha-CSRF': status.csrf,
    },
    body: JSON.stringify(snapshot),
  });
  if (response.status === 401) {
    cachedStatus = { available: true, reachable: true, authenticated: false, csrf: null, accountKey: null };
    cachedAt = Date.now();
    throw new Error('Website account session expired');
  }
  if (!response.ok) throw new Error(`Progress save HTTP ${response.status}`);
  const body = (await response.json()) as { savedAt?: unknown };
  if (typeof body.savedAt !== 'number') throw new Error('Progress save response invalid');
  return body.savedAt;
}

export async function logoutWebsiteAccount(): Promise<void> {
  const status = await getWebsiteAccountStatus(true);
  if (!status.authenticated || !status.csrf) return;
  const response = await fetchJson(LOGOUT_URL, {
    method: 'POST',
    headers: { 'X-Bukwosha-CSRF': status.csrf },
  });
  if (!response.ok) throw new Error(`Logout HTTP ${response.status}`);
  cachedStatus = { available: true, reachable: true, authenticated: false, csrf: null, accountKey: null };
  cachedAt = Date.now();
}

export async function deleteWebsiteAccount(): Promise<void> {
  const status = await getWebsiteAccountStatus(true);
  if (!status.authenticated || !status.csrf) throw new Error('Website account is not signed in');
  const response = await fetchJson(DELETE_URL, {
    method: 'POST',
    headers: { 'X-Bukwosha-CSRF': status.csrf },
  });
  if (!response.ok) throw new Error(`Account deletion HTTP ${response.status}`);
  cachedStatus = { available: true, reachable: true, authenticated: false, csrf: null, accountKey: null };
  cachedAt = Date.now();
}

/** Call after returning from the top-level Yandex OAuth redirect. */
export function clearWebsiteAccountCache(): void {
  cachedStatus = null;
  cachedAt = 0;
  statusRequest = null;
}
