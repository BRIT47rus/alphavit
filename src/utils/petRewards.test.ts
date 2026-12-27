/// <reference types="jest" />
import { ROOM_TOYS } from '../data/roomToys';
import { Platform } from 'react-native';
import { getGames, getGameCategories } from '../data/menuGames';
import { cardFor } from '../../catroom3d/src/post';

it('maps every visible Russian web game to its own reward and back to the same route', () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'web');
  try {
    const games = getGames('ru');
    const visible = getGameCategories('ru').flatMap(category => category.gameIds);
    const rewards = visible.map(id => {
      const game = games.find(entry => entry.id === id);
      expect(game).toBeDefined();
      const gift = cardFor(game!.route.slice(1));
      expect(gift).toBeDefined();
      expect(ROOM_TOYS[gift!.id]).toBeDefined();
      expect(gift!.task.length).toBeGreaterThan(0);
      expect('/' + gift!.route).toBe(game!.route);
      return gift!.name;
    });
    expect(visible).toContain('find-cats');
    expect(visible).toHaveLength(33);
    expect(Object.keys(ROOM_TOYS).sort()).toEqual([
      ...visible.map(id => games.find(entry => entry.id === id)!.route.slice(1)),
      'path10', 'path20', 'path33',
    ].sort());
    expect(new Set(rewards).size).toBe(visible.length);
  } finally {
    platform.restore();
  }
});
