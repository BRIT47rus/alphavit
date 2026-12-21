/**
 * «Волшебная мозаика» (/pechat/volshebnaya-mozaika/): 4 листа-картинки 15×12.
 *
 * Задание: «Раскрась квадратики с нужными буквами — и увидишь картинку».
 * На поле — буквы-коды: фоновая буква (bg) остаётся белой, а клетки с
 * буквами из legend закрашиваются своим цветом. Из цветных клеток
 * складывается картинка: ёлка, домик, грибок или ракета.
 *
 * Поля листа:
 *   slug   — адрес страницы и имя файла озвучки слова (/audio/words/<slug>.mp3);
 *   word   — что получится на картинке (строчными);
 *   emoji  — эмодзи-подсказка для победного блока;
 *   title  — заголовок страницы и листа;
 *   short  — короткое имя для кнопок «назад/вперёд»;
 *   note   — одна строка-пояснение для хаба и страницы;
 *   bg     — буква-фон (не раскрашивается);
 *   legend — какие буквы каким цветом красить: { letter, color } (color — ключ MZ_COLORS);
 *   rows   — 12 строк по 15 букв (строчные, длина строки = 15).
 */
export const MZ_COLORS = {
  yellow: { name: 'жёлтый' },
  green: { name: 'зелёный' },
  brown: { name: 'коричневый' },
  blue: { name: 'синий' },
  red: { name: 'красный' },
};

export const MZ_SIZE = { cols: 15, rows: 12 };

export const MZ_SHEETS = [
  {
    slug: 'elka',
    word: 'ёлка',
    emoji: '🎄',
    title: 'Волшебная мозаика: ёлка',
    short: 'Ёлка',
    note: 'Буква У — фон, а из О, А и И вырастает ёлка: жёлтая звезда, зелёные ветки и коричневый ствол.',
    bg: 'у',
    legend: [
      { letter: 'о', color: 'yellow' },
      { letter: 'а', color: 'green' },
      { letter: 'и', color: 'brown' },
    ],
    rows: [
      'уууууууоууууууу',
      'ууууууоооуууууу',
      'уууууоооооууууу',
      'ууууууааауууууу',
      'уууууаааааууууу',
      'ууууааааааауууу',
      'уууаааааааааууу',
      'ууааааааааааауу',
      'уууаааааааааууу',
      'уууаааааааааууу',
      'ууууууиииуууууу',
      'ууууууиииуууууу',
    ],
  },
  {
    slug: 'domik',
    word: 'домик',
    emoji: '🏠',
    title: 'Волшебная мозаика: домик',
    short: 'Домик',
    note: 'Буква У — фон, О — жёлтые стены и солнышко, И — коричневая крыша, А — зелёная травка.',
    bg: 'у',
    legend: [
      { letter: 'о', color: 'yellow' },
      { letter: 'а', color: 'green' },
      { letter: 'и', color: 'brown' },
    ],
    rows: [
      'уоооууууууууууу',
      'уоооууууууууууу',
      'уоооуууиууууууу',
      'ууууууиииуууууу',
      'ууууиииииииуууу',
      'уууиииииииииууу',
      'ууууоооооооуууу',
      'ууууоууооооуууу',
      'ууууоууооооуууу',
      'ууууооооууоуууу',
      'ууууооооууоуууу',
      'ааааааааааааааа',
    ],
  },
  {
    slug: 'gribok',
    word: 'грибок',
    emoji: '🍄',
    title: 'Волшебная мозаика: грибок',
    short: 'Грибок',
    note: 'Буква У — фон, И — коричневая шляпка и ножка, О — жёлтые пятнышки и солнце, А — зелёная травка.',
    bg: 'у',
    legend: [
      { letter: 'о', color: 'yellow' },
      { letter: 'а', color: 'green' },
      { letter: 'и', color: 'brown' },
    ],
    rows: [
      'ууууууууууууооо',
      'ууууууууууууооо',
      'ууууууууууууооо',
      'ууууууиииуууууу',
      'ууууиооииииуууу',
      'ууииииииооиииуу',
      'ууиооииииииииуу',
      'ууиииииииииииуу',
      'ууууууиииуууууу',
      'ууууууиииуууууу',
      'ааааааааааааааа',
      'ааааааааааааааа',
    ],
  },
  {
    slug: 'raketa',
    word: 'ракета',
    emoji: '🚀',
    title: 'Волшебная мозаика: ракета',
    short: 'Ракета',
    note: 'Буква У — фон, К — красная ракета, С — синее окошко, О — жёлтое пламя.',
    bg: 'у',
    legend: [
      { letter: 'о', color: 'yellow' },
      { letter: 'с', color: 'blue' },
      { letter: 'к', color: 'red' },
    ],
    rows: [
      'ууууууукууууууу',
      'уууууукккуууууу',
      'ууууукккккууууу',
      'ууууукссскууууу',
      'ууууукссскууууу',
      'ууууукккккууууу',
      'ууууукккккууууу',
      'уууукккккккуууу',
      'уукккккккккккуу',
      'ууккуукккууккуу',
      'ууууууоооуууууу',
      'уууууоооооууууу',
    ],
  },
];

/** Число клеток каждого цвета на листе: { yellow: 9, green: 54, ... }. */
export const cellCounts = (sheet) => {
  const counts = {};
  for (const l of sheet.legend) counts[l.color] = 0;
  for (const row of sheet.rows) {
    for (const ch of row) {
      const l = sheet.legend.find((item) => item.letter === ch);
      if (l) counts[l.color] += 1;
    }
  }
  return counts;
};

/** Всего клеток, которые нужно раскрасить. */
export const paintCount = (sheet) => Object.values(cellCounts(sheet)).reduce((a, b) => a + b, 0);

/** Проверка данных при сборке: поле 15×12, буквы только из легенды и фона. */
export const validateMozaika = () => {
  const seenSlugs = new Set();
  for (const sheet of MZ_SHEETS) {
    if (seenSlugs.has(sheet.slug)) throw new Error(`volshebnaya-mozaika: повторяется лист ${sheet.slug}`);
    seenSlugs.add(sheet.slug);
    if (!/^[a-z0-9-]+$/.test(sheet.slug)) {
      throw new Error(`volshebnaya-mozaika: slug «${sheet.slug}» не латиницей`);
    }
    if (!/^[а-яё]+$/.test(sheet.word)) {
      throw new Error(`volshebnaya-mozaika: слово «${sheet.word}» не строчными буквами`);
    }
    if (!sheet.emoji || !sheet.title || !sheet.short || !sheet.note) {
      throw new Error(`volshebnaya-mozaika: у листа ${sheet.slug} не заполнены поля`);
    }
    if (!/^[а-яё]$/.test(sheet.bg)) {
      throw new Error(`volshebnaya-mozaika: фон «${sheet.bg}» должен быть одной буквой`);
    }
    if (sheet.rows.length !== MZ_SIZE.rows) {
      throw new Error(`volshebnaya-mozaika: в листе ${sheet.slug} ${sheet.rows.length} строк вместо ${MZ_SIZE.rows}`);
    }
    const letters = new Set();
    const colors = new Set();
    for (const l of sheet.legend) {
      if (!/^[а-яё]$/.test(l.letter)) {
        throw new Error(`volshebnaya-mozaika: буква легенды «${l.letter}» не строчная`);
      }
      if (l.letter === sheet.bg) {
        throw new Error(`volshebnaya-mozaika: буква легенды «${l.letter}» совпадает с фоном`);
      }
      if (letters.has(l.letter)) {
        throw new Error(`volshebnaya-mozaika: буква «${l.letter}» повторяется в легенде`);
      }
      if (!MZ_COLORS[l.color]) {
        throw new Error(`volshebnaya-mozaika: неизвестный цвет «${l.color}»`);
      }
      if (colors.has(l.color)) {
        throw new Error(`volshebnaya-mozaika: цвет «${l.color}» повторяется в легенде`);
      }
      letters.add(l.letter);
      colors.add(l.color);
    }
    if (!letters.size) throw new Error(`volshebnaya-mozaika: пустая легенда у листа ${sheet.slug}`);
    const counts = {};
    for (const l of sheet.legend) counts[l.letter] = 0;
    for (const row of sheet.rows) {
      if (row.length !== MZ_SIZE.cols) {
        throw new Error(`volshebnaya-mozaika: строка листа ${sheet.slug} длиной ${row.length} вместо ${MZ_SIZE.cols}: «${row}»`);
      }
      for (const ch of row) {
        if (ch === sheet.bg) continue;
        if (!letters.has(ch)) {
          throw new Error(`volshebnaya-mozaika: в листе ${sheet.slug} буква «${ch}» не из легенды и не фон`);
        }
        counts[ch] += 1;
      }
    }
    for (const l of sheet.legend) {
      if (counts[l.letter] < 4) {
        throw new Error(`volshebnaya-mozaika: буквы «${l.letter}» на листе ${sheet.slug} слишком мало (${counts[l.letter]})`);
      }
    }
  }
  return MZ_SHEETS;
};
