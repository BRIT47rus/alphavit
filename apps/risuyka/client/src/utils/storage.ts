/**
 * Локальный прогресс (localStorage). Без сети — только устройство ребёнка.
 */

export interface Progress {
  /** Всего звёздочек за всё время. */
  stars: number;
  /** Угадано слов. */
  guessed: number;
  /** Лучшая серия без ошибок. */
  bestStreak: number;
  /** Счёт в «Семейном Крокодиле». */
  crocodileScore: number;
}

const STORAGE_KEY = '@risuyka_progress';

const EMPTY: Progress = {
  stars: 0,
  guessed: 0,
  bestStreak: 0,
  crocodileScore: 0,
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      stars: Number(parsed.stars) || 0,
      guessed: Number(parsed.guessed) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      crocodileScore: Number(parsed.crocodileScore) || 0,
    };
  } catch {
    return { ...EMPTY };
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Приватный режим / переполнение — просто не сохраняем.
  }
}

/** Обновить прогресс и вернуть новое значение. */
export function updateProgress(patch: (current: Progress) => Partial<Progress>): Progress {
  const current = loadProgress();
  const next: Progress = { ...current, ...patch(current) };
  saveProgress(next);
  return next;
}

export function addStars(stars: number, guessed = 0, streak = 0): Progress {
  return updateProgress((current) => ({
    stars: current.stars + stars,
    guessed: current.guessed + guessed,
    bestStreak: Math.max(current.bestStreak, streak),
  }));
}

export function addCrocodileScore(points: number): Progress {
  return updateProgress((current) => ({
    crocodileScore: current.crocodileScore + points,
  }));
}

export function resetProgress(): Progress {
  saveProgress({ ...EMPTY });
  return { ...EMPTY };
}
