import { describe, expect, it } from '@jest/globals';
import { atlasLayout, CROSSINGS, crossingSteps, GEMS, readGems } from '../islands';

describe('Переправы на карте', () => {
  it('к каждому самоцвету можно дойти, включая повторяющиеся буквы', () => {
    expect(CROSSINGS.length).toBe(GEMS.length);
    CROSSINGS.forEach((level, i) => {
      expect(level.stage).toBe(i);
      for (let version = 0; version < 6; version++) {
        const path = crossingSteps(i, version);
        expect(path.length).toBe(level.word.length);
        path.forEach((choices, j) => {
          expect(new Set(choices).size).toBe(i < 2 ? 2 : 3);
          expect(choices.filter(ch => ch === level.word[j]!.toUpperCase())).toHaveLength(1);
        });
      }
    });
  });
  it('повтор и повреждённое сохранение не добавляют вымышленных наград', () => {
    expect(readGems(null)).toEqual([]);
    expect(readGems('[')).toEqual([]);
    expect(readGems('[2,"1",9,2,0,-1]')).toEqual([0,2]);
  });
  for (const [width, height] of [[320, 392], [568, 167], [1250, 596]]) {
    it(`соседние острова соединены мостами, ${width} на ${height}`, () => {
      const { w, h, islands } = atlasLayout(width, height);
      expect(islands).toHaveLength(6);
      expect(Math.min(w, h)).toBeGreaterThanOrEqual(44);
      islands.forEach(({ x, y }, i) => {
        expect(x).toBeGreaterThanOrEqual(w / 2);
        expect(x + w / 2).toBeLessThanOrEqual(width + 0.001);
        expect(y).toBeGreaterThanOrEqual(h / 2);
        expect(y + h / 2).toBeLessThanOrEqual(height + 0.001);
        const prev = islands[i - 1];
        if (prev) expect(Math.abs(x - prev.x) / w + Math.abs(y - prev.y) / h).toBeCloseTo(1);
      });
    });
  }
});
