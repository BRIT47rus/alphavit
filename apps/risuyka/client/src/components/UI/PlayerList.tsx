/**
 * Компонент списка игроков
 */

import { useRoomStore } from '../../store/useRoomStore';

export default function PlayerList() {
  const { players, myPlayerId, currentRoom } = useRoomStore();

  return (
    <div className="p-4 bg-white rounded-2xl shadow-soft border-2 border-gray-100">
      <h2 className="text-lg font-bold mb-3 text-gray-700">
        👥 Игроки ({players.length}/{currentRoom?.maxPlayers || 8})
      </h2>
      
      {players.length === 0 ? (
        <div className="text-sm text-gray-500 text-center py-4">
          Пока никого нет
        </div>
      ) : (
        <div className="space-y-2">
          {players.map((player) => (
            <div
              key={player.id}
              className={`flex items-center gap-2 p-2 rounded-lg ${
                player.id === myPlayerId ? 'bg-primary-50' : 'bg-gray-50'
              }`}
            >
              <span className="text-xl">
                {player.id === myPlayerId ? '🧑' : '👤'}
              </span>
              <span className="font-medium text-gray-700 flex-1 truncate">
                {player.nickname}
                {player.id === myPlayerId && (
                  <span className="text-xs text-gray-500 ml-1">(ты)</span>
                )}
              </span>
              
              {/* Бейджи */}
              <div className="flex gap-1">
                {player.isHost && (
                  <span className="text-xs bg-accent-400 text-gray-800 px-2 py-0.5 rounded-full font-medium">
                    Хост
                  </span>
                )}
                {!player.isConnected && (
                  <span className="text-xs bg-gray-300 text-gray-600 px-2 py-0.5 rounded-full">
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
