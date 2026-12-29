import { describe, expect, it } from '@jest/globals';
import { readProgress, voyageLevel } from '../../data/expedition';
import { advance, begin, boardFor, goal, pathTo, type Board } from '../expedition';

function finish(b: Board) {
  let s = begin(b);
  for (let i = 0; i < 80 && !s.won; i++) s = advance(b, s, goal(b, s));
  return s;
}

describe('Дополнительные игры экспедиции', () => {
  it('три клада открываются в любом порядке, за повторный заход нет второй награды', () => {
    for (let id = 1; id <= 30; id++) {
      const b = boardFor(id, 'treasure');
      const s = finish(b);
      expect(b.caches).toHaveLength(6);
      expect(b.goals).toHaveLength(3);
      expect(b.caches!.every(place => pathTo(b, b.start, place).length > 1)).toBe(true);
      expect(s.searched?.length).toBeGreaterThanOrEqual(3);
      expect(s.won && s.count === 3).toBe(true);
    }
    const b = boardFor(1, 'treasure');
    const place = b.goals[2]!;
    const side = pathTo(b, b.start, place).at(-2)!;
    const one = advance(b, { ...begin(b), cat: side }, place);
    const twice = advance(b, { ...one, cat: side }, place);
    expect(one.count).toBe(1);
    expect(twice.count).toBe(1);
    expect(twice.searched).toEqual([place]);
    const blank = b.caches!.find(c => !b.goals.includes(c))!;
    const miss = advance(b, { ...one, cat: pathTo(b, b.start, blank).at(-2)! }, blank);
    expect(miss.count).toBe(1);
    expect(miss.searched).toContain(blank);
  });

  it('в игре на память нельзя пропустить шаг или потерять верную часть пути', () => {
    for (let id = 1; id <= 30; id++) {
      const b = boardFor(id, 'memory');
      expect([b.start, ...b.goals, b.end]).toEqual(pathTo(b, b.start, b.end));
      const first = advance(b, begin(b), b.goals[0]!);
      const miss = advance(b, first, b.end);
      expect(miss).toMatchObject({ count: 1, cat: first.cat, won: false, lives: 3 });
      expect(advance(b, miss, b.goals[1]!).count).toBe(2);
      expect(finish(b).won).toBe(true);
    }
  });

  it('ход передаётся только после буквы, а для победы нужны оба котика', () => {
    for (let id = 1; id <= 30; id++) {
      const b = boardFor(id, 'duo');
      let s = begin(b);
      let switches = 0;
      for (let i = 0; i < 60 && !s.won; i++) {
        const to = goal(b, s);
        const old = s;
        s = advance(b, s, to);
        if (s.pair!.player !== old.pair!.player) {
          switches++;
          expect(s.cat).toBe(old.pair!.waiting);
          expect(s.pair!.waiting).toBe(to);
          expect(s.won).toBe(false);
        }
      }
      expect(switches).toBe(b.word.length + 1);
      expect(s.won).toBe(true);
      expect([s.cat, s.pair!.waiting].sort((a, b) => a - b)).toEqual([b.start, b.end]);
    }
  });

  it('бесконечные острова воспроизводимы по номеру, проходимы и меняют схему при возврате к слову', () => {
    const ids = new Set<number>();
    for (let lap = 1; lap <= 120; lap++) {
      const id = voyageLevel({ origin: 1, lap });
      ids.add(id);
      const b = boardFor(id, 'endless', undefined, lap);
      expect(b).toEqual(boardFor(id, 'endless', undefined, lap));
      expect(b.walls).not.toEqual(boardFor(id, 'endless', undefined, lap + 30).walls);
      expect(finish(b).won).toBe(true);
    }
    expect(ids.size).toBe(30);
  });

  it('отдельные достижения переживают перезапуск, не добавляя побед в сюжете', () => {
    const data = { won: [3], badges: ['rescue-1', 'duo-1', 'memory-12', 'treasure-30', 'endless-10'],
      voyage: { origin: 3, lap: 101 } };
    expect(readProgress(JSON.stringify(data))).toEqual(data);
    expect(readProgress('{"voyage":{"origin":0,"lap":-1}}').voyage).toBeUndefined();
  });
});
