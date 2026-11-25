/// <reference types="jest" />
import { APP_THEME } from '../utils/theme';
import { contrastRatio } from '../utils/contrast';
import {
  NOTE_KEYS,
  PIANO_NOTES,
  SYLLABLE_KEYS,
  SYLLABLE_POOL,
  pickRandomSyllableKeys,
} from './letterPianoData';

/**
 * Данные «Пианино»: 8 нотных клавиш на октаве C4–C5 + 8 СЛУЧАЙНЫХ слоговых
 * клавиш из пула SYLLABLE_POOL (43 слога). Контраст буквы на клавише - по
 * контракту палитры букв (крупный жирный текст ≥18.66px bold → порог 3.0:1).
 */
describe('letterPianoData', () => {
  it('пул слогов - 43 слога, без повторов, все 2 буквы', () => {
    expect(SYLLABLE_POOL).toHaveLength(43);
    expect(new Set(SYLLABLE_POOL).size).toBe(SYLLABLE_POOL.length);
    for (const s of SYLLABLE_POOL) {
      expect(s).toMatch(/^[А-ЯЁ]{2}$/);
    }
  });

  it('пул не содержит слогов без mp3 (исключены РУ, СУ, ЗО, ЗУ, ВУ, БО, БУ, БИ, ПУ, ПИ, МУ)', () => {
    const absent = ['РУ', 'СУ', 'ЗО', 'ЗУ', 'ВУ', 'БО', 'БУ', 'БИ', 'ПУ', 'ПИ', 'МУ'];
    for (const s of absent) {
      expect(SYLLABLE_POOL).not.toContain(s);
    }
  });

  it('SYLLABLE_KEYS - 8 случайных слогов из пула, без повторов', () => {
    expect(SYLLABLE_KEYS).toHaveLength(8);
    const syllables = SYLLABLE_KEYS.map((k) => k.syllable);
    expect(new Set(syllables).size).toBe(8);
    for (const s of syllables) {
      expect(SYLLABLE_POOL).toContain(s);
    }
  });

  it('pickRandomSyllableKeys - 8 уникальных из пула, цвета и ноты по индексу', () => {
    const keys = pickRandomSyllableKeys(8);
    expect(keys).toHaveLength(8);
    const syllables = keys.map((k) => k.syllable);
    expect(new Set(syllables).size).toBe(8);
    for (const s of syllables) {
      expect(SYLLABLE_POOL).toContain(s);
    }
    keys.forEach((k, i) => {
      expect(k.note).toBe(PIANO_NOTES[i]!.note);
      expect(k.frequency).toBe(PIANO_NOTES[i]!.frequency);
      expect(k.color).toBeDefined();
    });
  });

  it('pickRandomSyllableKeys - перемешивает: за 30 вызовов первая клавиша не всегда одна', () => {
    const firsts = new Set<string>();
    for (let i = 0; i < 30; i++) {
      firsts.add(pickRandomSyllableKeys(8)[0]!.syllable);
    }
    // Вероятность осечки ~ (1/43)^29 - практически ноль
    expect(firsts.size).toBeGreaterThan(1);
  });

  it('ровно 8 нотных клавиш - До, Ре, Ми, Фа, Соль, Ля, Си, До', () => {
    expect(NOTE_KEYS).toHaveLength(8);
    expect(NOTE_KEYS.map((k) => k.note)).toEqual(['До', 'Ре', 'Ми', 'Фа', 'Соль', 'Ля', 'Си', 'До']);
  });

  it('PIANO_NOTES - октава C4–C5 по возрастанию', () => {
    expect(PIANO_NOTES).toHaveLength(8);
    expect(PIANO_NOTES[0]!.frequency).toBeCloseTo(261.63, 2); // C4
    expect(PIANO_NOTES[7]!.frequency).toBeCloseTo(523.25, 2); // C5
    for (let i = 1; i < PIANO_NOTES.length; i++) {
      expect(PIANO_NOTES[i]!.frequency).toBeGreaterThan(PIANO_NOTES[i - 1]!.frequency);
    }
  });

  it('частоты слоговых клавиш - октава C4–C5 по возрастанию (по позиции)', () => {
    const freqs = SYLLABLE_KEYS.map((k) => k.frequency);
    expect(freqs[0]).toBeCloseTo(261.63, 2); // C4
    expect(freqs[7]).toBeCloseTo(523.25, 2); // C5
    for (let i = 1; i < freqs.length; i++) {
      expect(freqs[i]).toBeGreaterThan(freqs[i - 1]!);
    }
  });

  it('частоты нот - октава C4–C5 по возрастанию', () => {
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
