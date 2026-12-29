import { describe, expect, it } from '@jest/globals';
import { cameraRange, mazeLayout } from '../mazeLayout';
import { roundPlaylist, type MusicScene } from '../roundPlaylist';

describe('Телефон', () => {
  for (const [width, height] of [[296, 350], [406, 254], [366, 570], [670, 310]] as const) {
    it(`видим соседей кота и не выходим за поле ${width}×${height}`, () => {
      for (const size of [5, 6, 7, 8, 10, 12]) {
        const { side, cell, zoom } = mazeLayout(size, width, height, true, false);
        expect(cell).toBeGreaterThanOrEqual(44);
        const map = mazeLayout(size, width, height, true, true);
        expect(map.side).toBeLessThanOrEqual(Math.min(width, height));
        expect(map.canZoom).toBe(zoom);
        for (const visible of [width, height]) {
          const range = cameraRange(side, cell, visible);
          if (!range) { expect(visible).toBeGreaterThanOrEqual(side); continue; }
          const [a, b] = range.inputRange;
          expect(b! - a!).toBeCloseTo(side - visible);
          for (let i = 0; i < size; i++) {
            const shift = Math.min(0, Math.max(visible - side, a! - i * cell));
            if (i > 0) expect((i - 1) * cell + shift).toBeGreaterThanOrEqual(0);
            if (i < size - 1) expect((i + 2) * cell + shift).toBeLessThanOrEqual(visible);
          }
        }
      }
    });
  }
  it('сохраняет обзор на широком экране', () => {
    expect(mazeLayout(12, 1180, 620, false, false).zoom).toBe(false);
  });
});

describe('Музыка мира', () => {
  const scenes: MusicScene[] = ['meadow', 'forest', 'candy', 'space', 'castle', 'winter', 'night', 'run'];
  it('новый раунд и повтор не начинают тот же трек подряд', () => {
    for (const scene of scenes) {
      let last = 0;
      for (let round = 1; round <= 30; round++) {
        const order = roundPlaylist(scene, round, last);
        expect(order[0]).not.toBe(last);
        expect(order.every(i => i >= 0 && i < 10)).toBe(true);
        expect(new Set(order).size).toBe(order.length);
        last = order[0]!;
        expect(roundPlaylist(scene, round, last)[0]).not.toBe(last);
      }
    }
  });
});
