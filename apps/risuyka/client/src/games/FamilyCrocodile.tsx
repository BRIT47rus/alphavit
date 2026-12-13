/**
 * Режим 2 — «Семейный Крокодил» (передай устройство).
 * Один игрок рисует слово, второй угадывает вслух.
 */

import { useEffect, useRef, useState } from 'react';
import DrawingCanvas from '../components/Canvas/DrawingCanvas';
import type { DrawingCanvasHandle } from '../components/Canvas/DrawingCanvas';
import DrawTools from '../components/Canvas/DrawTools';
import KittenMascot from '../components/UI/KittenMascot';
import StarReward from '../components/UI/StarReward';
import { getRandomWord } from '../data/words';
import type { Word } from '../data/words';
import { resetCanvasTool } from '../store/useCanvasStore';
import { getStarResult } from '../utils/scoring';
import { addCrocodileScore, loadProgress } from '../utils/storage';

const ROUND_TIME = 60;
const DRAWERS = ['Игрок 1', 'Игрок 2'] as const;

type Phase = 'handoff' | 'secret' | 'drawing' | 'end';
type Outcome = 'guessed' | 'skipped' | 'timeout';

export default function FamilyCrocodile() {
  const [drawerIndex, setDrawerIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<Phase>('handoff');
  const [word, setWord] = useState<Word>(() => getRandomWord(undefined, 1));
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [score, setScore] = useState(() => loadProgress().crocodileScore);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [peek, setPeek] = useState(false);

  const canvasRef = useRef<DrawingCanvasHandle>(null);
  const drawer = DRAWERS[drawerIndex]!;

  // Таймер раунда.
  useEffect(() => {
    if (phase !== 'drawing') return;

    const timer = window.setInterval(() => {
      setTimeLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'drawing' && timeLeft === 0) {
      setOutcome('timeout');
      setPeek(false);
      setPhase('end');
    }
  }, [timeLeft, phase]);

  const beginDrawing = () => {
    canvasRef.current?.clear();
    resetCanvasTool();
    setTimeLeft(ROUND_TIME);
    setPeek(false);
    setPhase('drawing');
  };

  const handleGuessed = () => {
    const next = addCrocodileScore(1);
    setScore(next.crocodileScore);
    setOutcome('guessed');
    setPeek(false);
    setPhase('end');
  };

  const handleSkip = () => {
    setOutcome('skipped');
    setPeek(false);
    setPhase('end');
  };

  const nextRound = () => {
    setDrawerIndex((value) => (value + 1) % DRAWERS.length);
    setWord((current) => getRandomWord(undefined, 1, current.full));
    setRound((value) => value + 1);
    setOutcome(null);
    setTimeLeft(ROUND_TIME);
    setPhase('handoff');
  };

  // ─── Экран передачи хода ────────────────────────────────

  if (phase === 'handoff' || phase === 'secret') {
    const secret = phase === 'secret';

    return (
      <div className="flex flex-1 items-center justify-center py-4">
        <div className="card-bukvosha w-full max-w-md text-center">
          <div className="mb-4 flex items-center justify-between">
            <span className="badge-bukvosha">Раунд {round}</span>
            <span className="badge-host">Счёт: {score} ⭐</span>
          </div>

          <KittenMascot
            mood={secret ? 'wink' : 'happy'}
            size="md"
            className="mb-4 justify-center"
          />

          <h2 className="mb-2 text-2xl font-bold text-text-primary">
            {secret ? 'Слово для художника' : 'Передай устройство!'}
          </h2>

          <p className="mb-4 text-base font-medium text-text-secondary">
            {secret ? 'Смотри, чтобы никто не подсмотрел 🙂' : `Сейчас рисует ${drawer}.`}
          </p>

          <div className="mb-5 flex items-center justify-center gap-2">
            {DRAWERS.map((name, index) => (
              <button
                key={name}
                type="button"
                onClick={() => setDrawerIndex(index)}
                className={`rounded-full border-[3px] px-4 py-2 text-sm font-bold transition-colors ${
                  index === drawerIndex
                    ? 'border-accent-blue bg-accent-blue/10 text-text-primary'
                    : 'border-border-warm bg-white text-text-secondary'
                }`}
                aria-pressed={index === drawerIndex}
              >
                {name}
              </button>
            ))}
          </div>

          {secret ? (
            <>
              <div className="mb-5 rounded-2xl border-[3px] border-border-warm bg-surface-light px-4 py-6">
                <div className="font-display text-4xl font-bold tracking-wide text-text-primary sm:text-5xl">
                  {word.syllables}
                </div>
                <div className="mt-2 text-sm font-bold text-text-muted">({word.full})</div>
              </div>

              <button type="button" className="btn-warm w-full text-lg" onClick={beginDrawing}>
                🙈 Скрыть и начать рисовать
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn-warm w-full text-lg"
              onClick={() => setPhase('secret')}
            >
              👀 Показать слово
            </button>
          )}
        </div>
      </div>
    );
  }

  // ─── Экран рисования ────────────────────────────────────

  if (phase === 'drawing') {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="badge-bukvosha">Рисует: {drawer}</span>

          <button
            type="button"
            className="badge-bukvosha select-none !bg-surface-light"
            onPointerDown={() => setPeek(true)}
            onPointerUp={() => setPeek(false)}
            onPointerLeave={() => setPeek(false)}
            onPointerCancel={() => setPeek(false)}
            aria-label="Показать слово, пока держишь кнопку"
          >
            {peek ? word.syllables : '👀 Подсказка (держать)'}
          </button>

          <span
            className={`badge-bukvosha ${timeLeft <= 10 ? '!bg-red-100 !text-danger' : ''}`}
            aria-live="polite"
          >
            ⏱ {timeLeft} с
          </span>
        </div>

        <div className="canvas-frame relative min-h-[220px] flex-1">
          <DrawingCanvas
            ref={canvasRef}
            className="absolute inset-0"
            onStrokeEnd={() => undefined}
          />
        </div>

        <DrawTools
          onUndo={() => canvasRef.current?.undo()}
          onRedo={() => canvasRef.current?.redo()}
          onClear={() => canvasRef.current?.clear()}
        />

        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-letter text-lg" onClick={handleGuessed}>
            ✅ Угадали! +1
          </button>
          <button type="button" className="btn-outline" onClick={handleSkip}>
            Пропустить →
          </button>
        </div>
      </div>
    );
  }

  // ─── Итог раунда ────────────────────────────────────────

  const guessed = outcome === 'guessed';
  const title = guessed
    ? `Слово: ${word.syllables}`
    : outcome === 'timeout'
      ? `Время вышло! Слово: ${word.syllables}`
      : `Пропустили. Слово: ${word.syllables}`;

  return (
    <div className="flex flex-1 items-center justify-center py-4">
      <StarReward
        result={getStarResult(guessed ? 1 : 0)}
        title={title}
        nextLabel="Следующий раунд →"
        onNext={nextRound}
      />
    </div>
  );
}
