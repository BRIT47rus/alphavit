import type { Landscape } from '../data/gameArt';

const worlds: Landscape[] = ['meadow', 'forest', 'winter', 'candy', 'castle', 'space'];
export const puppyGifts = [
  { icon: 'fish', name: 'рыбка' },
  { icon: 'bone', name: 'косточка' },
  { icon: 'gift', name: 'подарок' },
] as const;

/** На пикнике три разных гостя, каждый получит свою игрушку ровно один раз. */
export function dealPuppies(host: Landscape, seed: number) {
  const others = worlds.filter(w => w !== host);
  const puppies = puppyGifts.map((gift, i) => ({
    ...gift,
    world: others[(seed + i) % others.length]!,
  }));
  const first = seed % puppies.length;
  const step = seed % 2 === 0 ? 1 : 2;
  const order = puppies.map((_, i) => (first + i * step) % puppies.length);
  return { puppies, order };
}
