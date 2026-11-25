import {
  buildBurstParticles,
  BURST_PARTICLE_COUNT,
  BURST_SPREAD_FACTOR,
  burstLifetimeMs,
  getBurstGlyph,
} from './snakeBurstEmoji';

describe('getBurstGlyph v3 (блок B: только эмодзи, без webp)', () => {
  it('для всех 33 букв алфавита есть эмодзи-глиф из LETTER_WORDS', () => {
    const letters = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
    for (const l of letters) {
      const glyph = getBurstGlyph(l);
      expect(glyph.length).toBeGreaterThan(0);
      // Это НЕ сама буква (эмодзи есть у всех) и не webp
      expect(glyph).not.toBe(l);
    }
  });

  it('«К» даёт эмодзи (не «К», не картинку)', () => {
    expect(getBurstGlyph('К')).not.toBe('К');
    // В эмодзи-глифе нет путей ассетов
    expect(getBurstGlyph('К')).not.toMatch(/assets|\.webp/);
  });

  it('бомба 💣 не в алфавите - фолбэк: сам символ', () => {
    expect(getBurstGlyph('💣')).toBe('💣');
  });

  it('буква вне данных - фолбэк: сама буква (Q8)', () => {
    expect(getBurstGlyph('Z')).toBe('Z');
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

  it('константы разлёта и времени зафиксированы (Q7 + v3: глиф ≥ 32 px)', () => {
    expect(BURST_SPREAD_FACTOR).toBe(0.35);
    expect(burstLifetimeMs('К', false)).toBe(1200);
    expect(burstLifetimeMs('К', true)).toBe(400);
    expect(burstLifetimeMs('💣', true)).toBe(300);
    expect(burstLifetimeMs('💣', false)).toBe(1200);
  });
});
