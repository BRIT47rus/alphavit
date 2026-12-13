import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function LobbyPage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('risuyka_nickname');
    if (saved) {
      setNickname(saved);
    } else {
      navigate('/');
    }
  }, [navigate]);

  const handleCreateRoom = () => {
    // TODO: Реализовать создание комнаты через WebSocket
    const roomId = Math.random().toString(36).substring(7);
    navigate(`/game/${roomId}`);
  };

  const handleQuickPlay = () => {
    // TODO: Реализовать быстрый вход через WebSocket
    const roomId = Math.random().toString(36).substring(7);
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
              onClick={handleCreateRoom}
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
            <p className="text-gray-600 mb-6">
              Доступные комнаты для подключения
            </p>
            <div className="text-center py-8 text-gray-400">
              Пока нет открытых комнат
            </div>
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
      </div>
    </div>
  );
}
