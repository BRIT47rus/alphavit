import { dateKey } from './levels';

/** Награда за день с игрой, а не за непрерывную серию. */
export const KITTENS = [
  { id: 'mint', label: 'Мята', paws: 1 },
  { id: 'lilac', label: 'Звёздочка', paws: 3 },
  { id: 'sunset', label: 'Ириска', paws: 5 },
] as const;
export const PAW_LIMIT = KITTENS[KITTENS.length - 1]!.paws;
export type PreviousStreak = { count: number; last: string };

function isDay(day: unknown): day is string {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && dateKey(new Date(day + 'T12:00:00')) === day;
}

/** Старая серия засчитывается целиком. Одну дату нельзя обменять на две лапки. */
export function collectPaws(saved: unknown, streak: PreviousStreak, today?: string): string[] {
  const days = new Set(Array.isArray(saved) ? saved.filter(isDay) : []);
  if (Number.isSafeInteger(streak.count) && streak.count > 0 && isDay(streak.last)) {
    const date = new Date(streak.last + 'T12:00:00');
    for (let i = 0; i < streak.count && days.size < PAW_LIMIT; i++) {
      days.add(dateKey(date));
      date.setDate(date.getDate() - 1);
    }
  }
  if (isDay(today)) days.add(today);
  return [...days].slice(0, PAW_LIMIT);
}
