/// <reference types="jest" />
import { APP_THEME } from '../utils/theme';
import { contrastRatio } from '../utils/contrast';
import { NOTE_KEYS, SYLLABLE_KEYS } from './letterPianoData';

/**
 * Данные «Пианино»: 8 слоговых + 8 нотных клавиш на октаве C4–C5.
 * Контраст буквы на клавише — по контракту палитры букв
 * (крупный жирный текст ≥18.66px bold → порог 3.0:1).
 */
describe('letterPianoData', () => {
  it('ровно 8 слоговых клавиш — МА, ПА, БА, ДА, КА, ТА, НА, ЛА', () => {
    expect(SYLLABLE_KEYS).toHaveLength(8);
    expect(SYLLABLE_KEYS.map((k) => k.syllable)).toEqual(['МА', 'ПА', 'БА', 'ДА', 'КА', 'ТА', 'НА', 'ЛА']);
  });

  it('ровно 8 нотных клавиш — До, Ре, Ми, Фа, Соль, Ля, Си, До', () => {
    expect(NOTE_KEYS).toHaveLength(8);
    expect(NOTE_KEYS.map((k) => k.note)).toEqual(['До', 'Ре', 'Ми', 'Фа', 'Соль', 'Ля', 'Си', 'До']);
  });

  it('частоты слогов — октава C4–C5 по возрастанию', () => {
    const freqs = SYLLABLE_KEYS.map((k) => k.frequency);
    expect(freqs[0]).toBeCloseTo(261.63, 2); // C4
    expect(freqs[7]).toBeCloseTo(523.25, 2); // C5
    for (let i = 1; i < freqs.length; i++) {
      expect(freqs[i]).toBeGreaterThan(freqs[i - 1]!);
    }
  });

  it('частоты нот — октава C4–C5 по возрастанию', () => {
    const freqs = NOTE_KEYS.map((k) => k.frequency);
    expect(freqs[0]).toBeCloseTo(261.63, 2); // C4
    expect(freqs[7]).toBeCloseTo(523.25, 2); // C5
    for (let i = 1; i < freqs.length; i++) {
      expect(freqs[i]).toBeGreaterThan(freqs[i - 1]!);
    }
  });

  it('соседние слоговые клавиши различимы цветом', () => {
    for (let i = 1; i < SYLLABLE_KEYS.length; i++) {
      expect(SYLLABLE_KEYS[i].color).not.toBe(SYLLABLE_KEYS[i - 1].color);
    }
  });

  it('соседние нотные клавиши различимы цветом', () => {
    for (let i = 1; i < NOTE_KEYS.length; i++) {
      expect(NOTE_KEYS[i].color).not.toBe(NOTE_KEYS[i - 1].color);
    }
  });

  it.each(SYLLABLE_KEYS)('textOnAccent читается на слоговой клавише «$syllable» (≥3.0:1)', ({ color }) => {
    expect(contrastRatio(APP_THEME.textOnAccent, color)).toBeGreaterThanOrEqual(3.0);
  });

  it.each(NOTE_KEYS)('textOnAccent читается на нотной клавише «$note» (≥3.0:1)', ({ color }) => {
    expect(contrastRatio(APP_THEME.textOnAccent, color)).toBeGreaterThanOrEqual(3.0);
  });
});
