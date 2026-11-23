/**
 * Данные рисовалки «Нарисуй и угадай» (экран trace-letter): задания для
 * рисования и wink-видео. Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */

// ─── Видео wink ─────────────────────────────────────────
export const WINK_VIDEO = require('../../assets/images/events/wink.mp4');

// ─── Задания для рисования ───────────────────────────────
// Каждое задание: слово для подписи и озвучки на обороте (английское —
// TTS en-US), русская форма для задания «Нарисуй …» (голос заданий
// остаётся русским — решение владельца), эмодзи-подсказка,
// картинка-отгадка на обороте карточки.
// EN-версия (2026-11-23): картинки те же, word — английский, say — русский.
export type Task = {
  word: string; // 'Elephant' — на обороте и в озвучке en-US
  say: string; // 'слон' (вин. падеж «Нарисуй слона») — русский голос
  emoji: string;
  image: number; // require(...)
};

// 22 задания: животные и простые предметы.
export const TASKS: Task[] = [
  // Животные (16)
  { word: 'Elephant', say: 'слона', emoji: '🐘', image: require('../../assets/images/words/c1.webp') },
  { word: 'Cat', say: 'кота', emoji: '🐱', image: require('../../assets/images/words/k2.webp') },
  { word: 'Dog', say: 'собаку', emoji: '🐶', image: require('../../assets/images/words/c3.webp') },
  { word: 'Rabbit', say: 'зайца', emoji: '🐰', image: require('../../assets/images/words/krolik.webp') },
  { word: 'Bear', say: 'медведя', emoji: '🐻', image: require('../../assets/images/words/m2.webp') },
  { word: 'Fox', say: 'лису', emoji: '🦊', image: require('../../assets/images/words/lisa.webp') },
  { word: 'Hedgehog', say: 'ёжика', emoji: '🦔', image: require('../../assets/images/words/ye1.webp') },
  { word: 'Tiger', say: 'тигра', emoji: '🐯', image: require('../../assets/images/words/t1.webp') },
  { word: 'Lion', say: 'льва', emoji: '🦁', image: require('../../assets/images/words/l1.webp') },
  { word: 'Panda', say: 'панду', emoji: '🐼', image: require('../../assets/images/words/panda.webp') },
  { word: 'Giraffe', say: 'жирафа', emoji: '🦒', image: require('../../assets/images/words/je1.webp') },
  { word: 'Zebra', say: 'зебру', emoji: '🦓', image: require('../../assets/images/words/z1.webp') },
  { word: 'Owl', say: 'сову', emoji: '🦉', image: require('../../assets/images/words/c2.webp') },
  { word: 'Penguin', say: 'пингвина', emoji: '🐧', image: require('../../assets/images/words/p1.webp') },
  { word: 'Wolf', say: 'волка', emoji: '🐺', image: require('../../assets/images/words/v2.webp') },
  { word: 'Cow', say: 'корову', emoji: '🐮', image: require('../../assets/images/words/k1.webp') },

  // Простые предметы (6)
  { word: 'House', say: 'дом', emoji: '🏠', image: require('../../assets/images/words/d1.webp') },
  { word: 'Flower', say: 'цветок', emoji: '🌸', image: require('../../assets/images/words/ce1.webp') },
  { word: 'Mushroom', say: 'гриб', emoji: '🍄', image: require('../../assets/images/words/g1.webp') },
  { word: 'Apple', say: 'яблоко', emoji: '🍎', image: require('../../assets/images/words/ya1.webp') },
  { word: 'Watermelon', say: 'арбуз', emoji: '🍉', image: require('../../assets/images/words/a1.webp') },
  { word: 'Banana', say: 'банан', emoji: '🍌', image: require('../../assets/images/words/b1.webp') },
];

// Случайное задание (не повторяет предыдущее)
export function pickRandomTask(excludeWord?: string): Task {
  const pool = excludeWord
    ? TASKS.filter((t) => t.word !== excludeWord)
    : TASKS;
  return pool[Math.floor(Math.random() * pool.length)];
}
