/**
 * Режим 4 — «Невидимые чернила».
 * Ребёнок рисует «вслепую», видит только лапки Котёнка.
 */

import { useRef, useState } from 'react';
import DrawingCanvas from '../components/Canvas/DrawingCanvas';
import type { DrawingCanvasHandle } from '../components/Canvas/DrawingCanvas';
import DrawTools from '../components/Canvas/DrawTools';
import KittenMascot from '../components/UI/KittenMascot';
import { getRandomWord } from '../data/words';
import type { Word } from '../data/words';
import { resetCanvasTool } from '../store/useCanvasStore';

type Phase = 'drawing' | 'revealed';

export default function InvisibleInk() {
  const [word, setWord] = useState<Word>(() => getRandomWord(undefined, 1));
  const [phase, setPhase] = useState<Phase>('drawing');
  const [hasDrawing, setHasDrawing] = useState(false);

  const canvasRef = useRef<DrawingCanvasHandle>(null);

  const handleClear = () => {
    canvasRef.current?.clear();
    setHasDrawing(false);
  };

  const handleReveal = () => {
    if (!hasDrawing) return;
    canvasRef.current?.reveal();
    setPhase('revealed');
  };

  const retry = () => {
    canvasRef.current?.clear();
    resetCanvasTool();
    setHasDrawing(false);
    setPhase('drawing');
  };

  const newWord = () => {
    setWord((current) => getRandomWord(undefined, 1, current.full));
    retry();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <KittenMascot
        mood={phase === 'revealed' ? 'cheer' : 'wink'}
        size="sm"
        message={
          phase === 'revealed'
            ? 'Смотри, что получилось!'
            : `Нарисуй вслепую: ${word.syllables}`
        }
        className="shrink-0"
      />

      <div className="hide-on-short flex flex-wrap items-center justify-between gap-2">
        <span className="badge-bukvosha">
          {phase === 'revealed' ? '✨ Чернила проявились' : '🐾 Видны только лапки'}
        </span>
        <span className={`badge-bukvosha ${phase === 'revealed' ? 'badge-guess' : ''}`}>
          {phase === 'revealed' ? 'Смотри, что получилось!' : 'Рисуй не подглядывая'}
        </span>
      </div>

      <div className="canvas-frame canvas-grow relative flex-1">
        <DrawingCanvas
          ref={canvasRef}
          className="absolute inset-0"
          hidden={phase === 'drawing'}
          pawTrail={phase === 'drawing'}
          onChange={(engine) => setHasDrawing(!engine.isEmpty())}
        />
      </div>

      <DrawTools
        onUndo={() => canvasRef.current?.undo()}
        onClear={handleClear}
        onRedo={() => canvasRef.current?.redo()}
      />

      {phase === 'drawing' ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn-letter text-lg"
            onClick={handleReveal}
            disabled={!hasDrawing}
          >
            ✨ Готово — проявить!
          </button>
          <button type="button" className="btn-outline" onClick={newWord}>
            🔄 Другое слово
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-warm text-lg" onClick={retry}>
            🖌️ Ещё рисунок
          </button>
          <button type="button" className="btn-outline" onClick={newWord}>
            🔄 Другое слово
          </button>
        </div>
      )}
    </div>
  );
}
