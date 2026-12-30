/**
 * Режим 1 — «Котёнок рисует — ты угадываешь».
 * Котёнок рисует слово штрих за штрихом, ребёнок выбирает ответ.
 */

import { useCallback, useEffect, useState } from 'react';
import KittenCanvas from '../components/UI/KittenCanvas';
import KittenMascot from '../components/UI/KittenMascot';
import StarReward from '../components/UI/StarReward';
import { getDrawingOptions, getRandomDrawing } from '../data/drawings';
import type { Drawing } from '../data/drawings';
import { calculateStars, getStarResult } from '../utils/scoring';
import type { StarResult } from '../utils/scoring';
import { addStars } from '../utils/storage';

const ROUNDS = 5;
const ROUND_TIME = 20;

type Phase = 'playing' | 'result' | 'summary';

interface RoundState {
  drawing: Drawing;
  options: Drawing[];
}

function newRound(excludeId?: string): RoundState {
  const drawing = getRandomDrawing(undefined, excludeId);
  return { drawing, options: getDrawingOptions(drawing, 4) };
}

export default function KittenGuesser() {
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<RoundState>(() => newRound());
  const [phase, setPhase] = useState<Phase>('playing');
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [result, setResult] = useState<StarResult | null>(null);
  const [totalStars, setTotalStars] = useState(0);
  const [streak, setStreak] = useState(0);

  const finishRound = useCallback(
    (stars: StarResult, guessed: boolean) => {
      const nextStreak = guessed ? streak + 1 : 0;
      setResult(stars);
      setTotalStars((value) => value + stars.stars);
      setStreak(nextStreak);
      addStars(stars.stars, guessed ? 1 : 0, nextStreak);
      setPhase('result');
    },
    [streak]
  );

  // Таймер раунда.
  useEffect(() => {
    if (phase !== 'playing') return;

    const timer = window.setInterval(() => {
      setTimeLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, roundIndex]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      finishRound(getStarResult(0), false);
    }
  }, [timeLeft, phase, finishRound]);

  const handleAnswer = (option: Drawing) => {
    if (phase !== 'playing') return;

    if (option.id === round.drawing.id) {
      finishRound(calculateStars(timeLeft, ROUND_TIME), true);
      return;
    }

    setWrongIds((current) => (current.includes(option.id) ? current : [...current, option.id]));
  };

  const handleNext = () => {
    if (roundIndex + 1 >= ROUNDS) {
      setPhase('summary');
      return;
    }

    setRoundIndex((value) => value + 1);
    setRound((current) => newRound(current.drawing.id));
    setTimeLeft(ROUND_TIME);
    setWrongIds([]);
    setResult(null);
    setPhase('playing');
  };

  const handleRestart = () => {
    setRoundIndex(0);
    setRound(newRound());
    setTimeLeft(ROUND_TIME);
    setWrongIds([]);
    setResult(null);
    setTotalStars(0);
    setStreak(0);
    setPhase('playing');
  };

  if (phase === 'summary') {
    return (
      <div className="flex flex-1 items-center justify-center py-6">
        <StarReward
          result={{
            stars: Math.min(3, Math.round(totalStars / ROUNDS)),
            message: `Ты собрал ${totalStars} ${totalStars === 1 ? 'звёздочку' : 'звёздочек'}! Лучшая серия: ${streak}.`,
            emoji: '🌟',
          }}
          title="Молодец!"
          nextLabel="Играть ещё"
          onNext={handleRestart}
        />
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col items-center gap-3 overflow-y-auto pb-2">
      {/* Раунд и таймер */}
      <div className="flex w-full max-w-md items-center justify-between gap-2">
        <span className="badge-bukvosha">Раунд {roundIndex + 1} / {ROUNDS}</span>
        <span
          className={`badge-bukvosha ${timeLeft <= 5 ? '!bg-red-100 !text-danger' : ''}`}
        >
          ⏱ {timeLeft} с
        </span>
      </div>

      <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-white/70">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-linear"
          style={{
            width: `${Math.max(0, (timeLeft / ROUND_TIME) * 100)}%`,
            background: timeLeft <= 5 ? '#E74C3C' : '#6BCB77',
          }}
        />
      </div>

      <KittenMascot
        mood={result ? (result.stars > 0 ? 'cheer' : 'wink') : wrongIds.length ? 'wink' : 'thinking'}
        size="sm"
        message={
          phase === 'result' && result
            ? result.stars > 0
              ? 'Угадал! Вот это да!'
              : `Это был ${round.drawing.word}`
            : 'Что рисует Котёнок?'
        }
        className="w-full max-w-md"
      />

      {/* Рисунок */}
      <div className="canvas-frame aspect-square w-full max-w-md">
        <KittenCanvas
          key={`${round.drawing.id}-${roundIndex}`}
          strokes={round.drawing.strokes}
          duration={4200}
        />
      </div>

      {/* Варианты ответа */}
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
          title={result.stars > 0 ? 'Угадал!' : `Это был ${round.drawing.word}`}
          nextLabel="Дальше →"
          onNext={handleNext}
        />
      )}
    </div>
  );
}
