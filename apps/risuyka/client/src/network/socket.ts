// ==========================================
// Рисуй-ка — WebSocket клиент
// ==========================================

import type { ClientMessage, ServerMessage } from '@shared/protocol';

type MessageHandler = (message: ServerMessage) => void;
type ConnectionChangeHandler = (connected: boolean) => void;

const WS_PATH = '/risuika/ws'; // Путь для WebSocket

class SocketClient {
  private ws: WebSocket | null = null;
  private url: string;
  private handlers = new Set<MessageHandler>();
  private connectionHandlers = new Set<ConnectionChangeHandler>();
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isManualClose = false;

  constructor() {
    // Определяем URL WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host; // game.bukwosha.ru
    this.url = `${protocol}//${host}${WS_PATH}`;
  }

  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    try {
      this.ws = new WebSocket(this.url);
      this.isManualClose = false;

      this.ws.onopen = () => {
        console.log('[WS] Подключено');
        this.reconnectAttempts = 0;
        this.connectionHandlers.forEach((handler) => handler(true));
      };

      this.ws.onmessage = (event) => {
        try {
          const message: ServerMessage = JSON.parse(event.data);
          this.handlers.forEach((handler) => handler(message));
        } catch (error) {
          console.error('[WS] Ошибка парсинга:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('[WS] Отключено');
        this.connectionHandlers.forEach((handler) => handler(false));
        if (!this.isManualClose) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (error) => {
        console.error('[WS] Ошибка:', error);
      };
    } catch (error) {
      console.error('[WS] Ошибка подключения:', error);
      this.scheduleReconnect();
    }
  }

  disconnect(): void {
    this.isManualClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(message: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('[WS] Не отправлено — нет подключения');
    }
  }

  onMessage(handler: MessageHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  onConnectionChange(handler: ConnectionChangeHandler): () => void {
    this.connectionHandlers.add(handler);
    return () => {
      this.connectionHandlers.delete(handler);
    };
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= 5) {
      console.error('[WS] Превышено число попыток переподключения');
      return;
    }

    const delay = Math.min(3000 * Math.pow(1.5, this.reconnectAttempts), 15000);
    this.reconnectAttempts++;

    console.log(`[WS] Переподключение через ${delay}мс (попытка ${this.reconnectAttempts})`);

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }
}

// Singleton
export const socketClient = new SocketClient();
