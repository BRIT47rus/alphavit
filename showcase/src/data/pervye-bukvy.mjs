/**
 * «Секретный пароль из первых букв» (/pechat/parol-iz-pervyh-bukv/):
 * 9 листов × 6 заданий.
 *
 * Задание: назвать предметы на картинках, взять первую букву каждого слова
 * и собрать из них новое слово: Санки, Нос, Ель, Гриб → СНЕГ. Буквы строго
 * различаются: Ё и Е — разные буквы (поэтому в ВЕТЕР вторая Е — «Еда», а не
 * «Ёжик»). Подобраны однозначные картинки: «Избушка» вместо плюшевого мишки
 * для буквы И, «Окно/Очки» вместо похожей на пчелу осы для буквы О.
 *
 * Поля слова:
 *   w     — слово на картинке (имя для озвучки и подсказки);
 *   slug  — имя файла картинки (ищется в src/assets/pervye-bukvy, затем в
 *           src/assets/paroli и src/assets/volshebnaya-bukva) и озвучки
 *           showcase/src/assets/audio/words/<audio>.mp3;
 *   emoji — картинка-заглушка, если файла нет;
 *   audio — имя записи, если отличается от slug (Ёлка -> elka,
 *           Самолёт -> samolet, Цветок -> cvetok, Заяц -> zayaz).
 *
 * Задание: { answer, clues: [word, ...] }, где первые буквы слов по порядку
 * совпадают с answer. Для печати используются уменьшенные копии 256×256 из
 * src/assets/pervye-bukvy/print/<slug>.webp (если файла нет — оригинал).
 */

const clue = (w, slug, emoji, audio = slug) => ({ w, slug, emoji, audio });
const puzzle = (answer, clues) => ({ answer, clues });

const ARKA = clue('Арка', 'arka', '🏛️');
const ARA = clue('Ара', 'ara', '🦜');
const ARBUZ = clue('Арбуз', 'arbuz', '🍉');
const ANANAS = clue('Ананас', 'ananas', '🍍');
const APELSIN = clue('Апельсин', 'apelsin', '🍊');
const BARABAN = clue('Барабан', 'baraban', '🥁');
const BIZON = clue('Бизон', 'bizon', '🦬');
const VOROTA = clue('Ворота', 'vorota', '⛩️');
const VAREZHKI = clue('Варежки', 'varezhki', '🧤');
const GORA = clue('Гора', 'gora', '⛰️');
const GRIB = clue('Гриб', 'grib', '🍄');
const GORKA = clue('Горка', 'gorka', '🛝');
const DEPO = clue('Депо', 'depo', '🚉');
const DYNYA = clue('Дыня', 'dynya', '🍈');
const DOM = clue('Дом', 'dom', '🏠');
const EDA = clue('Еда', 'eda', '🍲');
const EL = clue('Ель', 'el', '🌲');
const YOLKA = clue('Ёлка', 'yolka', '🎄', 'elka');
const ZABOR = clue('Забор', 'zabor', '🚧');
const ZIMA = clue('Зима', 'zima', '❄️');
const ZAYATS = clue('Заяц', 'zayats', '🐇', 'zayaz');
const IVA = clue('Ива', 'iva', '🌳');
const IZBUSHKA = clue('Избушка', 'izbushka', '🏚️');
const KNIGA = clue('Книга', 'kniga', '📖');
const KRAN = clue('Кран', 'kran', '🚰');
const KLAD = clue('Клад', 'klad', '💰');
const KOT = clue('Кот', 'kot', '🐱');
const KON = clue('Конь', 'kon', '🐴');
const LAMPA = clue('Лампа', 'lampa', '💡');
const LISA = clue('Лиса', 'lisa', '🦊');
const LOPATA = clue('Лопата', 'lopata', '⛏️');
const LUG = clue('Луг', 'lug', '🌼');
const LEV = clue('Лев', 'lev', '🦁');
const LYZHI = clue('Лыжи', 'lyzhi', '🎿');
const MORE = clue('Море', 'more', '🌊');
const MEDVED = clue('Медведь', 'medved', '🐻');
const NOS = clue('Нос', 'nos', '👃');
const OKNO = clue('Окно', 'okno', '🪟');
const OCHKI = clue('Очки', 'ochki', '👓');
const OBLAKO = clue('Облако', 'oblako', '☁️');
const PCHELA = clue('Пчела', 'pchela', '🐝');
const PERO = clue('Перо', 'pero', '🪶');
const PIROG = clue('Пирог', 'pirog', '🥧');
const POLE = clue('Поле', 'pole', '🏞️');
const PODAROK = clue('Подарок', 'podarok', '🎁');
const RYBA = clue('Рыба', 'ryba', '🐟');
const RYS = clue('Рысь', 'rys', '🐆');
const SAMOLYOT = clue('Самолёт', 'samolyot', '✈️', 'samolet');
const SAMOVAR = clue('Самовар', 'samovar', '🫖');
const SOBAKA = clue('Собака', 'sobaka', '🐶');
const SVECHA = clue('Свеча', 'svecha', '🕯️');
const SANKI = clue('Санки', 'sanki', '🛷');
const TOPOR = clue('Топор', 'topor', '🪓');
const TRAVA = clue('Трава', 'trava', '🌿');
const TORT = clue('Торт', 'tort', '🎂');
const UZH = clue('Уж', 'uzh', '🐍');
const UTKA = clue('Утка', 'utka', '🦆');
const HALAT = clue('Халат', 'halat', '🥋');
const TSVETOK = clue('Цветок', 'tsvetok', '🌸', 'cvetok');
const SHARF = clue('Шарф', 'sharf', '🧣');
const YABLOKO = clue('Яблоко', 'yabloko', '🍎');

export const PERVYE_BUKVY = [
  {
    slug: 'vypusk-1',
    title: 'Секретный пароль из первых букв: выпуск 1',
    short: 'Выпуск 1',
    note: 'Зимний выпуск: снег, лёд, шапка, зима, ветер, горка.',
    items: [
      puzzle('СНЕГ', [SANKI, NOS, EL, GRIB]),
      puzzle('ЛЁД', [LYZHI, YOLKA, DOM]),
      puzzle('ШАПКА', [SHARF, ARBUZ, PODAROK, KOT, ANANAS]),
      puzzle('ЗИМА', [ZAYATS, IZBUSHKA, MEDVED, APELSIN]),
      puzzle('ВЕТЕР', [VAREZHKI, EDA, TORT, EL, RYBA]),
      puzzle('ГОРКА', [GORKA, OBLAKO, RYS, KON, ARKA]),
    ],
  },
  {
    slug: 'vypusk-2',
    title: 'Секретный пароль из первых букв: выпуск 2',
    short: 'Выпуск 2',
    note: 'Звери: кот, лев, слон, крот, лиса, тигр.',
    items: [
      puzzle('КОТ', [KNIGA, OCHKI, TOPOR]),
      puzzle('ЛЕВ', [LAMPA, EL, VOROTA]),
      puzzle('СЛОН', [SANKI, LISA, OKNO, NOS]),
      puzzle('КРОТ', [KLAD, RYBA, OKNO, TORT]),
      puzzle('ЛИСА', [LUG, IVA, SVECHA, ARKA]),
      puzzle('ТИГР', [TRAVA, IVA, GORA, RYBA]),
    ],
  },
  {
    slug: 'vypusk-3',
    title: 'Секретный пароль из первых букв: выпуск 3',
    short: 'Выпуск 3',
    note: 'Природа: лес, гора, река, поле, море, луг.',
    items: [
      puzzle('ЛЕС', [LISA, EL, SOBAKA]),
      puzzle('ГОРА', [GRIB, OKNO, RYBA, ARKA]),
      puzzle('РЕКА', [clue('Роза', 'roza', '🌹'), EL, KOT, ARKA]),
      puzzle('ПОЛЕ', [PCHELA, OKNO, LAMPA, EL]),
      puzzle('МОРЕ', [MEDVED, OCHKI, RYBA, EDA]),
      puzzle('ЛУГ', [LISA, UTKA, GORA]),
    ],
  },
  {
    slug: 'vypusk-4',
    title: 'Секретный пароль из первых букв: выпуск 4',
    short: 'Выпуск 4',
    note: 'Дом и вещи: дом, окно, стол, лампа, шар, диван.',
    items: [
      puzzle('ДОМ', [DYNYA, OKNO, MORE]),
      puzzle('ОКНО', [OCHKI, KOT, NOS, OKNO]),
      puzzle('СТОЛ', [SVECHA, TOPOR, OKNO, LISA]),
      puzzle('ЛАМПА', [LISA, ARKA, MORE, PIROG, ARA]),
      puzzle('ШАР', [SHARF, ARBUZ, RYBA]),
      puzzle('ДИВАН', [DYNYA, IVA, VOROTA, ARKA, NOS]),
    ],
  },
  {
    slug: 'vypusk-5',
    title: 'Секретный пароль из первых букв: выпуск 5',
    short: 'Выпуск 5',
    note: 'Еда: суп, каша, пирог, салат, плов, уха.',
    items: [
      puzzle('СУП', [SVECHA, UTKA, PIROG]),
      puzzle('КАША', [KOT, ARKA, SHARF, ARA]),
      puzzle('ПИРОГ', [PCHELA, IVA, RYBA, OKNO, GORA]),
      puzzle('САЛАТ', [SAMOVAR, ANANAS, LOPATA, ARBUZ, TORT]),
      puzzle('ПЛОВ', [PIROG, LISA, OKNO, VOROTA]),
      puzzle('УХА', [UTKA, HALAT, ARKA]),
    ],
  },
  {
    slug: 'vypusk-6',
    title: 'Секретный пароль из первых букв: выпуск 6',
    short: 'Выпуск 6',
    note: 'Лесные жители: волк, бобр, барс, коза, заяц, кит.',
    items: [
      puzzle('ВОЛК', [VAREZHKI, OKNO, LISA, KOT]),
      puzzle('БОБР', [BARABAN, OKNO, BIZON, RYBA]),
      puzzle('БАРС', [BIZON, ARKA, RYBA, SANKI]),
      puzzle('КОЗА', [KRAN, OKNO, ZAYATS, ARBUZ]),
      puzzle('ЗАЯЦ', [ZABOR, ARKA, YABLOKO, TSVETOK]),
      puzzle('КИТ', [KLAD, IVA, TORT]),
    ],
  },
  {
    slug: 'vypusk-7',
    title: 'Секретный пароль из первых букв: выпуск 7',
    short: 'Выпуск 7',
    note: 'Птицы и насекомые: оса, утка, сова, аист, птица, орёл.',
    items: [
      puzzle('ОСА', [OCHKI, SVECHA, ARKA]),
      puzzle('УТКА', [UZH, TOPOR, KOT, ARKA]),
      puzzle('СОВА', [SOBAKA, OKNO, VOROTA, ARKA]),
      puzzle('АИСТ', [ARA, IVA, SAMOLYOT, TOPOR]),
      puzzle('ПТИЦА', [PIROG, TOPOR, IVA, TSVETOK, ARKA]),
      puzzle('ОРЁЛ', [OKNO, RYBA, YOLKA, LISA]),
    ],
  },
  {
    slug: 'vypusk-8',
    title: 'Секретный пароль из первых букв: выпуск 8',
    short: 'Выпуск 8',
    note: 'Транспорт: поезд, метро, такси, кран, лодка, санки.',
    items: [
      puzzle('ПОЕЗД', [PCHELA, OKNO, EL, ZIMA, DOM]),
      puzzle('МЕТРО', [MEDVED, EDA, TRAVA, RYBA, OKNO]),
      puzzle('ТАКСИ', [TOPOR, ARKA, KOT, SVECHA, IVA]),
      puzzle('КРАН', [KNIGA, RYBA, ARKA, NOS]),
      puzzle('ЛОДКА', [LISA, OKNO, DOM, KOT, ARKA]),
      puzzle('САНКИ', [SOBAKA, ARA, NOS, KRAN, IVA]),
    ],
  },
  {
    slug: 'vypusk-9',
    title: 'Секретный пароль из первых букв: выпуск 9',
    short: 'Выпуск 9',
    note: 'Школа и буквы: книга, урок, перо, буква, парта, мел.',
    items: [
      puzzle('КНИГА', [KRAN, NOS, IVA, GORA, ARKA]),
      puzzle('УРОК', [UTKA, RYBA, OKNO, KNIGA]),
      puzzle('ПЕРО', [PCHELA, EL, RYBA, OKNO]),
      puzzle('БУКВА', [BIZON, UZH, KOT, VOROTA, ARKA]),
      puzzle('ПАРТА', [PIROG, ARKA, RYBA, TOPOR, ANANAS]),
      puzzle('МЕЛ', [MORE, EL, LISA]),
    ],
  },
];

/** Проверка данных при сборке: первые буквы слов дают ответ, ответ заглавными. */
export const validatePervyeBukvy = () => {
  const seenAnswers = new Set();
  for (const sheet of PERVYE_BUKVY) {
    if (!sheet.items.length) throw new Error(`pervye-bukvy: пустой лист ${sheet.slug}`);
    for (const item of sheet.items) {
      if (!/^[А-ЯЁ]+$/.test(item.answer)) {
        throw new Error(`pervye-bukvy: ответ «${item.answer}» не заглавными буквами`);
      }
      if (seenAnswers.has(item.answer)) {
        throw new Error(`pervye-bukvy: ответ «${item.answer}» повторяется`);
      }
      seenAnswers.add(item.answer);
      const got = item.clues.map((c) => c.w[0].toUpperCase()).join('');
      if (got !== item.answer) {
        throw new Error(
          `pervye-bukvy: ${item.clues.map((c) => c.w).join(', ')} даёт «${got}», а не «${item.answer}»`,
        );
      }
      const slugsInRow = new Set();
      for (const c of item.clues) {
        if (slugsInRow.has(c.slug)) {
          throw new Error(`pervye-bukvy: картинка «${c.w}» повторяется в задании «${item.answer}»`);
        }
        slugsInRow.add(c.slug);
      }
    }
  }
  return seenAnswers;
};
