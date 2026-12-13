/**
 * Звёздочки и поощрения.
 */

export interface StarResult {
  stars: number;
  message: string;
  emoji: string;
}

const STAR_MESSAGES: Record<number, string> = {
  3: 'Вот это да! Настоящий художник-сыщик!',
  2: 'Молодец! Очень быстро!',
  1: 'Ура! Ты угадал!',
  0: 'Ничего страшного — попробуем ещё!',
};

export function getStarResult(stars: number): StarResult {
  const safe = Math.max(0, Math.min(3, Math.round(stars)));
  return {
    stars: safe,
    message: STAR_MESSAGES[safe] ?? STAR_MESSAGES[0]!,
    emoji: safe === 3 ? '🌟' : safe === 2 ? '⭐' : safe === 1 ? '✨' : '🐾',
  };
}

/** Звёзды за скорость: чем больше времени осталось, тем больше звёзд. */
export function calculateStars(timeLeft: number, totalTime: number): StarResult {
  if (totalTime <= 0) return getStarResult(1);
  const ratio = Math.max(0, Math.min(1, timeLeft / totalTime));
  if (ratio > 0.66) return getStarResult(3);
  if (ratio > 0.33) return getStarResult(2);
  if (timeLeft > 0) return getStarResult(1);
  return getStarResult(0);
}

/** Звёзды за «Угадай по 3 деталям»: чем меньше открыл, тем лучше. */
export function starsForRevealed(revealed: number): StarResult {
  if (revealed <= 2) return getStarResult(3);
  if (revealed <= 4) return getStarResult(2);
  return getStarResult(1);
}

export function renderStars(count: number): string {
  return '⭐'.repeat(Math.max(0, Math.min(3, count)));
}
