import type { Landscape } from '../data/gameArt';

// Индексы существующего плейлиста. Внутри раунда остаёмся в одном настроении.
const tracks = {
  meadow: [4, 0, 6],
  forest: [6, 3, 0],
  candy: [5, 4, 3],
  space: [7, 8, 2],
  castle: [9, 2, 1],
  winter: [0, 7, 5],
  night: [1, 7, 9],
  run: [3, 4, 5, 6],
} as const satisfies Record<Landscape | 'night' | 'run', readonly number[]>;
export type MusicScene = keyof typeof tracks;

export function roundPlaylist(scene: MusicScene, round: number, previous: number) {
  const pool = tracks[scene];
  const start = Math.max(0, round - 1) % pool.length;
  const offset = (start + Number(pool[start] === previous)) % pool.length;
  return [...pool.slice(offset), ...pool.slice(0, offset)];
}
