/**
 * Данные рисовалки «Нарисуй и угадай» (экран trace-letter): задания для
 * рисования и wink-видео. Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */

// ─── Видео wink ─────────────────────────────────────────
export const WINK_VIDEO = require('../../assets/images/events/wink.mp4');

// ─── Задания для рисования ───────────────────────────────
// Каждое задание: слово для подписи и озвучки на обороте («Это Слон!»),
// форма для задания «Нарисуй …» (вин. падеж), эмодзи-подсказка,
// картинка-отгадка на обороте карточки (пути из data/alphabet.ts)
export type Task = {
  word: string;
  say: string; // «Нарисуй слона» — для голоса
  emoji: string;
  image: number; // require(...)
};

// 18 заданий: животные и простые предметы.
// Сложные для рисования слова убраны.
export const TASKS: Task[] = [
  // Животные (14)
  { word: 'Слон', say: 'слона', emoji: '🐘', image: require('../../assets/images/words/c1.jpg') },
  { word: 'Кот', say: 'кота', emoji: '🐱', image: require('../../assets/images/words/k2.jpg') },
  { word: 'Собака', say: 'собаку', emoji: '🐶', image: require('../../assets/images/words/c3.jpg') },
  { word: 'Заяц', say: 'зайца', emoji: '🐰', image: require('../../assets/images/words/z2.jpg') },
  { word: 'Медведь', say: 'медведя', emoji: '🐻', image: require('../../assets/images/words/m2.jpg') },
  { word: 'Лиса', say: 'лису', emoji: '🦊', image: require('../../assets/images/words/l3.jpg') },
  { word: 'Ёжик', say: 'ёжика', emoji: '🦔', image: require('../../assets/images/words/ye1.jpg') },
  { word: 'Тигр', say: 'тигра', emoji: '🐯', image: require('../../assets/images/words/t1.jpg') },
  { word: 'Лев', say: 'льва', emoji: '🦁', image: require('../../assets/images/words/l1.jpg') },
  { word: 'Панда', say: 'панду', emoji: '🐼', image: require('../../assets/images/words/p1.jpg') },
  { word: 'Жираф', say: 'жирафа', emoji: '🦒', image: require('../../assets/images/words/je1.jpeg') },
  { word: 'Зебра', say: 'зебру', emoji: '🦓', image: require('../../assets/images/words/z1.jpg') },
  { word: 'Сова', say: 'сову', emoji: '🦉', image: require('../../assets/images/words/c2.jpg') },
  { word: 'Пингвин', say: 'пингвина', emoji: '🐧', image: require('../../assets/images/words/p1.jpg') },

  // Простые предметы (4) — неодушевлённые: вин. падеж = им.
  { word: 'Дом', say: 'дом', emoji: '🏠', image: require('../../assets/images/words/d1.jpeg') },
  { word: 'Цветок', say: 'цветок', emoji: '🌸', image: require('../../assets/images/words/ce1.jpg') },
  { word: 'Гриб', say: 'гриб', emoji: '🍄', image: require('../../assets/images/words/g1.jpeg') },
  { word: 'Яблоко', say: 'яблоко', emoji: '🍎', image: require('../../assets/images/words/ya1.jpg') },
];

// Случайное задание (не повторяет предыдущее)
export function pickRandomTask(excludeWord?: string): Task {
  const pool = excludeWord
    ? TASKS.filter((t) => t.word !== excludeWord)
    : TASKS;
  return pool[Math.floor(Math.random() * pool.length)];
}
