/// <reference types="jest" />
import { VOCAB_BY_GRADE, VOCAB_WORDS, type VocabWord } from '../data/vocabWords';
import {
  MASTERED_MODES,
  addCleanMode,
  buildAssemblePuzzle,
  buildCorrectorVariants,
  buildLetterOptions,
  countMastered,
  isAnswerCorrect,
  isWordMastered,
  maskedWord,
  normalizeAnswer,
  pickRoundWords,
  pickTaskMode,
  splitChunks,
  supportsMode,
  type VocabProgress,
} from './vocabGame';

const word1 = VOCAB_BY_GRADE[1][0]; // «воробей» - опасные гласные
const word3 = VOCAB_BY_GRADE[3].find((w) => w.word === 'лестница') as VocabWord;
const phrase = VOCAB_WORDS.find((w) => w.word.includes(' ')) as VocabWord;

function makeWord(word: string, tricky: number[]): VocabWord {
  return { id: `test-${word}`, word, grade: 1, tricky };
}

describe('прогресс: слово выучено после двух разных игр', () => {
  it('одна пройденная игра - ещё не выучено', () => {
    let progress: VocabProgress = {};
    progress = addCleanMode(progress, word1.id, 'insert');
    expect(isWordMastered(progress, word1.id)).toBe(false);
  });

  it('две разные игры - выучено; повтор одной игры не считается', () => {
    let progress: VocabProgress = {};
    progress = addCleanMode(progress, word1.id, 'insert');
    progress = addCleanMode(progress, word1.id, 'insert');
    expect(progress[word1.id]).toHaveLength(1);
    progress = addCleanMode(progress, word1.id, 'dictation');
    expect(isWordMastered(progress, word1.id)).toBe(true);
    expect(MASTERED_MODES).toBe(2);
  });

  it('countMastered считает только выученные слова списка', () => {
    let progress: VocabProgress = {};
    progress = addCleanMode(progress, word1.id, 'insert');
    progress = addCleanMode(progress, word1.id, 'corrector');
    expect(countMastered([word1, word3], progress)).toBe(1);
  });
});

describe('pickRoundWords', () => {
  it('берёт невыученные слова раньше выученных', () => {
    let progress: VocabProgress = {};
    progress = addCleanMode(progress, VOCAB_BY_GRADE[1][0].id, 'insert');
    progress = addCleanMode(progress, VOCAB_BY_GRADE[1][0].id, 'dictation');
    const round = pickRoundWords(VOCAB_BY_GRADE[1], progress, 6);
    expect(round).toHaveLength(6);
    expect(round.some((w) => w.id === VOCAB_BY_GRADE[1][0].id)).toBe(false);
  });

  it('маленький пул отдаёт все слова без падения', () => {
    const round = pickRoundWords([word1], {}, 6);
    expect(round).toHaveLength(1);
  });
});

describe('pickTaskMode', () => {
  it('не повторяет предыдущий режим, если есть альтернативы', () => {
    for (let i = 0; i < 40; i += 1) {
      const mode = pickTaskMode({}, word1, 'insert');
      expect(mode).not.toBe('insert');
    }
  });

  it('фразы не собираются из букв: режим assemble недоступен', () => {
    expect(supportsMode(phrase, 'assemble')).toBe(false);
    expect(supportsMode(phrase, 'dictation')).toBe(true);
    expect(supportsMode(phrase, 'insert')).toBe(true);
  });
});

describe('варианты букв (вставь букву)', () => {
  it('четыре уникальных варианта, правильная буква среди них, все заглавные', () => {
    for (const word of VOCAB_WORDS.slice(0, 40)) {
      const { letter, options } = buildLetterOptions(word, word.tricky[0]);
      expect(options).toHaveLength(4);
      expect(new Set(options).size).toBe(4);
      expect(options).toContain(letter);
      expect(letter).toBe(word.word[word.tricky[0]].toUpperCase());
      for (const option of options) expect(option).toBe(option.toUpperCase());
    }
  });

  it('среди неверных вариантов нет правильной буквы', () => {
    for (let i = 0; i < 30; i += 1) {
      const { letter, options } = buildLetterOptions(word3, word3.tricky[0]);
      const wrong = options.filter((o) => o !== letter);
      expect(wrong).toHaveLength(3);
    }
  });

  it('maskedWord ставит прочерк только на месте опасной буквы', () => {
    expect(maskedWord('корова', 1)).toBe('к_рова');
    expect(maskedWord('кот', 5)).toBe('кот');
  });
});

describe('корректор', () => {
  it('три варианта: правильный + две разные ошибки', () => {
    for (const word of VOCAB_WORDS.slice(0, 40)) {
      const variants = buildCorrectorVariants(word);
      expect(variants).toHaveLength(3);
      expect(new Set(variants).size).toBe(3);
      expect(variants).toContain(word.word);
    }
  });

  it('классическая ошибка «клас» ловится выпадением удвоенной согласной', () => {
    const klass = makeWord('класс', [4]);
    const variants = buildCorrectorVariants(klass);
    expect(variants).toContain('класс');
    expect(variants).toContain('клас');
  });

  it('выпадение непроизносимой буквы («сонце») ловится', () => {
    const sun = makeWord('солнце', [2]);
    const variants = buildCorrectorVariants(sun);
    expect(variants).toContain('сонце');
  });
});

describe('собери слово', () => {
  it('короткое слово режется на буквы, куски склеиваются в слово', () => {
    const puzzle = buildAssemblePuzzle(makeWord('корова', [1, 3]));
    expect(puzzle).not.toBeNull();
    expect(puzzle?.tiles).toHaveLength(6);
    for (const tile of puzzle?.tiles ?? []) expect(tile.text).toHaveLength(1);
  });

  it('длинное слово режется на куски-слоги без потери букв', () => {
    const puzzle = buildAssemblePuzzle(makeWord('путешествие', [3]));
    expect(puzzle).not.toBeNull();
    // Плитки перемешаны - сравниваем как множества кусков.
    const texts = puzzle?.tiles.map((t) => t.text) ?? [];
    expect([...texts].sort()).toEqual([...splitChunks('путешествие')].sort());
    expect(puzzle?.tiles.length ?? 0).toBeLessThanOrEqual(4);
  });

  it('splitChunks всегда склеивается обратно в исходное слово', () => {
    const samples = [
      'аккуратно',
      'электричество',
      'путешествие',
      'компьютер',
      'молоко',
      'класс',
      'ёлка',
    ];
    for (const sample of samples) {
      const chunks = splitChunks(sample);
      expect(chunks.join('')).toBe(sample);
      expect(chunks.length).toBeLessThanOrEqual(4);
      for (const chunk of chunks) expect(chunk.length).toBeGreaterThan(0);
    }
  });

  it('многосложные куски не повторяются и плиток ровно столько, сколько кусков', () => {
    const puzzle = buildAssemblePuzzle(makeWord('горизонт', [1]));
    const texts = puzzle?.tiles.map((t) => t.text) ?? [];
    expect(texts.length).toBe(new Set(puzzle?.tiles.map((t) => t.id)).size);
  });
});

describe('диктант: сравнение ответа', () => {
  it('регистр, пробелы и ё/е не влияют', () => {
    expect(normalizeAnswer(' Ёлка ')).toBe('елка');
    expect(isAnswerCorrect('Путешествие', 'путешествие')).toBe(true);
    expect(isAnswerCorrect('  ель ', 'ель')).toBe(true);
    expect(isAnswerCorrect('корова', 'коровы')).toBe(false);
  });

  it('ёлка = елка, но ошибка в букве не прощается', () => {
    expect(isAnswerCorrect('елка', 'ёлка')).toBe(true);
    expect(isAnswerCorrect('елки', 'ёлка')).toBe(false);
  });
});
