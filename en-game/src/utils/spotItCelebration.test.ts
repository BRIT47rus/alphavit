import { buildBurstEmojis, SPOT_BURST_COUNT, SPOT_BURST_FALLBACK } from './spotItCelebration';

/**
 * Источник эмодзи взрыва «Найди и покажи» (волна 2026-11-17, блок E):
 * глиф - эмодзи найденного объекта из spotItData.ts, фолбэк 🎉.
 */
describe('buildBurstEmojis - источник эмодзи праздника spot-it', () => {
  it('10 частиц одним глифом объекта (ТЗ блока E)', () => {
    const emojis = buildBurstEmojis('🐄');
    expect(emojis).toHaveLength(SPOT_BURST_COUNT);
    expect(new Set(emojis)).toEqual(new Set(['🐄']));
  });

  it('пустой эмодзи - фолбэк 🎉 (все частицы)', () => {
    expect(buildBurstEmojis('')).toEqual(Array(SPOT_BURST_COUNT).fill(SPOT_BURST_FALLBACK));
    expect(buildBurstEmojis('   ')).toEqual(Array(SPOT_BURST_COUNT).fill(SPOT_BURST_FALLBACK));
  });

  it('кастомное количество частиц', () => {
    expect(buildBurstEmojis('⭐', 3)).toEqual(['⭐', '⭐', '⭐']);
  });
});
