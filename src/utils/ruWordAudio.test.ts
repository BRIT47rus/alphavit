/// <reference types="jest" />
import {
  RU_TRANSLATION_AUDIO,
  RU_TRANSLATION_DURATIONS_MS,
  getRuTranslation,
  getRuTranslationDuration,
} from './ruWordAudio';
import { PUZZLES } from '../data/missingLetterPuzzlesEn';
import { LETTER_WORDS } from '../data/bubblesEn';
import { SPOT_WORDS } from '../data/spotItDataEn';
import { DRAW_LETTERS } from '../data/drawLetterDataEn';
import { SNAKE_WORDS } from '../data/snakeWordsEn';
import { LETTER_VARIANTS } from '../data/alphabetEn';

/**
 * Русские переводы EN-слов (задача владельца 2026-11-24, EN-режим общей
 * сборки): после английского слова звучит перевод записью из русской
 * азбуки. Тест-гард: каждое слово пазлов и пул LETTER_WORDS обязано иметь
 * строку в карте (без записи - asset null + TTS ru-RU); ключи карты
 * длительностей - подмножество карты переводов (запись есть → длительность
 * известна или оценена).
 */

const norm = (word: string): string => word.trim().toLowerCase().replace(/\s+/g, '-');

describe('ruWordAudio - переводы EN слов', () => {
  it('каждое слово пазлов missing-letter имеет перевод в карте', () => {
    const missing = PUZZLES.map((p) => p.word)
      .filter((w) => !(norm(w) in RU_TRANSLATION_AUDIO))
      .map(norm);
    expect(missing).toEqual([]);
  });

  it('каждое слово пула LETTER_WORDS (игра «Найди букву») имеет перевод в карте', () => {
    const missing = Object.values(LETTER_WORDS)
      .flatMap((entries) => entries.map((e) => e.word))
      .filter((w) => !(norm(w) in RU_TRANSLATION_AUDIO))
      .map(norm);
    expect(missing).toEqual([]);
  });

  it('у каждого перевода есть русский текст', () => {
    for (const [key, entry] of Object.entries(RU_TRANSLATION_AUDIO)) {
      expect(`${key}: ${entry.ru}`).toMatch(/^[a-z-]+: \p{Script=Cyrillic}/u);
    }
  });

  it('ключи RU_TRANSLATION_DURATIONS_MS ⊆ ключей RU_TRANSLATION_AUDIO', () => {
    const orphans = Object.keys(RU_TRANSLATION_DURATIONS_MS).filter(
      (k) => !(k in RU_TRANSLATION_AUDIO),
    );
    expect(orphans).toEqual([]);
  });

  it('у слов С записью длительность известна (не TTS-оценка)', () => {
    for (const [key, entry] of Object.entries(RU_TRANSLATION_AUDIO)) {
      if (entry.asset !== null) {
        expect(`${key}:${RU_TRANSLATION_DURATIONS_MS[key]}`).not.toBe(`${key}:undefined`);
      }
    }
  });

  it('getRuTranslation нормализует регистр и дефисы, возвращает null для неизвестного', () => {
    expect(getRuTranslation('CAT')?.ru).toBe('кот');
    expect(getRuTranslation('  Ice cream ')?.ru).toBe('мороженое');
    expect(getRuTranslation('X-ray')?.ru).toBe('рентген');
    expect(getRuTranslation('nonexistent')).toBeNull();
  });

  it('getRuTranslationDuration: 0 для слова без перевода, >0 для известного', () => {
    expect(getRuTranslationDuration('nonexistent')).toBe(0);
    expect(getRuTranslationDuration('cat')).toBe(RU_TRANSLATION_DURATIONS_MS.cat);
    // Слово в карте без записи - TTS-оценка (>0), не 0
    expect(getRuTranslationDuration('ant')).toBeGreaterThan(0);
  });

  it('spot-it: у каждого слова сцены есть ЗАПИСЬ перевода (лёгкий режим показывает «EN · RU»)', () => {
    const missing = SPOT_WORDS.map(norm).filter(
      (w) => RU_TRANSLATION_AUDIO[w] === undefined || RU_TRANSLATION_AUDIO[w].asset === null,
    );
    expect(missing).toEqual([]);
  });

  it('draw-letter: у каждого варианта подборки есть перевод в карте (подпись ожившей карточки)', () => {
    // Все варианты букв подборки (и картинки, и эмодзи-фолбэк - экран может
    // взять любой, если картинок не набралось).
    const words = DRAW_LETTERS.flatMap((d) => (LETTER_VARIANTS[d.letter] ?? []).map((v) => v.word));
    const missing = words.map(norm).filter((w) => !(w in RU_TRANSLATION_AUDIO));
    expect(missing).toEqual([]);
  });

  it('snake: у каждого слова змейки есть перевод в карте (озвучка на карточке победы)', () => {
    const missing = SNAKE_WORDS.map((w) => norm(w.word)).filter(
      (w) => !(w in RU_TRANSLATION_AUDIO),
    );
    expect(missing).toEqual([]);
  });
});
