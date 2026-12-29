import { describe, expect, it } from '@jest/globals';
import { addJourneyWin, journeyTrail, localDay, readJourney } from '../journeyPlan';

describe('Маршруты дня и недели на карте', () => {
  const mon = new Date(2026, 11, 28, 12);
  const empty = readJourney(null, mon);
  it('два задания в день и четыре в неделю перемешивают обе игры без повторов', () => {
    const days = new Set<number>();
    for (let d = 0; d < 30; d++) {
      const now = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + d, 8);
      const book = readJourney(null, now);
      const today = journeyTrail(book, 'day');
      const weekly = journeyTrail(book, 'week');
      expect(new Set(today.levels).size).toBe(2);
      expect(new Set(weekly.levels).size).toBe(4);
      expect(weekly.levels.filter(n => n <= 30)).toHaveLength(2);
      expect(today.levels.filter(n => n <= 30)).toHaveLength(1);
      expect(today.levels.every(n => n > 0 && n <= 60)).toBe(true);
      today.levels.forEach(id => days.add(id));
    }
    expect(days.size).toBe(60);
  });

  it('перезагрузка и повторная победа не выдают вторую награду', () => {
    const task = journeyTrail(empty, 'day');
    const before = addJourneyWin(empty, task.levels[0]!);
    expect(before.stamps[task.prize]).toBe(0);
    const won = addJourneyWin(before, task.levels[1]!);
    expect(won.stamps[task.prize]).toBe(1);
    expect(journeyTrail(won, 'day').complete).toBe(true);
    const saved = readJourney(JSON.stringify(won), mon);
    expect(task.levels.reduce(addJourneyWin, saved)).toEqual(won);
  });

  it('в полночь начинается новый день, в понедельник новая неделя, марки остаются', () => {
    const sunday = new Date(2027, 0, 3, 23, 59, 59);
    const monday = new Date(2027, 0, 4);
    const week = journeyTrail(empty, 'week');
    const done = week.levels.reduce(addJourneyWin, empty);
    const later = readJourney(JSON.stringify(done), sunday);
    expect(later.today).toEqual([]);
    expect(journeyTrail(later, 'week').complete).toBe(true);
    expect(localDay(monday)).toBe(localDay(sunday) + 1);
    const fresh = readJourney(JSON.stringify(later), monday);
    expect(fresh.weekly).toEqual([]);
    expect(fresh.stamps[week.prize]).toBe(1);
    expect(journeyTrail(fresh, 'week').complete).toBe(false);
  });

  it('одна победа может закрыть обе подборки, а за пять недель доступны все марки', () => {
    let saved = empty;
    let double = false;
    for (let n = 0; n < 35; n++) {
      const now = new Date(2026, 11, 28 + n, 9);
      const current = readJourney(JSON.stringify(saved), now);
      const day = journeyTrail(current, 'day');
      const week = journeyTrail(current, 'week');
      const levels = [...new Set([...day.levels, ...week.levels])];
      const overlap = day.levels.find(x => week.levels.includes(x));
      if (overlap && !week.done.length) {
        const last = levels.filter(x => x !== overlap).reduce(addJourneyWin, current);
        const result = addJourneyWin(last, overlap);
        expect(result.stamps[day.prize]).toBe(last.stamps[day.prize]! + 1);
        expect(result.stamps[week.prize]).toBe(last.stamps[week.prize]! + 1);
        double = true;
      }
      saved = levels.reduce(addJourneyWin, current);
    }
    expect(double).toBe(true);
    expect(saved.stamps.every(n => n > 0)).toBe(true);
    expect(saved.stamps.reduce((a, b) => a + b, 0)).toBe(40);
  });

  it('плохая запись не награждает случайную главу', () => {
    expect(readJourney('{', mon)).toEqual(empty);
    const invalid = { ...empty, today: [0, '5', 61, 3, 3, null], weekly: [51, -4], stamps: [{}, -1, 0.3] };
    expect(readJourney(JSON.stringify(invalid), mon)).toEqual({ ...empty, today: [3], weekly: [51] });
    expect(addJourneyWin(empty, 61)).toBe(empty);
  });
});
