import {
  buildBurstParticles,
  BURST_PARTICLE_COUNT,
  BURST_SPREAD_FACTOR,
  burstLifetimeMs,
  getBurstGlyph,
} from './snakeBurstEmoji';

describe('getBurstGlyph (волна v2, блок F)', () => {
  it('«К» берёт первый вариант слова из LETTER_VARIANTS — картинка', () => {
    const glyph = getBurstGlyph('К');
    expect(glyph.kind).toBe('image'); // Корова — webp в LETTER_VARIANTS
  });

  it('«Ы» — строковый эмодзи из данных (🧀), не картинка', () => {
    const glyph = getBurstGlyph('Ы');
    expect(glyph).toEqual({ kind: 'text', glyph: '🧀' });
  });

  it('бомба 💣 не из алфавита — фолбэк: сам символ', () => {
    expect(getBurstGlyph('💣')).toEqual({ kind: 'text', glyph: '💣' });
  });

  it('буква без вариантов в данных — фолбэк: сама буква (Q8)', () => {
    expect(getBurstGlyph('Z')).toEqual({ kind: 'text', glyph: 'Z' });
  });

  it('все 33 буквы алфавита дают валидный глиф (строка или число/uri)', () => {
    const letters = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
    for (const l of letters) {
      const glyph = getBurstGlyph(l);
      if (glyph.kind === 'text') {
        expect(glyph.glyph.length).toBeGreaterThan(0);
      } else {
        expect(typeof glyph.source === 'number' || typeof glyph.source === 'string').toBe(true);
      }
    }
  });
});

describe('buildBurstParticles (Q7)', () => {
  it('возвращает ровно count частиц (по умолчанию 10)', () => {
    expect(buildBurstParticles(BURST_PARTICLE_COUNT, 100)).toHaveLength(BURST_PARTICLE_COUNT);
    expect(BURST_PARTICLE_COUNT).toBe(10);
  });

  it('дальность не превышает spread и не меньше 0.35×spread', () => {
    const particles = buildBurstParticles(50, 200, () => 0.5);
    for (const p of particles) {
      expect(p.travel).toBeLessThanOrEqual(200);
      expect(p.travel).toBeGreaterThanOrEqual(200 * 0.35);
    }
  });

  it('детерминирован при фиксированном rand', () => {
    const seeded = () => {
      let s = 42;
      return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
      };
    };
    expect(buildBurstParticles(10, 100, seeded())).toEqual(buildBurstParticles(10, 100, seeded()));
  });

  it('константы разлёта и времени зафиксированы (Q7)', () => {
    expect(BURST_SPREAD_FACTOR).toBe(0.35);
    expect(burstLifetimeMs('К', false)).toBe(1200);
    expect(burstLifetimeMs('К', true)).toBe(400);
    expect(burstLifetimeMs('💣', true)).toBe(300);
    expect(burstLifetimeMs('💣', false)).toBe(1200);
  });
});
