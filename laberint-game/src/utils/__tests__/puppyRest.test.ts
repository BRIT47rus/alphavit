import { describe, expect, test } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { buildLevel, cellKeyOf, distField, gridWidth } from '../mazeEngine';
import { prepareMechanism } from '../mazeMechanism';
import { dealPuppies } from '../puppyPicnic';
import { pickHideBox, puppyRest } from '../puppyRest';
import { worldField } from '../worldPlay';

const worlds = ['meadow', 'forest', 'candy', 'space', 'castle', 'winter'] as const;

describe('Сон и укрытие от щенка', () => {
  test('пробуждение обозначено заранее, в том числе при медленном ходе часов', () => {
    expect([2900, 901, 900, 600, 1, 0, -1].map(puppyRest))
      .toEqual(['asleep', 'asleep', 'waking', 'waking', 'waking', 'awake', 'awake']);
  });

  test('в тесной сетке коробка доступна до открытия прохода и не занимает цель или механизм', () => {
    for (const level of LEVELS.filter(l => l.hasDog)) {
      const maze = buildLevel(level.letter, level.word, { difficulty: 'easy', portrait: true });
      const distance = distField(maze, maze.start);
      for (const world of worlds) {
        const { terrain } = prepareMechanism(maze, worldField(maze, world, level.number), world);
        const box = pickHideBox(maze, terrain.reserved)!;
        expect(box).toBeTruthy();
        expect(box.x).toBeLessThan(gridWidth(maze));
        expect(distance[box.y * maze.size + box.x]).toBeLessThan(Infinity);
        expect(terrain.reserved.has(cellKeyOf(box))).toBe(false);
        expect([maze.start, maze.finish, ...maze.letterCells]).not.toContainEqual(box);
      }
    }
  });

  test('нет доступной клетки — не закрываем другой предмет', () => {
    const maze = buildLevel('Е', 'Енот');
    const all = new Set<string>();
    for (let y = 0; y < maze.size; y++) {
      for (let x = 0; x < gridWidth(maze); x++) all.add(cellKeyOf({ x, y }));
    }
    expect(pickHideBox(maze, all)).toBeNull();
  });
});

describe('Подарки щенкам', () => {
  test('три разных гостя, каждый получит одну игрушку', () => {
    for (const host of worlds) {
      for (let seed = 0; seed <= 30; seed++) {
        const { puppies, order } = dealPuppies(host, seed);
        expect(new Set([host, ...puppies.map(p => p.world)]).size).toBe(4);
        expect(new Set(order.map(i => puppies[i]!.icon)).size).toBe(3);
        expect(order).toHaveLength(3);
      }
    }
  });
});
