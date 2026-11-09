// ─── Слова: пропущена одна буква ────────────────────────
// Разнесено из src/app/missing-letter.tsx (2026-11-09), поведение не изменено.
// emoji — картинка require(...) из assets/images/words (те же, что в «Алфавите»),
// либо строка-эмодзи как fallback, пока подходящей картинки нет.
export type Puzzle = {
  emoji: string | number;
  word: string;
  distractors: string[];
};

// Картинки те же, что в «Алфавите» (data/alphabet.ts → LETTER_VARIANTS).
// Если подходящей картинки в assets/images/words нет — остаётся строка-эмодзи
// как fallback (рендер выбран по typeof). Помечены TODO.
export const PUZZLES: Puzzle[] = [
  // ─── Животные ────────────────────────────────────────
  { emoji: require('../../assets/images/words/k2.jpg'), word: 'КОТ', distractors: ['Р', 'М', 'Т'] }, // Кот
  { emoji: '🦊', word: 'ЛИСА', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Лиса»
  { emoji: require('../../assets/images/words/v2.jpg'), word: 'ВОЛК', distractors: ['М', 'Н', 'Р'] }, // Волк
  { emoji: require('../../assets/images/words/z2.jpg'), word: 'ЗАЯЦ', distractors: ['О', 'У', 'Ы'] }, // Заяц
  { emoji: require('../../assets/images/words/m2.jpg'), word: 'МЕДВЕДЬ', distractors: ['О', 'У', 'Ы'] }, // Медведь
  { emoji: require('../../assets/images/words/t1.jpg'), word: 'ТИГР', distractors: ['О', 'У', 'Ы'] }, // Тигр
  { emoji: require('../../assets/images/words/c1.jpg'), word: 'СЛОН', distractors: ['М', 'Н', 'Р'] }, // Слон
  { emoji: require('../../assets/images/words/je1.jpeg'), word: 'ЖИРАФ', distractors: ['О', 'У', 'Ы'] }, // Жираф
  { emoji: require('../../assets/images/words/z1.jpg'), word: 'ЗЕБРА', distractors: ['О', 'У', 'Ы'] }, // Зебра
  { emoji: '🐼', word: 'ПАНДА', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Панда»
  { emoji: '🐒', word: 'ОБЕЗЬЯНА', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Обезьяна»

  // ─── Еда ─────────────────────────────────────────────
  { emoji: '🧀', word: 'СЫР', distractors: ['М', 'Н', 'Р'] }, // TODO: нет картинки «Сыр»
  { emoji: require('../../assets/images/words/h1.jpg'), word: 'ХЛЕБ', distractors: ['О', 'У', 'Ы'] }, // Хлеб
  { emoji: require('../../assets/images/words/t2.jpg'), word: 'ТОРТ', distractors: ['О', 'У', 'Ы'] }, // Торт
  { emoji: '🍕', word: 'ПИЦЦА', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Пицца»
  { emoji: require('../../assets/images/words/ya1.jpg'), word: 'ЯБЛОКО', distractors: ['О', 'У', 'Ы'] }, // Яблоко
  { emoji: require('../../assets/images/words/b1.jpg'), word: 'БАНАН', distractors: ['О', 'У', 'Ы'] }, // Банан
  { emoji: '🥕', word: 'МОРКОВЬ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Морковь»
  { emoji: require('../../assets/images/words/a1.jpg'), word: 'АРБУЗ', distractors: ['О', 'У', 'И'] }, // Арбуз

  // ─── Природа ─────────────────────────────────────────
  { emoji: '🌲', word: 'ЛЕС', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Лес» (d3.jpeg — «Дерево», не подходит)
  { emoji: '⛰️', word: 'ГОРА', distractors: ['О', 'У', 'И'] }, // TODO: нет картинки «Гора»
  { emoji: '🏞️', word: 'РЕКА', distractors: ['Н', 'М', 'Т'] }, // TODO: нет картинки «Река»
  { emoji: '☀️', word: 'СОЛНЦЕ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Солнце»
  { emoji: '🌙', word: 'ЛУНА', distractors: ['М', 'Н', 'Р'] }, // TODO: нет картинки «Луна»
  { emoji: '⭐', word: 'ЗВЕЗДА', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Звезда»
  { emoji: require('../../assets/images/words/o1.jpg'), word: 'ОБЛАКО', distractors: ['О', 'У', 'Ы'] }, // Облако
  { emoji: '❄️', word: 'СНЕГ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Снег»

  // ─── Техника ─────────────────────────────────────────
  { emoji: '🚗', word: 'МАШИНА', distractors: ['О', 'У', 'Е'] }, // TODO: нет картинки «Машина»
  { emoji: '🚂', word: 'ПОЕЗД', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Поезд»
  { emoji: require('../../assets/images/words/c4.jpg'), word: 'САМОЛЁТ', distractors: ['О', 'У', 'Ы'] }, // Самолёт
  { emoji: require('../../assets/images/words/r3.jpg'), word: 'РАКЕТА', distractors: ['О', 'У', 'Ы'] }, // Ракета
  { emoji: '🤖', word: 'РОБОТ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Робот»
  { emoji: '📱', word: 'ТЕЛЕФОН', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Телефон»

  // ─── Дом ─────────────────────────────────────────────
  { emoji: require('../../assets/images/words/d1.jpeg'), word: 'ДОМ', distractors: ['О', 'М', 'К'] }, // Дом
  { emoji: '🪑', word: 'СТУЛ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Стул»
  { emoji: '🛏️', word: 'КРОВАТЬ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Кровать»
  { emoji: '🪟', word: 'ОКНО', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Окно»
  { emoji: '🚪', word: 'ДВЕРЬ', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Дверь»

  // ─── Разное ──────────────────────────────────────────
  { emoji: require('../../assets/images/words/ye2.jpg'), word: 'ЕЛЬ', distractors: ['Э', 'И', 'Ю'] }, // Ёлка — та же хвойная ёлочка
  { emoji: require('../../assets/images/words/r1.jpg'), word: 'РЫБА', distractors: ['Л', 'М', 'С'] }, // Рыба
  { emoji: require('../../assets/images/words/k1.jpg'), word: 'КОРОВА', distractors: ['Л', 'М', 'Н'] }, // Корова
  { emoji: '🥛', word: 'МОЛОКО', distractors: ['А', 'У', 'Ы'] }, // TODO: нет картинки «Молоко»
  { emoji: '🐔', word: 'КУРИЦА', distractors: ['Л', 'М', 'Н'] }, // TODO: p2.jpg — «Петух», не подходит для «Курица»
  { emoji: require('../../assets/images/words/c3.jpg'), word: 'СОБАКА', distractors: ['Р', 'М', 'Т'] }, // Собака
  { emoji: '🖼️', word: 'КАРТИНА', distractors: ['Л', 'М', 'Н'] }, // TODO: нет картинки «Картина»
  { emoji: '🌊', word: 'МОРЕ', distractors: ['А', 'У', 'Ы'] }, // TODO: нет картинки «Море»
  { emoji: '🐐', word: 'КОЗА', distractors: ['О', 'У', 'Ы'] }, // TODO: нет картинки «Коза»
];
