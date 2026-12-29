import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { lightParams, rememberLight, nightChoice, nearLamp } from '../night';

describe('Ночные раунды', () => {
  beforeEach(() => rememberLight(false));

  it('сохраняет прежний выбор родителей и включает автоматический режим по умолчанию', () => {
    expect(['1', '0', null, 'x', 'night', 'day', 'auto'].map(nightChoice))
      .toEqual(['night', 'day', 'auto', 'auto', 'night', 'day', 'auto']);
  });
  it('случайные ночи не следуют подряд, пока не сыгран дневной раунд', () => {
    const draw = jest.fn(() => 0.24);
    expect(lightParams('auto', false, draw).night).toBe('1');
    rememberLight(true);
    expect(lightParams('auto', false, draw).night).toBe('0');
    expect(draw).toHaveBeenCalledTimes(1);
    rememberLight(false);
    expect(lightParams('auto', false, () => 0.25).night).toBe('0');
    expect(lightParams('auto', false, draw).night).toBe('1');
  });
  it('месяц даёт разовую ночь без изменения настроек', () => {
    rememberLight(true);
    expect(lightParams('day', true)).toEqual({ cycle: 'day', night: '1' });
    expect(lightParams('day').night).toBe('0');
    expect(lightParams('night').night).toBe('1');
    expect(lightParams('auto', true)).toEqual({ cycle: 'auto', night: '1' });
  });
  it('считает расстояние до центра фонаря и не открывает весь длинный коридор', () => {
    expect(nearLamp({ x: 1.5, y: 1.5 }, { x: 3, y: 1 })).toBe(true);
    expect(nearLamp({ x: 1.5, y: 1.5 }, { x: 4, y: 1 })).toBe(false);
  });
});
