/**
 * «Твёрдый или мягкий?» (/pechat/tverdye-i-myagkie/): 6 листов.
 *
 * Первые 5 листов — слова с картинками: ребёнок называет слово, слушает
 * первый согласный звук и отмечает «Т» (твёрдый) или «М» (мягкий).
 * Шестой лист — слоги-близнецы (МА—МЯ, ЛО—ЛЁ, ...): гласная буква сама
 * подсказывает твёрдость или мягкость согласного.
 *
 * Поля задания:
 *   kind   — 'word' (слово с картинкой) или 'syllable' (слог);
 *   word / slug / folder / audio — для слова: слово, файл картинки
 *            (folder — папка в showcase/src/assets/), озвучка;
 *   text   — для слога: слог заглавными буквами;
 *   answer — 'T' (твёрдый) или 'M' (мягкий).
 *
 * Проверка при сборке сверяет answer с правилом: после согласного
 * а, о, у, ы, э (или другой согласный) — твёрдый; е, ё, и, ю, я, ь — мягкий.
 */

const word = (w, slug, folder, answer, audio = slug) => ({ kind: 'word', word: w, slug, folder, answer, audio });
const syllable = (text, answer) => ({ kind: 'syllable', text, answer });

export const TM_FOLDERS = ['tverdye-myagkie', 'kruzhochki', 'pervye-bukvy', 'paroli', 'volshebnaya-bukva'];

export const TM_HARD_VOWELS = 'АОУЫЭ';
export const TM_SOFT_VOWELS = 'ЕЁИЮЯ';

export const TM_SHEETS = [
  {
    slug: 'pary-m-i-l',
    title: 'Твёрдый или мягкий: пары М и Л',
    short: 'Пары М и Л',
    note: 'Море, медведь, мех, лампа, лев, лиса.',
    items: [
      word('Море', 'more', 'paroli', 'T'),
      word('Медведь', 'medved', 'pervye-bukvy', 'M'),
      word('Мех', 'meh', 'volshebnaya-bukva', 'M'),
      word('Лампа', 'lampa', 'paroli', 'T'),
      word('Лев', 'lev', 'volshebnaya-bukva', 'M'),
      word('Лиса', 'lisa', 'paroli', 'M'),
    ],
  },
  {
    slug: 'pary-r-i-k',
    title: 'Твёрдый или мягкий: пары Р и К',
    short: 'Пары Р и К',
    note: 'Ракета, рис, река, кран, кит, книга.',
    items: [
      word('Ракета', 'raketa', 'kruzhochki', 'T'),
      word('Рис', 'ris', 'volshebnaya-bukva', 'M'),
      word('Река', 'reka', 'tverdye-myagkie', 'M'),
      word('Кран', 'kran', 'volshebnaya-bukva', 'T'),
      word('Кит', 'kit', 'tverdye-myagkie', 'M'),
      word('Книга', 'kniga', 'paroli', 'T'),
    ],
  },
  {
    slug: 'pary-p-i-b',
    title: 'Твёрдый или мягкий: пары П и Б',
    short: 'Пары П и Б',
    note: 'Пальто, пирог, перо, поле, барабан, бизон.',
    items: [
      word('Пальто', 'palto', 'paroli', 'T'),
      word('Пирог', 'pirog', 'paroli', 'M'),
      word('Перо', 'pero', 'paroli', 'M'),
      word('Поле', 'pole', 'paroli', 'T'),
      word('Барабан', 'baraban', 'paroli', 'T'),
      word('Бизон', 'bizon', 'paroli', 'M'),
    ],
  },
  {
    slug: 'pary-d-i-z',
    title: 'Твёрдый или мягкий: пары Д и З',
    short: 'Пары Д и З',
    note: 'Дом, дыня, депо, заяц, забор, зима.',
    items: [
      word('Дом', 'dom', 'pervye-bukvy', 'T'),
      word('Дыня', 'dynya', 'paroli', 'T'),
      word('Депо', 'depo', 'paroli', 'M'),
      word('Заяц', 'zayats', 'pervye-bukvy', 'T', 'zayaz'),
      word('Забор', 'zabor', 'paroli', 'T'),
      word('Зима', 'zima', 'paroli', 'M'),
    ],
  },
  {
    slug: 'povtorenie',
    title: 'Твёрдый или мягкий: повторение',
    short: 'Повторение',
    note: 'Пион, письмо, лён, лещ, луна, подарок.',
    items: [
      word('Пион', 'pion', 'volshebnaya-bukva', 'M'),
      word('Письмо', 'pismo', 'paroli', 'M'),
      word('Лён', 'lyon', 'volshebnaya-bukva', 'M'),
      word('Лещ', 'lesh', 'volshebnaya-bukva', 'M'),
      word('Луна', 'luna', 'paroli', 'T'),
      word('Подарок', 'podarok', 'pervye-bukvy', 'T'),
    ],
  },
  {
    slug: 'slogi-bliznecy',
    title: 'Твёрдый или мягкий: слоги-близнецы',
    short: 'Слоги-близнецы',
    note: 'Прочитай слог и отметь: согласный твёрдый или мягкий? 12 слогов.',
    items: [
      syllable('МА', 'T'), syllable('МЯ', 'M'),
      syllable('ЛО', 'T'), syllable('ЛЁ', 'M'),
      syllable('НУ', 'T'), syllable('НЮ', 'M'),
      syllable('РА', 'T'), syllable('РЯ', 'M'),
      syllable('СЫ', 'T'), syllable('СИ', 'M'),
      syllable('ТО', 'T'), syllable('ТЁ', 'M'),
    ],
  },
];

/** Ожидаемый ответ по слову/слогу: T — твёрдый, M — мягкий. */
export const tmExpected = (text) => {
  const next = String(text).toLowerCase()[1] || '';
  if (TM_SOFT_VOWELS.includes(next.toUpperCase()) || next === 'ь') return 'M';
  return 'T';
};

/** Проверка данных при сборке. */
export const validateTM = () => {
  const seenSlugs = new Set();
  const seenWords = new Set();
  for (const sheet of TM_SHEETS) {
    if (seenSlugs.has(sheet.slug)) throw new Error(`tverdye-myagkie: повторяется лист ${sheet.slug}`);
    seenSlugs.add(sheet.slug);
    if (!sheet.items.length) throw new Error(`tverdye-myagkie: пустой лист ${sheet.slug}`);
    for (const it of sheet.items) {
      if (it.answer !== 'T' && it.answer !== 'M') {
        throw new Error(`tverdye-myagkie: ответ «${it.answer}» должен быть T или M`);
      }
      if (it.kind === 'word') {
        if (!/^[А-ЯЁ][а-яё]+$/.test(it.word)) throw new Error(`tverdye-myagkie: слово «${it.word}» не с заглавной буквы`);
        if (!TM_FOLDERS.includes(it.folder)) throw new Error(`tverdye-myagkie: неизвестная папка «${it.folder}»`);
        if (!/^[a-z0-9-]+$/.test(it.slug)) throw new Error(`tverdye-myagkie: slug «${it.slug}» не латиницей`);
        if (!/^[a-z0-9-]+$/.test(it.audio)) throw new Error(`tverdye-myagkie: audio «${it.audio}» не латиницей`);
        if (seenWords.has(it.word)) throw new Error(`tverdye-myagkie: слово «${it.word}» повторяется`);
        seenWords.add(it.word);
        if (tmExpected(it.word) !== it.answer) {
          throw new Error(`tverdye-myagkie: у слова «${it.word}» ожидался ${tmExpected(it.word)}, а указан ${it.answer}`);
        }
      } else if (it.kind === 'syllable') {
        if (!/^[БВГДЗКЛМНПРСТФХ][АОУЫЭЕЁИЮЯ]$/.test(it.text)) {
          throw new Error(`tverdye-myagkie: слог «${it.text}» не согласный + гласная`);
        }
        if (seenWords.has(it.text)) throw new Error(`tverdye-myagkie: слог «${it.text}» повторяется`);
        seenWords.add(it.text);
        if (tmExpected(it.text) !== it.answer) {
          throw new Error(`tverdye-myagkie: у слога «${it.text}» ожидался ${tmExpected(it.text)}, а указан ${it.answer}`);
        }
      } else {
        throw new Error(`tverdye-myagkie: неизвестный тип задания «${it.kind}»`);
      }
    }
  }
  return TM_SHEETS;
};
