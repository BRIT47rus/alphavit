// ─────────────────────────────────────────────────────────
// Общая карта картинок для поля, карточек, альбома и заданий.
// Все 30 иллюстраций хранятся локально по slug уровня.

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
  f: { image: require('../../assets/words/f.webp') }, // Флаг
  kh: { image: require('../../assets/words/kh.webp') }, // Хомяк
  ts: { image: require('../../assets/words/ts.webp') }, // Цыплёнок
  ch: { image: require('../../assets/words/ch.webp') }, // Черепаха
  sh: { image: require('../../assets/words/sh.webp') }, // Шарики
  shch: { image: require('../../assets/words/shch.webp') }, // Щенок
  eh: { image: require('../../assets/words/eh.webp') }, // Эскимо
  yu: { image: require('../../assets/words/yu.webp') }, // Юла
  ya: { image: require('../../assets/words/ya.webp') }, // Яблоко
};
