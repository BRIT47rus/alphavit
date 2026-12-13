/**
 * Панель инструментов рисования
 * Стиль — Буквоша (песочные границы, мягкие тени, тёплые цвета)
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
    <div className="flex flex-wrap gap-2 p-3 bg-white rounded-2xl shadow-md border-[3px] border-border-warm">
      {tools.map((t) => (
        <button
          key={t.id}
          onClick={() => setTool(t.id)}
          className={tool === t.id ? 'btn-tool-active text-2xl' : 'btn-tool-idle text-2xl'}
          title={t.label}
          aria-label={t.label}
        >
          {t.icon}
        </button>
      ))}

      {/* Разделитель */}
      <div className="divider-warm mx-2" />

      {/* Действия */}
      {onUndo && (
        <button
          onClick={onUndo}
          className="btn-tool-idle p-3 text-2xl"
          title="Отменить"
          aria-label="Отменить"
        >
          ↶
        </button>
      )}
      
      {onRedo && (
        <button
          onClick={onRedo}
          className="btn-tool-idle p-3 text-2xl"
          title="Повторить"
          aria-label="Повторить"
        >
          ↷
        </button>
      )}
      
      {onClear && (
        <button
          onClick={onClear}
          className="btn-tool-idle p-3 text-2xl !bg-red-50 hover:!bg-red-100"
          title="Очистить холст"
          aria-label="Очистить холст"
        >
          🗑️
        </button>
      )}
    </div>
  );
}
