/**
 * Живая сессия комнаты: polling + отправка штрихов пачками.
 *
 * Логика отправки: пока палец ведёт линию, точки копятся и уходят пачкой
 * каждые ~110 мс (а не по одной) — друзьям приходит плавно и не грузит
 * хостинг. Хвост штриха всегда досылается при отрыве пальца.
 *
 * Логика приёма: long-poll «держит» запрос на сервере и отвечает сразу,
 * как только кто-то что-то изменил. Если хостинг режет долгие запросы,
 * после двух сбоев сессия сама переходит на короткий опрос.
 */

import { actRoom, ApiError, LONG_POLL_MS, pollRoom } from './api';
import type { ActPayload } from './api';
import type { RoomCreds, RoomEvent, RoomView } from './types';

type Meta = { tool: 'brush' | 'eraser'; color: string; size: number };

interface PendingStroke {
  meta: Meta;
  points: Array<[number, number] | [number, number, number]>;
  done: boolean;
}

export interface SessionHandlers {
  onView: (view: RoomView) => void;
  onEvents: (events: RoomEvent[]) => void;
  onStatus: (connected: boolean) => void;
  onFatal: (message: string) => void;
}

const FLUSH_MS = 110;

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(finish, ms);
    function finish() {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    }
    signal?.addEventListener('abort', finish, { once: true });
  });
}

export class RoomSession {
  private creds: RoomCreds;
  private handlers: SessionHandlers;
  private since = 0;
  private waitMs = LONG_POLL_MS;
  private failures = 0;
  private connected = false;
  private stopped = false;
  private paused = false;
  private abort: AbortController | null = null;
  private flushTimer: number | null = null;
  private pending = new Map<string, PendingStroke>();
  private sending = false;
  private lastViewVersion = -1;

  constructor(creds: RoomCreds, handlers: SessionHandlers) {
    this.creds = creds;
    this.handlers = handlers;
  }

  start(): void {
    this.stopped = false;
    this.flushTimer = window.setInterval(() => void this.flush(), FLUSH_MS);
    void this.loop();
  }

  stop(): void {
    this.stopped = true;
    this.abort?.abort();
    this.abort = null;
    if (this.flushTimer !== null) {
      window.clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    this.pending.clear();
  }

  /** Вкладка спряталась — не жжём запросы. */
  pause(): void {
    this.paused = true;
    this.abort?.abort();
    this.abort = null;
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    if (!this.stopped) void this.loop();
  }

  // ─── Отправка ─────────────────────────────────────────────

  beginStroke(sid: string, meta: Meta): void {
    this.pending.set(sid, { meta, points: [], done: false });
  }

  pushPoints(sid: string, points: Array<[number, number] | [number, number, number]>): void {
    const entry = this.pending.get(sid);
    if (!entry) return;
    for (const point of points) entry.points.push(point);
    if (entry.points.length >= 70) void this.flush();
  }

  endStroke(sid: string): void {
    const entry = this.pending.get(sid);
    if (!entry) return;
    entry.done = true;
    void this.flush();
  }

  private async flush(): Promise<void> {
    if (this.sending || this.paused || this.stopped) return;
    if (this.pending.size === 0) return;

    this.sending = true;
    try {
      for (const [sid, entry] of [...this.pending]) {
        if (entry.points.length === 0 && !entry.done) continue;
        const points = entry.points.splice(0, 70);
        const done = entry.done && entry.points.length === 0;

        try {
          await actRoom(this.creds, {
            action: 'stroke',
            sid,
            tool: entry.meta.tool,
            color: entry.meta.color,
            size: entry.meta.size,
            points,
            done,
          });
        } catch {
          // Сбой сети: точки вернём в очередь (не теряем рисунок).
          entry.points.unshift(...points);
          return;
        }

        if (done) this.pending.delete(sid);
      }
    } finally {
      this.sending = false;
    }
  }

  send(payload: ActPayload): Promise<void> {
    return actRoom(this.creds, payload)
      .then(() => undefined)
      .catch(() => undefined);
  }

  // ─── Приём ────────────────────────────────────────────────

  private async loop(): Promise<void> {
    while (!this.stopped && !this.paused) {
      const controller = new AbortController();
      this.abort = controller;
      let view: RoomView | null = null;

      try {
        view = await pollRoom(this.creds, this.since, this.waitMs, controller.signal);
      } catch (error) {
        if (this.stopped || this.paused) return;

        if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
          this.handlers.onFatal(
            error.status === 404
              ? 'Комната закрылась — она живёт, пока в ней кто-то есть.'
              : 'Вы больше не в этой комнате.'
          );
          return;
        }

        this.failures += 1;
        if (this.failures >= 2 && this.waitMs > 0) {
          // Хостинг не любит долгие запросы — переходим на короткий опрос.
          this.waitMs = 0;
        }
        if (this.connected) {
          this.connected = false;
          this.handlers.onStatus(false);
        }
        await delay(Math.min(4000, 600 * this.failures), this.abort?.signal);
        continue;
      }

      if (this.stopped || this.paused) return;

      if (!this.connected) {
        this.connected = true;
        this.handlers.onStatus(true);
      }
      this.failures = 0;

      const isFull = view.full !== null;
      if (view.lastEventId !== this.since || isFull) {
        this.since = view.lastEventId;
        this.lastViewVersion = view.version;
        this.handlers.onView(view);
        if (view.events.length > 0) this.handlers.onEvents(view.events);
      } else if (view.version !== this.lastViewVersion) {
        this.lastViewVersion = view.version;
        this.handlers.onView(view);
      }

      // Короткий опрос: даём пальцу время, чтобы не крутиться в цикле.
      if (this.waitMs === 0) {
        await delay(450, this.abort?.signal);
      }
    }
  }
}
