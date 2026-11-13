/// <reference types="jest" />
import { MELODIES, PIANO_NOTES } from './letterPianoData';

/**
 * Мелодии режима «Мелодия» («Пианино»): простые детские мотивы на октаве
 * C4–C5 (индексы 0–7 в PIANO_NOTES). Дети 2–7 лет — короткие (6–8 нот),
 * без сложных скачков.
 */
describe('MELODIES', () => {
  it('ровно 3 мелодии с уникальными id и названиями', () => {
    expect(MELODIES).toHaveLength(3);
    expect(new Set(MELODIES.map((m) => m.id)).size).toBe(3);
    expect(new Set(MELODIES.map((m) => m.title)).size).toBe(3);
    expect(MELODIES.map((m) => m.title)).toEqual(['Каравай', 'Два весёлых гуся', 'Гамма']);
  });

  it.each(MELODIES)('«$title» — 6–8 нот, индексы в пределах октавы C4–C5', ({ notes }) => {
    expect(notes.length).toBeGreaterThanOrEqual(6);
    expect(notes.length).toBeLessThanOrEqual(8);
    for (const idx of notes) {
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThanOrEqual(7);
      expect(PIANO_NOTES[idx]).toBeDefined();
    }
  });

  it('нет трёх одинаковых нот подряд (нудно для ребёнка)', () => {
    for (const melody of MELODIES) {
      for (let i = 2; i < melody.notes.length; i++) {
        expect(melody.notes[i]).not.toBe(melody.notes[i - 1]);
      }
    }
  });

  it('«Каравай» — До До Ре До Соль Фа (народная, проверенный мотив)', () => {
    const karavay = MELODIES.find((m) => m.id === 'karavay');
    expect(karavay?.notes).toEqual([0, 0, 1, 0, 4, 3]);
  });

  it('«Два весёлых гуся» — До Ми Соль Ми ×2 (народная, проверенный мотив)', () => {
    const gusi = MELODIES.find((m) => m.id === 'dva-gusya');
    expect(gusi?.notes).toEqual([0, 2, 4, 2, 0, 2, 4, 2]);
  });

  it('«Гамма» — полное До…До вверх (C4–C5)', () => {
    const gamma = MELODIES.find((m) => m.id === 'gamma');
    expect(gamma?.notes).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});
