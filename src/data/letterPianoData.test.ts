/// <reference types="jest" />
import { APP_THEME } from '../utils/theme';
import { contrastRatio } from '../utils/contrast';
import { buildSequence, PIANO_KEYS, PIANO_KEY_BY_LETTER } from './letterPianoData';

/**
 * Данные «Пианино»: 8 гласных на одной октаве C4–C5, синтез нот (playTone) —
 * файлов не добавляется. Контраст буквы на клавише — по контракту палитры
 * букв (крупный жирный текст ≥18.66px bold → порог 3.0:1).
 */
describe('letterPianoData', () => {
  it('ровно 8 клавиш — гласные А, Е, И, О, У, Ы, Э, Ю (без Ё/Я)', () => {
    expect(PIANO_KEYS).toHaveLength(8);
    expect(PIANO_KEYS.map((k) => k.letter)).toEqual(['А', 'Е', 'И', 'О', 'У', 'Ы', 'Э', 'Ю']);
  });

  it('частоты — октава C4–C5 по возрастанию', () => {
    const freqs = PIANO_KEYS.map((k) => k.frequency);
    expect(freqs[0]).toBeCloseTo(261.63, 2); // C4
    expect(freqs[7]).toBeCloseTo(523.25, 2); // C5
    for (let i = 1; i < freqs.length; i++) {
      expect(freqs[i]).toBeGreaterThan(freqs[i - 1]!);
    }
  });

  it('соседние клавиши различимы цветом (радуга, не LETTER_COLORS с повторами)', () => {
    for (let i = 1; i < PIANO_KEYS.length; i++) {
      expect(PIANO_KEYS[i].color).not.toBe(PIANO_KEYS[i - 1].color);
    }
  });

  it.each(PIANO_KEYS)('textOnAccent читается на клавише «$letter» (≥3.0:1)', ({ color }) => {
    expect(contrastRatio(APP_THEME.textOnAccent, color)).toBeGreaterThanOrEqual(3.0);
  });

  it('все буквы есть в поиске по букве', () => {
    for (const key of PIANO_KEYS) {
      expect(PIANO_KEY_BY_LETTER[key.letter]).toBe(key);
    }
  });

  it('buildSequence — 3 буквы без повтора подряд, только из 8 гласных', () => {
    const valid = new Set(PIANO_KEYS.map((k) => k.letter));
    for (let i = 0; i < 50; i++) {
      const seq = buildSequence();
      expect(seq).toHaveLength(3);
      for (let j = 0; j < seq.length; j++) {
        expect(valid.has(seq[j]!)).toBe(true);
        if (j > 0) expect(seq[j]).not.toBe(seq[j - 1]);
      }
    }
  });
});
