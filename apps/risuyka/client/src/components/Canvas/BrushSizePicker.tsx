/**
 * Выбор размера кисти
 */

import { useCanvasStore } from '../../store/useCanvasStore';
import { BRUSH_MIN_SIZE, BRUSH_MAX_SIZE } from '@shared/constants';

export default function BrushSizePicker() {
  const { size, setSize, color } = useCanvasStore();

  return (
    <div className="p-3 bg-white rounded-2xl shadow-soft border-2 border-gray-100">
      <label className="block text-sm text-gray-600 font-medium mb-2">
        Размер: {size}px
      </label>
      
      {/* Слайдер */}
      <input
        type="range"
        min={BRUSH_MIN_SIZE}
        max={BRUSH_MAX_SIZE}
        value={size}
        onChange={(e) => setSize(Number(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500"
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
              w-8 h-8 rounded-full transition-all
              ${size === s 
                ? 'ring-2 ring-primary-400 scale-110' 
                : 'bg-gray-200 hover:bg-gray-300'
              }
            `}
            style={{ backgroundColor: size === s ? color : undefined }}
            title={`${s}px`}
            aria-label={`Размер ${s}px`}
          >
            <span className="text-xs font-bold text-gray-700">{s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
