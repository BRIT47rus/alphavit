/**
 * Выбор размера кисти
 * Стиль — Буквоша (песочные границы, мягкие тени, тёплые цвета)
 */

import { useCanvasStore } from '../../store/useCanvasStore';
import { BRUSH_MIN_SIZE, BRUSH_MAX_SIZE } from '@shared/constants';

export default function BrushSizePicker() {
  const { size, setSize, color } = useCanvasStore();

  return (
    <div className="p-4 bg-white rounded-2xl shadow-md border-[3px] border-border-warm">
      <h3 className="text-sm font-bold text-text-primary mb-3">
        📏 Размер: {size}px
      </h3>
      
      {/* Слайдер */}
      <input
        type="range"
        min={BRUSH_MIN_SIZE}
        max={BRUSH_MAX_SIZE}
        value={size}
        onChange={(e) => setSize(Number(e.target.value))}
        className="w-full h-2 bg-bg-mid rounded-lg appearance-none cursor-pointer accent-accent-blue"
        aria-label="Размер кисти"
      />

      {/* Превью */}
      <div className="mt-3 flex items-center justify-center">
        <div
          className="rounded-full"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            backgroundColor: color,
            minWidth: '4px',
            minHeight: '4px',
          }}
        />
      </div>

      {/* Быстрые размеры */}
      <div className="mt-3 flex gap-2 justify-center">
        {[3, 5, 10, 20].map((s) => (
          <button
            key={s}
            onClick={() => setSize(s)}
            className={`
              w-8 h-8 rounded-full transition-all flex items-center justify-center
              ${size === s 
                ? 'ring-2 ring-accent-blue scale-110' 
                : 'bg-bg-mid hover:bg-surface-light'
              }
            `}
            style={{ backgroundColor: size === s ? color : undefined }}
            title={`${s}px`}
            aria-label={`Размер ${s}px`}
          >
            <span className="text-xs font-bold text-text-primary">{s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
