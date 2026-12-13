/**
 * Страница игры с мультиплеером
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import Toolbar from '../components/Canvas/Toolbar';
import ColorPicker from '../components/Canvas/ColorPicker';
import BrushSizePicker from '../components/Canvas/BrushSizePicker';
import PlayerList from '../components/UI/PlayerList';
import Chat from '../components/UI/Chat';
import AdBanner from '../components/UI/AdBanner';
import Logo from '../components/UI/Logo';
import { useWebSocket } from '../hooks/useWebSocket';
import { useRoomStore } from '../store/useRoomStore';
import { useCanvasStore } from '../store/useCanvasStore';
import { DrawingEngine } from '../canvas/DrawingEngine';

export default function GamePage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DrawingEngine | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);

  const nickname = localStorage.getItem('risuyka_nickname');

  const {
    setPlayers,
    addPlayer,
    removePlayer,
    setCurrentRoom,
    addChatMessage,
    reset: resetRoom,
  } = useRoomStore();

  const { tool, color, size, opacity } = useCanvasStore();

  // WebSocket хук
  const {
    isConnected,
    joinRoom,
    leaveRoom,
    submitStroke,
    clearCanvas: wsClearCanvas,
    sendChatMessage,
  } = useWebSocket({
    onRoomJoined: (room) => {
      setCurrentRoom(room);
      setPlayers(room.players);
      setHasJoined(true);
    },
    onRoomCreated: (room) => {
      setCurrentRoom(room);
      setPlayers(room.players);
      setHasJoined(true);
    },
    onPlayerJoined: (player) => {
      addPlayer({
        id: player.id,
        nickname: player.nickname,
        isHost: false,
        score: 0,
        isConnected: true,
      });
      addChatMessage({
        id: `system-${Date.now()}`,
        playerId: 'system',
        nickname: 'Система',
        message: `${player.nickname} присоединился`,
        timestamp: Date.now(),
        type: 'system',
      });
    },
    onPlayerLeft: (playerId) => {
      const player = useRoomStore.getState().players.find((p) => p.id === playerId);
      removePlayer(playerId);
      if (player) {
        addChatMessage({
          id: `system-${Date.now()}`,
          playerId: 'system',
          nickname: 'Система',
          message: `${player.nickname} вышел`,
          timestamp: Date.now(),
          type: 'system',
        });
      }
    },
    onStrokeReceived: (stroke) => {
      if (engineRef.current && stroke.playerId !== 'local') {
        engineRef.current.applyStroke(stroke);
      }
    },
    onCanvasCleared: () => {
      if (engineRef.current) {
        engineRef.current.clear();
      }
      addChatMessage({
        id: `system-${Date.now()}`,
        playerId: 'system',
        nickname: 'Система',
        message: 'Холст очищен',
        timestamp: Date.now(),
        type: 'system',
      });
    },
    onChatMessage: (message) => {
      addChatMessage(message);
    },
    onError: (code, message) => {
      console.error(`WebSocket ошибка [${code}]:`, message);
      addChatMessage({
        id: `system-${Date.now()}`,
        playerId: 'system',
        nickname: 'Система',
        message: `Ошибка: ${message}`,
        timestamp: Date.now(),
        type: 'system',
      });
    },
  });

  // Проверка nickname
  useEffect(() => {
    if (!nickname) {
      navigate('/');
    }
  }, [nickname, navigate]);

  // Инициализация canvas и движка
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new DrawingEngine(canvas);
    engineRef.current = engine;
    setIsReady(true);

    // --- Обработчики мыши ---
    const handleMouseDown = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      engine.startDrawing(x, y);
    };

    const handleMouseMove = (e: MouseEvent) => {
      // Рисуем только если кнопка нажата
      if (e.buttons === 0) return;
      
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      engine.continueDrawing(x, y);
    };

    const handleMouseUp = () => {
      const stroke = engine.endDrawing();
      if (stroke && isConnected) {
        submitStroke(stroke);
      }
    };

    // --- Обработчики тача ---
    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0]!;
      const rect = canvas.getBoundingClientRect();
      engine.startDrawing(touch.clientX - rect.left, touch.clientY - rect.top);
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0]!;
      const rect = canvas.getBoundingClientRect();
      engine.continueDrawing(touch.clientX - rect.left, touch.clientY - rect.top);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      const stroke = engine.endDrawing();
      if (stroke && isConnected) {
        submitStroke(stroke);
      }
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    
    // Глобальный mouseup — ловим отпускание кнопки даже вне canvas
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('mouseup', handleMouseUp);
      engineRef.current = null;
    };
  }, [isConnected, submitStroke]);

  // Обновление состояния движка
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setState({ tool, color, size, opacity });
    }
  }, [tool, color, size, opacity]);

  // Вход в комнату
  useEffect(() => {
    if (roomId && nickname && !hasJoined && isConnected) {
      joinRoom(roomId, nickname);
    }
  }, [roomId, nickname, hasJoined, isConnected, joinRoom]);

  // Очистка при выходе
  useEffect(() => {
    return () => {
      if (hasJoined) {
        leaveRoom();
        resetRoom();
      }
    };
  }, [hasJoined, leaveRoom, resetRoom]);

  // Очистка холста
  const handleClear = () => {
    if (confirm('Очистить холст для всех?')) {
      if (engineRef.current) {
        engineRef.current.clear();
      }
      wsClearCanvas();
    }
  };

  // Undo/Redo
  const handleUndo = () => {
    if (engineRef.current) {
      engineRef.current.undo();
    }
  };

  const handleRedo = () => {
    if (engineRef.current) {
      engineRef.current.redo();
    }
  };

  // Выход
  const handleLeave = () => {
    if (hasJoined) {
      leaveRoom();
      resetRoom();
    }
    navigate('/lobby');
  };

  if (!nickname) return null;

  return (
    <div className="min-h-screen flex flex-col bg-bukvosha">
      <div className="flex-1 p-4">
        <div className="max-w-7xl mx-auto">
          {/* Шапка с логотипом */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Logo size="sm" />
              <div className="flex items-center gap-2 text-sm">
                <span className="text-text-secondary">Комната: {roomId}</span>
                <span
                  className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success' : 'bg-danger'}`}
                  title={isConnected ? 'Подключено' : 'Нет соединения'}
                />
              </div>
            </div>
            <button
              onClick={handleLeave}
              className="btn-outline px-4 py-2"
            >
              ← Выйти
            </button>
          </div>

          {/* Игровое поле */}
          <div className="grid lg:grid-cols-[1fr_280px] gap-4">
            {/* Холст и инструменты */}
            <div className="space-y-4">
              <Toolbar onClear={handleClear} onUndo={handleUndo} onRedo={handleRedo} />

              <div className="canvas-frame aspect-[4/3]">
                <canvas
                  ref={canvasRef}
                  className="w-full h-full block"
                  style={{ cursor: 'crosshair', touchAction: 'none' }}
                />

                {!isReady && (
                  <div className="absolute inset-0 flex items-center justify-center bg-surface-light">
                    <div className="text-text-muted">Загрузка холста...</div>
                  </div>
                )}

                {!isConnected && (
                  <div className="absolute top-4 left-4 bg-danger text-white px-3 py-1 rounded-full text-sm font-medium">
                    ⚠️ Нет соединения
                  </div>
                )}
              </div>
            </div>

            {/* Правая колонка */}
            <div className="space-y-4">
              <ColorPicker />
              <BrushSizePicker />
              <PlayerList />
              <Chat onSendMessage={sendChatMessage} disabled={!isConnected} />
            </div>
          </div>
        </div>
      </div>

      {/* Баннер внизу */}
      <AdBanner />
    </div>
  );
}
