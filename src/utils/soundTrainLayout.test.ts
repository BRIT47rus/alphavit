/// <reference types="jest" />
import { soundTrainLayout } from './soundTrainLayout';

describe('Паровозик звуков', () => {
  it.each([
    // Ширина, высота между шапкой и «Дальше» без рекламы, высота кнопки звука.
    [320, 372, 47], [390, 598, 47], [568, 214, 47], [844, 310, 56],
    [768, 774, 64], [1200, 421, 76], [1366, 489, 76], [1920, 782, 88],
  ])('состав и груз помещаются в поле %i × %i', (width, height, sound) => {
    const { compact, wagonW, cargoSize } = soundTrainLayout(width, height, sound);
    expect(4.2 * wagonW).toBeLessThanOrEqual(width);
    expect(0.8 * wagonW).toBeGreaterThanOrEqual(44);
    const station = wagonW * (compact ? 0.94 : 1.08);
    const controls = compact ? Math.max(92, cargoSize) : cargoSize + 10 + sound;
    expect(station + controls).toBeLessThanOrEqual(height);
  });
});
