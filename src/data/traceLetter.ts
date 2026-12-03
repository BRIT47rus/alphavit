/**
 * Данные рисовалки «Нарисуй и угадай» (экран trace-letter): задания для
 * рисования и wink-видео. Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */

// ─── Видео wink ─────────────────────────────────────────
import type { Lang } from '../i18n/language';
import * as EN from './traceLetterEn';

export const WINK_VIDEO = require('../../assets/images/events/wink.mp4');

// ─── Задания для рисования ───────────────────────────────
// Каждое задание: слово для подписи и озвучки на обороте («Это Слон!»),
// форма для задания «Нарисуй …» (вин. падеж), эмодзи-подсказка,
// картинка-отгадка на обороте карточки (пути из data/alphabet.ts)
export type Task = {
  word: string;
  say: string; // «Нарисуй слона» - для голоса
  emoji: string;
  image: number; // require(...)
};

// 22 задания: животные и простые предметы.
// Сложные для рисования слова убраны.
// Волна 2026-11-13 (P2 аудита): +4 существующих webp из LETTER_VARIANTS
// (Арбуз, Банан, Волк, Корова) - новых картинок не рисовали.
export const TASKS: Task[] = [
  // Животные (16)
  { word: 'Слон', say: 'слона', emoji: '🐘', image: require('../../assets/images/words/c1.webp') },
  { word: 'Кот', say: 'кота', emoji: '🐱', image: require('../../assets/images/words/k2.webp') },
  { word: 'Собака', say: 'собаку', emoji: '🐶', image: require('../../assets/images/words/c3.webp') },
  { word: 'Заяц', say: 'зайца', emoji: '🐰', image: require('../../assets/images/words/z2.webp') },
  { word: 'Медведь', say: 'медведя', emoji: '🐻', image: require('../../assets/images/words/m2.webp') },
  { word: 'Лиса', say: 'лису', emoji: '🦊', image: require('../../assets/images/words/l3.webp') },
  { word: 'Ёжик', say: 'ёжика', emoji: '🦔', image: require('../../assets/images/words/ye1.webp') },
  { word: 'Тигр', say: 'тигра', emoji: '🐯', image: require('../../assets/images/words/t1.webp') },
  { word: 'Лев', say: 'льва', emoji: '🦁', image: require('../../assets/images/words/l1.webp') },
  { word: 'Панда', say: 'панду', emoji: '🐼', image: require('../../assets/images/words/p1.webp') },
  { word: 'Жираф', say: 'жирафа', emoji: '🦒', image: require('../../assets/images/words/je1.webp') },
  { word: 'Зебра', say: 'зебру', emoji: '🦓', image: require('../../assets/images/words/z1.webp') },
  { word: 'Сова', say: 'сову', emoji: '🦉', image: require('../../assets/images/words/c2.webp') },
  { word: 'Пингвин', say: 'пингвина', emoji: '🐧', image: require('../../assets/images/words/p1.webp') },
  { word: 'Волк', say: 'волка', emoji: '🐺', image: require('../../assets/images/words/v2.webp') },
  { word: 'Корова', say: 'корову', emoji: '🐮', image: require('../../assets/images/words/k1.webp') },

  // Простые предметы (6) - неодушевлённые: вин. падеж = им.
  { word: 'Дом', say: 'дом', emoji: '🏠', image: require('../../assets/images/words/d1.webp') },
  { word: 'Цветок', say: 'цветок', emoji: '🌸', image: require('../../assets/images/words/ce1.webp') },
  { word: 'Гриб', say: 'гриб', emoji: '🍄', image: require('../../assets/images/words/g1.webp') },
  { word: 'Яблоко', say: 'яблоко', emoji: '🍎', image: require('../../assets/images/words/ya1.webp') },
  { word: 'Арбуз', say: 'арбуз', emoji: '🍉', image: require('../../assets/images/words/a1.webp') },
  { word: 'Банан', say: 'банан', emoji: '🍌', image: require('../../assets/images/words/b1.webp') },
];

// Случайное задание (не повторяет предыдущее)
export function pickRandomTaskFor(lang: Lang, excludeWord?: string): Task {
  return lang === 'en' ? EN.pickRandomTask(excludeWord) : pickRandomTask(excludeWord);
}

export function pickRandomTask(excludeWord?: string): Task {
  const pool = excludeWord
    ? TASKS.filter((t) => t.word !== excludeWord)
    : TASKS;
  return pool[Math.floor(Math.random() * pool.length)];
}
