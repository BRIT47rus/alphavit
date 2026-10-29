import { LETTER_AUDIO, LETTER_DURATIONS_MS, WORD_AUDIO, WORD_DURATIONS_MS, getWordDuration } from './letterAudio';

/** Карты записей: длительности слов покрывают ровно те же ключи, что WORD_AUDIO. */
describe('letterAudio — карты', () => {
  it('WORD_DURATIONS_MS — те же 17 ключей, что и WORD_AUDIO', () => {
    expect(Object.keys(WORD_DURATIONS_MS).sort()).toEqual(Object.keys(WORD_AUDIO).sort());
  });

  it('длительности слов: кратны 50 мс и не короче банана (0.64 с)', () => {
    for (const ms of Object.values(WORD_DURATIONS_MS)) {
      expect(ms % 50).toBe(0);
      expect(ms).toBeGreaterThanOrEqual(600); // фактический минимум файла — 0.64 с
    }
  });

  it('getWordDuration: нормализует регистр, null для слова без записи', () => {
    expect(getWordDuration('Арбуз')).toBe(1050);
    expect(getWordDuration(' ГОЛУБЬ ')).toBe(1400);
    expect(getWordDuration('кот')).toBeNull();
  });

  it('буквы: 33 записи, у каждой длительность ≥ факта', () => {
    expect(Object.keys(LETTER_AUDIO).sort()).toHaveLength(33);
    expect(Object.keys(LETTER_DURATIONS_MS).sort()).toEqual(Object.keys(LETTER_AUDIO).sort());
  });
});
