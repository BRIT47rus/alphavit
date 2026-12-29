import type { Landscape } from '../data/gameArt';
import type { Cell } from './mazeEngine';

export type Weather = 'sun' | 'rain' | 'mist' | 'rainbow' | 'moon' | 'snow' | 'stars';

// Погода закреплена за уровнем. Поворот экрана и повтор не меняют сценарий.
export function roundWeather(scene: Landscape, round: number, night: boolean, halfway: boolean): Weather {
  if (scene === 'winter') return 'snow';
  if (night) return 'moon';
  if (scene === 'space') return 'stars';
  if (scene === 'candy') return 'rainbow';
  const day = (round - 1) % 3;
  const rainy = scene === 'forest' ? day === 0 : day === 1;
  if (rainy) return halfway ? 'rainbow' : 'rain';
  return day === 2 ? 'mist' : 'sun';
}

export function puddleSpots(path: readonly Cell[], blocked: ReadonlySet<string>, columns = 0, rows = 0) {
  const tiles = path.slice(1, -1).filter(c => !blocked.has(`${c.x},${c.y}`));
  // В коротком раунде все клетки маршрута могут быть заняты буквами.
  for (let y = 1; y < rows - 1 && tiles.length < 2; y++) {
    for (let x = (y % 2 ? columns - 2 : 1); x > 0 && x < columns - 1; x += y % 2 ? -1 : 1) {
      if (blocked.has(`${x},${y}`) || path.some(p => p.x === x && p.y === y)) continue;
      tiles.push({ x, y });
      break;
    }
  }
  if (tiles.length < 3) return tiles;
  return [tiles[Math.floor(tiles.length * .25)]!, tiles[Math.floor(tiles.length * .75)]!];
}
