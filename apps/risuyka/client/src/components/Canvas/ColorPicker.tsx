/**
 * Палитра цветов
 * Стиль — Буквоша (песочные границы, мягкие тени, тёплые цвета)
 */

import { useCanvasStore } from '../../store/useCanvasStore';

export default function ColorPicker() {
  const { color, colors, setColor } = useCanvasStore();

  return (
    <div className="p-4 bg-white rounded-2xl shadow-md border-[3px] border-border-warm">
      <h3 className="text-sm font-bold text-text-primary mb-3">🎨 Цвет</h3>
      
      <div className="grid grid-cols-6 gap-2">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={`
              w-10 h-10 rounded-xl transition-all
              ${color === c 
                ? 'ring-4 ring-accent-blue ring-offset-2 scale-110' 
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
        <label className="text-sm text-text-secondary font-medium">Свой цвет:</label>
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-10 h-10 rounded-xl cursor-pointer border-2 border-border-warm"
          aria-label="Выбрать свой цвет"
        />
        <span className="text-xs text-text-muted font-mono">{color.toUpperCase()}</span>
      </div>
    </div>
  );
}
