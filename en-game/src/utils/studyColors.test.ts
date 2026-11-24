/// <reference types="jest" />
import { ALPHABET } from '../data/alphabet';
import { contrastRatio } from './contrast';
import { APP_THEME } from './theme';
import { DARK_LETTER_COLORS, LETTER_COLORS } from './studyColors';

/**
 * Буквы на пастельных плитках (study, memory, build-word, LetterCell) — жирный
 * крупный текст (≥18.66px bold, WCAG «large»): порог 3.0:1. Белый на пастели
 * давал 1.73–4.23:1, `textOnAccent` — 3.89–9.50:1 (см. docs/letter-palette-fix-2026-11-12.md).
 */
describe('палитра букв — контраст текста', () => {
  it('покрывает все 26 букв EN-алфавита', () => {
    expect(ALPHABET).toHaveLength(26);
    for (const letter of ALPHABET) {
      expect(LETTER_COLORS[letter]).toBeDefined();
      expect(DARK_LETTER_COLORS[letter]).toBeDefined();
    }
  });

  it.each(ALPHABET)('textOnAccent читается на подложке буквы «%s» (≥3.0:1)', (letter) => {
    expect(contrastRatio(APP_THEME.textOnAccent, LETTER_COLORS[letter])).toBeGreaterThanOrEqual(3.0);
  });

  it.each(ALPHABET)('белый читается на изученной подложке буквы «%s» (≥3.0:1)', (letter) => {
    expect(contrastRatio(APP_THEME.surface, DARK_LETTER_COLORS[letter])).toBeGreaterThanOrEqual(3.0);
  });
});
