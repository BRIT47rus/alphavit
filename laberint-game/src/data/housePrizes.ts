import { CRITTER_NAMES } from '../utils/critters';
import { EPISODES, WORLDS } from './expedition';
import { LEVELS } from './levels';

export const PANORAMAS = [
  { title: 'Весна', need: 1 },
  { title: 'Сияние', need: 12 },
  { title: 'Океан', need: 24 },
  { title: 'Вулкан', need: 42 },
  { title: 'Радуга', need: 60 },
] as const;
export const JOURNEY_SIZE = LEVELS.length + EPISODES.length;
export type HousePrize = {
  kind: 'guest' | 'panorama';
  index: number;
  title: string;
  need: number;
  count: number;
  episode?: number;
};

/** Уровень считается один раз, даже если его прошли в разных режимах. */
export function journeyPrizes(completed: ReadonlySet<string>, won: readonly number[]) {
  const classic = LEVELS.filter(l => completed.has(l.slug)).length;
  const episodes = EPISODES.filter(e => won.includes(e.id));
  const total = classic + episodes.length;
  const guests: HousePrize[] = WORLDS.map((world, index) => ({
    kind: 'guest', index, title: CRITTER_NAMES[index]!, need: world.words.length,
    count: episodes.filter(e => e.world === index).length,
    episode: EPISODES.find(e => e.world === index && !won.includes(e.id))?.id,
  }));
  const firstTrip = classic === LEVELS.length ? EPISODES.find(e => !won.includes(e.id))?.id : undefined;
  const panoramas: HousePrize[] = PANORAMAS.map(({ title, need }, index) => ({
    kind: 'panorama', index, title, need, count: total, episode: firstTrip,
  }));
  // При равном расстоянии до приза подсказываем цель с большим числом побед.
  const next = [...guests, ...panoramas].filter(item => item.count < item.need)
    .sort((a, b) => ((a.need - a.count) - (b.need - b.count)) || b.count - a.count)[0];
  return { classic, total, guests, panoramas, next };
}
export type JourneyPrizes = ReturnType<typeof journeyPrizes>;

/** Открывшиеся награды вычисляются из пройденных уровней. Храним только выбор. */
export type PrizeSelection = { guest?: number; panorama?: number };
export function availableSelection<T extends PrizeSelection>(saved: T, progress: JourneyPrizes): T {
  const selected = { ...saved };
  const earned = (item: HousePrize) => item.index === saved[item.kind] && item.count >= item.need;
  if (!progress.guests.some(earned)) delete selected.guest;
  if (!progress.panoramas.some(earned)) delete selected.panorama;
  return selected;
}

export function prizeHint(prize: HousePrize): string {
  const left = prize.need - prize.count;
  if (prize.kind === 'guest') return `${prize.title} · ${WORLDS[prize.index]!.short} ${prize.count}/${prize.need}`;
  const noun = left % 100 >= 11 && left % 100 <= 14 ? 'уровней' :
    left % 10 === 1 ? 'уровень' : [2, 3, 4].includes(left % 10) ? 'уровня' : 'уровней';
  return `${prize.title} · ещё ${left} ${noun}`;
}
