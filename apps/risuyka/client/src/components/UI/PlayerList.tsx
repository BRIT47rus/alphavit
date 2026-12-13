/**
 * Компонент списка игроков
 * Стиль — Буквоша (песочные границы, мягкие тени, тёплые цвета)
 */

import { useRoomStore } from '../../store/useRoomStore';

export default function PlayerList() {
  const { players, myPlayerId, currentRoom } = useRoomStore();

  return (
    <div className="p-4 bg-white rounded-2xl shadow-md border-[3px] border-border-warm">
      <h2 className="text-lg font-bold mb-3 text-text-primary">
        👥 Игроки ({players.length}/{currentRoom?.maxPlayers || 8})
      </h2>
      
      {players.length === 0 ? (
        <div className="text-sm text-text-muted text-center py-4">
          Пока никого нет
        </div>
      ) : (
        <div className="space-y-2">
          {players.map((player) => (
            <div
              key={player.id}
              className={`flex items-center gap-2 p-2 rounded-xl ${
                player.id === myPlayerId ? 'bg-surface-light' : 'bg-bg-mid'
              }`}
            >
              <span className="text-xl">
                {player.id === myPlayerId ? '🧑' : '👤'}
              </span>
              <span className="font-medium text-text-primary flex-1 truncate">
                {player.nickname}
                {player.id === myPlayerId && (
                  <span className="text-xs text-text-muted ml-1">(ты)</span>
                )}
              </span>
              
              {/* Бейджи */}
              <div className="flex gap-1">
                {player.isHost && (
                  <span className="badge-host">
                    Хост
                  </span>
                )}
                {!player.isConnected && (
                  <span className="badge-bukvosha bg-bg-mid text-text-muted">
                    Оффлайн
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
