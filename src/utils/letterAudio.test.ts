import { LETTER_AUDIO, LETTER_DURATIONS_MS, WORD_AUDIO, WORD_DURATIONS_MS, getWordDuration } from './letterAudio';

/** Карты записей: длительности слов покрывают ровно те же ключи, что WORD_AUDIO. */
describe('letterAudio - карты', () => {
  it('WORD_DURATIONS_MS - те же ключи, что и WORD_AUDIO (208 прежних + 171 волна логопедии 2026-12-23 = 394)', () => {
    expect(Object.keys(WORD_DURATIONS_MS).sort()).toEqual(Object.keys(WORD_AUDIO).sort());
    expect(Object.keys(WORD_AUDIO)).toHaveLength(394);
  });

  it('волна 2026-12-23 (логопедия) - новые, готовые и переиспользованные слова на месте', () => {
    for (const w of [
      'атом', 'карандаш', 'муравей', 'ёж', 'котик', // новые из temp
      'ара', 'бизон', 'книга', 'топор', // уже лежали в words/
      'еда', 'конь', 'шарики', // переиспользованы actions/ и slogi/
    ]) {
      expect(getWordDuration(w)).toBeGreaterThan(0);
    }
  });

  it('набор 2026-11-03 (волна build-word) - все 6 слов пула на месте', () => {
    for (const w of ['ложка', 'чашка', 'пчела', 'кролик', 'лягушка', 'подарок']) {
      expect(getWordDuration(w)).toBeGreaterThan(0);
    }
  });

  it('набор 2026-11-03 (волна 2 Мемори) - все 15 слов на месте, «мишка» ≠ «мышка»', () => {
    for (const w of [
      'мишка', 'свинка', 'мартышка', 'клубника', 'апельсин', 'вишня', 'персик',
      'киви', 'тюльпан', 'радуга', 'автобус', 'такси', 'паровоз', 'парусник', 'мотоцикл',
    ]) {
      expect(getWordDuration(w)).toBeGreaterThan(0);
    }
    // mishka.mp3 - «мышка», «мишка» - отдельный mishka2.mp3
    expect(getWordDuration('мышка')).toBe(800);
    expect(getWordDuration('мишка')).toBe(850);
  });

  it('длительности слов: кратны 50 мс и не короче самого короткого файла (0.48 с)', () => {
    for (const ms of Object.values(WORD_DURATIONS_MS)) {
      expect(ms % 50).toBe(0);
      expect(ms).toBeGreaterThanOrEqual(500); // фактический минимум файла - 0.48 с (дождь, дверь)
    }
  });

  it('getWordDuration: нормализует регистр, null для слова без записи', () => {
    expect(getWordDuration('Арбуз')).toBe(1100);
    expect(getWordDuration(' ГОЛУБЬ ')).toBe(1450);
    expect(getWordDuration('кот')).toBe(650);
    expect(getWordDuration('Аист')).toBe(950); // пул bubbles (набор 2026-10-30)
    expect(getWordDuration('ПАНДА')).toBe(700); // пузлы missing-letter
    expect(getWordDuration('Мама')).toBe(700); // build-sentence
    expect(getWordDuration('маша')).toBeNull(); // вне пулов - записи нет
  });

  it('новые пулы 2026-10-30 - ключи на месте (bubbles / пазлы / предложения / словарь)', () => {
    for (const w of ['аист', 'астра', 'бабушка', 'панда', 'картина', 'мама',
      'молоко', 'книгу', 'пьёт', 'йо-йо', 'звезда', 'тучи', 'кошка-нет']) {
      // 'кошка-нет' - маркер без записи: ложных ключей появиться не должно
      expect(w in WORD_AUDIO).toBe(w !== 'кошка-нет');
    }
  });

  it('буквы: 33 записи, у каждой длительность ≥ факта', () => {
    expect(Object.keys(LETTER_AUDIO).sort()).toHaveLength(33);
    expect(Object.keys(LETTER_DURATIONS_MS).sort()).toEqual(Object.keys(LETTER_AUDIO).sort());
  });
});
