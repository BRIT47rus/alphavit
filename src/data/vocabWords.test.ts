/// <reference types="jest" />
import {
  VOCAB_BY_GRADE,
  VOCAB_GRADES,
  VOCAB_WORDS,
  parseMarkedWord,
  capitalizeWord,
} from './vocabWords';

/**
 * База «Словарных слов» размечена `+` перед опасной буквой. Ошибка в разметке
 * (съехавший индекс, дубль, лишний пробел) здесь же ломает четыре мини-игры,
 * поэтому инварианты держим тестами.
 */
describe('парсер разметки parseMarkedWord', () => {
  it('плюс перед буквой даёт индекс этой буквы', () => {
    expect(parseMarkedWord('к+ор+ова')).toEqual({ word: 'корова', tricky: [1, 3] });
    expect(parseMarkedWord('здрав+ствуйте')).toEqual({ word: 'здравствуйте', tricky: [5] });
    expect(parseMarkedWord('клас+с')).toEqual({ word: 'класс', tricky: [4] });
  });

  it('слово без плюсов не имеет опасных букв', () => {
    expect(parseMarkedWord('слово')).toEqual({ word: 'слово', tricky: [] });
  });

  it('плюс в конце слова - ошибка разметки', () => {
    expect(() => parseMarkedWord('слов+')).toThrow();
  });
});

describe('целостность VOCAB_WORDS', () => {
  it('id уникальны', () => {
    const ids = VOCAB_WORDS.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('слова строчные, без случайных пробелов по краям', () => {
    const broken = VOCAB_WORDS.filter(
      (w) => w.word !== w.word.toLowerCase() || w.word !== w.word.trim(),
    );
    expect(broken.map((w) => w.word)).toEqual([]);
  });

  it('опасные индексы внутри слова и не попадают на пробел/дефис', () => {
    const broken = VOCAB_WORDS.filter((w) =>
      w.tricky.some(
        (i) => i < 0 || i >= w.word.length || w.word[i] === ' ' || w.word[i] === '-',
      ),
    );
    expect(broken.map((w) => w.word)).toEqual([]);
  });

  it('у каждого слова есть опасная буква - иначе оно не тренировочное', () => {
    const empty = VOCAB_WORDS.filter((w) => w.tricky.length === 0);
    expect(empty.map((w) => w.word)).toEqual([]);
  });

  it('дублей слова внутри класса нет', () => {
    for (const grade of VOCAB_GRADES) {
      const words = VOCAB_BY_GRADE[grade].map((w) => w.word);
      expect(new Set(words).size).toBe(words.length);
    }
  });

  it('в каждом классе достаточно слов на раунды', () => {
    for (const grade of VOCAB_GRADES) {
      expect(VOCAB_BY_GRADE[grade].length).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('раскладка по классам (примеры владельца)', () => {
  const wordsOf = (grade: 1 | 2 | 3 | 4) => VOCAB_BY_GRADE[grade].map((w) => w.word);

  it('1 класс: воробей, ворона, собака', () => {
    const words = wordsOf(1);
    for (const expected of ['воробей', 'ворона', 'собака']) {
      expect(words).toContain(expected);
    }
  });

  it('2 класс: алфавит, берёза', () => {
    const words = wordsOf(2);
    for (const expected of ['алфавит', 'берёза']) {
      expect(words).toContain(expected);
    }
  });

  it('3 класс: автомобиль, библиотека, вокзал, горизонт, инженер, компьютер, лестница, праздник, трамвай', () => {
    const words = wordsOf(3);
    for (const expected of [
      'автомобиль',
      'библиотека',
      'вокзал',
      'горизонт',
      'инженер',
      'компьютер',
      'лестница',
      'праздник',
      'трамвай',
    ]) {
      expect(words).toContain(expected);
    }
  });

  it('4 класс: аккуратно, велосипед, директор, километр, командир, металл, пассажир, путешествие, электричество', () => {
    const words = wordsOf(4);
    for (const expected of [
      'аккуратно',
      'велосипед',
      'директор',
      'километр',
      'командир',
      'металл',
      'пассажир',
      'путешествие',
      'электричество',
    ]) {
      expect(words).toContain(expected);
    }
  });
});

describe('capitalizeWord', () => {
  it('поднимает только первую букву', () => {
    expect(capitalizeWord('корова')).toBe('Корова');
    expect(capitalizeWord('')).toBe('');
    expect(capitalizeWord('до свидания')).toBe('До свидания');
  });
});
