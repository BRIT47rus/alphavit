/// <reference types="jest" />
import { VOCAB_BY_GRADE, VOCAB_WORDS } from '../data/vocabWords';
import {
  buildVocabGroups,
  vocabGroupById,
  type VocabGroupId,
} from './vocabGroups';

describe('семьи слов: группировка по орфограммам', () => {
  it('есть 4 семьи: -оро-, -оло-, непроизносимые, двойные согласные', () => {
    const ids = buildVocabGroups(VOCAB_WORDS).map((g) => g.id).sort();
    expect(ids).toEqual(['double', 'olo', 'oro', 'silent']);
  });

  it('группы отсортированы по размеру, у каждой минимум два слова', () => {
    const groups = buildVocabGroups(VOCAB_WORDS);
    for (let i = 1; i < groups.length; i += 1) {
      expect(groups[i - 1].words.length).toBeGreaterThanOrEqual(groups[i].words.length);
    }
    for (const group of groups) {
      expect(group.words.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('семья -оро-: все слова содержат -оро-, классика на месте', () => {
    const oro = vocabGroupById(buildVocabGroups(VOCAB_WORDS), 'oro') as {
      words: { word: string }[];
    };
    for (const w of oro.words) {
      expect(w.word).toContain('оро');
    }
    const texts = oro.words.map((w) => w.word);
    for (const expected of ['воробей', 'ворона', 'корова', 'сорока', 'хорошо', 'горох', 'огород']) {
      expect(texts).toContain(expected);
    }
  });

  it('семья -оло-: молоко, болото, около, колокол', () => {
    const olo = vocabGroupById(buildVocabGroups(VOCAB_WORDS), 'olo') as {
      words: { word: string }[];
    };
    const texts = olo.words.map((w) => w.word);
    for (const expected of ['молоко', 'болото', 'около', 'колокол']) {
      expect(texts).toContain(expected);
    }
  });

  it('непроизносимые: лестница, праздник, чувство, солнце, здравствуйте, известный', () => {
    const silent = vocabGroupById(buildVocabGroups(VOCAB_WORDS), 'silent') as {
      words: { word: string }[];
    };
    const texts = silent.words.map((w) => w.word);
    for (const expected of ['лестница', 'праздник', 'чувство', 'солнце', 'здравствуйте', 'известный']) {
      expect(texts).toContain(expected);
    }
  });

  it('двойные: класс, суббота, хоккей, коллекция, металл - у всех удвоение', () => {
    const double = vocabGroupById(buildVocabGroups(VOCAB_WORDS), 'double') as {
      words: { word: string }[];
    };
    const texts = double.words.map((w) => w.word);
    for (const expected of ['класс', 'суббота', 'хоккей', 'коллекция', 'металл']) {
      expect(texts).toContain(expected);
    }
    for (const w of double.words) {
      let doubled = false;
      for (let i = 1; i < w.word.length; i += 1) {
        if (w.word[i] === w.word[i - 1]) doubled = true;
      }
      expect(doubled).toBe(true);
    }
  });

  it('слово живёт максимум в одной семье', () => {
    const groups = buildVocabGroups(VOCAB_WORDS);
    const seen = new Map<string, VocabGroupId>();
    for (const group of groups) {
      for (const word of group.words) {
        expect(seen.has(word.id)).toBe(false);
        seen.set(word.id, group.id);
      }
    }
  });

  it('маленький пул: семьи меньше двух слов не создаются', () => {
    const alone = VOCAB_BY_GRADE[1].filter((w) => w.word === 'молоко');
    expect(buildVocabGroups(alone)).toEqual([]);
  });

  it('vocabGroupById находит семью по id', () => {
    const groups = buildVocabGroups(VOCAB_WORDS);
    expect(vocabGroupById(groups, 'oro')?.title).toContain('-оро-');
    expect(vocabGroupById(groups, 'double')?.title).toContain('Двойные');
  });
});
