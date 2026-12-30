import { describe, expect, it } from '@jest/globals';
import { canTagCat, dogNature, pursueDogTrail, sniffPrint, stepDogRoute, type DogRoute } from '../dogBrain';
import { buildLevel, DOG_BODY_RADIUS, hitsWalls, wallSegments } from '../mazeEngine';

describe('Пёсик в лабиринте', () => {
  it('нюхает только близкий отпечаток, без подсказки о текущем положении кота', () => {
    const steps = [{ x: 1.4, y: .5, atMs: 16 }, { x: 1.21, y: .5, atMs: 200 }];
    const dog = { x: .79, y: .5 };
    expect(sniffPrint([], dog, steps, 600)).toBe(steps[1]);
    expect(sniffPrint([{ x1: 1, x2: 1, y1: 0, y2: 1 }], dog, steps, 600)).toBeNull();
    expect(sniffPrint([], dog, steps, 212)).toBeNull();
    expect(sniffPrint([], dog, steps, 2000)).toBeNull();
    expect(sniffPrint([], { ...dog, y: 1.5 }, steps, 600)).toBeNull();
  });
  it('у каждого мира есть характер щенка, первые встречи оставляют больше времени на побег', () => {
    const worlds = ['meadow', 'forest', 'candy', 'space', 'castle', 'winter'] as const;
    const profiles = worlds.map(dogNature);
    expect(new Set(profiles.map(p => p.name)).size).toBe(worlds.length);
    for (const p of profiles) {
      expect(p.warning).toBeGreaterThanOrEqual(1);
      expect(p.pace).toBeLessThanOrEqual(1);
      expect(p.memory).toBeLessThanOrEqual(1);
      expect(p.napMs).toBeGreaterThan(2000);
    }
    expect(dogNature('meadow').warning).toBeGreaterThan(dogNature('castle').warning);
    expect(dogNature('forest').hearing).toBeGreaterThan(dogNature('meadow').hearing);
    expect(dogNature('candy').memory).toBeLessThan(dogNature('forest').memory);
  });

  it('проверяет укрытие, высоту прыжка и время после сигнала', () => {
    const wall = [{ x1: 1, y1: 0, x2: 1, y2: 1 }];
    const dog = { x: 0.72, y: 0.5 };
    const cat = { x: 1.24, y: 0.5 };
    expect(canTagCat(wall, dog, cat, 0.55, 900, false)).toBe(false);
    expect(canTagCat([], dog, cat, 0.55, 900, true)).toBe(false);
    expect(canTagCat([], dog, cat, 0.55, 440, false)).toBe(false);
    expect(canTagCat([], dog, cat, 0.55, 460, false)).toBe(true);
    expect(canTagCat([], dog, cat, 0.48, 900, false)).toBe(false);
  });

  it('ищет у последнего следа и отдыхает, когда след остыл', () => {
    const trace = { x: 1.2, y: 2.4 };
    expect(pursueDogTrail(trace, 100, null, 40, 2600))
      .toEqual({ mode: 'search', target: trace, lostMs: 140 });
    expect(pursueDogTrail(trace, 2560, null, 40, 2600).mode).toBe('rest');
    expect(pursueDogTrail(trace, 2560, null, 40, 4000).mode).toBe('search');
  });

  it('короткий поворот за угол не сбивает погоню, укрытие даёт новое предупреждение', () => {
    const trace = { x: 1.2, y: 2.4 };
    const now = { x: 2.5, y: 2.8 };
    expect(pursueDogTrail(trace, 100, now, 40, 4000))
      .toEqual({ mode: 'track', target: now, lostMs: 0 });
    expect(pursueDogTrail(trace, 700, now, 40, 4000).mode).toBe('warn');
    expect(pursueDogTrail(trace, 540, now, 40, 2600).mode).toBe('warn');
  });

  it('огибает углы всем корпусом и пересчитывает путь только в новой клетке', () => {
    const grid = buildLevel('Е', 'Енот');
    const walls = wallSegments(grid);
    const bone = { x: grid.finish.x + 0.5, y: grid.finish.y + 0.5 };
    let dog = { x: 0.5, y: 0.5 };
    let route: DogRoute | null = null;
    let turns = 0;
    for (let frame = 0; frame < 1100; frame++) {
      const step = stepDogRoute(grid, walls, dog, bone, 2.15, 64, route);
      if (step.route !== route) turns++;
      route = step.route;
      dog = step.point;
      if (hitsWalls(walls, dog.x, dog.y, DOG_BODY_RADIUS)) throw Error('Касание стенки');
      if (Math.hypot(dog.x - bone.x, dog.y - bone.y) <= 0.18) break;
    }
    expect(turns).toBe(grid.path.length);
    expect(Math.hypot(dog.x - bone.x, dog.y - bone.y)).toBeLessThanOrEqual(0.18);
  });
});
