/**
 * Режим 5 — «Дорисуй за Котёнком».
 * Котёнок даёт заготовку, ребёнок превращает её в предмет.
 */

import { useEffect, useRef, useState } from 'react';
import DrawingCanvas from '../components/Canvas/DrawingCanvas';
import type { DrawingCanvasHandle } from '../components/Canvas/DrawingCanvas';
import DrawTools from '../components/Canvas/DrawTools';
import KittenMascot from '../components/UI/KittenMascot';
import StarReward from '../components/UI/StarReward';
import { getRandomBaseShape } from '../data/drawings';
import type { BaseShape } from '../data/drawings';
import { resetCanvasTool } from '../store/useCanvasStore';
import { addStars } from '../utils/storage';

type Phase = 'drawing' | 'done';

export default function CompleteDrawing() {
  const [shape, setShape] = useState<BaseShape>(() => getRandomBaseShape());
  const [phase, setPhase] = useState<Phase>('drawing');
  const [saved, setSaved] = useState(false);

  const canvasRef = useRef<DrawingCanvasHandle>(null);

  // Новая заготовка — чистый лист.
  useEffect(() => {
    canvasRef.current?.clear();
    resetCanvasTool();
    setPhase('drawing');
    setSaved(false);
  }, [shape.id]);

  const handleDone = () => {
    addStars(2);
    setPhase('done');
  };

  const handleSave = () => {
    const dataUrl = canvasRef.current?.save();
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `bukvosha-risuyka-${shape.word.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setSaved(true);
  };

  const nextShape = () => {
    setShape((current) => getRandomBaseShape(current.id));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <KittenMascot mood="thinking" size="sm" message={shape.prompt} className="shrink-0" />

      <div className="hide-on-short flex flex-wrap items-center justify-between gap-2">
        <span className="badge-bukvosha">🐾 Заготовка Котёнка</span>
        <span className="badge-bukvosha">Дорисуй и нажми «Готово»</span>
      </div>

      <div className="canvas-frame canvas-grow relative flex-1">
        <DrawingCanvas
          ref={canvasRef}
          className="absolute inset-0"
          baseDrawing={shape.strokes}
        />
      </div>

      <DrawTools
        onUndo={() => canvasRef.current?.undo()}
        onClear={() => canvasRef.current?.clear()}
        onRedo={() => canvasRef.current?.redo()}
      />

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-letter text-lg" onClick={handleDone}>
          ✅ Готово!
        </button>
        <button type="button" className="btn-outline" onClick={nextShape}>
          🔄 Другая заготовка
        </button>
      </div>

      {phase === 'done' && (
        <StarReward
          result={{ stars: 3, message: 'Твой рисунок получился замечательным!', emoji: '🌟' }}
          title="Как красиво!"
          nextLabel={saved ? '🖍️ Ещё заготовка →' : '💾 Сохранить рисунок'}
          onNext={saved ? nextShape : handleSave}
          secondaryLabel={saved ? undefined : 'Другая заготовка'}
          onSecondary={saved ? undefined : nextShape}
        />
      )}
    </div>
  );
}
