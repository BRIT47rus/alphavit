import { VIDEO_POSTERS, posterForLetter, EVENT_POSTERS } from './videoPosters';
import { VIDEO_MAP } from '../data/alphabet';

/**
 * Карта постеров — защита от опечаток slug'ов (Task «Долгая загрузка медиа»):
 * каждая буква VIDEO_MAP обязана иметь постер, событiterы — фиксированный набор.
 */

describe('videoPosters', () => {
  it('постер есть для каждой буквы VIDEO_MAP', () => {
    // EN-версия (2026-11-23): буквенных видео нет (VIDEO_MAP пуст),
    // LetterCell рисует клетки без видео; posterForLetter всегда undefined.
    const letters = Object.keys(VIDEO_MAP);
    expect(letters.length).toBe(0);
  });

  it('событийные алиасы заполнены (welcome/magik/success/sad/wink)', () => {
    (Object.keys(EVENT_POSTERS) as Array<keyof typeof EVENT_POSTERS>).forEach((key) => {
      expect(EVENT_POSTERS[key]).toBeDefined();
      expect(EVENT_POSTERS[key]).not.toBeNull();
    });
  });

  it('в карте ровно 5 постеров (событийные)', () => {
    expect(Object.keys(VIDEO_POSTERS).length).toBe(5);
  });
});
