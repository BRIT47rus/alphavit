import {
  caughtDog,
  DOG_ESCAPE_TICKS,
  friendDelivered,
  FRIEND_SPAWN_CHANCE,
  FRIEND_STEP_MS,
  FRIEND_TIMEOUT_TICKS,
  FRIEND_TRAIL_LEN,
  friendStep,
  spawnDogItem,
  spawnFriendItem,
  updateDog,
  updateFleeingCat,
  CAT_STEP_MS,
} from './snakeMechanics';
import type { Point } from '../utils/snakeEngine';

const GRID = { cols: 12, rows: 10 };

describe('Собака 🐕 (волна v3, блок D)', () => {
  it('spawnDogItem: без кота собака НЕ спавнится', () => {
    expect(spawnDogItem([], GRID, null)).toBeNull();
  });

  it('spawnDogItem: с котом возвращает клетку, свободную от taken/кота', () => {
    const taken: Point[] = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
    const cat: Point = { x: 2, y: 2 };
    const pos = spawnDogItem(taken, GRID, cat);
    expect(pos).not.toBeNull();
    expect(pos).not.toEqual(cat);
    expect(taken.some((t) => t.x === pos!.x && t.y === pos!.y)).toBe(false);
  });

  it('updateDog: шаг 1 клетка к коту по доминирующей оси', () => {
    expect(updateDog({ x: 2, y: 2 }, { x: 5, y: 2 })).toEqual({ x: 3, y: 2 });
    expect(updateDog({ x: 2, y: 2 }, { x: 2, y: 5 })).toEqual({ x: 2, y: 3 });
    // диагональ: ось X доминирует при равенстве
    expect(updateDog({ x: 2, y: 2 }, { x: 4, y: 4 })).toEqual({ x: 3, y: 2 });
  });

  it('updateDog: на клетке кота — стоит (дальше caughtDog)', () => {
    expect(updateDog({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({ x: 5, y: 5 });
    expect(updateDog({ x: 5, y: 5 }, null)).toEqual({ x: 5, y: 5 });
  });

  it('caughtDog: совпадение клеток = поимка', () => {
    expect(caughtDog({ x: 3, y: 3 }, { x: 3, y: 3 })).toBe(true);
    expect(caughtDog({ x: 3, y: 3 }, { x: 4, y: 3 })).toBe(false);
    expect(caughtDog({ x: 3, y: 3 }, null)).toBe(false);
  });

  it('updateFleeingCat: кот шагает от собаки, у края — по свободной оси', () => {
    // Собака слева — кот бежит вправо
    expect(updateFleeingCat({ x: 5, y: 5 }, { x: 3, y: 5 }, GRID)).toEqual({ x: 6, y: 5 });
    // Кот у правого края, собака наискосок — убегает по свободной оси Y
    expect(updateFleeingCat({ x: 11, y: 5 }, { x: 9, y: 4 }, GRID)).toEqual({ x: 11, y: 6 });
    // Собака строго сбоку в той же строке — по Y бежать некуда (dy=0): стоит
    expect(updateFleeingCat({ x: 11, y: 5 }, { x: 9, y: 5 }, GRID)).toEqual({ x: 11, y: 5 });
    // Кот в углу и собака по диагонали — доступен только шаг внутрь
    const corner = updateFleeingCat({ x: 0, y: 0 }, { x: 1, y: 1 }, GRID);
    expect(corner).toEqual({ x: 0, y: 0 });
    // Собака на месте кота — бежать некуда
    expect(updateFleeingCat({ x: 5, y: 5 }, { x: 5, y: 5 }, GRID)).toEqual({ x: 5, y: 5 });
  });

  it('escape-таймер зафиксирован (15 тиков)', () => {
    expect(DOG_ESCAPE_TICKS).toBe(15);
  });
});

describe('Змейка-подруга 🐍 (волна v3, блок E)', () => {
  it('spawnFriendItem: мимо шанса — null, по шансу — свободная клетка', () => {
    expect(spawnFriendItem([], GRID, () => FRIEND_SPAWN_CHANCE)).toBeNull();
    expect(spawnFriendItem([], GRID, () => 0.99)).toBeNull();
    const taken: Point[] = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
    const pos = spawnFriendItem(taken, GRID, () => 0);
    expect(pos).not.toBeNull();
    expect(taken.some((t) => t.x === pos!.x && t.y === pos!.y)).toBe(false);
    expect(FRIEND_SPAWN_CHANCE).toBe(0.1);
  });

  it('friendStep: идёт к цели по кратчайшему пути (BFS)', () => {
    expect(friendStep({ x: 2, y: 2 }, { x: 5, y: 2 }, [], GRID)).toEqual({ x: 3, y: 2 });
    expect(friendStep({ x: 2, y: 2 }, { x: 2, y: 6 }, [], GRID)).toEqual({ x: 2, y: 3 });
    // Уже на цели — стоим
    expect(friendStep({ x: 5, y: 2 }, { x: 5, y: 2 }, [], GRID)).toEqual({ x: 5, y: 2 });
    expect(friendStep({ x: 2, y: 2 }, null, [], GRID)).toEqual({ x: 2, y: 2 });
  });

  it('friendStep: обходит стену (перегораживает прямой путь)', () => {
    // Стена по x=3, y=0..8 — прямого пути из {2,2} в {4,2} нет,
    // BFS обязан пойти в обход (вверх/вниз)
    const wall: Point[] = [];
    for (let y = 0; y < GRID.rows - 1; y++) wall.push({ x: 3, y });
    const next = friendStep({ x: 2, y: 2 }, { x: 4, y: 2 }, wall, GRID);
    // BFS идёт вниз-первым: путь через свободный ряд y=9 — первый шаг вниз
    expect(next).toEqual({ x: 2, y: 3 });
  });

  it('friendStep: пути нет вообще — стоим (таймаут снимет)', () => {
    const wall: Point[] = [];
    for (let y = 0; y < GRID.rows; y++) wall.push({ x: 3, y }); // стена во всю высоту
    expect(friendStep({ x: 2, y: 2 }, { x: 5, y: 2 }, wall, GRID)).toEqual({ x: 2, y: 2 });
  });

  it('friendDelivered: ≤ 1 клетке (манхэттен) от головы игрока', () => {
    expect(friendDelivered({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(true);
    expect(friendDelivered({ x: 5, y: 5 }, { x: 6, y: 5 })).toBe(true);
    expect(friendDelivered({ x: 5, y: 5 }, { x: 7, y: 5 })).toBe(false);
    expect(friendDelivered({ x: 5, y: 5 }, { x: 6, y: 6 })).toBe(false);
  });

  it('таймаут 20 тиков, шаг 2×CAT_STEP_MS (0.5 клетки/тик), хвост 2 клетки', () => {
    expect(FRIEND_TIMEOUT_TICKS).toBe(20);
    expect(FRIEND_STEP_MS).toBe(CAT_STEP_MS * 2);
    expect(FRIEND_TRAIL_LEN).toBe(2);
  });
});
