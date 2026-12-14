/**
 * HTTP-клиент API совместных игр.
 *
 * В бою API лежит рядом с игрой: /risuika/api/*.php (тот же домен, без CORS).
 * В разработке Vite проксирует /risuika/api на локальный `php -S`
 * (см. vite.config.ts) — поэтому адрес всегда один.
 */

import type { RoomCreds, RoomMode, RoomView } from './types';

/** В dev-сервере PHP однопоточный — длинный poll заблокировал бы всех,
 *  поэтому локально опрашиваем коротко, в бою — long-poll. */
export const LONG_POLL_MS = import.meta.env.DEV ? 0 : 2500;

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/risuika/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    credentials: 'omit',
  });

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const code =
      body && typeof body === 'object' && 'error' in body
        ? String((body as { error: unknown }).error)
        : `http_${response.status}`;
    throw new ApiError(response.status, code);
  }

  return body as T;
}

export interface JoinResult {
  ok: true;
  code: string;
  mode: RoomMode;
  you: {
    id: string;
    secret: string;
    name: string;
    color: string;
    avatar: string;
    isHost: boolean;
  };
}

export function createRoom(name: string, mode: RoomMode): Promise<JoinResult> {
  return request<JoinResult>('/create.php', {
    method: 'POST',
    body: JSON.stringify({ name, mode }),
  });
}

export function joinRoom(
  code: string,
  name: string,
  creds?: { playerId: string; secret: string }
): Promise<JoinResult> {
  return request<JoinResult>('/join.php', {
    method: 'POST',
    body: JSON.stringify({ code, name, ...(creds ?? {}) }),
  });
}

export function pollRoom(
  creds: RoomCreds,
  since: number,
  waitMs: number,
  signal?: AbortSignal
): Promise<RoomView> {
  const params = new URLSearchParams({
    code: creds.code,
    player: creds.playerId,
    secret: creds.secret,
    since: String(since),
    wait: String(waitMs),
  });
  return request<RoomView>(`/poll.php?${params.toString()}`, { signal });
}

export interface ActPayload {
  action:
    | 'stroke'
    | 'clear'
    | 'chat'
    | 'start'
    | 'next'
    | 'lock'
    | 'leave'
    | 'profile'
    | 'settimer'
    | 'finish';
  [key: string]: unknown;
}

export function actRoom(creds: RoomCreds, payload: ActPayload): Promise<{ ok: true; version: number }> {
  return request<{ ok: true; version: number }>('/act.php', {
    method: 'POST',
    body: JSON.stringify({
      code: creds.code,
      player: creds.playerId,
      secret: creds.secret,
      ...payload,
    }),
  });
}

/** Понятный ребёнку текст ошибки входа. */
export function joinErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'full':
        return 'В комнате уже 4 человека — мест нет.';
      case 'locked':
        return 'Хозяин закрыл комнату: новые игроки не заходят.';
      case 'not_found':
        return 'Такой комнаты нет. Проверьте ссылку.';
      case 'forbidden':
        return 'Это место занято другим игроком.';
      default:
        return 'Не получилось войти. Попробуйте ещё раз.';
    }
  }
  return 'Нет связи с игрой. Проверьте интернет.';
}
