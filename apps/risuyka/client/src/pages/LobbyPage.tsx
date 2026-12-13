import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import AdBanner from '../components/UI/AdBanner';
import Logo from '../components/UI/Logo';
import type { RoomSummary, GameMode } from '@shared/types';

export default function LobbyPage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomMode, setNewRoomMode] = useState<GameMode>('free-draw');

  const { isConnected, createRoom, requestRoomList } = useWebSocket({
    onRoomList: (roomList) => setRooms(roomList),
    onRoomCreated: (room) => navigate(`/game/${room.id}`),
  });

  useEffect(() => {
    const saved = localStorage.getItem('risuyka_nickname');
    if (saved) {
      setNickname(saved);
    } else {
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    if (isConnected) requestRoomList();
  }, [isConnected, requestRoomList]);

  const handleCreateRoom = () => {
    if (newRoomName.trim()) {
      createRoom(newRoomName.trim(), newRoomMode);
      setShowCreateModal(false);
      setNewRoomName('');
    }
  };

  const handleQuickPlay = () => {
    createRoom(`Комната ${nickname}`, 'free-draw');
  };

  const handleJoinRoom = (roomId: string) => {
    navigate(`/game/${roomId}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          {/* Логотип */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-2">
              <Logo size="md" />
            </div>
            <p className="text-lg text-text-secondary">
              Привет, <span className="font-bold text-text-slogan">{nickname}</span>! Выбери комнату или создай свою.
            </p>
            
            {/* Статус подключения */}
            <div className="mt-2 flex items-center justify-center gap-2 text-sm">
              <span
                className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success' : 'bg-danger'}`}
              />
              <span className="text-text-muted">
                {isConnected ? 'Подключено к серверу' : 'Нет соединения'}
              </span>
            </div>
          </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Создать комнату */}
          <div className="card-tint-blue">
            <h2 className="text-2xl font-bold mb-4 text-text-primary">
              ✨ Создать комнату
            </h2>
            <p className="text-text-secondary mb-6">
              Создай свою комнату и пригласи друзей!
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              disabled={!isConnected}
              className="btn-letter w-full"
            >
              Создать
            </button>
          </div>

          {/* Быстрая игра */}
          <div className="card-tint-orange">
            <h2 className="text-2xl font-bold mb-4 text-text-primary">
              ⚡ Быстрая игра
            </h2>
            <p className="text-text-secondary mb-6">
              Присоединиться к случайной комнате
            </p>
            <button
              onClick={handleQuickPlay}
              disabled={!isConnected}
              className="btn-warm w-full"
            >
              Играть!
            </button>
          </div>

          {/* Список комнат */}
          <div className="card-tint-green">
            <h2 className="text-2xl font-bold mb-4 text-text-primary">
              📋 Комнаты
            </h2>
            <p className="text-text-secondary mb-4">
              Доступные комнаты: {rooms.length}
            </p>
            
            {rooms.length === 0 ? (
              <div className="text-center py-8 text-text-muted">
                Пока нет открытых комнат
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-hide">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    onClick={() => handleJoinRoom(room.id)}
                    className="p-3 bg-bg-mid rounded-xl hover:bg-white transition-all cursor-pointer border-2 border-border-warm hover:border-accent-blue"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-text-primary truncate">
                          {room.name}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {room.mode === 'free-draw' && '🖌️ Свободное рисование'}
                          {room.mode === 'draw-and-guess' && '🎭 Рисуй и угадывай'}
                          {room.mode === 'contest' && '🏆 Конкурс'}
                        </p>
                      </div>
                      <div className="text-sm text-text-muted ml-2">
                        {room.playerCount}/{room.maxPlayers}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

          {/* Кнопка назад */}
          <div className="text-center mt-8">
            <button
              onClick={() => navigate('/')}
              className="btn-outline"
            >
              ← Назад
            </button>
          </div>

          {/* Модальное окно создания комнаты */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="card-bukvosha max-w-md w-full shadow-xl">
                <h2 className="text-2xl font-bold mb-4 text-text-primary">
                  ✨ Создать комнату
                </h2>

                {/* Название */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-text-primary mb-2">
                    Название комнаты
                  </label>
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Моя комната"
                    className="input-bukvosha"
                    maxLength={30}
                    autoFocus
                  />
                </div>

                {/* Режим */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-text-primary mb-2">
                    Режим игры
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-border-warm cursor-pointer hover:border-accent-blue transition-colors">
                      <input
                        type="radio"
                        value="free-draw"
                        checked={newRoomMode === 'free-draw'}
                        onChange={(e) => setNewRoomMode(e.target.value as GameMode)}
                        className="w-4 h-4 accent-accent-blue"
                      />
                      <div>
                        <p className="font-medium text-text-primary">🖌️ Свободное рисование</p>
                        <p className="text-xs text-text-secondary">Все рисуют вместе</p>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-border-warm cursor-pointer hover:border-accent-green transition-colors">
                      <input
                        type="radio"
                        value="draw-and-guess"
                        checked={newRoomMode === 'draw-and-guess'}
                        onChange={(e) => setNewRoomMode(e.target.value as GameMode)}
                        className="w-4 h-4 accent-accent-green"
                      />
                      <div>
                        <p className="font-medium text-text-primary">🎭 Рисуй и угадывай</p>
                        <p className="text-xs text-text-secondary">Один рисует — другие угадывают</p>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-border-warm cursor-pointer hover:border-accent-orange transition-colors">
                      <input
                        type="radio"
                        value="contest"
                        checked={newRoomMode === 'contest'}
                        onChange={(e) => setNewRoomMode(e.target.value as GameMode)}
                        className="w-4 h-4 accent-accent-orange"
                      />
                      <div>
                        <p className="font-medium text-text-primary">🏆 Конкурс</p>
                        <p className="text-xs text-text-secondary">Рисуй на тему, голосуй за лучшее</p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Кнопки */}
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowCreateModal(false);
                      setNewRoomName('');
                    }}
                    className="btn-outline flex-1"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={handleCreateRoom}
                    disabled={!newRoomName.trim()}
                    className="btn-warm flex-1"
                  >
                    Создать
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Баннер внизу */}
      <AdBanner />
    </div>
  );
}
