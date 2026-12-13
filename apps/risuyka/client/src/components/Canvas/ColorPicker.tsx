/**
 * Палитра цветов
 */

import { useCanvasStore } from '../../store/useCanvasStore';

export default function ColorPicker() {
  const { color, colors, setColor } = useCanvasStore();

  return (
    <div className="p-3 bg-white rounded-2xl shadow-soft border-2 border-gray-100">
      <div className="grid grid-cols-6 gap-2">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={`
              w-10 h-10 rounded-xl transition-all
              ${color === c 
                ? 'ring-4 ring-primary-400 ring-offset-2 scale-110' 
                : 'hover:scale-105'
              }
            `}
            style={{ backgroundColor: c }}
            title={c}
            aria-label={`Цвет ${c}`}
          />
        ))}
      </div>

      {/* Кастомный цвет */}
      <div className="mt-3 flex items-center gap-2">
        <label className="text-sm text-gray-600 font-medium">Свой цвет:</label>
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200"
          aria-label="Выбрать свой цвет"
        />
        <span className="text-xs text-gray-500 font-mono">{color.toUpperCase()}</span>
      </div>
    </div>
  );
}
