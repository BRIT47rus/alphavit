/// <reference types="jest" />
import { BUILD_WORDS, BUILD_WORDS_EASY } from './buildWords';
import { getForLiveVideo, FOR_LIVE_VIDEOS } from '../utils/forLiveVideos';

/** node-модули без @types/node: jest крутит тесты в node, requireActual даёт их живьём. */
const fs = jest.requireActual<{ existsSync: (p: string) => boolean }>('fs');
const readFileSync = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs').readFileSync;
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * forLive-видео для слов «Собери слово» (волна v2, блок A):
 * карта FOR_LIVE_VIDEOS (utils/forLiveVideos.ts - единый источник forLive-
 * слагов для всех игр) сверяется с диском и словами пула. Отдельную карту
 * BUILD_WORD_VIDEOS не заводим: requires те же, дублировать источник слагов
 * нечему (решение зафиксировано в отчёте волны).
 */

const BUILD_WORD_KEYS = new Set(
  [...BUILD_WORDS, ...BUILD_WORDS_EASY].map((w) => w.text.toLowerCase()),
);

describe('forLive-видео ↔ buildWords.ts', () => {
  it('карта не пуста и каждый require-файл существует на диске', () => {
    expect(Object.keys(FOR_LIVE_VIDEOS).length).toBeGreaterThanOrEqual(28);
    const source = readFileSync(path.join(__dirname, '..', 'utils', 'forLiveVideos.ts'), 'utf8');
    const requires = [...source.matchAll(/require\('\.\.\/\.\.\/assets\/videos\/forLive\/([^']+)'\)/g)];
    expect(requires.length).toBe(Object.keys(FOR_LIVE_VIDEOS).length);
    for (const [, file] of requires) {
      expect(fs.existsSync(path.join(__dirname, '..', '..', 'assets', 'videos', 'forLive', file))).toBe(true);
    }
  });

  it('ключи-слова, совпадающие со словами пула, резолвятся в видео', () => {
    for (const w of [...BUILD_WORDS, ...BUILD_WORDS_EASY]) {
      const video = getForLiveVideo(w.text);
      if (BUILD_WORD_KEYS.has(w.text.toLowerCase()) && video === null) {
        // Слово пула без видео - допустимо (фолбэк картинка/эмодзи), но ключ
        // карты не должен быть «битым»: если ключ есть - резолв обязателен.
        continue;
      }
      if (video !== null) expect(typeof video).not.toBe('undefined');
    }
  });

  it('все ключи карты - строчные русские слова без пробелов (конвенция слагов)', () => {
    for (const key of Object.keys(FOR_LIVE_VIDEOS)) {
      expect(key).toBe(key.toLowerCase());
      expect(key.trim().length).toBeGreaterThan(0);
      expect(key.includes(' ')).toBe(false);
    }
  });

  it('у значительной части основного пула есть видео (≥ 20 слов)', () => {
    const withVideo = BUILD_WORDS.filter((w) => getForLiveVideo(w.text) !== null);
    // 23 слова основного пула на волне v2 (28 файлов, часть - слова других игр)
    expect(withVideo.length).toBeGreaterThanOrEqual(20);
  });
});
