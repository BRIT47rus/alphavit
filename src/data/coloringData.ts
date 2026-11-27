/**
 * Данные для игры «Раскраска» — ч/б контурные картинки по буквам.
 *
 * Картинки лежат в assets/paints/ (квадратные .webp 1024×1024, буква + предмет;
 * подготовлены скриптом scripts/fit-paints.py — оригиналы в assets/paints/source/).
 * Все 30 букв (без служебных Ъ/Ы/Ь — решение владельца 2026-11-27) доступны.
 * Имена файлов — как назвал владелец (c=Ц, ii=Й, shhh=Щ, euu=Э, yoo=Ю — не по
 * транслиту letterAudio); id записи = имя файла без расширения.
 *
 * Озвучка холста: буква + слово (title). Все 30 слов имеют записи в
 * `WORD_AUDIO` (letterAudio.ts) — TTS-фолбэк не используется.
 */

export type ColoringPage = {
  /** id = имя файла без расширения (a, b, ..., c, ii, shhh, ...) */
  id: string;
  /** Буква алфавита (А...Я) */
  letter: string;
  /** Что на картинке — подпись и озвучка («Арбуз») */
  title: string;
  /** Эмодзи-подсказка для ребёнка, не читающего подпись */
  emoji: string;
  /** require('../../assets/paints/<id>.webp') */
  image: number;
  /** true — картинка есть; закрытых букв в списке больше нет */
  isAvailable: boolean;
};

// Порядок — алфавит А...Я (без Ъ/Ы/Ь)
export const COLORING_PAGES: ColoringPage[] = [
  { id: 'a', letter: 'А', title: 'Арбуз', emoji: '🍉', image: require('../../assets/paints/a.webp'), isAvailable: true },
  { id: 'b', letter: 'Б', title: 'Бабочка', emoji: '🦋', image: require('../../assets/paints/b.webp'), isAvailable: true },
  { id: 'v', letter: 'В', title: 'Воробей', emoji: '🐦', image: require('../../assets/paints/v.webp'), isAvailable: true },
  { id: 'g', letter: 'Г', title: 'Гриб', emoji: '🍄', image: require('../../assets/paints/g.webp'), isAvailable: true },
  { id: 'd', letter: 'Д', title: 'Дом', emoji: '🏠', image: require('../../assets/paints/d.webp'), isAvailable: true },
  { id: 'e', letter: 'Е', title: 'Енот', emoji: '🦝', image: require('../../assets/paints/e.webp'), isAvailable: true },
  { id: 'ey', letter: 'Ё', title: 'Ёжик', emoji: '🦔', image: require('../../assets/paints/ey.webp'), isAvailable: true },
  { id: 'je', letter: 'Ж', title: 'Жук', emoji: '🐞', image: require('../../assets/paints/je.webp'), isAvailable: true },
  { id: 'z', letter: 'З', title: 'Заяц', emoji: '🐰', image: require('../../assets/paints/z.webp'), isAvailable: true },
  { id: 'i', letter: 'И', title: 'Индюк', emoji: '🦃', image: require('../../assets/paints/i.webp'), isAvailable: true },
  { id: 'ii', letter: 'Й', title: 'Йогурт', emoji: '🥛', image: require('../../assets/paints/ii.webp'), isAvailable: true },
  { id: 'k', letter: 'К', title: 'Кот', emoji: '🐱', image: require('../../assets/paints/k.webp'), isAvailable: true },
  { id: 'l', letter: 'Л', title: 'Лев', emoji: '🦁', image: require('../../assets/paints/l.webp'), isAvailable: true },
  { id: 'm', letter: 'М', title: 'Мышка', emoji: '🐭', image: require('../../assets/paints/m.webp'), isAvailable: true },
  { id: 'n', letter: 'Н', title: 'Носорог', emoji: '🦏', image: require('../../assets/paints/n.webp'), isAvailable: true },
  { id: 'o', letter: 'О', title: 'Облако', emoji: '☁️', image: require('../../assets/paints/o.webp'), isAvailable: true },
  { id: 'p', letter: 'П', title: 'Пингвин', emoji: '🐧', image: require('../../assets/paints/p.webp'), isAvailable: true },
  { id: 'r', letter: 'Р', title: 'Рыба', emoji: '🐟', image: require('../../assets/paints/r.webp'), isAvailable: true },
  { id: 's', letter: 'С', title: 'Солнце', emoji: '☀️', image: require('../../assets/paints/s.webp'), isAvailable: true },
  { id: 't', letter: 'Т', title: 'Тигр', emoji: '🐯', image: require('../../assets/paints/t.webp'), isAvailable: true },
  { id: 'u', letter: 'У', title: 'Улитка', emoji: '🐌', image: require('../../assets/paints/u.webp'), isAvailable: true },
  { id: 'f', letter: 'Ф', title: 'Флаг', emoji: '🚩', image: require('../../assets/paints/f.webp'), isAvailable: true },
  { id: 'h', letter: 'Х', title: 'Хомяк', emoji: '🐹', image: require('../../assets/paints/h.webp'), isAvailable: true },
  { id: 'c', letter: 'Ц', title: 'Цыплёнок', emoji: '🐤', image: require('../../assets/paints/c.webp'), isAvailable: true },
  { id: 'ch', letter: 'Ч', title: 'Черепаха', emoji: '🐢', image: require('../../assets/paints/ch.webp'), isAvailable: true },
  { id: 'sh', letter: 'Ш', title: 'Шарики', emoji: '🎈', image: require('../../assets/paints/sh.webp'), isAvailable: true },
  { id: 'shhh', letter: 'Щ', title: 'Щенок', emoji: '🐶', image: require('../../assets/paints/shhh.webp'), isAvailable: true },
  { id: 'euu', letter: 'Э', title: 'Эскимо', emoji: '🍦', image: require('../../assets/paints/euu.webp'), isAvailable: true },
  { id: 'yoo', letter: 'Ю', title: 'Юла', emoji: '🪀', image: require('../../assets/paints/yoo.webp'), isAvailable: true },
  { id: 'ya', letter: 'Я', title: 'Яблоко', emoji: '🍎', image: require('../../assets/paints/ya.webp'), isAvailable: true },
];

/** Все записи доступны (30/30) — хелпер оставлен для совместимости с экраном. */
export const AVAILABLE_COLORING_PAGES: ColoringPage[] = COLORING_PAGES.filter((page) => page.isAvailable);
