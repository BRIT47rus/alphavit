/// <reference types="jest" />
import {
  RU_TRANSLATION_AUDIO,
  RU_TRANSLATION_DURATIONS_MS,
  getRuTranslation,
  getRuTranslationDuration,
} from './ruWordAudio';
import { PUZZLES } from '../data/missingLetterPuzzles';

/**
 * Русские переводы EN-слов (задача владельца 2026-11-24, missing-letter):
 * после английского слова звучит перевод записью из русской азбуки.
 * Тест-гард: каждое слово пазлов обязано иметь перевод в карте, у записи —
 * длительность, и не должно быть «осиротевших» ключей (карта длительностей
 * ровно повторяет карту переводов).
 */

const norm = (word: string): string => word.trim().toLowerCase();

describe('ruWordAudio — переводы EN слов', () => {
  it('каждое слово пазлов missing-letter имеет перевод в карте', () => {
    const missing = PUZZLES.map((p) => p.word)
      .filter((w) => !(norm(w) in RU_TRANSLATION_AUDIO))
      .map(norm);
    expect(missing).toEqual([]);
  });

  it('у каждого перевода есть русский текст', () => {
    for (const [key, entry] of Object.entries(RU_TRANSLATION_AUDIO)) {
      expect(`${key}: ${entry.ru}`).toMatch(/^[a-z-]+: \p{Script=Cyrillic}/u);
    }
  });

  it('RU_TRANSLATION_DURATIONS_MS — те же ключи, что и RU_TRANSLATION_AUDIO', () => {
    expect(Object.keys(RU_TRANSLATION_DURATIONS_MS).sort()).toEqual(
      Object.keys(RU_TRANSLATION_AUDIO).sort(),
    );
  });

  it('getRuTranslation нормализует регистр и возвращает null для неизвестного', () => {
    expect(getRuTranslation('CAT')?.ru).toBe('кот');
    expect(getRuTranslation('  Watermelon ')?.ru).toBe('арбуз');
    expect(getRuTranslation('nonexistent')).toBeNull();
  });

  it('getRuTranslationDuration: 0 для слова без перевода, >0 для известного', () => {
    expect(getRuTranslationDuration('nonexistent')).toBe(0);
    expect(getRuTranslationDuration('cat')).toBe(RU_TRANSLATION_DURATIONS_MS.cat);
  });
});
