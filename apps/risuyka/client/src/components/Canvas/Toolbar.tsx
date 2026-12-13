/**
 * Панель инструментов рисования
 */

import { useCanvasStore } from '../../store/useCanvasStore';
import type { ToolType } from '@shared/types';

interface ToolbarProps {
  onClear?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

export default function Toolbar({ onClear, onUndo, onRedo }: ToolbarProps) {
  const { tool, setTool } = useCanvasStore();

  const tools: { id: ToolType; icon: string; label: string }[] = [
    { id: 'brush', icon: '🖌️', label: 'Кисть' },
    { id: 'eraser', icon: '🧽', label: 'Ластик' },
    { id: 'line', icon: '📏', label: 'Линия' },
    { id: 'rect', icon: '▭', label: 'Прямоугольник' },
    { id: 'circle', icon: '○', label: 'Круг' },
  ];

  return (
    <div className="flex flex-wrap gap-2 p-3 bg-white rounded-2xl shadow-soft border-2 border-gray-100">
      {tools.map((t) => (
        <button
          key={t.id}
          onClick={() => setTool(t.id)}
          className={`
            btn-kid p-3 text-2xl transition-all
            ${tool === t.id 
              ? 'bg-primary-500 text-white shadow-medium scale-105' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }
          `}
          title={t.label}
          aria-label={t.label}
        >
          {t.icon}
        </button>
      ))}

      {/* Разделитель */}
      <div className="w-px bg-gray-200 mx-2 self-stretch" />

      {/* Действия */}
      {onUndo && (
        <button
          onClick={onUndo}
          className="btn-kid p-3 text-2xl bg-gray-100 text-gray-700 hover:bg-gray-200"
          title="Отменить"
          aria-label="Отменить"
        >
          ↶
        </button>
      )}
      
      {onRedo && (
        <button
          onClick={onRedo}
          className="btn-kid p-3 text-2xl bg-gray-100 text-gray-700 hover:bg-gray-200"
          title="Повторить"
          aria-label="Повторить"
        >
          ↷
        </button>
      )}
      
      {onClear && (
        <button
          onClick={onClear}
          className="btn-kid p-3 text-2xl bg-red-100 text-red-600 hover:bg-red-200"
          title="Очистить холст"
          aria-label="Очистить холст"
        >
          🗑️
        </button>
      )}
    </div>
  );
}
