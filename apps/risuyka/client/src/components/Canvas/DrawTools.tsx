/**
 * Компактная панель рисования: инструменты, палитра/штампы и толщина.
 * Сделана так, чтобы занимать минимум места на телефоне.
 *
 * Детская доступность (2–7 лет): у каждой кнопки тап-зона ≥ 44 px.
 * Цветные кружки и точки толщины визуально меньше, но живут внутри
 * 44-пиксельной кнопки — по ним легко попадать пальцем.
 *
 * Инструменты: кисть, ластик, заливка и штампы. В режиме штампов ряд
 * палитры превращается в ряд выбора штампа (цвет штампам не нужен).
 */

import { BRUSH_PRESETS, DRAW_COLORS, STAMPS } from '../../constants';
import { useCanvasStore } from '../../store/useCanvasStore';
import type { ToolType } from '../../types';

interface DrawToolsProps {
  onUndo?: () => void;
  onRedo?: () => void;
  onClear?: () => void;
  brushOnly?: boolean;
}

export default function DrawTools({ onUndo, onRedo, onClear, brushOnly = false }: DrawToolsProps) {
  const { tool, setTool, color, setColor, size, setSize, stamp, setStamp } = useCanvasStore();

  const tools: { id: ToolType; icon: string; label: string }[] = brushOnly
    ? [{ id: 'brush', icon: '🖌️', label: 'Кисть' }]
    : [
        { id: 'brush', icon: '🖌️', label: 'Кисть' },
        { id: 'eraser', icon: '🧽', label: 'Ластик' },
        { id: 'fill', icon: '🪣', label: 'Заливка' },
        { id: 'stamp', icon: '⭐', label: 'Штампы' },
      ];

  return (
    <div className="rounded-2xl border-[3px] border-border-warm bg-white p-2 shadow-md">
      <div className="flex flex-wrap items-center gap-1.5">
        {tools.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTool(item.id)}
            className={`${tool === item.id ? 'btn-tool-active' : 'btn-tool-idle'} !h-11 !w-11 text-xl`}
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
            className="btn-tool-idle !h-11 !w-11 text-xl"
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
            className="btn-tool-idle !h-11 !w-11 text-xl"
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
            className="btn-tool-idle !h-11 !w-11 text-xl !bg-red-50 hover:!bg-red-100"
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
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform ${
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

      {tool === 'stamp' ? (
        // Режим штампов: вместо палитры — выбор штампа (на узких экранах
        // прокручивается, как палитра).
        <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {STAMPS.map((emoji) => {
            const active = stamp === emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => setStamp(emoji)}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-transform ${
                  active
                    ? 'scale-110 border-accent-blue bg-white ring-2 ring-accent-blue ring-offset-1'
                    : 'border-transparent bg-bg-mid hover:border-border-warm'
                }`}
                title={`Штамп ${emoji}`}
                aria-label={`Штамп ${emoji}`}
                aria-pressed={active}
              >
                <span className="text-2xl leading-none" aria-hidden="true">
                  {emoji}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-1.5 flex items-end gap-1.5">
          {/* Палитра прокручивается, а «свой цвет» всегда закреплён справа —
              иначе на телефоне кнопка «＋» уезжала за край экрана. */}
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {DRAW_COLORS.map((swatch) => {
              const active = color.toUpperCase() === swatch.toUpperCase();
              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-transform ${
                    active
                      ? 'scale-110 border-accent-blue ring-2 ring-accent-blue ring-offset-1'
                      : 'border-transparent hover:border-border-warm'
                  }`}
                  title={swatch}
                  aria-label={`Цвет ${swatch}`}
                  aria-pressed={active}
                >
                  <span
                    className="h-7 w-7 rounded-full border border-black/10"
                    style={{ backgroundColor: swatch }}
                  />
                </button>
              );
            })}
          </div>

          <label className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-border-warm">
            <span
              className="pointer-events-none absolute inset-1.5 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            <span className="pointer-events-none relative text-sm font-bold text-white drop-shadow-[0_1px_2px_rgba(61,43,31,0.9)]">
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
      )}
    </div>
  );
}
