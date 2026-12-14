/**
 * React-хук живой комнаты: состояние, чат, подписка на события холста.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { RoomSession } from './session';
import type { ChatMessage, RoomCreds, RoomEvent, RoomView } from './types';

interface RoomState {
  view: RoomView | null;
  messages: ChatMessage[];
  connected: boolean;
  fatal: string | null;
  session: RoomSession | null;
  subscribeEvents: (listener: (events: RoomEvent[]) => void) => () => void;
}

function mergeMessages(prev: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  if (incoming.length === 0) return prev;
  const seen = new Set(prev.map((message) => message.id));
  const fresh = incoming.filter((message) => !seen.has(message.id));
  if (fresh.length === 0) return prev;
  return [...prev, ...fresh].slice(-120);
}

export function useRoom(creds: RoomCreds | null): RoomState {
  const [view, setView] = useState<RoomView | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);
  const [session, setSession] = useState<RoomSession | null>(null);

  const listeners = useRef<Set<(events: RoomEvent[]) => void>>(new Set());

  const subscribeEvents = useCallback((listener: (events: RoomEvent[]) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!creds) return;

    const next = new RoomSession(creds, {
      onView: (nextView) => {
        setView(nextView);
        if (nextView.full) setMessages((prev) => mergeMessages(prev, nextView.full!.chat));
      },
      onEvents: (events) => {
        const chat = events
          .filter((event): event is Extract<RoomEvent, { type: 'chat' }> => event.type === 'chat')
          .map((event) => event.message);
        if (chat.length > 0) setMessages((prev) => mergeMessages(prev, chat));

        for (const listener of listeners.current) listener(events);
      },
      onStatus: setConnected,
      onFatal: setFatal,
    });

    setSession(next);
    next.start();

    const onVisibility = () => {
      if (document.hidden) next.pause();
      else next.resume();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      next.stop();
      setSession(null);
    };
    // Комната и игрок — идентичность сессии; смена имени не перезапускает её.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creds?.code, creds?.playerId, creds?.secret]);

  return { view, messages, connected, fatal, session, subscribeEvents };
}
