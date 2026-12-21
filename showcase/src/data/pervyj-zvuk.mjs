/**
 * «Определи первый звук» (/pechat/pervyj-zvuk/): 6 листов × 6 заданий.
 *
 * Задание: назвать картинку и записать первую букву (первый звук) слова.
 * Подобраны слова, где первый звук и первая буква совпадают: без слов,
 * начинающихся на Е, Ё, Ю, Я (там буква йотированная, а первый звук — [й']),
 * и без Ь/Ъ.
 *
 * Поля задания:
 *   word   — слово на карточке (с заглавной буквы);
 *   slug   — имя файла картинки и (по умолчанию) озвучки;
 *   folder — папка картинки в showcase/src/assets/ (kruzhochki, pervye-bukvy,
 *            paroli, volshebnaya-bukva);
 *   letter — первая буква/звук, заглавная;
 *   audio  — имя записи в showcase/src/assets/audio/words/<audio>.mp3,
 *            если отличается от slug (Заяц -> zayaz, Цветок -> cvetok,
 *            Самолёт -> samolet).
 */

const item = (word, slug, folder, letter, audio = slug) => ({ word, slug, folder, letter, audio });

export const PZ_FOLDERS = ['kruzhochki', 'pervye-bukvy', 'paroli', 'volshebnaya-bukva'];

export const PZ_LETTER_BANK = ['А', 'О', 'У', 'И', 'Б', 'В', 'Г', 'Д', 'З', 'К', 'Л', 'М', 'Н', 'П', 'Р', 'С', 'Т', 'Х', 'Ц', 'Ш'];

export const PZ_SHEETS = [
  {
    slug: 'razminka',
    title: 'Определи первый звук: разминка',
    short: 'Разминка',
    note: 'Простые слова: арбуз, дом, лиса, окно, рыба, утка.',
    items: [
      item('Арбуз', 'arbuz', 'pervye-bukvy', 'А'),
      item('Дом', 'dom', 'pervye-bukvy', 'Д'),
      item('Лиса', 'lisa', 'paroli', 'Л'),
      item('Окно', 'okno', 'paroli', 'О'),
      item('Рыба', 'ryba', 'paroli', 'Р'),
      item('Утка', 'utka', 'volshebnaya-bukva', 'У'),
    ],
  },
  {
    slug: 'les-i-priroda',
    title: 'Определи первый звук: лес и природа',
    short: 'Лес и природа',
    note: 'Гриб, заяц, ива, луг, море, пчела.',
    items: [
      item('Гриб', 'grib', 'pervye-bukvy', 'Г'),
      item('Заяц', 'zayats', 'pervye-bukvy', 'З', 'zayaz'),
      item('Ива', 'iva', 'volshebnaya-bukva', 'И'),
      item('Луг', 'lug', 'volshebnaya-bukva', 'Л'),
      item('Море', 'more', 'paroli', 'М'),
      item('Пчела', 'pchela', 'paroli', 'П'),
    ],
  },
  {
    slug: 'dom-i-ulica',
    title: 'Определи первый звук: дом и улица',
    short: 'Дом и улица',
    note: 'Ворота, книга, нос, санки, топор, шапка.',
    items: [
      item('Ворота', 'vorota', 'paroli', 'В'),
      item('Книга', 'kniga', 'paroli', 'К'),
      item('Нос', 'nos', 'pervye-bukvy', 'Н'),
      item('Санки', 'sanki', 'pervye-bukvy', 'С'),
      item('Топор', 'topor', 'paroli', 'Т'),
      item('Шапка', 'shapka', 'kruzhochki', 'Ш'),
    ],
  },
  {
    slug: 'lyubimye-slova',
    title: 'Определи первый звук: любимые слова',
    short: 'Любимые слова',
    note: 'Апельсин, барабан, город, лев, очки, цветок.',
    items: [
      item('Апельсин', 'apelsin', 'pervye-bukvy', 'А'),
      item('Барабан', 'baraban', 'paroli', 'Б'),
      item('Город', 'gorod', 'volshebnaya-bukva', 'Г'),
      item('Лев', 'lev', 'volshebnaya-bukva', 'Л'),
      item('Очки', 'ochki', 'volshebnaya-bukva', 'О'),
      item('Цветок', 'tsvetok', 'paroli', 'Ц', 'cvetok'),
    ],
  },
  {
    slug: 'raznye-slova',
    title: 'Определи первый звук: разные слова',
    short: 'Разные слова',
    note: 'Дыня, кран, лампа, пирог, собака, халат.',
    items: [
      item('Дыня', 'dynya', 'paroli', 'Д'),
      item('Кран', 'kran', 'volshebnaya-bukva', 'К'),
      item('Лампа', 'lampa', 'paroli', 'Л'),
      item('Пирог', 'pirog', 'paroli', 'П'),
      item('Собака', 'sobaka', 'paroli', 'С'),
      item('Халат', 'halat', 'paroli', 'Х'),
    ],
  },
  {
    slug: 'v-puteshestvii',
    title: 'Определи первый звук: в путешествии',
    short: 'В путешествии',
    note: 'Арка, лодка, облако, самолёт, трактор, шарф.',
    items: [
      item('Арка', 'arka', 'volshebnaya-bukva', 'А'),
      item('Лодка', 'lodka', 'kruzhochki', 'Л'),
      item('Облако', 'oblako', 'pervye-bukvy', 'О'),
      item('Самолёт', 'samolyot', 'paroli', 'С', 'samolet'),
      item('Трактор', 'traktor', 'paroli', 'Т'),
      item('Шарф', 'sharf', 'pervye-bukvy', 'Ш'),
    ],
  },
];

/** Четыре варианта буквы для карточки: верная + три разные из банка. */
export const pzOptions = (item, index = 0) => {
  const out = [item.letter];
  const bank = PZ_LETTER_BANK;
  let step = 1 + (index % 3);
  let pos = bank.indexOf(item.letter);
  if (pos < 0) pos = 0;
  while (out.length < 4) {
    pos = (pos + step) % bank.length;
    step += 2;
    const candidate = bank[pos];
    if (!out.includes(candidate)) out.push(candidate);
  }
  return out;
};

/** Проверка данных при сборке. */
export const validatePZ = () => {
  const seenSlugs = new Set();
  const seenWords = new Set();
  const forbiddenFirst = new Set(['Е', 'Ё', 'Ю', 'Я', 'Ь', 'Ъ', 'Ы', 'Э', 'Й']);
  for (const sheet of PZ_SHEETS) {
    if (seenSlugs.has(sheet.slug)) throw new Error(`pervyj-zvuk: повторяется лист ${sheet.slug}`);
    seenSlugs.add(sheet.slug);
    if (sheet.items.length !== 6) throw new Error(`pervyj-zvuk: на листе ${sheet.slug} должно быть 6 заданий`);
    for (const it of sheet.items) {
      if (!/^[А-ЯЁ][а-яё]+$/.test(it.word)) throw new Error(`pervyj-zvuk: слово «${it.word}» не с заглавной буквы`);
      const first = it.word[0];
      if (first !== it.letter) throw new Error(`pervyj-zvuk: буква «${it.letter}» не первая в слове «${it.word}»`);
      if (forbiddenFirst.has(first)) {
        throw new Error(`pervyj-zvuk: слово «${it.word}» начинается с «${first}» — первый звук не совпадает с буквой`);
      }
      if (!PZ_LETTER_BANK.includes(first)) throw new Error(`pervyj-zvuk: буквы «${first}» нет в банке вариантов`);
      if (!PZ_FOLDERS.includes(it.folder)) throw new Error(`pervyj-zvuk: неизвестная папка «${it.folder}»`);
      if (!/^[a-z0-9-]+$/.test(it.slug)) throw new Error(`pervyj-zvuk: slug «${it.slug}» не латиницей`);
      if (!/^[a-z0-9-]+$/.test(it.audio)) throw new Error(`pervyj-zvuk: audio «${it.audio}» не латиницей`);
      if (seenWords.has(it.word)) throw new Error(`pervyj-zvuk: слово «${it.word}» повторяется`);
      seenWords.add(it.word);
      const opts = pzOptions(it, 0);
      if (opts.length !== 4 || new Set(opts).size !== 4 || !opts.includes(it.letter)) {
        throw new Error(`pervyj-zvuk: неверные варианты для «${it.word}»`);
      }
    }
  }
  return PZ_SHEETS;
};
