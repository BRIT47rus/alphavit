import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { splitSyllables } from '../wordMazeEngine';
import { emptyPractice, makeQuestion, readPractice, recordAnswer, reviewQueue } from '../practice';

describe('Звуки и слоги на пути', () => {
  const has = (s: string) => !['БЕЙ', 'ВИН', 'МЯК', 'ПИНГ'].includes(s);
  it('ошибка добавляет карточку на два самостоятельных повтора', () => {
    let stats = recordAnswer(emptyPractice(), 'В', false);
    const next = () => makeQuestion(stats, 'Кот', ['КОТ'], 12, false, false, has);
    expect(next()).toMatchObject({ target: 'В', review: true });
    stats = recordAnswer(stats, 'В', true);
    expect(next().review).toBe(false);
    stats = recordAnswer(stats, 'К', true);
    expect(next().review).toBe(true);
    stats = recordAnswer(stats, 'В', true);
    expect(reviewQueue(stats)).toEqual([]);
    expect(stats.byUnit['В']).toMatchObject({ first: 2, help: 1 });
    expect(readPractice(JSON.stringify(stats))).toEqual(stats);
  });
  it('переходит от двух к трём карточкам и не повышает сложность для малышей', () => {
    const start = emptyPractice();
    const ready = recordAnswer(recordAnswer(start, 'А', true), 'Р', true);
    for (const { number, word } of LEVELS) {
      for (const easy of [true, false]) {
        for (const prefer of [true, false]) {
          const question = makeQuestion(ready, word, splitSyllables(word), number, easy, prefer, has);
          expect(question.tiles).toContain(question.target);
          expect(question.tiles.every(has)).toBe(true);
          expect(new Set(question.tiles).size).toBe(easy ? 2 : 3);
          expect(question.tiles.every(s => (s.length > 1) === (question.target.length > 1))).toBe(true);
        }
      }
    }
  });
  it('не зацикливается на пропавшей записи или повреждённой статистике', () => {
    expect(readPractice('{')).toEqual(emptyPractice());
    expect(readPractice('{"byUnit":{"test":1,"М":null}}')).toEqual(emptyPractice());
    const state = readPractice('{"byUnit":{"ВИН":{"help":1,"due":2},"С":{"help":1,"due":2}}}');
    expect(makeQuestion(state, 'Кот', ['КОТ'], 12, false, false, has).target).toBe('С');
    expect(makeQuestion(emptyPractice(), 'Пингвин', ['ПИНГ', 'ВИН'], 17, true, true, has).target).toBe('П');
  });
});
