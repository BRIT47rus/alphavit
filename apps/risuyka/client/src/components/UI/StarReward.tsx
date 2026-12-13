/**
 * Результат раунда: звёздочки и кнопка «Дальше».
 */

import type { StarResult } from '../../utils/scoring';

interface StarRewardProps {
  result: StarResult;
  title?: string;
  nextLabel?: string;
  onNext?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export default function StarReward({
  result,
  title,
  nextLabel = 'Дальше →',
  onNext,
  secondaryLabel,
  onSecondary,
}: StarRewardProps) {
  return (
    <div className="star-overlay" role="dialog" aria-live="polite" aria-label="Результат раунда">
      <div className="card-bukvosha w-full max-w-md text-center">
        <div className="mb-3 text-5xl sm:text-6xl" aria-hidden="true">
          {result.stars > 0 ? '🎉' : '🐾'}
        </div>

        <div className="mb-2 text-4xl tracking-wider" aria-label={`${result.stars} из 3 звёзд`}>
          {result.stars > 0 ? '⭐'.repeat(result.stars) : '☆☆☆'}
        </div>

        {title && <h2 className="mb-2 text-2xl font-bold text-text-primary">{title}</h2>}
        <p className="mb-5 text-base font-medium text-text-secondary">{result.message}</p>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {onNext && (
            <button type="button" className="btn-warm w-full sm:w-auto" onClick={onNext}>
              {nextLabel}
            </button>
          )}
          {onSecondary && secondaryLabel && (
            <button type="button" className="btn-outline w-full sm:w-auto" onClick={onSecondary}>
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
