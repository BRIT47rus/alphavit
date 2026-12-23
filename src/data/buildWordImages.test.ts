/// <reference types="jest" />
import { BUILD_WORDS, BUILD_WORDS_EASY } from './buildWords';
import { LETTER_WORDS } from './bubbles';
import { TILE_POOL } from './match3';
import { EMOJI_POOL } from './memoryPools';
import { PAROVOZIK_ROUNDS } from './parovozik';
import { REBUSES } from './rebuses';
import { BUILD_WORD_IMAGES, getBuildWordImage } from './buildWordImages';

/** node-модули без @types/node: jest крутит тесты в node, requireActual даёт их живьём. */
const fs = jest.requireActual<{ existsSync: (p: string) => boolean }>('fs');
const readFileSync = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs').readFileSync;
const path = jest.requireActual<{
  join: (...parts: string[]) => string;
  resolve: (...parts: string[]) => string;
}>('path');
declare const __dirname: string;

/**
 * Инварианты карты картинок «Собери слово» (волна 2026-11-16, блок B):
 * каждый ключ - слово данных (основной пул + лёгкий), файл каждой записи
 * существует на диске, резолвер возвращает null для незнакомых слов.
 *
 * Покрытие «карта + LETTER_VARIANTS» (76/89 на волне) в jest не считается:
 * asset-мок jest-expo ({ testUri }) не проходит asImage() в wordImages -
 * проверка фолбэка возможна только живьём в веб-сборке (см. отчёт волны).
 */

const WORD_TEXTS = new Set([...BUILD_WORDS, ...BUILD_WORDS_EASY].map((w) => w.text));
// Карта общая с «Ребусами» и «Паровозиком звуков»: там тоже есть слова-картинки
// вне пула build-word (КИТ, ЁЖ, ЧАЙ, ВОЛ, НОС; ВОДА, УТКА, УХО и т.п.).
const REBUS_PICTURE_TEXTS = new Set(
  REBUSES.flatMap((rb) => rb.elements).filter((el) => el.kind === 'picture').map((el) => el.word),
);
const PAROVOZIK_TEXTS = new Set(PAROVOZIK_ROUNDS.map((r) => r.word));
const BUBBLE_TEXTS = new Set(
  Object.values(LETTER_WORDS).flat().map((e) => e.word.toUpperCase()),
);
const MATCH3_TEXTS = new Set(TILE_POOL.map((t) => t.word.toUpperCase()));
const MEMORY_TEXTS = new Set(EMOJI_POOL.map((e) => (e.word ?? '').toUpperCase()));

describe('карта BUILD_WORD_IMAGES ↔ пулы мини-игр', () => {
  it('ключи карты - все существуют в пулах игр (нет лишних ключей)', () => {
    for (const key of Object.keys(BUILD_WORD_IMAGES)) {
      const known =
        WORD_TEXTS.has(key) ||
        REBUS_PICTURE_TEXTS.has(key) ||
        PAROVOZIK_TEXTS.has(key) ||
        BUBBLE_TEXTS.has(key) ||
        MATCH3_TEXTS.has(key) ||
        MEMORY_TEXTS.has(key);
      expect(known).toBe(true);
    }
  });

  it('нет «битых» require: файл каждой записи существует на диске', () => {
    const source = path.join(__dirname, 'buildWordImages.ts');
    const src = readFileSync(source, 'utf8');
    expect(src.length).toBeGreaterThan(0);
    const requires = [...src.matchAll(/require\('((?:\.\.\/\.\.\/assets\/)[^']+)'\)/g)];
    // Карта не должна «протухнуть» молча: require-записей >= числа ключей
    expect(requires.length).toBeGreaterThanOrEqual(Object.keys(BUILD_WORD_IMAGES).length);
    for (const [, rel] of requires) {
      expect(fs.existsSync(path.resolve(__dirname, rel))).toBe(true);
    }
  });

  it('все записи карты резолвятся в не-null значение ассета', () => {
    for (const key of Object.keys(BUILD_WORD_IMAGES)) {
      expect(getBuildWordImage(key)).not.toBeNull();
    }
  });

  it('незнакомое слово - null (эмодзи-фолбэк), без исключений', () => {
    expect(getBuildWordImage('НЕСУЩЕСТВУЮЩЕЕСЛОВО')).toBeNull();
  });
});
