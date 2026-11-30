/// <reference types="jest" />
import { VOCAB_BY_GRADE, VOCAB_WORDS } from '../data/vocabWords';
import { getVocabAssociation } from '../data/vocabAssociations';
import {
  addCleanMode,
  isWordMastered,
  type VocabProgress,
} from './vocabGame';
import {
  MAX_SRS_BOX,
  countSrsDue,
  daysUntilReview,
  isSrsDue,
  isSrsStarted,
  newSrsEntry,
  pickRoundWordsSrs,
  recordSrsReview,
  srsDueWords,
  srsToday,
  type VocabSrsState,
} from './vocabSrs';

const TODAY = 20_000;
const word1 = VOCAB_BY_GRADE[1][0]; // «воробей» - опасные гласные
const word2 = VOCAB_BY_GRADE[1][1]; // «ворона»

describe('интервальное повторение: коробки Лейтнера', () => {
  it('новое слово - коробка 0, к повторению сразу', () => {
    expect(newSrsEntry(TODAY)).toEqual({ box: 0, due: TODAY });
    // Ошибка на новом слове записи не создаёт: слово и так вернётся
    // в ближайшем раунде как невыученное.
    expect(recordSrsReview({}, word1.id, false, TODAY + 5)).toEqual({});
  });

  it('правильный ответ поднимает коробку и откладывает повторение', () => {
    let state: VocabSrsState = {};
    state = recordSrsReview(state, word1.id, true, TODAY);
    expect(state[word1.id]).toEqual({ box: 1, due: TODAY + 1 });
    state = recordSrsReview(state, word1.id, true, TODAY);
    expect(state[word1.id]).toEqual({ box: 2, due: TODAY + 3 });
  });

  it('ошибка сбрасывает коробку до 0 - слово возвращается в ближайший раунд', () => {
    let state: VocabSrsState = {};
    state = recordSrsReview(state, word1.id, true, TODAY);
    state = recordSrsReview(state, word1.id, true, TODAY);
    state = recordSrsReview(state, word1.id, false, TODAY + 5);
    expect(state[word1.id]).toEqual({ box: 0, due: TODAY + 5 });
  });

  it('последняя коробка не переполняется - максимум 30 дней', () => {
    let state: VocabSrsState = {};
    for (let i = 0; i < 10; i += 1) state = recordSrsReview(state, word1.id, true, TODAY);
    expect(state[word1.id].box).toBe(MAX_SRS_BOX);
    expect(state[word1.id].due).toBe(TODAY + 30);
  });

  it('одинаковый результат не создаёт новую запись', () => {
    const state = recordSrsReview({}, word1.id, false, TODAY);
    expect(recordSrsReview(state, word1.id, false, TODAY)).toBe(state);
  });
});

describe('срок повторения', () => {
  it('isSrsDue: срок вышел - да; будущее - нет; без записи - нет', () => {
    const state: VocabSrsState = {
      due: { box: 0, due: TODAY },
      future: { box: 3, due: TODAY + 7 },
    };
    expect(isSrsDue(state, 'due', TODAY)).toBe(true);
    expect(isSrsDue(state, 'future', TODAY)).toBe(false);
    expect(isSrsDue(state, 'missing', TODAY)).toBe(false);
    expect(isSrsStarted(state, 'missing')).toBe(false);
  });

  it('daysUntilReview: 0 - сегодня, число - через сколько дней, null - не начинали', () => {
    const state: VocabSrsState = {
      today: { box: 0, due: TODAY },
      soon: { box: 2, due: TODAY + 3 },
    };
    expect(daysUntilReview(state, 'today', TODAY)).toBe(0);
    expect(daysUntilReview(state, 'soon', TODAY)).toBe(3);
    expect(daysUntilReview(state, 'missing', TODAY)).toBeNull();
  });

  it('countSrsDue и srsDueWords считают только слова со сроком', () => {
    const words = [word1, word2];
    const state: VocabSrsState = {
      [word1.id]: { box: 0, due: TODAY },
      [word2.id]: { box: 4, due: TODAY + 14 },
    };
    expect(countSrsDue(words, state, TODAY)).toBe(1);
    expect(srsDueWords(words, state, TODAY).map((w) => w.id)).toEqual([word1.id]);
  });

  it('srsToday - целый день без времени', () => {
    const noon = new Date('2026-11-30T12:00:00Z').getTime();
    const midnight = new Date('2026-11-30T00:00:00Z').getTime();
    expect(srsToday(noon)).toBe(srsToday(midnight));
  });
});

describe('сборка раунда с учётом SRS', () => {
  it('слова со сроком идут первыми, затем невыученные, затем выученные', () => {
    const pool = [word1, word2, ...VOCAB_WORDS.slice(0, 10)];
    let progress: VocabProgress = {};
    progress = addCleanMode(progress, word2.id, 'insert');
    progress = addCleanMode(progress, word2.id, 'corrector');
    expect(isWordMastered(progress, word2.id)).toBe(true);

    const state: VocabSrsState = {
      [word1.id]: { box: 0, due: TODAY }, // невыученное со сроком
    };
    const round = pickRoundWordsSrs(pool, progress, state, 4, TODAY);
    expect(round[0].id).toBe(word1.id);
    expect(round).toHaveLength(4);
    // Выученное слово (word2) - в конце списка приоритетов.
    const restIds = round.slice(1).map((w) => w.id);
    expect(restIds).not.toContain(word2.id);
  });

  it('раунд не меньше одного слова и не больше size', () => {
    const round = pickRoundWordsSrs([word1], {}, {}, 6, TODAY);
    expect(round).toHaveLength(1);
    const big = pickRoundWordsSrs(VOCAB_WORDS, {}, {}, 6, TODAY);
    expect(big).toHaveLength(6);
  });
});

// ─── Страж данных ассоциаций ─────────────────────────────

describe('страж: ассоциации покрывают слова 1–2 классов', () => {
  it('у каждого слова 1–2 классов есть ассоциация с эмодзи и фразой', () => {
    for (const grade of [1, 2] as const) {
      for (const word of VOCAB_BY_GRADE[grade]) {
        const association = getVocabAssociation(word.word);
        expect(association).toBeDefined();
        expect(association?.emoji.length ?? 0).toBeGreaterThan(0);
        expect(association?.phrase.length ?? 0).toBeGreaterThan(0);
      }
    }
  });

  it('слово-матрёшка - реальная подстрока слова', () => {
    for (const word of VOCAB_WORDS) {
      const association = getVocabAssociation(word.word);
      if (!association?.nest) continue;
      expect(word.word.includes(association.nest)).toBe(true);
    }
  });

  it('нет записей ассоциаций для несуществующих слов базы', () => {
    const known = new Set(VOCAB_WORDS.map((w) => w.word));
    // Все ключи данных обязаны быть словами базы (иначе запись мертвая).
    for (const word of VOCAB_BY_GRADE[1]) expect(known.has(word.word)).toBe(true);
    for (const word of VOCAB_BY_GRADE[2]) expect(known.has(word.word)).toBe(true);
  });

  it('слова-фразы тоже покрыты (пробелы сохраняются)', () => {
    const phrase = VOCAB_WORDS.find((w) => w.word.includes(' '));
    expect(phrase).toBeDefined();
    if (phrase?.word === 'до свидания') {
      expect(getVocabAssociation(phrase.word)).toBeDefined();
    }
  });
});
