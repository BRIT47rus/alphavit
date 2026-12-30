/**
 * Режим 3 — «Одной линией, не отрывая пальца».
 * Кисть отключается, как только палец оторвался от экрана.
 */

import { useRef, useState } from 'react';
import DrawingCanvas from '../components/Canvas/DrawingCanvas';
import type { DrawingCanvasHandle } from '../components/Canvas/DrawingCanvas';
import DrawTools from '../components/Canvas/DrawTools';
import KittenMascot from '../components/UI/KittenMascot';
import StarReward from '../components/UI/StarReward';
import { getRandomWord } from '../data/words';
import type { Word } from '../data/words';
import { resetCanvasTool } from '../store/useCanvasStore';
import { addStars } from '../utils/storage';

type Phase = 'drawing' | 'result';

export default function OneLine() {
  const [word, setWord] = useState<Word>(() => getRandomWord(undefined, 1));
  const [phase, setPhase] = useState<Phase>('drawing');
  const [hasLine, setHasLine] = useState(false);

  const canvasRef = useRef<DrawingCanvasHandle>(null);

  const startNewWord = () => {
    setWord((current) => getRandomWord(undefined, 1, current.full));
    canvasRef.current?.clear();
    resetCanvasTool();
    setHasLine(false);
    setPhase('drawing');
  };

  const handleClear = () => {
    canvasRef.current?.clear();
    setHasLine(false);
  };

  const handleUndo = () => {
    canvasRef.current?.undo();
    if (canvasRef.current?.isEmpty()) setHasLine(false);
  };

  const handleDone = () => {
    if (!hasLine) return;
    addStars(1);
    setPhase('result');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <KittenMascot
        mood={phase === 'result' ? 'cheer' : hasLine ? 'wink' : 'happy'}
        size="sm"
        message={`Нарисуй одной линией: ${word.syllables}`}
        className="shrink-0"
      />

      <div className="hide-on-short flex flex-wrap items-center justify-between gap-2">
        <span className="badge-bukvosha">✍️ Не отрывай палец от экрана!</span>
        <span className={`badge-bukvosha ${hasLine ? 'badge-guess' : ''}`}>
          {hasLine ? 'Линия готова!' : 'Проведи линию'}
        </span>
      </div>

      <div className="canvas-frame canvas-grow relative flex-1">
        <DrawingCanvas
          ref={canvasRef}
          className="absolute inset-0"
          oneLine
          onStrokeEnd={() => setHasLine(true)}
        />
      </div>

      <DrawTools
        brushOnly
        onUndo={handleUndo}
        onClear={handleClear}
        onRedo={() => {
          canvasRef.current?.redo();
          setHasLine(true);
        }}
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-letter text-lg"
          onClick={handleDone}
          disabled={!hasLine}
        >
          ✅ Готово!
        </button>
        <button type="button" className="btn-outline" onClick={startNewWord}>
          🔄 Другое слово
        </button>
      </div>

      {phase === 'result' && (
        <StarReward
          result={{ stars: 1, message: 'Покажи рисунок другому игроку. Он угадал?', emoji: '⭐' }}
          title={`Твоя линия: ${word.syllables}`}
          nextLabel="Угадали! ⭐"
          onNext={startNewWord}
          secondaryLabel="Не угадали — новое слово"
          onSecondary={startNewWord}
        />
      )}
    </div>
  );
}
