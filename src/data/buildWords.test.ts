/// <reference types="jest" />
import { BUILD_WORDS, indicesForSyllableCounts } from './buildWords';

/**
 * Настройка «Сложность слов» (родзона) раньше нигде не читалась - теперь
 * из неё строится пул «Собери слово». Тесты держат два инварианта:
 * пул никогда не пустой, и слово всегда совпадает со склейкой своих слогов.
 */
describe('пул слов по числу слогов', () => {
  it('фильтр по 2 слогам отдаёт только двухсложные слова', () => {
    const pool = indicesForSyllableCounts([2]);
    expect(pool.length).toBeGreaterThan(0);
    for (const i of pool) expect(BUILD_WORDS[i].syllables.length).toBe(2);
  });

  it('фильтр по 3 слогам отдаёт только трёхсложные слова', () => {
    const pool = indicesForSyllableCounts([3]);
    expect(pool.length).toBeGreaterThan(0);
    for (const i of pool) expect(BUILD_WORDS[i].syllables.length).toBe(3);
  });

  it('фильтр по 4 слогам находит три слова (ЕДИНОРОГ, ЧЕРЕПАХА, ЯЩЕРИЦА)', () => {
    const pool = indicesForSyllableCounts([4]);
    expect(pool.map((i) => BUILD_WORDS[i].text).sort()).toEqual(
      ['ЕДИНОРОГ', 'ЧЕРЕПАХА', 'ЯЩЕРИЦА'].sort(),
    );
  });

  it('несколько значений объединяются', () => {
    const pool = indicesForSyllableCounts([2, 4]);
    const counts = new Set(pool.map((i) => BUILD_WORDS[i].syllables.length));
    expect([...counts].sort()).toEqual([2, 4]);
    expect(pool.length).toBe(indicesForSyllableCounts([2]).length + indicesForSyllableCounts([4]).length);
  });

  // Пул не должен схлопнуться: иначе игра останется без слов
  it('пустой или неподходящий фильтр отдаёт весь пул', () => {
    const all = BUILD_WORDS.map((_, i) => i);
    expect(indicesForSyllableCounts([])).toEqual(all);
    expect(indicesForSyllableCounts(undefined)).toEqual(all);
    expect(indicesForSyllableCounts([1])).toEqual(all);
  });
});

describe('целостность данных BUILD_WORDS', () => {
  it('склейка слогов совпадает со словом (без «УТЕНОК» вместо «УТЁНОК»)', () => {
    const broken = BUILD_WORDS.filter(
      (w) => w.syllables.map((s) => s.text).join('') !== w.text,
    );
    expect(broken.map((w) => w.text)).toEqual([]);
  });

  it('у каждого слова есть эмодзи и непустые слоги', () => {
    for (const w of BUILD_WORDS) {
      expect(w.emoji.length).toBeGreaterThan(0);
      expect(w.syllables.length).toBeGreaterThanOrEqual(2);
      for (const s of w.syllables) {
        expect(s.text.length).toBeGreaterThan(0);
        expect(s.sound.length).toBeGreaterThan(0);
      }
    }
  });

  it('нет дублей слов', () => {
    const texts = BUILD_WORDS.map((w) => w.text);
    expect(new Set(texts).size).toBe(texts.length);
  });
});
