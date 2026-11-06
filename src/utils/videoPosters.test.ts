import { VIDEO_POSTERS, posterForLetter, EVENT_POSTERS } from './videoPosters';
import { VIDEO_MAP } from '../data/alphabet';

/**
 * Карта постеров — защита от опечаток slug'ов (Task «Долгая загрузка медиа»):
 * каждая буква VIDEO_MAP обязана иметь постер, событiterы — фиксированный набор.
 */

describe('videoPosters', () => {
  it('постер есть для каждой буквы VIDEO_MAP', () => {
    const letters = Object.keys(VIDEO_MAP);
    expect(letters.length).toBe(33);
    for (const letter of letters) {
      // jest-expo мокает require(asset) объектом { testUri } — проверяем наличие
      const poster = posterForLetter(letter);
      expect(poster).toBeDefined();
      expect(poster).not.toBeNull();
    }
  });

  it('событийные алиасы заполнены (welcome/magik/success/sad/wink)', () => {
    (Object.keys(EVENT_POSTERS) as Array<keyof typeof EVENT_POSTERS>).forEach((key) => {
      expect(EVENT_POSTERS[key]).toBeDefined();
      expect(EVENT_POSTERS[key]).not.toBeNull();
    });
  });

  it('в карте ровно 38 постеров (33 буквы + 5 событий)', () => {
    expect(Object.keys(VIDEO_POSTERS).length).toBe(38);
  });
});
