import { describe, expect, test } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { afterStep, steeringTarget, boardPoint, cornerTap, CAT_CONTROL_TAU_MS, pointControl, pressDirection, releaseDirection, type CatControl } from '../catControl';
import {
  buildLevel, CAT_BODY_RADIUS, CAT_ICE_SPEED_MULT, CAT_ICE_TAU_MS, followPointer, hitsWalls, longestReturn,
  wallSegments, type Cell, type Dir, type MazeGrid, type Point,
} from '../mazeEngine';

// ┌───┐
// │ · │
// ├─  │
// │   │
// └───┘
const bend: MazeGrid = { size: 2, vw: [[false], [false]], hw: [[true, false]] };
const start = { x: 0.5, y: 0.5 };
const center = (c: Cell): Point => ({ x: c.x + 0.5, y: c.y + 0.5 });
const direction = (a: Cell, b: Cell): Dir => a.x === b.x
  ? a.y < b.y ? 'down' : 'up'
  : a.x < b.x ? 'right' : 'left';

/** Синхронно проиграть ввод через ту же физику стен, что на экране. */
function drive(grid: MazeGrid, from: Point, command: CatControl | null, ice = false, dt = 16): Point {
  const segments = wallSegments(grid);
  const opts = ice ? { speedMult: CAT_ICE_SPEED_MULT, tauMs: CAT_ICE_TAU_MS } : { tauMs: CAT_CONTROL_TAU_MS };
  for (let frame = 0; frame < 500 && command; frame++) {
    const pos = followPointer(segments, from, steeringTarget(command, from), dt, CAT_BODY_RADIUS, opts);
    if (hitsWalls(segments, pos.x, pos.y, CAT_BODY_RADIUS)) throw Error('Кот оказался внутри стены');
    if (Math.hypot(pos.x - from.x, pos.y - from.y) > 0.41) throw Error('Слишком длинный шаг');
    command = afterStep(grid, command, from, pos);
    from = pos;
  }
  if (command) throw Error('Команда не завершена');
  return from;
}

describe('управление котёнком', () => {
  test('быстрый штрих 2×1 помнит угол, обычный тап не выбирает дальний маршрут', () => {
    const alley = { size: 3, vw: [[false, false], [false, false], [true, true]], hw: [[true, true, false], [true, true, true]] };
    const end = { x: 2.5, y: 1.5 };
    expect(cornerTap(alley, start, end)).toBeNull();
    const turn = cornerTap(alley, start, end, true);
    expect(turn?.points).toEqual([{ x: 1.5, y: .5 }, { x: 2.5, y: .5 }, end]);
    for (const dt of [8, 16, 33, 64]) {
      expect(drive(alley, start, turn, false, dt).y).toBeGreaterThan(1.43);
      expect(drive(alley, end, cornerTap(alley, end, start, true), true, dt).x).toBeLessThan(.57);
    }
    alley.hw[0]![1] = false;
    expect(cornerTap(alley, start, end, true)).toBeNull();
  });

  test('кот начинает мягко поворачивать внутри клетки, но не раньше', () => {
    const turn = cornerTap(bend, start, { x: 1.5, y: 1.5 })!;
    expect(steeringTarget(turn, { x: .99, y: .5 })).toEqual(turn.points[0]);
    const aim = steeringTarget(turn, { x: 1.26, y: .5 });
    expect(aim.y).toBeGreaterThan(.55);
    expect(aim.y).toBeLessThan(.66);
  });

  test('один тап за углом ведёт по открытому колену, не проходит стену и не выбирает между двумя путями', () => {
    const end = { x: 1.5, y: 1.5 };
    const tap = cornerTap(bend, start, end);
    expect(tap?.points[0]).toEqual({ x: 1.5, y: 0.5 });
    expect(drive(bend, start, tap).y).toBeGreaterThan(1.4);
    expect(cornerTap({ ...bend, hw: [[false, false]] }, start, end)).toBeNull();
    expect(cornerTap({ ...bend, hw: [[true, true]] }, start, end)).toBeNull();
  });

  test('камера двигает координаты долгого жеста, но цель тапа остаётся на месте', () => {
    const rect = { left: -20, top: 10, width: 320, height: 320 };
    const screen = { x: 40, y: 70 };
    const at = boardPoint(screen, rect, 8)!;
    const command = pointControl(null, start, at, 8, false);
    expect(boardPoint(screen, { ...rect, left: -60 }, 8)).toEqual({ x: 2.5, y: 1.5 });
    expect(command.points).toEqual([{ x: 1.5, y: 1.5 }]);
    expect(boardPoint(screen, { ...rect, top: 90 }, 8)).toBeNull();
    expect(boardPoint(screen, { ...rect, width: 0 }, 8)).toBeNull();
  });

  test('тап за стеной не ведёт в обход, зажатая стрелка не выбирает поворот', () => {
    const command = pointControl(null, start, { x: 0.5, y: 1.5 }, bend.size, false);
    const stop = drive(bend, start, command);
    expect(stop.x).toBeCloseTo(0.5);
    expect(stop.y).toBeLessThan(1);
    expect(pressDirection(bend, null, start, 'down')).toBeNull();
    const held = drive(bend, start, pressDirection(bend, null, start, 'right'));
    expect(held.x).toBeGreaterThan(1.4);
    expect(held.y).toBeCloseTo(0.5);
  });

  test('ведение у кромки стены сохраняет угол даже когда палец быстрее кота', () => {
    const across = pointControl(null, start, { x: 1.03, y: 0.97 }, 2, true);
    const turn = pointControl(across, start, { x: 1.04, y: 1.89 }, 2, true);
    expect(turn.points).toHaveLength(2);
    for (const dt of [8, 16, 33, 64]) {
      const cat = drive(bend, start, turn, true, dt);
      expect(cat.y).toBeGreaterThan(1.5);
      expect(cat.x).toBeGreaterThan(1.3);
    }
    const back = pointControl(turn, start, start, 2, true);
    expect(back.points).toEqual([start]);
  });

  test('быстрые повороты доступны на всех полях в обеих сложностях', () => {
    for (const level of LEVELS) {
      for (const difficulty of ['easy', 'medium'] as const) {
        for (const view of [{}, { portrait: true }, { phoneWide: true }]) {
          const grid = buildLevel(level.letter, level.word, { difficulty, ...view });
          if (view.phoneWide) {
            expect(grid.path.length - 1).toBeLessThanOrEqual(difficulty === 'easy' ? 14 : 30);
            expect(longestReturn(grid, grid.path)).toBeLessThanOrEqual(difficulty === 'easy' ? 7 : 14);
          }
          let keys = center(grid.start);
          let drag = center(grid.start);
          for (let i = 1; i < grid.path.length;) {
            let arrows: CatControl | null = null;
            let finger: CatControl | null = null;
            // Успеваем ввести четыре хода до отрисовки первого кадра.
            for (let j = 0; j < 4 && i < grid.path.length; j++, i++) {
              const c = grid.path[i]!;
              const dir = direction(grid.path[i - 1]!, c);
              arrows = releaseDirection(pressDirection(grid, arrows, keys, dir), keys, dir);
              finger = pointControl(finger, drag, { x: c.x + 0.14, y: c.y + 0.92 }, grid.size, true, grid.columns);
            }
            keys = drive(grid, keys, arrows);
            drag = drive(grid, drag, finger);
            for (const pos of [keys, drag]) {
              expect({ x: Math.floor(pos.x), y: Math.floor(pos.y) }).toEqual(grid.path[i - 1]);
            }
          }
        }
      }
    }
  });
});
