/// <reference types="jest" />
import { BASE_SENTENCE_WORDS, KNOWN_WORDS, SENTENCES, sentencesForLevel } from './buildSentences';
import { BUILD_WORDS_EASY, BUILD_WORDS_MAIN } from './buildWords';

/**
 * «Собери предложение»: данные должны быть согласованы между собой и с пулом
 * «Собери слово». Тесты ловят три типовые ошибки ручного набора:
 *  - фраза не совпала со склейкой слов (лишний/потерянный пробел);
 *  - у слова `sound` с заглавной — TTS читает его как аббревиатуру;
 *  - в предложение попало слово, которого ребёнок ещё не встречал.
 */

/** Считаем «знаки» эмодзи-сцены: вариационные селекторы и ZWJ — не отдельные знаки. */
function emojiCount(emoji: string): number {
  return Array.from(emoji).filter((ch) => ch !== '\uFE0F' && ch !== '\u200D').length;
}

describe('целостность данных SENTENCES', () => {
  it('фраза равна склейке своих слов (25/25)', () => {
    const broken = SENTENCES.filter((s) => s.words.map((w) => w.text).join(' ') !== s.text);
    expect(broken.map((s) => s.text)).toEqual([]);
  });

  it('sound каждого слова — нижний регистр от text (25/25)', () => {
    const broken: string[] = [];
    for (const s of SENTENCES) {
      for (const w of s.words) {
        if (w.sound !== w.text.toLowerCase()) broken.push(`${s.id}:${w.text}/${w.sound}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('level совпадает с числом слов', () => {
    const broken = SENTENCES.filter((s) => s.words.length !== s.level);
    expect(broken.map((s) => s.id)).toEqual([]);
  });

  it('каждое слово есть в BUILD_WORDS_MAIN, BUILD_WORDS_EASY или BASE_SENTENCE_WORDS', () => {
    const main = new Set(BUILD_WORDS_MAIN.map((w) => w.text));
    const easy = new Set(BUILD_WORDS_EASY.map((w) => w.text));
    const base = new Set<string>(BASE_SENTENCE_WORDS);
    const unknown: string[] = [];
    for (const s of SENTENCES) {
      for (const w of s.words) {
        if (!main.has(w.text) && !easy.has(w.text) && !base.has(w.text)) {
          unknown.push(w.text);
        }
      }
    }
    expect(unknown).toEqual([]);
    // KNOWN_WORDS — объединение тех же трёх источников (с пересечениями: ДОМ, СЫР, МОЛОКО…)
    const union = new Set([...main, ...easy, ...base]);
    expect(KNOWN_WORDS.size).toBe(union.size);
  });

  it('нет дублей фраз и id', () => {
    const texts = SENTENCES.map((s) => s.text);
    const ids = SENTENCES.map((s) => s.id);
    expect(new Set(texts).size).toBe(texts.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('emoji-сцена непустая и содержит 2–3 знака', () => {
    const broken = SENTENCES.filter((s) => {
      const n = emojiCount(s.emoji);
      return s.emoji.length === 0 || n < 2 || n > 3;
    });
    expect(broken.map((s) => s.id)).toEqual([]);
  });
});

describe('пулы по уровню', () => {
  it('10 предложений из двух слов и 15 из трёх', () => {
    expect(sentencesForLevel(2)).toHaveLength(10);
    expect(sentencesForLevel(3)).toHaveLength(15);
    expect(SENTENCES).toHaveLength(25);
  });

  it('пул уровня содержит только свой уровень', () => {
    expect(sentencesForLevel(2).every((s) => s.level === 2)).toBe(true);
    expect(sentencesForLevel(3).every((s) => s.level === 3)).toBe(true);
  });
});
