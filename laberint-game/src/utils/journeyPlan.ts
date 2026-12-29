/** Номера 1–30 хранятся за Азбукой, 31–60 за сюжетными главами экспедиции.
 * Дни считаются по местным полуночам, неделя начинается в понедельник. */
export const JOURNEY_KEY = '@laberint_journey';
export type Period = 'day' | 'week';
export type Journey = {
  day: number; week: number; today: number[]; weekly: number[]; stamps: number[];
};
export type Trail = {
  period: Period; levels: number[]; done: number[]; prize: number; complete: boolean;
};

function cycle(n: number, span: number) {
  return ((n % span) + span) % span;
}

export function localDay(date: Date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

function wins(saved: unknown) {
  if (!Array.isArray(saved)) return [];
  return [...new Set<number>(saved.filter(n => Number.isInteger(n) && n >= 1 && n <= 60))];
}

export function readJourney(raw: string | null, date = new Date()): Journey {
  const day = localDay(date);
  const week = Math.floor((day + 3) / 7);
  let saved: Partial<Journey> | null = null;
  try { saved = JSON.parse(raw ?? 'null'); } catch { /* Пустой альбом. */ }
  const stamps = Array.from({ length: 10 }, (_, n) => {
    const count = Array.isArray(saved?.stamps) ? saved.stamps[n] : 0;
    return typeof count === 'number' && Number.isSafeInteger(count) && count > 0 ? Math.min(count, 9999) : 0;
  });
  return { day, week, stamps,
    today: saved?.day === day ? wins(saved.today) : [],
    weekly: saved?.week === week ? wins(saved.weekly) : [],
  };
}

/** За пять дней и пять недель можно собрать все десять разных марок.
 * Ежедневные и недельные маршруты могут пересекаться. Одна победа идёт в оба. */
export function journeyTrail(book: Journey, period: Period): Trail {
  const daily = period === 'day';
  const n = book[period];
  const stamp = cycle(n, 5);
  const variant = cycle(Math.floor(n / 5), 6);
  const levels = daily ? [
    stamp * 6 + variant + 1,
    31 + cycle(n * 7 + 4, 30),
  ] : [
    1 + cycle(n * 11 + 1, 30), 31 + stamp * 6 + variant,
    1 + cycle(n * 11 + 14, 30), 31 + cycle(stamp + 2, 5) * 6 + cycle(variant + 3, 6),
  ];
  const done = levels.filter(id => (daily ? book.today : book.weekly).includes(id));
  return { period, levels, done, prize: daily ? stamp : stamp + 5, complete: done.length === levels.length };
}

export function addJourneyWin(book: Journey, level: number): Journey {
  if (!Number.isInteger(level) || level < 1 || level > 60 || book.today.includes(level)) return book;
  const next = {
    ...book, today: [...book.today, level],
    weekly: book.weekly.includes(level) ? book.weekly : [...book.weekly, level],
    stamps: book.stamps.slice(),
  };
  for (const period of ['day', 'week'] as const) {
    const goal = journeyTrail(next, period);
    if (goal.complete && !journeyTrail(book, period).complete) next.stamps[goal.prize] = next.stamps[goal.prize]! + 1;
  }
  return next;
}
