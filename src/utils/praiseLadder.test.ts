import { praiseKeyForStreak } from './praiseLadder';

/** Лестница похвалы: молодец → супер (с 3-й) → звезда (на 10-й). */
describe('praiseLadder - ступени похвалы', () => {
  it('1-2 подряд - «молодец»', () => {
    expect(praiseKeyForStreak(1)).toBe('molodec');
    expect(praiseKeyForStreak(2)).toBe('molodec');
  });

  it('с 3-й подряд - «супер»', () => {
    expect(praiseKeyForStreak(3)).toBe('super');
    expect(praiseKeyForStreak(9)).toBe('super');
  });

  it('ровно 10-я - «ещё звезда»', () => {
    expect(praiseKeyForStreak(10)).toBe('votetodaesheodnazvezda');
  });

  it('после 10-й (серия не сбросилась) - снова «супер», а не звезда', () => {
    expect(praiseKeyForStreak(11)).toBe('super');
  });

  it('ноль и отрицательное - «молодец» (защита от пустой серии)', () => {
    expect(praiseKeyForStreak(0)).toBe('molodec');
    expect(praiseKeyForStreak(-1)).toBe('molodec');
  });
});
