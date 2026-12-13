import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

export default function HomePage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');

  const handlePlay = () => {
    if (nickname.trim().length >= 2) {
      // Сохраняем nickname в localStorage
      localStorage.setItem('risuyka_nickname', nickname.trim());
      navigate('/lobby');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      {/* Заголовок */}
      <div className="text-center mb-12">
        <h1 className="text-6xl md:text-8xl font-bold text-gradient mb-4 font-display">
          Рисуй-ка
        </h1>
        <p className="text-xl md:text-2xl text-gray-600 font-body">
          🎨 Рисуй вместе с друзьями!
        </p>
      </div>

      {/* Карточка ввода */}
      <div className="card-kid max-w-md w-full text-center">
        <h2 className="text-2xl font-bold mb-6 text-gray-700">
          Как тебя зовут?
        </h2>

        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Введи своё имя..."
          className="input-kid mb-6 text-center text-xl"
          maxLength={20}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handlePlay();
          }}
        />

        <button
          onClick={handlePlay}
          disabled={nickname.trim().length < 2}
          className="btn-kid-primary w-full text-xl mb-4"
        >
          🚀 Играть!
        </button>

        {/* Режимы игры */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-lg font-bold text-gray-600 mb-4">Режимы игры:</h3>
          <div className="space-y-2 text-left">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-primary-50">
              <span className="text-2xl">🎭</span>
              <div>
                <p className="font-bold text-gray-700">Рисуй и угадывай</p>
                <p className="text-sm text-gray-500">Один рисует — другие угадывают</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary-50">
              <span className="text-2xl">🖌️</span>
              <div>
                <p className="font-bold text-gray-700">Свободное рисование</p>
                <p className="text-sm text-gray-500">Все рисуют вместе на одном холсте</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-accent-50">
              <span className="text-2xl">🏆</span>
              <div>
                <p className="font-bold text-gray-700">Конкурс</p>
                <p className="text-sm text-gray-500">Рисуй на тему, голосуй за лучшее</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
