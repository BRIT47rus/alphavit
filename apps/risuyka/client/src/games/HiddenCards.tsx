/**
 * Режим 6 — «Угадай по 3 деталям».
 * Рисунок спрятан за 9 карточками: открывай по одной и угадывай.
 */

import { useState } from 'react';
import KittenCanvas from '../components/UI/KittenCanvas';
import KittenMascot from '../components/UI/KittenMascot';
import StarReward from '../components/UI/StarReward';
import { getDrawingOptions, getRandomDrawing } from '../data/drawings';
import type { Drawing } from '../data/drawings';
import { starsForRevealed } from '../utils/scoring';
import type { StarResult } from '../utils/scoring';
import { addStars } from '../utils/storage';

const CELLS = 9;

interface RoundState {
  drawing: Drawing;
  options: Drawing[];
}

type Phase = 'playing' | 'result';

function newRound(excludeId?: string): RoundState {
  const drawing = getRandomDrawing(undefined, excludeId);
  return { drawing, options: getDrawingOptions(drawing, 4) };
}

export default function HiddenCards() {
  const [round, setRound] = useState<RoundState>(() => newRound());
  const [revealed, setRevealed] = useState<number[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('playing');
  const [result, setResult] = useState<StarResult | null>(null);

  const handleReveal = (index: number) => {
    if (phase !== 'playing' || revealed.includes(index)) return;
    setRevealed((current) => [...current, index]);
  };

  const handleAnswer = (option: Drawing) => {
    if (phase !== 'playing') return;

    if (option.id === round.drawing.id) {
      const stars = starsForRevealed(revealed.length);
      setResult(stars);
      addStars(stars.stars, 1);
      setPhase('result');
      return;
    }

    setWrongIds((current) => (current.includes(option.id) ? current : [...current, option.id]));
  };

  const nextRound = () => {
    setRound((current) => newRound(current.drawing.id));
    setRevealed([]);
    setWrongIds([]);
    setResult(null);
    setPhase('playing');
  };

  return (
    <div className="flex flex-1 flex-col items-center gap-3 overflow-y-auto pb-2">
      <KittenMascot
        mood={result ? 'cheer' : wrongIds.length ? 'wink' : revealed.length ? 'thinking' : 'happy'}
        size="sm"
        message="Открой карточки и угадай рисунок!"
        className="w-full max-w-md"
      />

      <div className="flex w-full max-w-md items-center justify-between gap-2">
        <span className="badge-bukvosha">Открыто: {revealed.length} из {CELLS}</span>
        <span className="badge-bukvosha !bg-surface-light">
          {revealed.length <= 2 ? '⭐⭐⭐' : revealed.length <= 4 ? '⭐⭐' : '⭐'}
        </span>
      </div>

      <div className="canvas-frame relative aspect-square w-full max-w-md">
        <KittenCanvas strokes={round.drawing.strokes} duration={0} paper />

        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-1 p-1">
          {Array.from({ length: CELLS }, (_, index) => {
            const open = revealed.includes(index);
            return (
              <button
                key={index}
                type="button"
                onClick={() => handleReveal(index)}
                disabled={open || phase !== 'playing'}
                className={`flex items-center justify-center rounded-xl border-[3px] text-2xl transition-all sm:text-3xl ${
                  open
                    ? 'pointer-events-none border-transparent bg-transparent'
                    : 'border-border-warm bg-white shadow-sm hover:scale-[1.02] hover:bg-surface-light active:scale-95'
                }`}
                aria-label={open ? 'Карточка открыта' : `Открыть карточку ${index + 1}`}
                aria-hidden={open}
              >
                {open ? '' : '🐾'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-2 sm:gap-3">
        {round.options.map((option) => {
          const wrong = wrongIds.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleAnswer(option)}
              disabled={wrong || phase !== 'playing'}
              className={`choice-btn ${wrong ? 'choice-btn-wrong' : ''}`}
            >
              {option.word}
            </button>
          );
        })}
      </div>

      {phase === 'result' && result && (
        <StarReward
          result={result}
          title={`Это ${round.drawing.syllables}!`}
          nextLabel="Следующий рисунок →"
          onNext={nextRound}
        />
      )}
    </div>
  );
}
