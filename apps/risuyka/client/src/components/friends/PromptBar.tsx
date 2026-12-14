/**
 * Полоса «Общего задания»: слово, таймер, «Готово» и выбор времени.
 * Слово видят все — это общая задача, никаких догадок.
 */

import type { RoomView } from '../../friends/types';

export const TIMER_OPTIONS: Array<{ seconds: number; label: string }> = [
  { seconds: 30, label: '30 с' },
  { seconds: 60, label: '1 мин' },
  { seconds: 120, label: '2 мин' },
  { seconds: 180, label: '3 мин' },
  { seconds: 300, label: '5 мин' },
  { seconds: 600, label: '10 мин' },
];

interface PromptBarProps {
  view: RoomView;
  isHost: boolean;
  myId: string;
  remaining: number;
  onStart: () => void;
  onSetTimer: (seconds: number) => void;
  onFinish: () => void;
  onNext: () => void;
}

export default function PromptBar({
  view,
  isHost,
  myId,
  remaining,
  onStart,
  onSetTimer,
  onFinish,
  onNext,
}: PromptBarProps) {
  const prompt = view.prompt;
  const finished = prompt?.finished ?? [];
  const iDone = finished.includes(myId);
  const doneCount = view.players.filter((player) => finished.includes(player.id)).length;
  const timer = prompt?.timer ?? 120;

  if (view.phase === 'lobby') {
    return (
      <div className="mx-auto mt-1.5 flex w-full max-w-[1700px] flex-col gap-1.5 rounded-2xl border-2 border-border-warm bg-white px-2.5 py-1.5">
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 text-sm font-bold text-text-primary">
            {isHost
              ? 'Выберите время и начинайте — всем выпадет одно задание'
              : 'Ждём, когда хозяин начнёт задание…'}
          </span>
          {isHost && (
            <button type="button" className="btn-letter !px-4 !py-2 text-sm" onClick={onStart}>
              ▶ Начать
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Время на рисунок">
          <span className="text-xs font-bold text-text-muted">⏱ Время:</span>
          {TIMER_OPTIONS.map((option) => {
            const active = timer === option.seconds;
            return (
              <button
                key={option.seconds}
                type="button"
                disabled={!isHost}
                onClick={() => onSetTimer(option.seconds)}
                aria-pressed={active}
                className={`rounded-full border-2 px-3 py-1 text-xs font-bold transition-transform disabled:cursor-default ${
                  active
                    ? 'border-accent-blue bg-white text-text-primary'
                    : 'border-transparent bg-bg-mid text-text-secondary'
                } ${isHost ? 'active:scale-95' : 'opacity-80'}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (view.phase === 'playing') {
    return (
      <div className="mx-auto mt-1.5 flex w-full max-w-[1700px] flex-wrap items-center gap-2 rounded-2xl border-2 border-border-warm bg-white px-2.5 py-1.5">
        <span className="min-w-0 flex-1 text-sm font-bold text-text-secondary">
          Нарисуйте:{' '}
          <span className="text-lg text-text-primary">{prompt?.word ?? '…'}</span>
          <span className="ml-2 text-xs text-text-muted">
            готовы {doneCount} из {view.players.length}
          </span>
        </span>
        <span
          className={`badge-bukvosha shrink-0 ${remaining <= 10 ? '!bg-red-100 !text-danger' : ''}`}
        >
          ⏱ {remaining} с
        </span>
        {iDone ? (
          <span className="shrink-0 rounded-full bg-successBg px-3 py-1.5 text-sm font-bold text-success">
            ✅ Готово! Ждём остальных
          </span>
        ) : (
          <button type="button" className="btn-warm !px-4 !py-2 text-sm" onClick={onFinish}>
            ✅ Я нарисовал(а)
          </button>
        )}
      </div>
    );
  }

  // result
  return (
    <div className="mx-auto mt-1.5 flex w-full max-w-[1700px] items-center gap-2 rounded-2xl border-2 border-border-warm bg-white px-2.5 py-1.5">
      <span className="min-w-0 flex-1 text-sm font-bold text-text-primary">
        {prompt?.result === 'all' ? '🎉 Все нарисовали!' : '⏰ Время вышло!'} Слово было:{' '}
        <span className="text-base">{prompt?.word}</span>
      </span>
      {isHost && (
        <button type="button" className="btn-letter !px-4 !py-2 text-sm" onClick={onNext}>
          🔄 Новое задание
        </button>
      )}
    </div>
  );
}
