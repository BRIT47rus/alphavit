import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import AdBanner from '../components/UI/AdBanner';
import Logo from '../components/UI/Logo';

export default function HomePage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');

  const handlePlay = () => {
    if (nickname.trim().length >= 2) {
      localStorage.setItem('risuyka_nickname', nickname.trim());
      navigate('/lobby');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        {/* Логотип */}
        <div className="mb-8">
          <Logo size="lg" />
        </div>

        {/* Подзаголовок */}
        <p className="text-xl md:text-2xl text-text-secondary font-body text-center">
          🎨 Рисуй вместе с друзьями!
        </p>

        {/* Карточка ввода */}
        <div className="card-bukvosha max-w-md w-full text-center">
          <h2 className="text-2xl font-bold mb-6 text-text-primary">
            Как тебя зовут?
          </h2>

          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Введи своё имя..."
            className="input-bukvosha mb-6 text-center text-xl"
            maxLength={20}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handlePlay();
            }}
          />

          <button
            onClick={handlePlay}
            disabled={nickname.trim().length < 2}
            className="btn-warm w-full text-xl mb-4"
          >
            🚀 Играть!
          </button>

          {/* Режимы игры */}
          <div className="mt-8 pt-6 border-t-2 border-border-warm">
            <h3 className="text-lg font-bold text-text-primary mb-4">Режимы игры:</h3>
            <div className="space-y-3 text-left">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-bg-mid border-2 border-border-warm">
                <span className="text-2xl">🎭</span>
                <div>
                  <p className="font-bold text-text-primary">Рисуй и угадывай</p>
                  <p className="text-sm text-text-secondary">Один рисует — другие угадывают</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-bg-top border-2 border-border-warm">
                <span className="text-2xl">🖌️</span>
                <div>
                  <p className="font-bold text-text-primary">Свободное рисование</p>
                  <p className="text-sm text-text-secondary">Все рисуют вместе на одном холсте</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-light border-2 border-border-warm">
                <span className="text-2xl">🏆</span>
                <div>
                  <p className="font-bold text-text-primary">Конкурс</p>
                  <p className="text-sm text-text-secondary">Рисуй на тему, голосуй за лучшее</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Баннер внизу */}
      <AdBanner />
    </div>
  );
}
