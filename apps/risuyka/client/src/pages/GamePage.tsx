import { useParams, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function GamePage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    const nickname = localStorage.getItem('risuyka_nickname');
    if (!nickname) {
      navigate('/');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-700">
            🎨 Комната: {roomId}
          </h1>
          <button
            onClick={() => navigate('/lobby')}
            className="btn-kid bg-gray-200 text-gray-700 hover:bg-gray-300 px-4 py-2"
          >
            ← Выйти
          </button>
        </div>

        {/* Игровое поле */}
        <div className="grid md:grid-cols-4 gap-4">
          {/* Холст */}
          <div className="md:col-span-3">
            <div className="canvas-container aspect-[4/3]">
              <canvas
                id="drawing-canvas"
                className="w-full h-full cursor-crosshair"
                style={{ touchAction: 'none' }}
              />
              {/* Overlay для инструментов */}
              <div className="absolute top-4 right-4 flex gap-2">
                <button className="btn-kid bg-white shadow-soft p-3 hover:shadow-medium">
                  🖌️
                </button>
                <button className="btn-kid bg-white shadow-soft p-3 hover:shadow-medium">
                  🧽
                </button>
                <button className="btn-kid bg-white shadow-soft p-3 hover:shadow-medium">
                  🗑️
                </button>
              </div>
            </div>
          </div>

          {/* Боковая панель */}
          <div className="space-y-4">
            {/* Игроки */}
            <div className="card-kid">
              <h2 className="text-lg font-bold mb-3 text-gray-700">
                👥 Игроки (1/8)
              </h2>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 rounded-lg bg-primary-50">
                  <span className="text-xl">👤</span>
                  <span className="font-medium">
                    {localStorage.getItem('risuyka_nickname') || 'Игрок'}
                  </span>
                  <span className="ml-auto text-xs text-gray-500">Хост</span>
                </div>
              </div>
            </div>

            {/* Чат */}
            <div className="card-kid h-64 flex flex-col">
              <h2 className="text-lg font-bold mb-3 text-gray-700">
                💬 Чат
              </h2>
              <div className="flex-1 overflow-y-auto scrollbar-hide space-y-2 mb-3">
                <div className="text-sm text-gray-500 text-center">
                  Начни общение!
                </div>
              </div>
              <input
                type="text"
                placeholder="Напиши сообщение..."
                className="input-kid text-sm"
                maxLength={100}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
