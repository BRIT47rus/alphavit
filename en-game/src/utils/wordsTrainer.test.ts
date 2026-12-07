import { VOCAB_WORDS, getVocabWord } from '../data/vocabWords';
import { LETTER_VARIANTS } from '../data/alphabet';
import { getRuTranslation } from './ruWordAudio';
import { WORD_AUDIO } from './letterAudio';
import {
  buildRoundCards,
  directionFor,
  poolForMode,
  TRAINER_CARDS_PER_ROUND,
  TRAINER_OPTIONS,
} from './wordsTrainer';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const wordKey = (en: string) => en.trim().toLowerCase().replace(/\s+/g, '-');

describe('Слова с картинками: данные пула', () => {
  it('у каждого слова есть картинка (вариант в LETTER_VARIANTS - не эмодзи-строка)', () => {
    // В jest картинка - заглушка asset-модуля (findWordImage её не узнаёт),
    // поэтому проверяем сам источник: require-значение вместо строки-глифа.
    const variants = Object.values(LETTER_VARIANTS).flat();
    for (const w of VOCAB_WORDS) {
      const hasPicture = variants.some(
        (v) => v.word.toLowerCase() === w.en.toLowerCase() && typeof v.emoji !== 'string',
      );
      expect({ en: w.en, hasPicture }).toEqual({ en: w.en, hasPicture: true });
    }
  });

  it('у каждого слова есть английская запись слова', () => {
    for (const w of VOCAB_WORDS) {
      expect({ en: w.en, audio: WORD_AUDIO[wordKey(w.en)] !== undefined }).toEqual({ en: w.en, audio: true });
    }
  });

  it('у каждого слова есть русская ЗАПИСЬ перевода (не TTS)', () => {
    for (const w of VOCAB_WORDS) {
      const tr = getRuTranslation(w.en);
      expect({ en: w.en, ru: w.ru, asset: tr?.asset != null }).toEqual({ en: w.en, ru: w.ru, asset: true });
    }
  });

  it('id, английские слова и русские переводы не повторяются', () => {
    expect(new Set(VOCAB_WORDS.map((w) => w.id)).size).toBe(VOCAB_WORDS.length);
    expect(new Set(VOCAB_WORDS.map((w) => w.en)).size).toBe(VOCAB_WORDS.length);
    expect(new Set(VOCAB_WORDS.map((w) => w.ru)).size).toBe(VOCAB_WORDS.length);
  });
});

describe('Слова с картинками: режимы и раунд', () => {
  it('режим en и ru всегда дают пул из всех слов, custom - только выбранные', () => {
    expect(poolForMode('en', [])).toHaveLength(VOCAB_WORDS.length);
    expect(poolForMode('ru', [])).toHaveLength(VOCAB_WORDS.length);
    const picked = poolForMode('custom', ['banana', 'cat', 'нет-такого']);
    expect(picked.map((w) => w.id).sort()).toEqual(['banana', 'cat']);
  });

  it('направление: en/ru фиксированы, custom выбирает случайно', () => {
    expect(directionFor('en')).toBe('en');
    expect(directionFor('ru')).toBe('ru');
    expect(directionFor('custom', () => 0.1)).toBe('en');
    expect(directionFor('custom', () => 0.9)).toBe('ru');
  });

  it('раунд: 6 карточек без повторов слова, в каждой правильный ответ и 3 варианта', () => {
    const cards = buildRoundCards(VOCAB_WORDS, 'en');
    expect(cards).toHaveLength(TRAINER_CARDS_PER_ROUND);
    expect(new Set(cards.map((c) => c.word.id)).size).toBe(TRAINER_CARDS_PER_ROUND);
    for (const card of cards) {
      expect(card.options).toHaveLength(TRAINER_OPTIONS);
      expect(card.options.map((o) => o.id)).toContain(card.word.id);
      expect(new Set(card.options.map((o) => o.id)).size).toBe(TRAINER_OPTIONS);
    }
  });

  it('«Мой список» из 3 слов: раунд короче, варианты - только из списка', () => {
    const pool = poolForMode('custom', ['apple', 'cat', 'sun']);
    const cards = buildRoundCards(pool, 'custom');
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.options.map((o) => o.id).sort()).toEqual(['apple', 'cat', 'sun']);
      expect(getVocabWord(card.word.id)).toBeDefined();
    }
  });
});
