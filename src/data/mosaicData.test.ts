/// <reference types="jest" />
import { computeMosaicLayout } from './mosaicData';

describe('Мозаика на небольшом телефоне', () => {
  for (const n of [2, 3, 4] as const) {
    it(`сохраняет крупные детали и ячейки ${n}×${n} в портрете`, () => {
      const plan = computeMosaicLayout(n * n, n, 288, 448, 64);
      expect(plan.mode).toBe('tray');
      expect(plan.boardSize / n).toBeGreaterThanOrEqual(44);
      expect(plan.pieceSize).toBeGreaterThanOrEqual(44);
      const { pieceSize, gap, perRow, rows } = plan;
      expect(perRow * rows).toBeGreaterThanOrEqual(n * n);
      expect(pieceSize * (perRow + 0.4) + (perRow - 1) * gap).toBeLessThanOrEqual(288);
      expect(plan.boardSize * 1.045 + pieceSize * (rows + 0.4) + (rows - 1) * gap).toBeLessThanOrEqual(448);
    });
  }

  it('вмещает 16 деталей по бокам поля на 568×320', () => {
    const plan = computeMosaicLayout(16, 4, 536, 232, 64, 264);
    expect(plan.side).toMatchObject({ compact: true, rows: 4, cols: 2 });
    expect(plan.boardSize / 4).toBeGreaterThanOrEqual(44);
    expect(plan.pieceSize).toBeGreaterThanOrEqual(44);
    expect(plan.side?.sideH).toBeLessThanOrEqual(264);
  });
});
