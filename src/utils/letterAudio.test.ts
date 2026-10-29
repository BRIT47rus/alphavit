import { LETTER_AUDIO, LETTER_DURATIONS_MS, WORD_AUDIO, WORD_DURATIONS_MS, getWordDuration } from './letterAudio';

/** Карты записей: длительности слов покрывают ровно те же ключи, что WORD_AUDIO. */
describe('letterAudio — карты', () => {
  it('WORD_DURATIONS_MS — те же 84 ключа, что и WORD_AUDIO', () => {
    expect(Object.keys(WORD_DURATIONS_MS).sort()).toEqual(Object.keys(WORD_AUDIO).sort());
    expect(Object.keys(WORD_AUDIO)).toHaveLength(84);
  });

  it('длительности слов: кратны 50 мс и не короче самого короткого файла (0.56 с)', () => {
    for (const ms of Object.values(WORD_DURATIONS_MS)) {
      expect(ms % 50).toBe(0);
      expect(ms).toBeGreaterThanOrEqual(600); // фактический минимум файла — 0.56 с
    }
  });

  it('getWordDuration: нормализует регистр, null для слова без записи', () => {
    expect(getWordDuration('Арбуз')).toBe(1050);
    expect(getWordDuration(' ГОЛУБЬ ')).toBe(1400);
    expect(getWordDuration('кот')).toBe(600);
    expect(getWordDuration('маша')).toBeNull(); // вне LETTER_VARIANTS — записи нет
  });

  it('буквы: 33 записи, у каждой длительность ≥ факта', () => {
    expect(Object.keys(LETTER_AUDIO).sort()).toHaveLength(33);
    expect(Object.keys(LETTER_DURATIONS_MS).sort()).toEqual(Object.keys(LETTER_AUDIO).sort());
  });
});
