/**
 * Страница игры — основной экран рисования
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import DrawingCanvas from '../components/Canvas/DrawingCanvas';
import Toolbar from '../components/Canvas/Toolbar';
import ColorPicker from '../components/Canvas/ColorPicker';
import BrushSizePicker from '../components/Canvas/BrushSizePicker';
import type { Stroke } from '@shared/types';

export default function GamePage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const canvasEngineRef = useRef<any>(null);

  useEffect(() => {
    const nickname = localStorage.getItem('risuyka_nickname');
    if (!nickname) {
      navigate('/');
    }
  }, [navigate]);

  const handleStrokeComplete = (stroke: Stroke) => {
    console.log('Штрих завершён:', stroke);
    // TODO: Отправить штрих через WebSocket другим игрокам
  };

  const handleClear = () => {
    if (confirm('Очистить холст?')) {
      // TODO: Очистить холст и уведомить других
      console.log('Холст очищен');
    }
  };

  const handleUndo = () => {
    console.log('Undo');
    // TODO: Отменить последнее действие
  };

  const handleRedo = () => {
    console.log('Redo');
    // TODO: Повторить отменённое действие
  };

  const nickname = localStorage.getItem('risuyka_nickname') || 'Игрок';

  return (
    <div className="min-h-screen p-4 bg-gradient-kid">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gradient font-display">
              🎨 Рисуй-ка
            </h1>
            <p className="text-sm text-gray-600">
              Комната: {roomId}
            </p>
          </div>
          <button
            onClick={() => navigate('/lobby')}
            className="btn-kid bg-white text-gray-700 hover:bg-gray-100 shadow-soft px-4 py-2"
          >
            ← Выйти
          </button>
        </div>

        {/* Игровое поле */}
        <div className="grid lg:grid-cols-[1fr_280px] gap-4">
          {/* Левая колонка — холст и инструменты */}
          <div className="space-y-4">
            {/* Панель инструментов */}
            <Toolbar
              onClear={handleClear}
              onUndo={handleUndo}
              onRedo={handleRedo}
            />

            {/* Холст */}
            <div className="aspect-[4/3] bg-white rounded-2xl shadow-medium overflow-hidden">
              <DrawingCanvas onStrokeComplete={handleStrokeComplete} />
            </div>
          </div>

          {/* Правая колонка — настройки и чат */}
          <div className="space-y-4">
            {/* Цвет */}
            <ColorPicker />

            {/* Размер кисти */}
            <BrushSizePicker />

            {/* Игроки */}
            <div className="p-4 bg-white rounded-2xl shadow-soft border-2 border-gray-100">
              <h2 className="text-lg font-bold mb-3 text-gray-700">
                👥 Игроки (1/8)
              </h2>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 rounded-lg bg-primary-50">
                  <span className="text-xl">👤</span>
                  <span className="font-medium text-gray-700">{nickname}</span>
                  <span className="ml-auto text-xs text-gray-500">Хост</span>
                </div>
              </div>
            </div>

            {/* Чат */}
            <div className="p-4 bg-white rounded-2xl shadow-soft border-2 border-gray-100 h-64 flex flex-col">
              <h2 className="text-lg font-bold mb-3 text-gray-700">💬 Чат</h2>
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
