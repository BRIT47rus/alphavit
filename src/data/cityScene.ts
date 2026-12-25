/**
 * «Найди котика» → уровень «Буквы в городе» (find-cats, city).
 *
 * На улице спрятаны буквы: каждая «живёт» за предметом, название которого
 * начинается на эту букву (за автобусом — А, за машиной — М, за домом — Д...).
 * Буква выглядывает краешком из-за силуэта предмета: видимая часть лежит на
 * фоне, спрятанная — внутри контура предмета (PNG `peek-*.png`, пастельные
 * радужные цвета, слегка прозрачные). Тап по краешку или по предмету
 * открывает букву-кружок с подписью-словом и озвучивает букву + слово.
 *
 * Координаты — доли исходника 1200×896:
 *  • peek.x/y — центр буквы-краешка, peek.size — сторона PNG (124 px исходника);
 *  • hitX/hitY/hitR — точка нажатия на предмет, за которым спрятана буква.
 */

export type CityLetterPeek = {
  /** PNG-краешек буквы (прозрачный, без фона и обводки). */
  source: number;
  /** Центр PNG-квадрата — доли ширины/высоты сцены. */
  x: number;
  y: number;
  /** Сторона PNG-квадрата — доля высоты сцены. */
  size: number;
};

export type CityLetterPlacement = {
  id: string;
  /** Заглавная буква для кружка и карточки-награды. */
  letter: string;
  /** Слово-название предмета (ключ WORD_AUDIO, строчными). */
  word: string;
  hitX: number;
  hitY: number;
  hitR: number;
  /** Диаметр кружка с буквой — доля высоты сцены (по умолчанию 0.1). */
  badgeSize?: number;
  /** Неоткрытая буква: краешек выглядывает из-за предмета. */
  peek: CityLetterPeek;
};

const PEEK_SIZE = 124 / 896;

export type CityScene = {
  id: 'city';
  title: string;
  bg: number;
  width: number;
  height: number;
  placements: CityLetterPlacement[];
};

export const CITY_SCENE: CityScene = {
  id: 'city',
  title: 'Буквы в городе',
  bg: require('../../assets/images/cats/city-bg.webp'),
  width: 1200,
  height: 896,
  // По алфавиту — так же буквы выстраиваются в карточке победы.
  placements: [
    {
      id: 'bus',
      letter: 'А',
      word: 'автобус',
      hitX: 0.275,
      hitY: 0.56,
      hitR: 0.09,
      peek: { source: require('../../assets/images/cats/peek-bus.png'), x: 224 / 1200, y: 500 / 896, size: PEEK_SIZE },
    },
    {
      id: 'house',
      letter: 'Д',
      word: 'дом',
      hitX: 0.87,
      hitY: 0.3,
      hitR: 0.12,
      peek: { source: require('../../assets/images/cats/peek-house.png'), x: 962 / 1200, y: 171 / 896, size: PEEK_SIZE },
    },
    {
      id: 'fence',
      letter: 'З',
      word: 'забор',
      hitX: 0.3,
      hitY: 0.9,
      hitR: 0.07,
      peek: { source: require('../../assets/images/cats/peek-fence.png'), x: 427 / 1200, y: 797 / 896, size: PEEK_SIZE },
    },
    {
      id: 'cat',
      letter: 'К',
      word: 'кошка',
      hitX: 0.457,
      hitY: 0.667,
      hitR: 0.075,
      peek: { source: require('../../assets/images/cats/peek-cat.png'), x: 557 / 1200, y: 588 / 896, size: PEEK_SIZE },
    },
    {
      id: 'car',
      letter: 'М',
      word: 'машина',
      hitX: 0.8,
      hitY: 0.84,
      hitR: 0.13,
      badgeSize: 0.12,
      peek: { source: require('../../assets/images/cats/peek-car.png'), x: 936 / 1200, y: 651 / 896, size: PEEK_SIZE },
    },
    {
      id: 'window',
      letter: 'О',
      word: 'окно',
      hitX: 0.772,
      hitY: 0.391,
      hitR: 0.085,
      peek: { source: require('../../assets/images/cats/peek-window.png'), x: 885 / 1200, y: 337 / 896, size: PEEK_SIZE },
    },
    {
      id: 'dog',
      letter: 'П',
      word: 'пёс',
      hitX: 0.688,
      hitY: 0.698,
      hitR: 0.06,
      peek: { source: require('../../assets/images/cats/peek-dog.png'), x: 799 / 1200, y: 623 / 896, size: PEEK_SIZE },
    },
    {
      id: 'sun',
      letter: 'С',
      word: 'солнце',
      hitX: 0.3525,
      hitY: 0.098,
      hitR: 0.07,
      badgeSize: 0.1,
      peek: { source: require('../../assets/images/cats/peek-sun.png'), x: 461 / 1200, y: 63 / 896, size: PEEK_SIZE },
    },
    {
      id: 'lamp',
      letter: 'Ф',
      word: 'фонарь',
      hitX: 0.347,
      hitY: 0.625,
      hitR: 0.08,
      peek: { source: require('../../assets/images/cats/peek-lamp.png'), x: 416 / 1200, y: 606 / 896, size: PEEK_SIZE },
    },
    {
      id: 'flowers',
      letter: 'Ц',
      word: 'цветок',
      hitX: 0.21,
      hitY: 0.83,
      hitR: 0.075,
      peek: { source: require('../../assets/images/cats/peek-flowers.png'), x: 247 / 1200, y: 725 / 896, size: PEEK_SIZE },
    },
    {
      id: 'balloons',
      letter: 'Ш',
      word: 'шарик',
      hitX: 0.085,
      hitY: 0.665,
      hitR: 0.07,
      peek: { source: require('../../assets/images/cats/peek-balloons.png'), x: 116 / 1200, y: 583 / 896, size: PEEK_SIZE },
    },
  ],
};
