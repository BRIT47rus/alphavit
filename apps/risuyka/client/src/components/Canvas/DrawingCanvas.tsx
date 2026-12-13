/**
 * Основной компонент холста для рисования
 */

import { useEffect, useRef, useState } from 'react';
import { DrawingEngine } from '../../canvas/DrawingEngine';
import { useCanvasStore } from '../../store/useCanvasStore';

interface DrawingCanvasProps {
  onStrokeComplete?: (stroke: any) => void;
  className?: string;
}

export default function DrawingCanvas({ onStrokeComplete, className = '' }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DrawingEngine | null>(null);
  const [isReady, setIsReady] = useState(false);

  const { tool, color, size, opacity } = useCanvasStore();

  // Инициализация движка
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engineRef.current = new DrawingEngine(canvas);
    setIsReady(true);

    return () => {
      engineRef.current = null;
    };
  }, []);

  // Обновление состояния движка
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setState({ tool, color, size, opacity });
    }
  }, [tool, color, size, opacity]);

  // Обработка мыши
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engineRef.current) return;
    
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    engineRef.current.startDrawing(x, y);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engineRef.current) return;

    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    engineRef.current.continueDrawing(x, y);
  };

  const handleMouseUp = () => {
    if (!engineRef.current) return;

    const stroke = engineRef.current.endDrawing();
    if (stroke && onStrokeComplete) {
      onStrokeComplete(stroke);
    }
  };

  // Обработка тача
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!engineRef.current || !canvasRef.current) return;

    const touch = e.touches[0]!;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    engineRef.current.startDrawing(x, y);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!engineRef.current || !canvasRef.current) return;

    const touch = e.touches[0]!;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    engineRef.current.continueDrawing(x, y);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!engineRef.current) return;

    const stroke = engineRef.current.endDrawing();
    if (stroke && onStrokeComplete) {
      onStrokeComplete(stroke);
    }
  };

  // Глобальные обработчики для mouseup вне canvas
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (engineRef.current) {
        const stroke = engineRef.current.endDrawing();
        if (stroke && onStrokeComplete) {
          onStrokeComplete(stroke);
        }
      }
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [onStrokeComplete]);

  // Получение курсора для инструмента
  const getCursor = () => {
    switch (tool) {
      case 'eraser':
        return 'crosshair';
      case 'fill':
        return 'crosshair';
      default:
        return 'crosshair';
    }
  };

  return (
    <div className={`canvas-container ${className}`}>
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ 
          cursor: getCursor(),
          touchAction: 'none',
          display: 'block',
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />
      
      {/* Индикатор загрузки */}
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-2xl">
          <div className="text-gray-500">Загрузка холста...</div>
        </div>
      )}
    </div>
  );
}
