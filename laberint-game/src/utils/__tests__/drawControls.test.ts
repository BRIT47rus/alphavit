import { describe, expect, it } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { afterStep, steeringTarget, defaultControls, handling, rampSpeed, readControls, swipeTurn, tracePath,
  type BoardDrag, type CatControl, type Sensitivity } from '../catControl';
import { buildLevel, followPointer, gridWidth, hitsWalls, wallSegments, CAT_BODY_RADIUS, type MazeGrid, type Point } from '../mazeEngine';

const center = (p: Point) => ({ x: p.x + .5, y: p.y + .5 });
const origin = { x: .5, y: .5 };
const square: MazeGrid = { size: 2, vw: [[false], [false]], hw: [[true, false]] };

describe('Рисование пути', () => {
  it('обходит единственное открытое колено и стирает пройденный пальцем отрезок', () => {
    const trace = tracePath(square, origin, undefined, { x: 1.65, y: 1.38 });
    expect(trace).toEqual([origin, { x: 1.5, y: .5 }, { x: 1.5, y: 1.5 }]);
    expect(tracePath(square, origin, trace, origin)).toEqual([origin]);
  });
  it('не выбирает путь за ребёнка и останавливается перед стеной или краем', () => {
    const open = { ...square, hw: [[false, false]] };
    expect(tracePath(open, origin, undefined, { x: 1.5, y: 1.5 })).toEqual([origin]);
    expect(tracePath(square, origin, undefined, { x: .5, y: 1.5 })).toEqual([origin]);
    expect(tracePath(square, origin, undefined, { x: 2, y: .5 })).toEqual([origin]);
  });
  it('не теряет длинный штрих, даже если на прямой пропущены клетки', () => {
    const line: MazeGrid = { size: 2, columns: 8, vw: [Array(7).fill(false), Array(7).fill(false)], hw: [Array(8).fill(false)] };
    const path = tracePath(line, origin, undefined, { x: 7.6, y: .51 });
    expect(path).toHaveLength(gridWidth(line));
    expect(tracePath(line, origin, path, { x: 2.5, y: .5 })).toHaveLength(3);
  });
  for (const speed of ['gentle', 'normal', 'fast'] as Sensitivity[]) {
    it('каждое поле можно пройти целиком по своему рисунку — ' + speed, () => {
      for (const level of LEVELS) {
        const board = buildLevel(level.letter, level.word, { difficulty: 'medium', portrait: true });
        let from = center(board.start);
        let trace: Point[] = [];
        for (const cell of board.path) {
          trace = tracePath(board, from, trace.length ? trace : undefined, center(cell));
        }
        expect(trace).toEqual(board.path.map(center));
        const walls = wallSegments(board);
        let action: CatControl | null = { source: 'path', points: trace.slice(1) };
        for (let frame = 1; frame < 3000 && action; frame++) {
          const to = followPointer(walls, from, steeringTarget(action, from), 33, CAT_BODY_RADIUS,
            { speedMult: rampSpeed(frame * 33, speed), tauMs: handling[speed].tau });
          if (hitsWalls(walls, to.x, to.y, CAT_BODY_RADIUS)) throw Error('Проход сквозь стену');
          action = afterStep(board, action, from, to);
          from = to;
        }
        expect(action).toBeNull();
        expect(Math.floor(from.x)).toBe(board.finish.x);
        expect(Math.floor(from.y)).toBe(board.finish.y);
      }
    });
  }
});
describe('Управление одним пальцем', () => {
  it('различает лёгкое касание, намеренное движение и поворот после длинного свайпа', () => {
    const drag: BoardDrag = { start: origin, screen: origin, id: 1, dragging: false };
    expect(swipeTurn(drag, { x: 12, y: 1 }, 'gentle')).toBeNull();
    expect(swipeTurn(drag, { x: 12, y: 1 }, 'fast')).toBe('right');
    expect(swipeTurn(drag, { x: 210, y: 1 }, 'normal')).toBe('right');
    drag.dir = 'right';
    expect(swipeTurn(drag, { x: 210, y: 35 }, 'normal')).toBe('down');
  });
  it('без настроек и с испорченным сохранением остаётся обычное ведение', () => {
    for (const value of ['{}', 'null', '!', null, '{"mode":"other"}']) expect(readControls(value)).toEqual(defaultControls);
    const choice = { mode: 'draw', sensitivity: 'gentle' };
    expect(readControls(JSON.stringify(choice))).toEqual(choice);
  });
});
