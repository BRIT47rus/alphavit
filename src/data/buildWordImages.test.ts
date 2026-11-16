/// <reference types="jest" />
import { BUILD_WORDS, BUILD_WORDS_EASY } from './buildWords';
import { BUILD_WORD_IMAGES, getBuildWordImage } from './buildWordImages';

/** node-модули без @types/node: jest крутит тесты в node, requireActual даёт их живьём. */
const fs = jest.requireActual<{ existsSync: (p: string) => boolean }>('fs');
const readFileSync = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs').readFileSync;
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Инварианты карты картинок «Собери слово» (волна 2026-11-16, блок B):
 * каждый ключ — слово данных (основной пул + лёгкий), файл каждой записи
 * существует на диске, резолвер возвращает null для незнакомых слов.
 *
 * Покрытие «карта + LETTER_VARIANTS» (76/89 на волне) в jest не считается:
 * asset-мок jest-expo ({ testUri }) не проходит asImage() в wordImages —
 * проверка фолбэка возможна только живьём в веб-сборке (см. отчёт волны).
 */

const WORD_TEXTS = new Set([...BUILD_WORDS, ...BUILD_WORDS_EASY].map((w) => w.text));

describe('карта BUILD_WORD_IMAGES ↔ buildWords.ts', () => {
  it('ключи карты — все существуют в данных пула (нет лишних ключей)', () => {
    for (const key of Object.keys(BUILD_WORD_IMAGES)) {
      expect(WORD_TEXTS.has(key)).toBe(true);
    }
  });

  it('нет «битых» require: файл каждой записи существует на диске', () => {
    const source = path.join(__dirname, 'buildWordImages.ts');
    const src = readFileSync(source, 'utf8');
    expect(src.length).toBeGreaterThan(0);
    const requires = [...src.matchAll(/require\('\.\.\/\.\.\/assets\/images\/words\/([^']+)'\)/g)];
    // Карта не должна «протухнуть» молча: require-записей >= числа ключей
    expect(requires.length).toBeGreaterThanOrEqual(Object.keys(BUILD_WORD_IMAGES).length);
    for (const [, file] of requires) {
      expect(fs.existsSync(path.join(__dirname, '..', '..', 'assets', 'images', 'words', file))).toBe(true);
    }
  });

  it('все записи карты резолвятся в не-null значение ассета', () => {
    for (const key of Object.keys(BUILD_WORD_IMAGES)) {
      expect(getBuildWordImage(key)).not.toBeNull();
    }
  });

  it('незнакомое слово — null (эмодзи-фолбэк), без исключений', () => {
    expect(getBuildWordImage('НЕСУЩЕСТВУЮЩЕЕСЛОВО')).toBeNull();
  });
});
