import { describe, it, expect } from '@jest/globals';
import { puddleSpots, roundWeather } from '../roundWeather';

describe('Погода в классическом раунде', () => {
  it('к середине слова дождь уступает место радуге, остальные дни не меняются', () => {
    for (const scene of ['forest', 'meadow', 'castle', 'candy', 'space'] as const) {
      for (let round = 1; round <= 30; round++) {
        const start = roundWeather(scene, round, false, false);
        expect(roundWeather(scene, round, false, true)).toBe(start === 'rain' ? 'rainbow' : start);
        expect(roundWeather(scene, round, true, true)).toBe('moon');
      }
    }
    expect(roundWeather('meadow', 2, false, false)).toBe('rain');
    expect(roundWeather('winter', 2, true, true)).toBe('snow');
  });
  it('лужи обходят финиш, старт и занятые клетки даже на маленькой доске', () => {
    const path = Array.from({ length: 10 }, (_, x) => ({ x, y: 1 }));
    const forbidden = new Set(['1,1', '3,1', '6,1']);
    const spots = puddleSpots(path, forbidden);
    expect(spots).toHaveLength(2);
    expect(spots[0]).not.toEqual(spots[1]);
    expect(spots.every(p => p.x > 0 && p.x < 9 && !forbidden.has(`${p.x},1`))).toBe(true);
    expect(puddleSpots(path.slice(0, 3), forbidden)).toEqual([]);
    expect(puddleSpots(path.slice(0, 3), forbidden, 5, 5)).toEqual([{ x: 1, y: 2 }, { x: 3, y: 3 }]);
  });
});
