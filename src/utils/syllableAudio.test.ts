import { SYLLABLE_AUDIO, SYLLABLE_DURATIONS_MS, getSyllableDuration, hasSyllableAudio } from './syllableAudio';

/**
 * Карты слогов: 128 ключей набора 2026-10-30 + 27 новых (группы 1–3,
 * Audio2.md § «Нужно записать: слоги»). Инварианты: длительности покрывают
 * ровно те же ключи; «тё»/«ша» удержали свои файлы (te/sha), дистракторы
 * «те»/«ща» — новые tye/shcha.
 */
describe('syllableAudio — карты', () => {
  it('SYLLABLE_DURATIONS_MS — те же ключи, что и SYLLABLE_AUDIO (128 + 27 = 155)', () => {
    expect(Object.keys(SYLLABLE_DURATIONS_MS).sort()).toEqual(Object.keys(SYLLABLE_AUDIO).sort());
    expect(Object.keys(SYLLABLE_AUDIO)).toHaveLength(155);
  });

  it('длительности кратны 50 мс и в разумных пределах', () => {
    for (const ms of Object.values(SYLLABLE_DURATIONS_MS)) {
      expect(ms % 50).toBe(0);
      expect(ms).toBeGreaterThanOrEqual(400);
      expect(ms).toBeLessThanOrEqual(1400);
    }
  });

  it('группа 1 (односложные слова EASY) — записаны все 9', () => {
    for (const s of ['дом', 'ель', 'мяч', 'кит', 'лев', 'слон', 'сыр', 'торт', 'кот']) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
  });

  it('группа 2 — слоги слов (ка/га/зе/бра/бла/ски)', () => {
    for (const s of ['ка', 'га', 'зе', 'бра', 'бла', 'ски']) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
  });

  it('группа 3 — дистракторы, включая ща/те на свободных именах', () => {
    for (const s of ['ну', 'до', 'ту', 'фа', 'мя', 'тя', 'си', 'ща', 'чу', 'те', 'ве', 'бе']) {
      expect(hasSyllableAudio(s)).toBe(true);
    }
    expect(getSyllableDuration('ща')).toBe(600);     // shcha.mp3 0.56 — не sha.mp3
    expect(getSyllableDuration('те')).toBe(900);     // tye.mp3 0.88 — не te.mp3
    expect(getSyllableDuration('тё')).toBe(650);     // прежняя te.mp3 на месте
  });

  it('регистр не важен, нет ключа — 700 мс fallback', () => {
    expect(hasSyllableAudio('КА')).toBe(true);
    expect(getSyllableDuration('сумол-нет')).toBe(700);
  });
});
