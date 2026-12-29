import { describe, expect, it } from '@jest/globals';
import { begin, finished, move, quota, score, type Round } from '../finaleGame';

const actions = [
  [2, 0, 1],
  [3, 4, 1, 2],
  [2, 0, 1],
  [0, 4, 1, 5, 2, 3],
  [0, 5, 1, 3, 2, 4],
];

function play(round: Round, sequence: number[]) {
  return sequence.reduce((state, index) => move(state, index), round);
}

describe('Финалы миров', () => {
  actions.forEach((sequence, stage) => {
    it(`мир ${stage + 1} проходим, быстрые повторные касания не дают лишних очков`, () => {
      const start = begin(stage);
      expect(move(start, -1)).toBe(start);
      expect(move(start, 9)).toBe(start);
      expect(finished(play(start, sequence.slice(0, -1)))).toBe(false);
      const full = play(start, sequence.flatMap(i => [i, i]));
      expect(score(full)).toBe(quota(stage));
      expect(finished(full)).toBe(true);
      expect(move(full, 0)).toBe(full);
      expect(start.solved).toEqual([]);
      expect(begin(stage)).toEqual(start);
    });
  });

  it('котята могут прыгать в лодку в любом порядке', () => {
    for (const route of [[0, 1, 2], [1, 2, 0], [1, 0, 2], [0, 2, 1]]) {
      expect(finished(play(begin(0), route))).toBe(true);
    }
  });

  it('лес не пропускает шаги и не отбрасывает назад', () => {
    const wrong = play(begin(1), [3, 1]);
    expect(wrong).toMatchObject({ solved: [3], miss: 1 });
    expect(finished(play(wrong, [4, 1, 2]))).toBe(true);
  });

  it('крем идёт после муки, ягода после крема', () => {
    const wrong = play(begin(2), [2, 1]);
    expect(wrong).toMatchObject({ solved: [2], miss: 1 });
    expect(finished(play(wrong, [0, 1]))).toBe(true);
  });

  it('можно выбрать другую деталь и исправить ошибку установки', () => {
    const wrong = play(begin(3), [4, 1, 0, 5]);
    expect(wrong).toMatchObject({ solved: [], selected: 0, miss: 5 });
    expect(finished(play(wrong, [4, 2, 3, 1, 5]))).toBe(true);
  });

  it('совпадение считается один раз, промах виден до следующего касания', () => {
    const wrong = play(begin(4), [0, 0, 2]);
    expect(wrong).toMatchObject({ solved: [], selected: null, revealed: [0, 2] });
    const first = play(wrong, [2, 4, 4]);
    expect(score(first)).toBe(1);
    expect(first.revealed).toEqual([]);
    expect(finished(play(first, [3, 1, 5, 0]))).toBe(true);
  });

  it('после двух ошибок открытые карты помогают до конца раунда', () => {
    const help = play(begin(4), [0, 1, 4, 5, 2, 4]);
    expect(help.misses).toBe(2);
    expect(score(help)).toBe(1);
    expect(finished(play(help, [1, 3, 5, 0]))).toBe(true);
    expect(begin(4).misses).toBe(0);
  });

  it('из каждого достижимого состояния можно выиграть без перезапуска', () => {
    // Собираем обратные рёбра, затем обходим их от всех побед к началу.
    for (const stage of actions.keys()) {
      const start = begin(stage);
      const queue = [start];
      const parents = new Map<string, Set<string>>([[JSON.stringify(start), new Set()]]);
      const wins: string[] = [];
      for (const round of queue) {
        const from = JSON.stringify(round);
        if (finished(round)) {
          wins.push(from);
          continue;
        }
        for (let id = 0; id < 9; id++) {
          const next = move(round, id);
          if (round === next) continue;
          const key = JSON.stringify(next);
          if (!parents.has(key)) {
            queue.push(next);
            parents.set(key, new Set());
          }
          parents.get(key)!.add(from);
        }
      }
      const reachable = new Set(wins);
      for (const current of wins) {
        for (const previous of parents.get(current)!) {
          if (reachable.has(previous)) continue;
          reachable.add(previous);
          wins.push(previous);
        }
      }
      expect(reachable.size).toBe(parents.size);
    }
  });
});
