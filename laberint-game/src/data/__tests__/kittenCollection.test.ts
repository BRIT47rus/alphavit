import { describe, expect, it } from '@jest/globals';
import { FURNITURE, restoreHouse } from '../house';
import { KITTENS, PAW_LIMIT, collectPaws } from '../kittenCollection';

const blank = { count: 0, last: '' };
describe('Коллекция за лабиринты дня', () => {
  it('одно прохождение в день, пропуск не забирает лапки и котят', () => {
    let stamps = collectPaws(null, blank, '2026-08-31');
    expect(collectPaws(stamps, blank, '2026-08-31')).toEqual(stamps);
    stamps = collectPaws(stamps, { count: 1, last: '2026-08-31' }, '2026-09-10');
    stamps = collectPaws(stamps, { count: 1, last: '2026-09-10' }, '2026-10-12');
    expect(stamps).toHaveLength(3);
    expect(KITTENS.filter(k => k.paws <= stamps.length).map(k => k.id)).toEqual(['mint', 'lilac']);
    expect(FURNITURE.filter(k => k.paws <= stamps.length).map(k => k.title))
      .toEqual(['Книжный шкаф', 'Аквариум', 'Камин']);
  });

  it('переносит прежнюю серию, учитывая Новый год и високосный февраль', () => {
    const newYear = collectPaws(['2025-12-31'], { count: 3, last: '2026-01-02' }, '2026-01-02');
    expect(newYear.sort()).toEqual(['2025-12-31', '2026-01-01', '2026-01-02']);
    expect(collectPaws(null, { count: 2, last: '2024-03-01' })).toContain('2024-02-29');
  });

  it('хранит только пять разных реальных дат и защищает от повреждённого сохранения', () => {
    expect(collectPaws(['2026-02-29', '2026-02-27', '2026-02-27', {}, 'вчера', 8], blank, ''))
      .toEqual(['2026-02-27']);
    expect(collectPaws({}, { count: 7, last: '2026-02-30' })).toEqual([]);
    const full = collectPaws(null, { count: 800, last: '2026-02-27' });
    expect(full).toHaveLength(PAW_LIMIT);
    expect(collectPaws(full, blank, '2026-08-10')).toEqual(full);
    expect([...KITTENS, ...FURNITURE].every(k => k.paws <= full.length)).toBe(true);
  });

  it('оставляет вид старой комнаты и проверяет номер мебели', () => {
    const old = { wall: 2, rug: 1, toy: 0, display: null, opened: [] };
    const done = new Set<string>();
    for (const furniture of [undefined, '1', 1.5, 0, 98]) {
      expect(restoreHouse({ ...old, furniture }, done, 0)).toEqual(old);
    }
    expect(restoreHouse({ ...old, furniture: 2 }, done, 0)).toEqual({ ...old, furniture: 2 });
  });
});
