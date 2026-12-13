/**
 * Компактная панель рисования: инструменты, палитра и толщина.
 * Сделана так, чтобы занимать минимум места на телефоне.
 */

import { BRUSH_PRESETS, DRAW_COLORS } from '../../constants';
import { useCanvasStore } from '../../store/useCanvasStore';
import type { ToolType } from '../../types';

interface DrawToolsProps {
  onUndo?: () => void;
  onRedo?: () => void;
  onClear?: () => void;
  brushOnly?: boolean;
}

export default function DrawTools({ onUndo, onRedo, onClear, brushOnly = false }: DrawToolsProps) {
  const { tool, setTool, color, setColor, size, setSize } = useCanvasStore();

  const tools: { id: ToolType; icon: string; label: string }[] = brushOnly
    ? [{ id: 'brush', icon: '🖌️', label: 'Кисть' }]
    : [
        { id: 'brush', icon: '🖌️', label: 'Кисть' },
        { id: 'eraser', icon: '🧽', label: 'Ластик' },
      ];

  return (
    <div className="rounded-2xl border-[3px] border-border-warm bg-white p-2 shadow-md">
      <div className="flex flex-wrap items-center gap-1.5">
        {tools.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTool(item.id)}
            className={`${tool === item.id ? 'btn-tool-active' : 'btn-tool-idle'} !h-10 !w-10 text-xl`}
            title={item.label}
            aria-label={item.label}
            aria-pressed={tool === item.id}
          >
            {item.icon}
          </button>
        ))}

        <div className="divider-warm mx-1 h-8" />

        {onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="btn-tool-idle !h-10 !w-10 text-xl"
            title="Отменить"
            aria-label="Отменить последний штрих"
          >
            ↶
          </button>
        )}

        {onRedo && (
          <button
            type="button"
            onClick={onRedo}
            className="btn-tool-idle !h-10 !w-10 text-xl"
            title="Повторить"
            aria-label="Вернуть отменённый штрих"
          >
            ↷
          </button>
        )}

        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="btn-tool-idle !h-10 !w-10 text-xl !bg-red-50 hover:!bg-red-100"
            title="Очистить"
            aria-label="Очистить холст"
          >
            🗑️
          </button>
        )}

        <span className="ml-auto hidden text-xs font-bold text-text-muted sm:block">
          Толщина
        </span>
        {BRUSH_PRESETS.map((preset) => {
          const active = size === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => setSize(preset)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform ${
                active ? 'scale-110 border-accent-blue bg-white' : 'border-transparent bg-bg-mid'
              }`}
              aria-label={`Толщина ${preset}`}
              aria-pressed={active}
            >
              <span
                className="rounded-full"
                style={{
                  width: Math.max(4, preset * 0.8),
                  height: Math.max(4, preset * 0.8),
                  backgroundColor: color,
                }}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {DRAW_COLORS.map((swatch) => {
          const active = color.toUpperCase() === swatch.toUpperCase();
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              className={`h-7 w-7 shrink-0 rounded-full border-2 transition-transform ${
                active
                  ? 'scale-110 border-accent-blue ring-2 ring-accent-blue ring-offset-1'
                  : 'border-black/10'
              }`}
              style={{ backgroundColor: swatch }}
              title={swatch}
              aria-label={`Цвет ${swatch}`}
              aria-pressed={active}
            />
          );
        })}

        <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-full border-2 border-border-warm">
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px]">
            ＋
          </span>
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Свой цвет"
          />
        </label>
      </div>
    </div>
  );
}
