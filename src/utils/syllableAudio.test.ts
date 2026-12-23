import { SYLLABLE_AUDIO, SYLLABLE_DURATIONS_MS, getSyllableDuration, hasSyllableAudio } from './syllableAudio';

// getSyllableDuration различает RU/EN (i18n/language → AsyncStorage).
// Нативные модули в Jest не поднимаются: подменяем хранилище моком из пакета
// (как в voiceSequence.test.ts).
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

/**
 * Карты слогов: 155 ключей набора 2026-10-30 + 24 новых (волна 2 «Мемори»,
 * 2026-11-03 - пула EMOJI_POOL) + 19 слогов match3 (волна B, 2026-11-09 -
 * слоги тапа собранной плитки; «езд» уже был в карте - файл перезаписан
 * владельцем, длительность 650 → 800). Инварианты: длительности покрывают
 * ровно те же ключи; «тё»/«ша» удержали свои файлы (te/sha), дистракторы
 * «те»/«ща» - новые tye/shcha.
 */
describe('syllableAudio - карты', () => {
  it('SYLLABLE_DURATIONS_MS - те же ключи, что и SYLLABLE_AUDIO (199 прежних + 218 волна логопедии 2026-12-23 = 417)', () => {
    expect(Object.keys(SYLLABLE_DURATIONS_MS).sort()).toEqual(Object.keys(SYLLABLE_AUDIO).sort());
    expect(Object.keys(SYLLABLE_AUDIO)).toHaveLength(417);
  });

  it('волна 2026-12-23 (логопедия) - новые и готовые слоги на месте', () => {
    for (const s of ['аб', 'ащ', 'бё', 'жу', 'лы', 'ру', 'су', 'шу', 'ящ']) {
      expect(hasSyllableAudio(s)).toBe(true);
      expect(getSyllableDuration(s)).toBeGreaterThan(0);
    }
  });

  it('длительности кратны 50 мс и в разумных пределах', () => {
    for (const ms of Object.values(SYLLABLE_DURATIONS_MS)) {
      expect(ms % 50).toBe(0);
      expect(ms).toBeGreaterThanOrEqual(400);
      // слоги волны 2026-12-23 записаны с протянутой гласной (до 1.85 с, «ит», «фя»)
      expect(ms).toBeLessThanOrEqual(1900);
    }
  });

  it('группа 1 (односложные слова EASY) - записаны все 9', () => {
    for (const s of ['дом', 'ель', 'мяч', 'кит', 'лев', 'слон', 'сыр', 'торт', 'кот']) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
  });

  it('группа 2 - слоги слов (ка/га/зе/бра/бла/ски)', () => {
    for (const s of ['ка', 'га', 'зе', 'бра', 'бла', 'ски']) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
  });

  it('группа 3 - дистракторы, включая ща/те на свободных именах', () => {
    for (const s of ['ну', 'до', 'ту', 'фа', 'мя', 'тя', 'си', 'ща', 'чу', 'те', 'ве', 'бе']) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
    expect(getSyllableDuration('ща')).toBe(650);     // shcha.mp3 - не sha.mp3
    expect(getSyllableDuration('те')).toBe(950);     // tye.mp3 - не te.mp3
    expect(getSyllableDuration('тё')).toBe(650);     // tyo.mp3 (запись владельца 2026-11-03)
  });

  it('набор 2026-11-03 (волна 2 Мемори) - все 24 слога на месте', () => {
    for (const s of [
      'пёс', 'миш', 'пан', 'тигр', 'свин', 'мар', 'тыш', 'клуб', 'пель', 'син',
      'пер', 'сик', 'солн', 'це', 'тюль', 'гриб', 'ду', 'звез', 'ав', 'бус',
      'так', 'воз', 'рус', 'цикл',
    ]) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
    // конвенции транслита сохранились на новых файлах
    expect(getSyllableDuration('це')).toBe(700);    // cye.mp3 - не ce.mp3
    expect(getSyllableDuration('тыш')).toBe(700);   // tyish.mp3 (ы→yi)
    expect(getSyllableDuration('пёс')).toBe(1100);  // pes.mp3
  });

  it('набор 2026-11-09 (волна B match3) - все 19 слогов на месте, регистра не важен', () => {
    for (const s of [
      'зем', 'реш', 'ция', 'рабль', 'вать', 'стул', 'дверь', 'ок', 'баскет',
      'бол', 'рик', 'крас', 'груш', 'ут', 'флаг', 'хлеб', 'цап', 'под', 'конь',
    ]) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
    // съезд - ключ был и раньше (слог «Поезда»); файл перезаписан владельцем
    // под match3 (замер 0.80 с, было 0.64; обновлён по пережиму 2026-12-04).
    expect(getSyllableDuration('езд')).toBe(850);
    // как match3 вызывает: данные data/match3.ts в ВЕРХНЕМ регистре
    expect(hasSyllableAudio('ЗЕМ')).toBe(true);
    expect(getSyllableDuration('БАСКЕТ')).toBe(950);
  });

  it('регистр не важен, нет ключа - 700 мс fallback', () => {
    expect(hasSyllableAudio('КА')).toBe(true);
    expect(getSyllableDuration('сумол-нет')).toBe(700);
  });
});
