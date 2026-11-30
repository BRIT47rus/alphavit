import { ALPHABET, LETTER_VARIANTS } from '../data/alphabet';
import { ALPHABET_EFFECTS, type AlphabetEngine } from './alphabetEffects';
import { ALPHABET_LETTER_PATHS } from './alphabetLetterPaths';

/** Движок текстуры живой буквы. */
const ENGINES: AlphabetEngine[] = ['fire', 'water', 'nature', 'frost', 'sky', 'animal_pattern', 'sweet_magic', 'sound_wave'];

/** Число контуров (подпутей) в SVG-пути глифа. */
function contours(d: string): number {
  return (d.match(/M(?=[\d.-])/g) ?? []).length;
}

describe('constants/alphabetEffects - полный словарь на 33 буквы', () => {
  it('у каждой буквы алфавита есть эффект, движок и слово', () => {
    for (const letter of ALPHABET) {
      const effect = ALPHABET_EFFECTS[letter];
      if (!effect) throw new Error(`нет эффекта для ${letter} (${letter.charCodeAt(0).toString(16)})`);
      expect(ENGINES).toContain(effect.engine);
      expect(effect.word.length).toBeGreaterThan(0);
      expect(effect.colors.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('в словаре нет лишних букв (ровно алфавит)', () => {
    expect(Object.keys(ALPHABET_EFFECTS).sort()).toEqual([...ALPHABET].sort());
  });

  it('слово-ассоциация совпадает с первым вариантом (видео буквы)', () => {
    // Живая текстура подсказывает ту же тему, что ребёнок увидит в видео
    for (const letter of ALPHABET) {
      const expected = LETTER_VARIANTS[letter][0].word;
      expect(ALPHABET_EFFECTS[letter].word).toBe(expected);
    }
  });

  it('каждой букве соответствует глиф в словаре путей', () => {
    for (const letter of ALPHABET) {
      const entry = ALPHABET_LETTER_PATHS[letter];
      if (!entry) throw new Error(`нет глифа для ${letter} (${letter.charCodeAt(0).toString(16)})`);
      expect(entry.d.startsWith('M')).toBe(true);
      expect(entry.w).toBeGreaterThan(0);
      expect(entry.h).toBeGreaterThan(0);
    }
  });

  it('глифы букв с просветами содержат несколько контуров (дырки evenodd)', () => {
    // А, В, О, Р, Ф, Ю, Я - буквы с внутренними «окнами»:
    // в пути глифа им соответствует второй контур.
    for (const letter of ['А', 'В', 'О', 'Р', 'Ф', 'Ю', 'Я']) {
      expect(contours(ALPHABET_LETTER_PATHS[letter].d)).toBeGreaterThanOrEqual(2);
    }
  });

  it('у «простых» букв без просветов один контур', () => {
    for (const letter of ['Г', 'П', 'С', 'Т']) {
      expect(contours(ALPHABET_LETTER_PATHS[letter].d)).toBe(1);
    }
  });
});
