import { cloudLayout } from './cloudLayout';
import { ALPHABET, LETTER_VARIANTS } from '../../data/alphabet';
import { WEB_STUDY_VARIANTS } from '../../data/studyVariants';
import { getWordAudio, getWordDuration } from '../../utils/letterAudio';
import { contrastRatio } from '../../utils/contrast';
import { CLOUD_LETTER_COLORS } from '../../utils/studyColors';
import { APP_THEME } from '../../utils/theme';

describe('Карточка «Облачко»', () => {
  it.each([[296, 126], [351, 161], [366, 200]])('широкая %d×%d оставляет место рисунку и слову', (w, h) => {
    const layout = cloudLayout(w, h);
    expect(layout.horizontal).toBe(true);
    expect(layout.picture + layout.textWidth).toBeLessThanOrEqual(w - 6);
    expect(layout.letter + layout.word * 1.15 + layout.moreHeight + 8).toBeLessThanOrEqual(h - 6);
  });

  it.each([[154, 198], [190, 245], [330, 510]])('узкая %d×%d вмещает рисунок, слово и «Ещё»', (w, h) => {
    const layout = cloudLayout(w, h);
    expect(layout.horizontal).toBe(false);
    expect(layout.picture).toBeLessThanOrEqual(w - 6);
    expect(layout.picture + layout.letter + layout.word * 1.15 + layout.moreHeight).toBeLessThanOrEqual(h - 6);
  });

  it('акцент читается на светлой карточке для всех 33 букв', () => {
    for (const letter of ALPHABET) {
      expect(contrastRatio(CLOUD_LETTER_COLORS[letter], APP_THEME.white)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(ALPHABET)('%s — минимум три разных примера с рисунком и записью слова', letter => {
    const examples = WEB_STUDY_VARIANTS[letter];
    const original = LETTER_VARIANTS[letter];
    expect(examples.slice(0, original.length)).toEqual(original);
    expect(examples.length).toBeGreaterThanOrEqual(3);
    expect(new Set(examples.map(v => v.word)).size).toBe(examples.length);
    for (const { word, emoji } of examples) {
      expect(word.toUpperCase()).toContain(letter);
      expect(emoji).toBeDefined();
      expect(getWordAudio(word)).not.toBeNull();
      expect(getWordDuration(word)).toBeGreaterThan(0);
    }
  });
});
