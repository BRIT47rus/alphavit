// ─────────────────────────────────────────────────────────
// Арт слов уровней для ватермарки на фоне поля: картинка из азбуки
// (assets/images/words - те же файлы, что на карточках букв), либо
// эмодзи-фолбэк, если картинки у слова нет.
//
// Соответствие файлов сверено с src/data/alphabet.ts корневого проекта
// (первые варианты букв): Жук → j1, Йогурт → yo1, Носорог → n2,
// Улитка → u2, Черепаха → ch2, Шарики → sh2 (Шар), Солнце → solnce
// (missingLetterPuzzles). Без картинки: Флаг 🚩, Хомяк 🐹, Щенок 🐶
// (в азбуке это эмодзи-варианты без webp).
// ─────────────────────────────────────────────────────────

export type WordArt = {
  /** Картинка слова (bundled webp) - если есть. */
  image?: number;
  /** Эмодзи-фолбэк - большой полупрозрачный на фоне поля. */
  emoji?: string;
};

export const WORD_ART: Record<string, WordArt> = {
  a: { image: require('../../assets/words/a.webp') }, // Арбуз
  b: { image: require('../../assets/words/b.webp') }, // Бабочка
  v: { image: require('../../assets/words/v.webp') }, // Воробей
  g: { image: require('../../assets/words/g.webp') }, // Гриб
  d: { image: require('../../assets/words/d.webp') }, // Дом
  e: { image: require('../../assets/words/e.webp') }, // Енот
  yo: { image: require('../../assets/words/yo.webp') }, // Ёжик
  zh: { image: require('../../assets/words/zh.webp') }, // Жук
  z: { image: require('../../assets/words/z.webp') }, // Заяц
  i: { image: require('../../assets/words/i.webp') }, // Индюк
  j: { image: require('../../assets/words/j.webp') }, // Йогурт
  k: { image: require('../../assets/words/k.webp') }, // Кот
  l: { image: require('../../assets/words/l.webp') }, // Лев
  m: { image: require('../../assets/words/m.webp') }, // Мышка
  n: { image: require('../../assets/words/n.webp') }, // Носорог
  o: { image: require('../../assets/words/o.webp') }, // Облако
  p: { image: require('../../assets/words/p.webp') }, // Пингвин
  r: { image: require('../../assets/words/r.webp') }, // Рыба
  s: { image: require('../../assets/words/s.webp') }, // Солнце
  t: { image: require('../../assets/words/t.webp') }, // Тигр
  u: { image: require('../../assets/words/u.webp') }, // Улитка
  f: { emoji: '🚩' }, // Флаг - в азбуке без webp
  kh: { emoji: '🐹' }, // Хомяк - в азбуке без webp
  ts: { image: require('../../assets/words/ts.webp') }, // Цыплёнок
  ch: { image: require('../../assets/words/ch.webp') }, // Черепаха
  sh: { image: require('../../assets/words/sh.webp') }, // Шарики
  shch: { emoji: '🐶' }, // Щенок - в азбуке без webp
  eh: { image: require('../../assets/words/eh.webp') }, // Эскимо
  yu: { image: require('../../assets/words/yu.webp') }, // Юла
  ya: { image: require('../../assets/words/ya.webp') }, // Яблоко
};
