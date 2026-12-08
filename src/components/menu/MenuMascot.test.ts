import { frameDelayMs } from './MenuMascot';

/** Кадровая сетка «выступления» и «дыхания». */
describe('menu/MenuMascot - кадровые тайминги', () => {
  it('первая проходка быстрая (выступление ~240 мс/кадр)', () => {
    expect(frameDelayMs(0, 10)).toBe(240);
    expect(frameDelayMs(5, 10)).toBe(240);
    expect(frameDelayMs(9, 10)).toBe(240);
  });

  it('после первой проходки - медленное «дыхание» (700 мс/кадр)', () => {
    expect(frameDelayMs(10, 10)).toBe(700);
    expect(frameDelayMs(25, 10)).toBe(700);
  });

  it('выступление длится одну проходку кадров при любом составе', () => {
    expect(frameDelayMs(6, 7)).toBe(240);
    expect(frameDelayMs(7, 7)).toBe(700);
  });
});
