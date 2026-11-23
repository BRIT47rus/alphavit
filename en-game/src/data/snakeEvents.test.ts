import {
  CAT_SPEED_CPS,
  DOG_ESCAPE_TICKS,
  DOG_SPEED_CPS,
  FRIEND_SPAWN_CHANCE,
  FRIEND_SPEED_CPS,
  FRIEND_TIMEOUT_TICKS,
  FRIEND_TRAIL_LEN,
  friendStep,
  rollFriendCard,
} from './snakeMechanics';
import type { Point } from '../utils/snakeEngine';

const GRID = { cols: 12, rows: 10 };

describe('Помощники змейки — карточки и скорости (волна v4)', () => {
  it('rollFriendCard: мимо шанса — нет карточки, по шансу — есть', () => {
    expect(rollFriendCard(() => FRIEND_SPAWN_CHANCE)).toBe(false);
    expect(rollFriendCard(() => 0.99)).toBe(false);
    expect(rollFriendCard(() => 0)).toBe(true);
    expect(FRIEND_SPAWN_CHANCE).toBe(0.1);
  });

  it('скорости иерархичны: собака > кот > подруга (все медленнее змейки ≈2.4 кл/с)', () => {
    expect(DOG_SPEED_CPS).toBeGreaterThan(CAT_SPEED_CPS);
    expect(CAT_SPEED_CPS).toBeGreaterThan(FRIEND_SPEED_CPS);
    expect(FRIEND_SPEED_CPS).toBeGreaterThan(0);
    expect(DOG_SPEED_CPS).toBeLessThan(2.4);
  });

  it('скорости быстрее прошлых (кот/собака 0.83, подруга 0.42)', () => {
    expect(CAT_SPEED_CPS).toBeGreaterThan(1 / 1.2);
    expect(DOG_SPEED_CPS).toBeGreaterThan(1 / 1.2);
    expect(FRIEND_SPEED_CPS).toBeGreaterThan(1 / 2.4);
  });

  it('таймеры: собака 15 с, подруга 20 с (по тику 100 мс)', () => {
    expect(DOG_ESCAPE_TICKS * 100).toBe(15000);
    expect(FRIEND_TIMEOUT_TICKS * 100).toBe(20000);
    expect(FRIEND_TRAIL_LEN).toBe(2);
  });

  describe('friendStep (BFS-обход препятствий)', () => {
    it('идёт к цели по кратчайшему пути', () => {
      expect(friendStep({ x: 2, y: 2 }, { x: 5, y: 2 }, [], GRID)).toEqual({ x: 3, y: 2 });
      expect(friendStep({ x: 5, y: 2 }, { x: 5, y: 2 }, [], GRID)).toEqual({ x: 5, y: 2 });
      expect(friendStep({ x: 2, y: 2 }, null, [], GRID)).toEqual({ x: 2, y: 2 });
    });

    it('обходит стену', () => {
      const wall: Point[] = [];
      for (let y = 0; y < GRID.rows - 1; y++) wall.push({ x: 3, y });
      expect(friendStep({ x: 2, y: 2 }, { x: 4, y: 2 }, wall, GRID)).toEqual({ x: 2, y: 3 });
    });

    it('пути нет — стоим', () => {
      const wall: Point[] = [];
      for (let y = 0; y < GRID.rows; y++) wall.push({ x: 3, y });
      expect(friendStep({ x: 2, y: 2 }, { x: 5, y: 2 }, wall, GRID)).toEqual({ x: 2, y: 2 });
    });
  });
});
