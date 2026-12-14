/**
 * Чат комнаты (он же — поле догадок в «Крокодиле»).
 * Текст короткий и без ссылок: сервер вычищает их сам.
 */

import { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar';
import type { ChatMessage, PublicPlayer } from '../../friends/types';

interface ChatPanelProps {
  messages: ChatMessage[];
  myId: string;
  /** Игроки комнаты — чтобы показать аватар автора сообщения. */
  players: PublicPlayer[];
  code: string;
  onSend: (text: string) => void;
  /** Подсказка поля: в «Крокодиле» — «Твоя догадка…». */
  placeholder: string;
  /** Быстрые фразы для тех, кто ещё не читает. */
  quick?: string[];
  className?: string;
}

export default function ChatPanel({
  messages,
  myId,
  players,
  code,
  onSend,
  placeholder,
  quick = ['Привет! 👋', 'Молодец! 👏', 'Ха-ха 😄', 'Ещё раз! 🔄'],
  className = '',
}: ChatPanelProps) {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText('');
  };

  const avatarOf = (playerId: string): { avatar: string; color: string } => {
    const player = players.find((item) => item.id === playerId);
    return { avatar: player?.avatar ?? '', color: player?.color ?? '#7D6B52' };
  };

  return (
    <section className={`flex min-h-0 flex-col rounded-2xl border-[3px] border-border-warm bg-white ${className}`}>
      <div
        ref={listRef}
        className="flex-1 space-y-1.5 overflow-y-auto px-2.5 py-2"
        aria-live="polite"
        aria-label="Чат комнаты"
      >
        {messages.length === 0 && (
          <p className="py-2 text-center text-sm font-medium text-text-muted">
            Здесь будет чат — поздоровайтесь! 👋
          </p>
        )}
        {messages.map((message) => {
          const mine = message.player === myId;
          const author = avatarOf(message.player);
          return (
            <div
              key={message.id}
              className={`flex items-end gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}
            >
              {!mine && (
                <Avatar
                  code={code}
                  playerId={message.player}
                  avatar={author.avatar}
                  color={author.color}
                  size={24}
                />
              )}
              <div className={`flex min-w-0 flex-1 flex-col ${mine ? 'items-end' : 'items-start'}`}>
                {!mine && (
                  <span className="px-1 text-[11px] font-bold" style={{ color: message.color }}>
                    {message.name}
                  </span>
                )}
                <span
                  className={`max-w-full break-words rounded-2xl px-3 py-1.5 text-sm font-semibold leading-snug ${
                    mine ? 'bg-accent-blue text-white' : 'bg-bg-mid text-text-primary'
                  }`}
                >
                  {message.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-t border-border-warm px-2 py-1.5 scrollbar-hide">
        {quick.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onSend(phrase)}
            className="shrink-0 rounded-full bg-surface-light px-3 py-1.5 text-xs font-bold text-text-primary active:scale-95"
          >
            {phrase}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex items-center gap-1.5 border-t border-border-warm p-1.5">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={placeholder}
          maxLength={160}
          enterKeyHint="send"
          aria-label={placeholder}
          className="min-w-0 flex-1 rounded-full border-2 border-border-warm bg-white px-3.5 py-2.5 text-sm font-semibold text-text-primary outline-none placeholder:text-text-muted focus:border-accent-blue"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-blue text-lg text-white disabled:opacity-40"
          aria-label="Отправить сообщение"
        >
          ➤
        </button>
      </form>
    </section>
  );
}
