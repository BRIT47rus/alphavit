/**
 * «Логопедические кружочки» (/pechat/kruzhochki/): 4 листа по звукам Р, Л, С, Ш.
 *
 * Задание: «Закрашивай кружочки, называй слоги и картинки».
 * В каждой строке — 6 кружочков с одним слогом и картинка, слово которой
 * начинается с этого слога: ра-ра-ра... → ракета. Ребёнок называет слог,
 * закрашивает кружочек за каждым повтором, затем называет слово.
 *
 * Поля строки:
 *   syllable — слог строчными буквами (озвучка ищется в
 *              src/assets/audio/slogi/<syllable>.mp3, иначе — синтез речи);
 *   word     — слово на картинке строчными буквами;
 *   slug     — имя файла картинки: цветной 512×512 —
 *              src/assets/kruzhochki/<slug>.webp, чёрно-белый 256×256 —
 *              src/assets/kruzhochki/bw/<slug>.webp; озвучка слова —
 *              src/assets/audio/words/<slug>.mp3, если запись есть.
 *
 * Картинки вырезаны из присланного PDF «Kruzhochki.pdf» (по 6 картинок
 * на страницу, цветные и контурные для раскрашивания).
 */

/** Латинские имена файлов озвучки слогов (src/assets/audio/slogi/<name>.mp3).
 *  «ры» → ryu.mp3 и «шу» → shu2.mp3 — как в карте игры (SYLLABLE_AUDIO),
 *  чтобы сайт и «Буквоша» играли одни и те же записи. Дополнительные слоги —
 *  для листа «Твёрдый или мягкий: слоги-близнецы». */
export const SYLLABLE_AUDIO = {
  'ра': 'ra', 'ро': 'ro', 'ру': 'ru', 'ры': 'ryu',
  'ла': 'la', 'ло': 'lo', 'лы': 'ly', 'лу': 'lu',
  'са': 'sa', 'су': 'su', 'со': 'so',
  'ша': 'sha', 'шу': 'shu2', 'ши': 'shi',
  'ма': 'ma', 'то': 'to', 'мя': 'mya', 'лё': 'lyo',
  'ну': 'nu', 'ню': 'nyu', 'ря': 'rya', 'сы': 'syi',
  'си': 'si', 'тё': 'tyo',
  /* Транслит игры для «Рабочих листов по буквам» (э→eh, х→h, ц→c,
     щ→sh, ж→j; «те» = tye, «ви» = vii, «ми» = mii — как в slogi/ игры). */
  'жа': 'ja', 'жи': 'ji', 'ви': 'vii', 'ми': 'mii',
  'те': 'tye', 'тэ': 'teh', 'ха': 'ha', 'хэ': 'kheh',
  'ца': 'ca', 'цы': 'cyi', 'це': 'cye', 'щу': 'shu', 'ще': 'she',
  'эб': 'ehb', 'эв': 'ehv', 'эг': 'ehg', 'эд': 'ehd', 'эз': 'ehz',
  'эй': 'ehj', 'эк': 'ehk', 'эм': 'ehm', 'эн': 'ehn', 'эп': 'ehp',
  'эр': 'ehr', 'эт': 'eht', 'эф': 'ehf', 'эх': 'ehkh',
};

export const KRUGI = [
  {
    slug: 'zvuk-r',
    sound: 'Р',
    soundSlug: 'r',
    short: 'Звук Р',
    title: 'Кружочки: звук Р',
    note: 'Слоги РА, РО, РУ, РЫ и слова: ракета, робот, рубашка, рыба, роза, ракушка.',
    rows: [
      { syllable: 'ра', word: 'ракета', slug: 'raketa' },
      { syllable: 'ро', word: 'робот', slug: 'robot' },
      { syllable: 'ру', word: 'рубашка', slug: 'rubashka' },
      { syllable: 'ры', word: 'рыба', slug: 'ryba' },
      { syllable: 'ро', word: 'роза', slug: 'roza' },
      { syllable: 'ра', word: 'ракушка', slug: 'rakushka' },
    ],
  },
  {
    slug: 'zvuk-l',
    sound: 'Л',
    soundSlug: 'l',
    short: 'Звук Л',
    title: 'Кружочки: звук Л',
    note: 'Слоги ЛА, ЛО, ЛЫ, ЛУ и слова: лампа, лошадь, лыжи, ласты, лодка, лупа.',
    rows: [
      { syllable: 'ла', word: 'лампа', slug: 'lampa' },
      { syllable: 'ло', word: 'лошадь', slug: 'loshad' },
      { syllable: 'лы', word: 'лыжи', slug: 'lyzhi' },
      { syllable: 'ла', word: 'ласты', slug: 'lasty' },
      { syllable: 'ло', word: 'лодка', slug: 'lodka' },
      { syllable: 'лу', word: 'лупа', slug: 'lupa' },
    ],
  },
  {
    slug: 'zvuk-s',
    sound: 'С',
    soundSlug: 's',
    short: 'Звук С',
    title: 'Кружочки: звук С',
    note: 'Слоги СА, СУ, СО и слова: сапоги, сумка, сок, санки, сундук, соль.',
    rows: [
      { syllable: 'са', word: 'сапоги', slug: 'sapogi' },
      { syllable: 'су', word: 'сумка', slug: 'sumka' },
      { syllable: 'со', word: 'сок', slug: 'sok' },
      { syllable: 'са', word: 'санки', slug: 'sanki' },
      { syllable: 'су', word: 'сундук', slug: 'sunduk' },
      { syllable: 'со', word: 'соль', slug: 'sol' },
    ],
  },
  {
    slug: 'zvuk-sh',
    sound: 'Ш',
    soundSlug: 'sh',
    short: 'Звук Ш',
    title: 'Кружочки: звук Ш',
    note: 'Слоги ША, ШУ, ШИ и слова: шапка, шуба, шип, шахматы, шут, шина.',
    rows: [
      { syllable: 'ша', word: 'шапка', slug: 'shapka' },
      { syllable: 'шу', word: 'шуба', slug: 'shuba' },
      { syllable: 'ши', word: 'шип', slug: 'ship' },
      { syllable: 'ша', word: 'шахматы', slug: 'shahmaty' },
      { syllable: 'шу', word: 'шут', slug: 'shut' },
      { syllable: 'ши', word: 'шина', slug: 'shina' },
    ],
  },
];

/** Проверка данных при сборке: 6 строк, слог из двух букв — начало слова. */
export const validateKrugi = () => {
  const seenSlugs = new Set();
  const seenWords = new Set();
  for (const sheet of KRUGI) {
    if (seenSlugs.has(sheet.slug)) throw new Error(`kruzhochki: повторяется лист ${sheet.slug}`);
    seenSlugs.add(sheet.slug);
    if (!sheet.rows.length) throw new Error(`kruzhochki: пустой лист ${sheet.slug}`);
    for (const row of sheet.rows) {
      if (!/^[а-яё]{2}$/.test(row.syllable)) {
        throw new Error(`kruzhochki: слог «${row.syllable}» не из двух строчных букв`);
      }
      if (!SYLLABLE_AUDIO[row.syllable]) {
        throw new Error(`kruzhochki: нет имени файла озвучки для слога «${row.syllable}»`);
      }
      if (!/^[а-яё]+$/.test(row.word)) {
        throw new Error(`kruzhochki: слово «${row.word}» не строчными буквами`);
      }
      if (!row.word.startsWith(row.syllable)) {
        throw new Error(`kruzhochki: слово «${row.word}» не начинается со слога «${row.syllable}»`);
      }
      if (!/^[a-z0-9-]+$/.test(row.slug)) {
        throw new Error(`kruzhochki: slug «${row.slug}» не латиницей`);
      }
      if (seenWords.has(row.word)) {
        throw new Error(`kruzhochki: слово «${row.word}» повторяется`);
      }
      seenWords.add(row.word);
    }
  }
  return KRUGI;
};
