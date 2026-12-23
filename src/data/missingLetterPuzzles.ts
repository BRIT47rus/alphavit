// ─── Слова: пропущена одна буква ────────────────────────
// Разнесено из src/app/missing-letter.tsx (2026-11-09), поведение не изменено.
// emoji - картинка require(...) из assets/images/words (те же, что в «Алфавите»),
// либо строка-эмодзи как fallback, пока подходящей картинки нет.
// Волна 2026-11-13: 25 из 26 эмодзи-фолбэков заменены новыми webp.
// 2026-12-23: добавлен moloko.webp - все 47 пузлов с картинками.
import type { Lang } from '../i18n/language';
import * as EN from './missingLetterPuzzlesEn';

export type Puzzle = {
  emoji: string | number;
  word: string;
  distractors: string[];
};

export function puzzlesFor(lang: Lang): Puzzle[] {
  return lang === 'en' ? EN.PUZZLES : PUZZLES;
}

// Картинки те же, что в «Алфавите» (data/alphabet.ts → LETTER_VARIANTS),
// плюс новые words/*.webp (волна 2026-11-13 и генерация 2026-12-23).
// Если подходящей картинки в assets/images/words нет - остаётся строка-эмодзи
// как fallback (рендер выбран по typeof).
export const PUZZLES: Puzzle[] = [
  // ─── Животные ────────────────────────────────────────
  { emoji: require('../../assets/images/words/k2.webp'), word: 'КОТ', distractors: ['Р', 'М', 'Т'] }, // Кот
  { emoji: require('../../assets/images/words/lisa.webp'), word: 'ЛИСА', distractors: ['О', 'У', 'Ы'] }, // Лиса
  { emoji: require('../../assets/images/words/v2.webp'), word: 'ВОЛК', distractors: ['М', 'Н', 'Р'] }, // Волк
  { emoji: require('../../assets/images/words/z2.webp'), word: 'ЗАЯЦ', distractors: ['О', 'У', 'Ы'] }, // Заяц
  { emoji: require('../../assets/images/words/m2.webp'), word: 'МЕДВЕДЬ', distractors: ['О', 'У', 'Ы'] }, // Медведь
  { emoji: require('../../assets/images/words/t1.webp'), word: 'ТИГР', distractors: ['О', 'У', 'Ы'] }, // Тигр
  { emoji: require('../../assets/images/words/c1.webp'), word: 'СЛОН', distractors: ['М', 'Н', 'Р'] }, // Слон
  { emoji: require('../../assets/images/words/je1.webp'), word: 'ЖИРАФ', distractors: ['О', 'У', 'Ы'] }, // Жираф
  { emoji: require('../../assets/images/words/z1.webp'), word: 'ЗЕБРА', distractors: ['О', 'У', 'Ы'] }, // Зебра
  { emoji: require('../../assets/images/words/panda.webp'), word: 'ПАНДА', distractors: ['О', 'У', 'Ы'] }, // Панда
  { emoji: require('../../assets/images/words/obezyana.webp'), word: 'ОБЕЗЬЯНА', distractors: ['О', 'У', 'Ы'] }, // Обезьяна

  // ─── Еда ─────────────────────────────────────────────
  { emoji: require('../../assets/images/words/syr.webp'), word: 'СЫР', distractors: ['М', 'Н', 'Р'] }, // Сыр
  { emoji: require('../../assets/images/words/h1.webp'), word: 'ХЛЕБ', distractors: ['О', 'У', 'Ы'] }, // Хлеб
  { emoji: require('../../assets/images/words/t2.webp'), word: 'ТОРТ', distractors: ['О', 'У', 'Ы'] }, // Торт
  { emoji: require('../../assets/images/words/picca.webp'), word: 'ПИЦЦА', distractors: ['О', 'У', 'Ы'] }, // Пицца
  { emoji: require('../../assets/images/words/ya1.webp'), word: 'ЯБЛОКО', distractors: ['О', 'У', 'Ы'] }, // Яблоко
  { emoji: require('../../assets/images/words/b1.webp'), word: 'БАНАН', distractors: ['О', 'У', 'Ы'] }, // Банан
  { emoji: require('../../assets/images/words/morkov.webp'), word: 'МОРКОВЬ', distractors: ['О', 'У', 'Ы'] }, // Морковь
  { emoji: require('../../assets/images/words/a1.webp'), word: 'АРБУЗ', distractors: ['О', 'У', 'И'] }, // Арбуз

  // ─── Природа ─────────────────────────────────────────
  { emoji: require('../../assets/images/words/les.webp'), word: 'ЛЕС', distractors: ['О', 'У', 'Ы'] }, // Лес
  { emoji: require('../../assets/images/words/gora.webp'), word: 'ГОРА', distractors: ['О', 'У', 'И'] }, // Гора
  { emoji: require('../../assets/images/words/reka.webp'), word: 'РЕКА', distractors: ['Н', 'М', 'Т'] }, // Река
  { emoji: require('../../assets/images/words/solnce.webp'), word: 'СОЛНЦЕ', distractors: ['О', 'У', 'Ы'] }, // Солнце
  { emoji: require('../../assets/images/words/luna.webp'), word: 'ЛУНА', distractors: ['М', 'Н', 'Р'] }, // Луна
  { emoji: require('../../assets/images/words/zvezda.webp'), word: 'ЗВЕЗДА', distractors: ['О', 'У', 'Ы'] }, // Звезда
  { emoji: require('../../assets/images/words/o1.webp'), word: 'ОБЛАКО', distractors: ['О', 'У', 'Ы'] }, // Облако
  { emoji: require('../../assets/images/words/sneg.webp'), word: 'СНЕГ', distractors: ['О', 'У', 'Ы'] }, // Снег

  // ─── Техника ─────────────────────────────────────────
  { emoji: require('../../assets/images/words/mashina.webp'), word: 'МАШИНА', distractors: ['О', 'У', 'Е'] }, // Машина
  { emoji: require('../../assets/images/words/poezd.webp'), word: 'ПОЕЗД', distractors: ['О', 'У', 'Ы'] }, // Поезд
  { emoji: require('../../assets/images/words/c4.webp'), word: 'САМОЛЁТ', distractors: ['О', 'У', 'Ы'] }, // Самолёт
  { emoji: require('../../assets/images/words/r3.webp'), word: 'РАКЕТА', distractors: ['О', 'У', 'Ы'] }, // Ракета
  { emoji: require('../../assets/images/words/robot.webp'), word: 'РОБОТ', distractors: ['О', 'У', 'Ы'] }, // Робот
  { emoji: require('../../assets/images/words/telefon.webp'), word: 'ТЕЛЕФОН', distractors: ['О', 'У', 'Ы'] }, // Телефон

  // ─── Дом ─────────────────────────────────────────────
  { emoji: require('../../assets/images/words/d1.webp'), word: 'ДОМ', distractors: ['О', 'М', 'К'] }, // Дом
  { emoji: require('../../assets/images/words/stul.webp'), word: 'СТУЛ', distractors: ['О', 'У', 'Ы'] }, // Стул
  { emoji: require('../../assets/images/words/krovat.webp'), word: 'КРОВАТЬ', distractors: ['О', 'У', 'Ы'] }, // Кровать
  { emoji: require('../../assets/images/words/okno.webp'), word: 'ОКНО', distractors: ['О', 'У', 'Ы'] }, // Окно
  { emoji: require('../../assets/images/words/dver.webp'), word: 'ДВЕРЬ', distractors: ['О', 'У', 'Ы'] }, // Дверь

  // ─── Разное ──────────────────────────────────────────
  { emoji: require('../../assets/images/words/ye2.webp'), word: 'ЕЛЬ', distractors: ['Э', 'И', 'Ю'] }, // Ёлка - та же хвойная ёлочка
  { emoji: require('../../assets/images/words/r1.webp'), word: 'РЫБА', distractors: ['Л', 'М', 'С'] }, // Рыба
  { emoji: require('../../assets/images/words/k1.webp'), word: 'КОРОВА', distractors: ['Л', 'М', 'Н'] }, // Корова
  { emoji: require('../../assets/images/words/moloko.webp'), word: 'МОЛОКО', distractors: ['А', 'У', 'Ы'] }, // Молоко
  { emoji: require('../../assets/images/words/kurica.webp'), word: 'КУРИЦА', distractors: ['Л', 'М', 'Н'] }, // Курица
  { emoji: require('../../assets/images/words/c3.webp'), word: 'СОБАКА', distractors: ['Р', 'М', 'Т'] }, // Собака
  { emoji: require('../../assets/images/words/kartina.webp'), word: 'КАРТИНА', distractors: ['Л', 'М', 'Н'] }, // Картина
  { emoji: require('../../assets/images/words/more.webp'), word: 'МОРЕ', distractors: ['А', 'У', 'Ы'] }, // Море
  { emoji: require('../../assets/images/words/koza.webp'), word: 'КОЗА', distractors: ['О', 'У', 'Ы'] }, // Коза
];
