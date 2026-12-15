// «Почемучка» (2026-12-16): записанные факты про слова игры.
// Озвучка - только настоящие записи (assets/audio/fakty, те же, что на сайте
// bukwosha.ru/bukva/<буква>/). TTS не используется: если записи нет - кнопки нет.
// Ключ - слово из LETTER_VARIANTS (data/alphabet.ts), чтобы кнопка появлялась
// ровно там, где ребёнок видит эту картинку.

export type PemuchkaFact = {
  /** Вопрос, как его задаёт Буквоша (для подписи и озвучки на экране). */
  question: string;
  source: number;
};

export const PEMUCHKA_FACTS: Record<string, PemuchkaFact> = {
  'Арбуз': { question: 'Почему арбуз полосатый?', source: require('../../assets/audio/fakty/a1.mp3') },
  'Бабочка': { question: 'Почему бабочка не падает в полёте?', source: require('../../assets/audio/fakty/b1.mp3') },
  'Банан': { question: 'Почему бананы растут «вниз головой»?', source: require('../../assets/audio/fakty/b2.mp3') },
  'Черепаха': { question: 'Почему черепаха такая медленная?', source: require('../../assets/audio/fakty/ch1.mp3') },
  'Дом': { question: 'Почему у дома есть крыша?', source: require('../../assets/audio/fakty/d1.mp3') },
  'Енот': { question: 'Почему енот «моет» свою еду?', source: require('../../assets/audio/fakty/e1.mp3') },
  'Эскимо': { question: 'Почему эскимо на палочке?', source: require('../../assets/audio/fakty/eh1.mp3') },
  'Гриб': { question: 'Почему грибы ищут под деревом?', source: require('../../assets/audio/fakty/g1.mp3') },
  'Индюк': { question: 'Почему индюк распушает хвост?', source: require('../../assets/audio/fakty/i1.mp3') },
  'Йогурт': { question: 'Почему йогурт кисленький?', source: require('../../assets/audio/fakty/ij1.mp3') },
  'Кот': { question: 'Почему кот так много умывается?', source: require('../../assets/audio/fakty/k1.mp3') },
  'Лев': { question: 'Почему у льва грива?', source: require('../../assets/audio/fakty/l1.mp3') },
  'Мышка': { question: 'Почему мышка всё время пищит?', source: require('../../assets/audio/fakty/m1.mp3') },
  'Медведь': { question: 'Зачем в слове «медведь» мягкий знак?', source: require('../../assets/audio/fakty/mz1.mp3') },
  'Носорог': { question: 'Почему у носорога рог на носу?', source: require('../../assets/audio/fakty/n1.mp3') },
  'Облако': { question: 'Почему облако плывёт по небу?', source: require('../../assets/audio/fakty/o1.mp3') },
  'Пингвин': { question: 'Почему пингвин не летает, но плавает?', source: require('../../assets/audio/fakty/p1.mp3') },
  'Рыба': { question: 'Почему рыбы «молчат»?', source: require('../../assets/audio/fakty/r1.mp3') },
  'Шар': { question: 'Почему шарик летает под потолок?', source: require('../../assets/audio/fakty/sh1.mp3') },
  'Тигр': { question: 'Почему у тигра полоски?', source: require('../../assets/audio/fakty/t1.mp3') },
  'Цыплёнок': { question: 'Почему цыплёнок пушистый?', source: require('../../assets/audio/fakty/ts1.mp3') },
  'Подъезд': { question: 'Зачем в слове «подъезд» твёрдый знак?', source: require('../../assets/audio/fakty/tz1.mp3') },
  'Улитка': { question: 'Почему улитка носит домик на спине?', source: require('../../assets/audio/fakty/u1.mp3') },
  'Ёжик': { question: 'Зачем ёжику иголки?', source: require('../../assets/audio/fakty/yo1.mp3') },
  'Юла': { question: 'Почему юла кружится и не падает?', source: require('../../assets/audio/fakty/yu1.mp3') },
  'Яблоко': { question: 'Почему яблоко плавает в воде?', source: require('../../assets/audio/fakty/ya1.mp3') },
  'Заяц': { question: 'Почему заяц меняет шубку?', source: require('../../assets/audio/fakty/z1.mp3') },
  'Жук': { question: 'Почему жук жужжит?', source: require('../../assets/audio/fakty/zh1.mp3') },
};

/**
 * Факт про слово картинки или null (кнопка «?» тогда не показывается).
 * Регистр не важен: в упражнениях слова бывают ЗАГЛАВНЫМИ («АРБУЗ»).
 */
export function pemuchkaFor(word: string): PemuchkaFact | null {
  const key = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  return PEMUCHKA_FACTS[key] ?? null;
}
