/// <reference types="jest" />
import { LETTER_AUDIO, WORD_AUDIO, LETTER_DURATIONS_MS, WORD_DURATIONS_MS } from './letterAudio';
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;
import { ALPHABET, LETTER_VARIANTS } from '../data/alphabet';
import { LETTER_WORDS } from '../data/bubbles';
import { SNAKE_WORDS } from '../data/snakeWords';
import { PUZZLES } from '../data/missingLetterPuzzles';
import { EMOJI_POOL } from '../data/memoryPools';
import { TILE_POOL, LETTER_TILES } from '../data/match3';
import { SPOT_WORDS } from '../data/spotItData';
import { MOSAIC_IMAGES } from '../data/mosaicData';
import { TASKS } from '../data/traceLetter';

/**
 * Озвучка EN (волна voicing-en 2026-11-23): 26 букв + 130 слов записаны
 * владельцем. Тест — защита от «добавили слово в данные, а запись забыли»:
 * каждое слово любого пула обязано иметь запись (иначе молчание/TTS).
 */

const norm = (word: string): string => word.trim().toLowerCase().replace(/\s+/g, '-');

/** Все слова, которые играют в приложении (источники синхронны прогреву). */
function usedWords(): string[] {
  return [
    ...Object.values(LETTER_VARIANTS).flatMap((v) => v.map((x) => x.word)),
    ...Object.values(LETTER_WORDS).flatMap((entries) => entries.map((e) => e.word)),
    ...SNAKE_WORDS.map((w) => w.word),
    ...PUZZLES.map((p) => p.word),
    ...EMOJI_POOL.flatMap((e) => (e.word ? [e.word] : [])),
    ...TILE_POOL.map((t) => t.word),
    ...Object.values(LETTER_TILES).map((t) => t.word),
    ...SPOT_WORDS,
    ...MOSAIC_IMAGES.map((i) => i.text),
    ...TASKS.map((t) => t.word),
  ];
}

/** Слова пулов, записей которых пока нет (не вошли в первую партию
 * 2026-11-23) — играть будет TTS en-US. Когда владелец дозапишет mp3:
 * положить файл в assets/audio/en/words/<слово>.mp3, добавить запись
 * в WORD_AUDIO + WORD_DURATIONS_MS и убрать слово из этого списка —
 * тест снова потребует полного покрытия. */
const PENDING_WORDS = new Set(['moon', 'tree', 'flower', 'carrot']);

describe('letterAudio — покрытие записями EN', () => {
  it('у каждой буквы A–Z есть запись и длительность', () => {
    expect(Object.keys(LETTER_AUDIO)).toHaveLength(26);
    for (const letter of ALPHABET) {
      expect(LETTER_AUDIO[letter]).toBeDefined();
      expect(LETTER_DURATIONS_MS[letter]).toBeGreaterThan(0);
    }
  });

  it('у каждого слова всех пулов есть запись и длительность', () => {
    const words = usedWords();
    expect(words.length).toBeGreaterThan(100);
    const missing: string[] = [];
    for (const w of words) {
      if (!WORD_AUDIO[norm(w)] && !PENDING_WORDS.has(norm(w))) missing.push(w);
    }
    expect(missing).toEqual([]);
  });

  it('карта длительностей слов полна (слово без длительности наложит склейки)', () => {
    const missing: string[] = [];
    for (const key of Object.keys(WORD_AUDIO)) {
      if (!WORD_DURATIONS_MS[key]) missing.push(key);
    }
    expect(missing).toEqual([]);
  });

  it('нет дублей файлов: каждая mp3 используется ровно в одной карте', () => {
    // В jest require(asset) — число-модуль, пути не видны; сверяем исходник
    // карты: каждый путь require() обязан встречаться ровно один раз.
    const src = fs.readFileSync(path.join(__dirname, 'letterAudio.ts'), 'utf8');
    const paths = [...src.matchAll(/require\('([^']+)'\)/g)].map((m) => m[1]);
    expect(paths.length).toBe(156); // 26 букв + 130 слов
    const dupes = paths.filter((p, i) => paths.indexOf(p) !== i);
    expect(dupes).toEqual([]);
  });
});
