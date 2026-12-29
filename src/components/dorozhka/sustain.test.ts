/// <reference types="jest" />
import { DOROZHKA_WARM_SYLLABLES } from '../../data/dorozhka';
import { releaseOffset, sustainedSyllables } from './sustain';

describe('«Тянем дорожку» — протяжные слоги', () => {
  it('длинная запись есть для каждого протяжного звука, короткие звучат на финише', () => {
    const expected = DOROZHKA_WARM_SYLLABLES.filter(s => 'МНЛСВЗРЩШЖ'.includes(s[0]));
    expect(Object.keys(sustainedSyllables).sort()).toEqual(expected.sort());
    for (const s of expected) {
      const t = sustainedSyllables[s]!;
      expect(t.start).toBeGreaterThan(.1);
      expect(t.end - t.start).toBeGreaterThan(.4);
      expect(t.end).toBeLessThan(t.release);
      expect(t.release + .25).toBeLessThan(t.durationMs / 1000);
    }
  });

  it.each([22050, 44100, 48000, 96000])('переход в гласную после нескольких оборотов при %i Гц', rate => {
    const tone = Float32Array.from({ length: 3 * rate }, (_, i) => Math.sin(2 * Math.PI * 200 * i / rate));
    const t = sustainedSyllables['МА']!;
    for (const elapsed of [.03, t.end - .02, t.end, 5, 60]) {
      const offset = releaseOffset(t, elapsed, tone, rate);
      expect(offset).toBeGreaterThanOrEqual(t.release - 1 / rate);
      expect(offset).toBeLessThan(t.release + .01);
      const time = elapsed < t.end ? elapsed : t.start + (elapsed - t.start) % (t.end - t.start);
      if (time + .035 < t.end) {
        expect(Math.cos(2 * Math.PI * 200 * (time - offset))).toBeGreaterThan(.98);
      }
    }
  });
});
