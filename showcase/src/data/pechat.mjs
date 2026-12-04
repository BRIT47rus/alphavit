/**
 * Данные раздела «Распечатай и играй» (/pechat/): прописи, слоги, лабиринты.
 *
 * Слова и ассоциации скопированы из игровых данных (не импортируются - у витрины нет
 * TS-тулчейна): src/data/raskraski.mjs (30 букв с картинками), src/data/alphabet.ts
 * (Ъ/Ы/Ь - эмодзи-ассоциации), src/data/buildWords.ts (слова для карточек и слогов).
 * При изменении игровых слов - обновить здесь вручную.
 *
 * Стихи и загадки НЕ хранятся здесь: читаются при сборке из poleznoe/stihi-dlya-bukv.html
 * (один источник правды, как у раскрасок - scripts/stihi.mjs).
 */

import { RASKRASKI } from './raskraski.mjs';

/* ── Прописи: 33 буквы ───────────────────────────────────────────
 * 30 букв с картинками раскрасок берутся из RASKRASKI (bukva-a … bukva-ya:
 * то же слово и тот же файл картинки - разделы ссылаются друг на друга).
 * Ъ, Ы, Ь картинок не имеют - только эмодзи-ассоциация (как в игре, alphabet.ts).
 * image - имя файла src/assets/raskraski/{image}.webp или null. */
export const PROPISI = [
  ...RASKRASKI.map((r) => ({ letter: r.letter, slug: r.slug, word: r.word, image: r.id, emoji: null })),
  { letter: 'Ъ', slug: 'tvyordyj-znak', word: 'Подъезд', image: null, emoji: '🏢' },
  { letter: 'Ы', slug: 'y', word: 'Сыр', image: null, emoji: '🧀' },
  { letter: 'Ь', slug: 'myagkij-znak', word: 'Медведь', image: null, emoji: '🐻' },
];

/* Буквы, у которых в игре есть экран «Нарисуй букву» (обвести пальцем) -
 * src/data/drawLetterData.ts (18 кураторских букв). Остальные ведут на «Найди букву». */
export const DRAW_LETTERS = 'АГЕЖЗКЛМНОПРСТХЧШЮ'.split('');

/* ── Слоги ─────────────────────────────────────────────────────────
 * Согласные для слоговых таблиц (20, без Й - с ним открытых складов нет;
 * Е - гласная, в список согласных не входит). Гласные: 5 «твёрдых» + 5 «мягких» -
 * классика букварных таблиц и кубиков Зайцева (жёлтые/синие/зелёные склады). */
export const SYL_CONSONANTS = 'БВГДЖЗКЛМНПРСТФХЦЧШЩ'.split('');
export const SYL_HARD_VOWELS = 'АОУЫЭ'.split('');
export const SYL_SOFT_VOWELS = 'ЯЁЮИЕ'.split('');
export const ZAYCEV_VOWELS = [...SYL_HARD_VOWELS, ...SYL_SOFT_VOWELS];

/* Слоговые таблицы (10 страниц, по одной на гласную).
 * kind: hard - согласная читается твёрдо (БА), soft - мягко (БЯ).
 * Слаги ВСЕГДА латиницей (URL не должны быть кириллическими). */
export const SYL_TABLES = [...SYL_HARD_VOWELS, ...SYL_SOFT_VOWELS].map((v) => ({
  vowel: v,
  soft: SYL_SOFT_VOWELS.includes(v),
  slug: 'tablitsa-' + ({
    А: 'a', О: 'o', У: 'u', И: 'i', Ы: 'y',
    Э: 'eh', Е: 'e', Я: 'ya', Ё: 'yo', Ю: 'yu',
  }[v]),
}));

/* Карточки слов из 3-4 букв для вырезания (слова и эмодзи - buildWords.ts +
 * классические; на листе сетка 4×4 с пунктиром под ножницы). */
export const WORDS_SHORT = [
  { word: 'ДОМ', emoji: '🏠' },
  { word: 'КОТ', emoji: '🐈' },
  { word: 'КИТ', emoji: '🐳' },
  { word: 'ЖУК', emoji: '🪲' },
  { word: 'РАК', emoji: '🦞' },
  { word: 'ЛУК', emoji: '🧅' },
  { word: 'СЫР', emoji: '🧀' },
  { word: 'МЯЧ', emoji: '🏀' },
  { word: 'ЛЕВ', emoji: '🦁' },
  { word: 'ЕЛЬ', emoji: '🌲' },
  { word: 'СЛОН', emoji: '🐘' },
  { word: 'ТОРТ', emoji: '🎂' },
  { word: 'СОВА', emoji: '🦉' },
  { word: 'ЛИСА', emoji: '🦊' },
  { word: 'РЫБА', emoji: '🐟' },
  { word: 'ЛУНА', emoji: '🌙' },
];

/* Карточки слов по слогам: разрезать по слогам и собрать слово (механика игры
 * «Собери слово»; деление на слоги - как в buildWords.ts). */
export const WORDS_SYL2 = [
  { word: 'АРБУЗ', syl: ['АР', 'БУЗ'], emoji: '🍉' },
  { word: 'РЫБА', syl: ['РЫ', 'БА'], emoji: '🐟' },
  { word: 'ЛУНА', syl: ['ЛУ', 'НА'], emoji: '🌙' },
  { word: 'КОШКА', syl: ['КОШ', 'КА'], emoji: '🐱' },
  { word: 'РОЗА', syl: ['РО', 'ЗА'], emoji: '🌹' },
  { word: 'ВИШНЯ', syl: ['ВИШ', 'НЯ'], emoji: '🍒' },
  { word: 'ЁЖИК', syl: ['Ё', 'ЖИК'], emoji: '🦔' },
  { word: 'ЛИСА', syl: ['ЛИ', 'СА'], emoji: '🦊' },
  { word: 'ЛОЖКА', syl: ['ЛОЖ', 'КА'], emoji: '🥄' },
  { word: 'ЧАШКА', syl: ['ЧАШ', 'КА'], emoji: '☕' },
  { word: 'ЗИМА', syl: ['ЗИ', 'МА'], emoji: '❄️' },
  { word: 'ГРУША', syl: ['ГРУ', 'ША'], emoji: '🍐' },
];

export const WORDS_SYL3 = [
  { word: 'МАШИНА', syl: ['МА', 'ШИ', 'НА'], emoji: '🚗' },
  { word: 'МОЛОКО', syl: ['МО', 'ЛО', 'КО'], emoji: '🥛' },
  { word: 'КОРОВА', syl: ['КО', 'РО', 'ВА'], emoji: '🐄' },
  { word: 'СОБАКА', syl: ['СО', 'БА', 'КА'], emoji: '🐶' },
  { word: 'КУРИЦА', syl: ['КУ', 'РИ', 'ЦА'], emoji: '🐔' },
  { word: 'РАКЕТА', syl: ['РА', 'КЕ', 'ТА'], emoji: '🚀' },
  { word: 'ЯБЛОКО', syl: ['ЯБ', 'ЛО', 'КО'], emoji: '🍎' },
  { word: 'САМОЛЁТ', syl: ['СА', 'МО', 'ЛЁТ'], emoji: '✈️' },
  { word: 'БАБОЧКА', syl: ['БА', 'БОЧ', 'КА'], emoji: '🦋' },
];

/* ── Лабиринты: 30 слов (по буквам раскрасок) ───────────────────────
 * Слова и буквы - из RASKRASKI (совпадают с раскрасками и прописями).
 * Буквы слова раскладываются вдоль верного пути лабиринта; сетка растёт
 * с длиной слова (генерация - в scripts/pechat-pages.mjs, сид от буквы). */
export const LABIRINTY = RASKRASKI.map((r) => ({ letter: r.letter, slug: r.slug, word: r.word }));

/* Мнемоника для подписи листа лабиринта: пропуски по числу букв слова. */
export const wordSlots = (word) => word.split('').map(() => '_').join(' ');
