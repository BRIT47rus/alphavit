/**
 * Компонент чата
 */

import { useState, useRef, useEffect } from 'react';
import { useRoomStore } from '../../store/useRoomStore';

interface ChatProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
}

export default function Chat({ onSendMessage, disabled = false }: ChatProps) {
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { chatMessages, myPlayerId } = useRoomStore();

  // Автопрокрутка к последнему сообщению
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="p-4 bg-white rounded-2xl shadow-soft border-2 border-gray-100 h-64 flex flex-col">
      <h2 className="text-lg font-bold mb-3 text-gray-700">💬 Чат</h2>
      
      {/* Сообщения */}
      <div className="flex-1 overflow-y-auto scrollbar-hide space-y-2 mb-3">
        {chatMessages.length === 0 ? (
          <div className="text-sm text-gray-500 text-center py-8">
            Начни общение!
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.playerId === myPlayerId ? 'items-end' : 'items-start'
              }`}
            >
              {msg.type === 'system' ? (
                <div className="text-xs text-gray-500 italic text-center w-full">
                  {msg.message}
                </div>
              ) : msg.type === 'correct-guess' ? (
                <div className="text-sm text-green-600 font-bold bg-green-50 px-3 py-1 rounded-lg">
                  ✓ {msg.nickname} угадал!
                </div>
              ) : (
                <>
                  <div className="text-xs text-gray-500 mb-1">
                    {msg.nickname}
                  </div>
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                      msg.playerId === myPlayerId
                        ? 'bg-primary-500 text-white rounded-br-sm'
                        : 'bg-gray-100 text-gray-700 rounded-bl-sm'
                    }`}
                  >
                    {msg.message}
                  </div>
                </>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Поле ввода */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Чат недоступен...' : 'Напиши сообщение...'}
          disabled={disabled}
          className="input-kid text-sm flex-1"
          maxLength={100}
        />
        <button
          type="submit"
          disabled={disabled || !message.trim()}
          className="btn-kid-primary px-4 py-2 text-sm"
        >
          ➤
        </button>
      </form>
    </div>
  );
}
