/**
 * «Гласный или согласный?» (/pechat/glasnye-i-soglasnye/): 5 листов.
 *
 * Задание: распределить буквы из пунктирной рамки по двум домикам —
 * «Гласные» и «Согласные». На сайте буквы выбираются нажатием, домик
 * проверяет ответ; на печатном листе буквы вписывают в строчки домиков.
 *
 * Поля листа:
 *   slug    — адрес листа /pechat/glasnye-i-soglasnye/<slug>/;
 *   title   — заголовок страницы и листа;
 *   short   — короткое имя для навигации;
 *   note    — описание для списка на хабе;
 *   letters — заглавные буквы листа (без Ь и Ъ — у них нет звука).
 */

/** Гласные буквы русского алфавита. */
export const GS_VOWELS = 'АЕЁИОУЫЭЮЯ';
/** Согласные буквы русского алфавита (без мягкого и твёрдого знаков). */
export const GS_CONSONANTS = 'БВГДЖЗЙКЛМНПРСТФХЦЧШЩ';

/** Записи названий/звуков букв: путь относительно /audio/ (без .mp3). */
export const GS_AUDIO = {
  'А': 'zvuki/a',
  'О': 'zvuki/o',
  'У': 'zvuki/u',
  'Я': 'zvuki/ya',
  'Ё': 'zvuki/yo',
  'Ю': 'zvuki/yu',
  'Э': 'zvuki/eh',
  'Ы': 'zvuki/y',
  'Ж': 'zvuki/zh',
  'Й': 'zvuki/j',
  'Щ': 'zvuki/shch',
  'И': 'bukvi/i',
  'Е': 'bukvi/e',
  'Б': 'bukvi/b',
  'В': 'bukvi/v',
  'Г': 'zvuki/g',
  'Д': 'bukvi/d',
  'З': 'bukvi/ze',
  'К': 'zvuki/ka',
  'Л': 'zvuki/l',
  'М': 'zvuki/m',
  'Н': 'zvuki/n',
  'П': 'zvuki/pe',
  'Р': 'zvuki/r',
  'С': 'zvuki/s',
  'Т': 'zvuki/t',
  'Ф': 'zvuki/f',
  'Х': 'zvuki/kh',
  'Ц': 'zvuki/ts',
  'Ч': 'zvuki/ch',
  'Ш': 'zvuki/sh',
};

export const GS_SHEETS = [
  {
    slug: 'razminka',
    title: 'Гласный или согласный? Разминка',
    short: 'Разминка',
    note: 'Разминка: А, М, О, С, У, Т, И, Р — простые и знакомые буквы.',
    letters: ['А', 'М', 'О', 'С', 'У', 'Т', 'И', 'Р'],
  },
  {
    slug: 'novye-bukvy',
    title: 'Гласный или согласный? Новые буквы',
    short: 'Новые буквы',
    note: 'Э, К, Ы, Н, Л, Я, П, Ё — гласные и согласные вперемешку.',
    letters: ['Э', 'К', 'Ы', 'Н', 'Л', 'Я', 'П', 'Ё'],
  },
  {
    slug: 'zvonkie-soglasnye',
    title: 'Гласный или согласный? Звонкие согласные',
    short: 'Звонкие согласные',
    note: 'Б, О, В, Ж, Ю, Г, Д, Е, У, Я — 10 букв, пять гласных и пять согласных.',
    letters: ['Б', 'О', 'В', 'Ж', 'Ю', 'Г', 'Д', 'Е', 'У', 'Я'],
  },
  {
    slug: 'shipyashchie-i-svistyashchie',
    title: 'Гласный или согласный? Шипящие и свистящие',
    short: 'Шипящие и свистящие',
    note: 'Ё, З, И, Х, Ы, Ц, Э, Ч, Ю, Ш — шипящие и свистящие согласные.',
    letters: ['Ё', 'З', 'И', 'Х', 'Ы', 'Ц', 'Э', 'Ч', 'Ю', 'Ш'],
  },
  {
    slug: 'proverka',
    title: 'Гласный или согласный? Проверка',
    short: 'Проверка',
    note: 'А, Й, Е, Н, О, Щ, У, Я, Р, С — итоговый лист для проверки.',
    letters: ['А', 'Й', 'Е', 'Н', 'О', 'Щ', 'У', 'Я', 'Р', 'С'],
  },
];

/** 'vowel' | 'consonant' — к какому домику относится буква. */
export const gsKind = (letter) => (
  GS_VOWELS.includes(letter) ? 'vowel' : GS_CONSONANTS.includes(letter) ? 'consonant' : ''
);

/** Проверка данных при сборке. */
export const validateGS = () => {
  const seen = new Set();
  for (const sheet of GS_SHEETS) {
    if (seen.has(sheet.slug)) throw new Error(`glasnye-soglasnye: повторяется лист ${sheet.slug}`);
    seen.add(sheet.slug);
    if (!/^[a-z0-9-]+$/.test(sheet.slug)) throw new Error(`glasnye-soglasnye: slug «${sheet.slug}» не латиницей`);
    if (sheet.letters.length < 6 || sheet.letters.length > 10) {
      throw new Error(`glasnye-soglasnye: на листе ${sheet.slug} должно быть 6–10 букв`);
    }
    const own = new Set();
    let vowels = 0;
    let consonants = 0;
    for (const letter of sheet.letters) {
      if (own.has(letter)) throw new Error(`glasnye-soglasnye: буква «${letter}» повторяется на листе ${sheet.slug}`);
      own.add(letter);
      const kind = gsKind(letter);
      if (!kind) throw new Error(`glasnye-soglasnye: буква «${letter}» не гласная и не согласная (Ь/Ъ не используем)`);
      if (kind === 'vowel') vowels += 1;
      else consonants += 1;
    }
    if (vowels < 2 || consonants < 2) {
      throw new Error(`glasnye-soglasnye: на листе ${sheet.slug} должны быть и гласные, и согласные`);
    }
  }
  return GS_SHEETS;
};
