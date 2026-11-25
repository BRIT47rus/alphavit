/**
 * Слова «Змейки» EN-версии (2026-11-23): английские слова, собираемые
 * змейкой из букв. Картинки - переиспользованные webp русской азбуки,
 * маппинг по содержимому картинки (k2.webp = кот → 'CAT').
 *
 * Правила пула сохранены из русской версии:
 *  - слова с РАЗЛИЧНЫМИ буквами (змейка ест по одной, без повторов);
 *  - длина ≤ 6 (был самый длинный - «КОРОВА»);
 *  - картинка всегда есть в ассетах (require рядом со словом).
 */

/** Слово игры: картинка всегда из LETTER_VARIANTS (data/alphabet.ts) */
export type GameWord = {
  word: string; // 'CAT'
  emoji: string; // '🐱' - декоративное, рядом со словом на карточке
  image: number; // require(...)
};

export const SNAKE_WORDS: GameWord[] = [
  // 3-буквенные (простые)
  { word: 'CAT', emoji: '🐱', image: require('../../assets/images/words/k2.webp') },
  { word: 'DOG', emoji: '🐶', image: require('../../assets/images/words/c3.webp') },
  { word: 'HEN', emoji: '🐔', image: require('../../assets/images/words/kurica.webp') },
  { word: 'SUN', emoji: '☀️', image: require('../../assets/images/words/solnce.webp') },
  { word: 'OWL', emoji: '🦉', image: require('../../assets/images/words/c2.webp') },
  { word: 'FOX', emoji: '🦊', image: require('../../assets/images/words/lisa.webp') },
  { word: 'BED', emoji: '🛏️', image: require('../../assets/images/words/krovat.webp') },
  { word: 'PIG', emoji: '🐷', image: require('../../assets/images/words/svinka.webp') },
  { word: 'BUS', emoji: '🚌', image: require('../../assets/images/words/avtobus.webp') },
  { word: 'HAT', emoji: '🎩', image: require('../../assets/images/words/sh1.webp') },

  // 4-буквенные
  { word: 'LION', emoji: '🦁', image: require('../../assets/images/words/l1.webp') },
  { word: 'FISH', emoji: '🐟', image: require('../../assets/images/words/r1.webp') },
  { word: 'BEAR', emoji: '🐻', image: require('../../assets/images/words/m2.webp') },
  { word: 'CAKE', emoji: '🎂', image: require('../../assets/images/words/t2.webp') },
  { word: 'WOLF', emoji: '🐺', image: require('../../assets/images/words/v2.webp') },
  { word: 'DUCK', emoji: '🦆', image: require('../../assets/images/words/utka.webp') },
  { word: 'FROG', emoji: '🐸', image: require('../../assets/images/words/j2.webp') },
  { word: 'STAR', emoji: '⭐', image: require('../../assets/images/words/zvezda.webp') },
  { word: 'SNOW', emoji: '❄️', image: require('../../assets/images/words/sneg.webp') },
  { word: 'BIRD', emoji: '🐦', image: require('../../assets/images/words/ptica.webp') },
  { word: 'GOAT', emoji: '🐐', image: require('../../assets/images/words/koza.webp') },

  // 5-буквенные
  { word: 'TIGER', emoji: '🐯', image: require('../../assets/images/words/t1.webp') },
  { word: 'CLOCK', emoji: '⌚', image: require('../../assets/images/words/ch1.webp') },
  { word: 'BREAD', emoji: '🍞', image: require('../../assets/images/words/h1.webp') },
  { word: 'SNAKE', emoji: '🐍', image: require('../../assets/images/words/z3.webp') },
  { word: 'HOUSE', emoji: '🏠', image: require('../../assets/images/words/d1.webp') },
  { word: 'ROBOT', emoji: '🤖', image: require('../../assets/images/words/robot.webp') },
  { word: 'PHONE', emoji: '📱', image: require('../../assets/images/words/telefon.webp') },
  { word: 'APPLE', emoji: '🍎', image: require('../../assets/images/words/ya1.webp') },
  { word: 'LEMON', emoji: '🍋', image: require('../../assets/images/words/l2.webp') },
  { word: 'SNAIL', emoji: '🐌', image: require('../../assets/images/words/u2.webp') },
  { word: 'WATER', emoji: '💧', image: require('../../assets/images/words/voda.webp') },
  { word: 'RIVER', emoji: '🏞️', image: require('../../assets/images/words/reka.webp') },
  { word: 'CHAIR', emoji: '🪑', image: require('../../assets/images/words/stul.webp') },
  { word: 'TRAIN', emoji: '🚂', image: require('../../assets/images/words/poezd.webp') },
  { word: 'CHICK', emoji: '🐥', image: require('../../assets/images/words/ce2.webp') },
  { word: 'CLOUD', emoji: '☁️', image: require('../../assets/images/words/o1.webp') },
  { word: 'DAISY', emoji: '🌼', image: require('../../assets/images/words/r2.webp') },
  { word: 'BRUSH', emoji: '🪥', image: require('../../assets/images/words/sha2.webp') },

  // 6-буквенные (сложные)
  { word: 'GRAPES', emoji: '🍇', image: require('../../assets/images/words/v1.webp') },
  { word: 'ROCKET', emoji: '🚀', image: require('../../assets/images/words/r3.webp') },
  { word: 'FOREST', emoji: '🌲', image: require('../../assets/images/words/les.webp') },
  { word: 'MONKEY', emoji: '🐵', image: require('../../assets/images/words/obezyana.webp') },
  { word: 'TURKEY', emoji: '🦃', image: require('../../assets/images/words/i1.webp') },
];
