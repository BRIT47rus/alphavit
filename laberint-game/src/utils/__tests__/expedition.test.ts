import { describe, expect, it } from '@jest/globals';
import { BLANK, EPISODES, readProgress } from '../../data/expedition';
import { advance, begin, boardFor, canFly, draftIssue, goal, pathTo, readDraft, recover } from '../expedition';

describe('Новые миры', () => {
  it('тридцать отдельных рисунков стен и шесть слов в каждом мире', () => {
    const keys = EPISODES.map(({ id }) => {
      const b = boardFor(id, 'story');
      return b.width + '/' + [...b.walls].sort().join(',');
    });
    expect(new Set(keys).size).toBe(30);
    for (let world = 0; world < 5; world++) {
      expect(EPISODES.filter(e => e.world === world)).toHaveLength(6);
    }
  });

  for (const mode of ['mini', 'story', 'rescue', 'hide'] as const) {
    it('все уровни проходятся касаниями очередной цели в режиме ' + mode, () => {
      for (const { id } of EPISODES) {
        const board = boardFor(id, mode);
        const initial = begin(board);
        let turn = initial;
        expect(boardFor(id, mode)).toEqual(board);
        if (mode === 'mini') {
          expect(board.enemy).toBe(-1);
          expect(board.goals).toHaveLength(1);
        }
        for (let j = 0; j < 80 && !turn.won; j++) {
          turn = advance(board, turn, goal(board, turn));
          expect(board.walls.has(turn.cat)).toBe(false);
        }
        expect([id, turn.won, turn.count]).toEqual([id, true, board.goals.length]);
        expect(advance(board, turn, 0)).toBe(turn);
        expect(begin(board)).toEqual(initial);
      }
    });
  }

  it('поток пропускает обратно, крылья позволяют пересечь стенку', () => {
    const b = boardFor(2, 'story');
    const before = pathTo(b, b.start, b.wind).at(-2)!;
    const s = advance(b, { ...begin(b), cat: before }, b.wind);
    expect(s.cat).toBe(b.landing);
    expect(advance(b, s, b.wind).cat).toBe(b.wind);
    const a = boardFor(27, 'story');
    const turn = { ...begin(a), cat: a.prize, flight: true, shield: 5 };
    const to = Array.from({ length: a.width * a.height }, (_, n) => n).find(i => canFly(a, turn, i))!;
    expect(to).toBeDefined();
    expect(advance(a, turn, to).flight).toBe(false);
  });

  it('конструктор отклоняет непроходимый путь и сохраняет проверенную карту', () => {
    const cut = { ...BLANK, walls: [1, 5] };
    expect(draftIssue(cut)).toContain('проход');
    expect(readDraft(JSON.stringify(cut))).toEqual(BLANK);
    expect(readDraft('{')).toEqual(BLANK);
    const draft = { ...BLANK, walls: [1, 6, 7] };
    expect(readDraft(JSON.stringify(draft))).toEqual(draft);
    const b = boardFor(1, 'custom', draft);
    let s = begin(b);
    for (let i = 0; i < 30 && !s.won; i++) s = advance(b, s, goal(b, s));
    expect(s.won).toBe(true);
    expect(readProgress('{"won":[2,1,1,0,31],"badges":["mini-1",1]}')).toEqual({ won: [1,2], badges: ['mini-1'] });
  });

  it('при поражении состояние заблокировано до продолжения', () => {
    const b = boardFor(1, 'story');
    const lost = { ...begin(b), count: 2, lives: 0 };
    expect(advance(b, lost, b.end)).toBe(lost);
    expect(recover(b, lost)).toMatchObject({ lives: 3, count: 2, cat: b.start });
  });
});
