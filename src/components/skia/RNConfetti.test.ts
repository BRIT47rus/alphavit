import { MAX_RN_CONFETTI, nextBudget, resetParticleBudget, getParticleBudget, spawnPieces } from './RNConfetti';

/** Бюджет волны: деградация по среднему кадру и восстановление. */
describe('skia/RNConfetti - бюджет частиц', () => {
  afterEach(() => resetParticleBudget());

  it('медленный салют режет бюджет на 6, но не ниже нуля', () => {
    expect(nextBudget(30, 16)).toBe(10);
    expect(nextBudget(30, 10)).toBe(4);
    expect(nextBudget(30, 4)).toBe(0);
    expect(nextBudget(30, 0)).toBe(0); // ниже пола не уходим
  });

  it('быстрый салют возвращает по 2 частицы до потолка', () => {
    expect(nextBudget(10, 4)).toBe(6);
    expect(nextBudget(10, 14)).toBe(MAX_RN_CONFETTI);
    expect(nextBudget(10, MAX_RN_CONFETTI)).toBe(MAX_RN_CONFETTI);
  });

  it('средний кадр в норме (16-25 мс) - бюджет не меняется', () => {
    expect(nextBudget(20, 12)).toBe(12);
  });

  it('мало выборок (null: троттлинг вкладки) - вердикта нет', () => {
    expect(nextBudget(null, 8)).toBe(8);
  });

  it('граница деградации: ровно 25 мс ещё не режет', () => {
    expect(nextBudget(25, 16)).toBe(16);
  });
});

/** Спецификации дождя: детерминизм, бюджет, вменяемые значения. */
describe('skia/RNConfetti - spawnPieces', () => {
  it('создаёт ровно n частиц и они детерминированы', () => {
    const spec = spawnPieces(12, 800, 42);
    expect(spec).toHaveLength(12);
    expect(spawnPieces(12, 800, 42)).toEqual(spec);
  });

  it('частицы стартуют в кадре (x в пределах ширины), падают сверху вниз', () => {
    for (const p of spawnPieces(16, 320, 7)) {
      expect(p.x).toBeGreaterThanOrEqual(320 * 0.05 - 1);
      expect(p.x).toBeLessThanOrEqual(320 * 0.95 + 1);
      expect(p.fallMs).toBeGreaterThanOrEqual(1600);
      expect(p.fallMs).toBeLessThan(2600);
      expect(p.delayMs).toBeGreaterThanOrEqual(0);
      expect(p.delayMs).toBeLessThan(500);
      expect(Math.abs(p.spinDeg)).toBeLessThanOrEqual(360);
    }
  });

  it('размеры в рамках бюджета волны (5-10 px, полоска не длиннее 17)', () => {
    for (const p of spawnPieces(16, 800, 99)) {
      expect(p.w).toBeGreaterThanOrEqual(5);
      expect(p.w).toBeLessThanOrEqual(10);
      expect(p.h).toBeGreaterThanOrEqual(p.w);
      expect(p.h).toBeLessThanOrEqual(17);
    }
  });

  it('сброс бюджета возвращает потолок', () => {
    resetParticleBudget();
    expect(getParticleBudget()).toBe(MAX_RN_CONFETTI);
  });
});
