/**
 * Слова «Змейки» (вынесены из `app/snake.tsx` на этапе 4 — их использует и
 * экран «Альбом слов», и родительская зона для статистики).
 *
 * ⚠️ Пути сверены с LETTER_VARIANTS в `data/alphabet.ts` вручную:
 *   СЛОН = c1.jpg (c2 — это Сова), СЫР/МЯЧ/РАК/ЛИСА/УТКА убраны —
 *   для них в ассетах нет картинок с нужными словами
 *   (r3 = «Ракета», m3 = «Мороженое», l3 = «Леопард», u1 = «Утёнок»,
 *    у «Ы» вообще только эмодзи 🧀).
 */

/** Слово игры: картинка всегда из LETTER_VARIANTS (data/alphabet.ts) */
export type GameWord = {
  word: string; // 'КОТ'
  emoji: string; // '🐱' — декоративное, рядом со словом на карточке
  image: number; // require(...)
};

export const SNAKE_WORDS: GameWord[] = [
  // 3-буквенные (простые)
  { word: 'КОТ', emoji: '🐱', image: require('../../assets/images/words/k2.jpg') },
  { word: 'ДОМ', emoji: '🏠', image: require('../../assets/images/words/d1.jpeg') },
  { word: 'ЛЕВ', emoji: '🦁', image: require('../../assets/images/words/l1.jpg') },
  { word: 'ЖУК', emoji: '🐞', image: require('../../assets/images/words/j1.jpg') },
  { word: 'ШАР', emoji: '🎈', image: require('../../assets/images/words/sh2.jpg') },
  { word: 'ЮЛА', emoji: '🪀', image: require('../../assets/images/words/yu2.jpg') },

  // 4-буквенные (сложнее)
  { word: 'ВОЛК', emoji: '🐺', image: require('../../assets/images/words/v2.jpg') },
  { word: 'РЫБА', emoji: '🐟', image: require('../../assets/images/words/r1.jpg') },
  { word: 'СЛОН', emoji: '🐘', image: require('../../assets/images/words/c1.jpg') },
  { word: 'ТИГР', emoji: '🐯', image: require('../../assets/images/words/t1.jpg') },
  { word: 'ГРИБ', emoji: '🍄', image: require('../../assets/images/words/g1.jpeg') },
  { word: 'ЕНОТ', emoji: '🦝', image: require('../../assets/images/words/e2.jpeg') },
  { word: 'СОВА', emoji: '🦉', image: require('../../assets/images/words/c2.jpg') },
  { word: 'ХЛЕБ', emoji: '🍞', image: require('../../assets/images/words/h1.jpg') },
  { word: 'ЗАЯЦ', emoji: '🐇', image: require('../../assets/images/words/z2.jpg') },
  { word: 'ТОРТ', emoji: '🎂', image: require('../../assets/images/words/t2.jpg') },
  { word: 'ЧАСЫ', emoji: '⌚', image: require('../../assets/images/words/ch1.jpg') },
  { word: 'ЁЖИК', emoji: '🦔', image: require('../../assets/images/words/ye1.jpg') },
  { word: 'ЖАБА', emoji: '🐸', image: require('../../assets/images/words/j2.jpg') },
  { word: 'ЦИРК', emoji: '🎪', image: require('../../assets/images/words/ce3.jpg') },
  { word: 'ЮБКА', emoji: '👗', image: require('../../assets/images/words/yu1.jpg') },
  { word: 'ЗМЕЯ', emoji: '🐍', image: require('../../assets/images/words/z3.jpg') },

  // 6.5: добавленные слова — ТОЛЬКО те, для которых картинка есть в
  // LETTER_VARIANTS: СОК/ЛУК/РАК/СЫР/МЁД/КИТ/ДУБ/ЧАЙ/ЛЁД/КОЗА/ЛАМА и т.п.
  // НЕ добавлены — картинок в ассетах нет.
  { word: 'ЁЛКА', emoji: '🌲', image: require('../../assets/images/words/ye2.jpg') },
  { word: 'ЩУКА', emoji: '🐟', image: require('../../assets/images/words/sha1.jpg') },
  { word: 'МЫШКА', emoji: '🐭', image: require('../../assets/images/words/m1.jpg') },
  { word: 'ЗЕБРА', emoji: '🦓', image: require('../../assets/images/words/z1.jpg') },
  { word: 'ЖИРАФ', emoji: '🦒', image: require('../../assets/images/words/je1.jpeg') },
  { word: 'НОСКИ', emoji: '🧦', image: require('../../assets/images/words/n1.jpg') },
  { word: 'ОЛЕНЬ', emoji: '🦌', image: require('../../assets/images/words/o3.jpg') },
  { word: 'ПЕТУХ', emoji: '🐓', image: require('../../assets/images/words/p2.jpg') },
  { word: 'КОРОВА', emoji: '🐮', image: require('../../assets/images/words/k1.jpg') },
  { word: 'ЧАЙНИК', emoji: '🫖', image: require('../../assets/images/words/ch3.jpg') },
  { word: 'ОБЛАКО', emoji: '☁️', image: require('../../assets/images/words/o1.jpg') },
  { word: 'ЭСКИМО', emoji: '🍦', image: require('../../assets/images/words/ee1.jpg') },
];

/** Быстрый поиск слова по названию (альбом, статистика) */
export function findSnakeWord(word: string): GameWord | undefined {
  return SNAKE_WORDS.find((w) => w.word === word);
}
