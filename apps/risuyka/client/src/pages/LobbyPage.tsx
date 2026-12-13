/**
 * Страница лобби с мультиплеером
 */

import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import type { RoomSummary, GameMode } from '@shared/types';

export default function LobbyPage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomMode, setNewRoomMode] = useState<GameMode>('free-draw');

  // WebSocket хук
  const { isConnected, createRoom, requestRoomList } = useWebSocket({
    onRoomList: (roomList) => {
      setRooms(roomList);
    },
    onRoomCreated: (room) => {
      // Переходим в созданную комнату
      navigate(`/game/${room.id}`);
    },
  });

  // Загрузка nickname
  useEffect(() => {
    const saved = localStorage.getItem('risuyka_nickname');
    if (saved) {
      setNickname(saved);
    } else {
      navigate('/');
    }
  }, [navigate]);

  // Запрос списка комнат при подключении
  useEffect(() => {
    if (isConnected) {
      requestRoomList();
    }
  }, [isConnected, requestRoomList]);

  // Создание комнаты
  const handleCreateRoom = () => {
    if (newRoomName.trim()) {
      createRoom(newRoomName.trim(), newRoomMode);
      setShowCreateModal(false);
      setNewRoomName('');
    }
  };

  // Быстрая игра — создаём комнату с дефолтными настройками
  const handleQuickPlay = () => {
    createRoom(`Комната ${nickname}`, 'free-draw');
  };

  // Вход в существующую комнату
  const handleJoinRoom = (roomId: string) => {
    navigate(`/game/${roomId}`);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Заголовок */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gradient font-display mb-2">
            🏠 Лобби
          </h1>
          <p className="text-lg text-gray-600">
            Привет, <span className="font-bold text-primary-600">{nickname}</span>! Выбери комнату или создай свою.
          </p>
          
          {/* Индикатор подключения */}
          <div className="mt-2 flex items-center justify-center gap-2 text-sm">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            <span className="text-gray-600">
              {isConnected ? 'Подключено к серверу' : 'Нет соединения'}
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Создать комнату */}
          <div className="card-kid">
            <h2 className="text-2xl font-bold mb-4 text-gray-700">
              ✨ Создать комнату
            </h2>
            <p className="text-gray-600 mb-6">
              Создай свою комнату и пригласи друзей!
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              disabled={!isConnected}
              className="btn-kid-primary w-full"
            >
              Создать
            </button>
          </div>

          {/* Быстрая игра */}
          <div className="card-kid">
            <h2 className="text-2xl font-bold mb-4 text-gray-700">
              ⚡ Быстрая игра
            </h2>
            <p className="text-gray-600 mb-6">
              Присоединиться к случайной комнате
            </p>
            <button
              onClick={handleQuickPlay}
              disabled={!isConnected}
              className="btn-kid-secondary w-full"
            >
              Играть!
            </button>
          </div>

          {/* Список комнат */}
          <div className="card-kid">
            <h2 className="text-2xl font-bold mb-4 text-gray-700">
              📋 Комнаты
            </h2>
            <p className="text-gray-600 mb-4">
              Доступные комнаты: {rooms.length}
            </p>
            
            {rooms.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                Пока нет открытых комнат
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-hide">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className="p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
                    onClick={() => handleJoinRoom(room.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-700 truncate">
                          {room.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {room.mode === 'free-draw' && '🖌️ Свободное рисование'}
                          {room.mode === 'draw-and-guess' && '🎭 Рисуй и угадывай'}
                          {room.mode === 'contest' && '🏆 Конкурс'}
                        </p>
                      </div>
                      <div className="text-sm text-gray-600 ml-2">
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
            className="btn-kid bg-gray-200 text-gray-700 hover:bg-gray-300"
          >
            ← Назад
          </button>
        </div>

        {/* Модальное окно создания комнаты */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-large">
              <h2 className="text-2xl font-bold mb-4 text-gray-700">
                ✨ Создать комнату
              </h2>

              {/* Название */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Название комнаты
                </label>
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Моя комната"
                  className="input-kid"
                  maxLength={30}
                  autoFocus
                />
              </div>

              {/* Режим */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Режим игры
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-primary-400 transition-colors">
                    <input
                      type="radio"
                      value="free-draw"
                      checked={newRoomMode === 'free-draw'}
                      onChange={(e) => setNewRoomMode(e.target.value as GameMode)}
                      className="w-4 h-4 text-primary-500"
                    />
                    <div>
                      <p className="font-medium text-gray-700">🖌️ Свободное рисование</p>
                      <p className="text-xs text-gray-500">Все рисуют вместе</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-primary-400 transition-colors">
                    <input
                      type="radio"
                      value="draw-and-guess"
                      checked={newRoomMode === 'draw-and-guess'}
                      onChange={(e) => setNewRoomMode(e.target.value as GameMode)}
                      className="w-4 h-4 text-primary-500"
                    />
                    <div>
                      <p className="font-medium text-gray-700">🎭 Рисуй и угадывай</p>
                      <p className="text-xs text-gray-500">Один рисует — другие угадывают</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-primary-400 transition-colors">
                    <input
                      type="radio"
                      value="contest"
                      checked={newRoomMode === 'contest'}
                      onChange={(e) => setNewRoomMode(e.target.value as GameMode)}
                      className="w-4 h-4 text-primary-500"
                    />
                    <div>
                      <p className="font-medium text-gray-700">🏆 Конкурс</p>
                      <p className="text-xs text-gray-500">Рисуй на тему, голосуй за лучшее</p>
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
                  className="btn-kid bg-gray-200 text-gray-700 hover:bg-gray-300 flex-1"
                >
                  Отмена
                </button>
                <button
                  onClick={handleCreateRoom}
                  disabled={!newRoomName.trim()}
                  className="btn-kid-primary flex-1"
                >
                  Создать
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
