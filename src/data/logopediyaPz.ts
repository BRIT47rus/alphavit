/**
 * «Определи первый звук» (2026-12-22): 6 листов по 6 карточек из витрины
 * (showcase/src/data/pervyj-zvuk.mjs). Картинки — assets/images/logopediya/pz/.
 * Файл сгенерирован.
 */

export type PzItem = { word: string; letter: string; img?: number; options: string[] };
export type PzSheet = { slug: string; short: string; title: string; note: string; items: PzItem[] };

const IMG: Record<string, number> = {
  "arbuz": require('../../assets/images/logopediya/pz/arbuz.webp'),
  "dom": require('../../assets/images/logopediya/pz/dom.webp'),
  "lisa": require('../../assets/images/logopediya/pz/lisa.webp'),
  "okno": require('../../assets/images/logopediya/pz/okno.webp'),
  "ryba": require('../../assets/images/logopediya/pz/ryba.webp'),
  "utka": require('../../assets/images/logopediya/pz/utka.webp'),
  "grib": require('../../assets/images/logopediya/pz/grib.webp'),
  "zayats": require('../../assets/images/logopediya/pz/zayats.webp'),
  "iva": require('../../assets/images/logopediya/pz/iva.webp'),
  "lug": require('../../assets/images/logopediya/pz/lug.webp'),
  "more": require('../../assets/images/logopediya/pz/more.webp'),
  "pchela": require('../../assets/images/logopediya/pz/pchela.webp'),
  "vorota": require('../../assets/images/logopediya/pz/vorota.webp'),
  "kniga": require('../../assets/images/logopediya/pz/kniga.webp'),
  "nos": require('../../assets/images/logopediya/pz/nos.webp'),
  "sanki": require('../../assets/images/logopediya/pz/sanki.webp'),
  "topor": require('../../assets/images/logopediya/pz/topor.webp'),
  "shapka": require('../../assets/images/logopediya/pz/shapka.webp'),
  "apelsin": require('../../assets/images/logopediya/pz/apelsin.webp'),
  "baraban": require('../../assets/images/logopediya/pz/baraban.webp'),
  "gorod": require('../../assets/images/logopediya/pz/gorod.webp'),
  "lev": require('../../assets/images/logopediya/pz/lev.webp'),
  "ochki": require('../../assets/images/logopediya/pz/ochki.webp'),
  "tsvetok": require('../../assets/images/logopediya/pz/tsvetok.webp'),
  "dynya": require('../../assets/images/logopediya/pz/dynya.webp'),
  "kran": require('../../assets/images/logopediya/pz/kran.webp'),
  "lampa": require('../../assets/images/logopediya/pz/lampa.webp'),
  "pirog": require('../../assets/images/logopediya/pz/pirog.webp'),
  "sobaka": require('../../assets/images/logopediya/pz/sobaka.webp'),
  "halat": require('../../assets/images/logopediya/pz/halat.webp'),
  "arka": require('../../assets/images/logopediya/pz/arka.webp'),
  "lodka": require('../../assets/images/logopediya/pz/lodka.webp'),
  "oblako": require('../../assets/images/logopediya/pz/oblako.webp'),
  "samolyot": require('../../assets/images/logopediya/pz/samolyot.webp'),
  "traktor": require('../../assets/images/logopediya/pz/traktor.webp'),
  "sharf": require('../../assets/images/logopediya/pz/sharf.webp'),
};

const item = (word: string, letter: string, name: string | null, options: string[]): PzItem => ({
  word,
  letter,
  img: name ? IMG[name] : undefined,
  options,
});

export const PZ_SHEETS_DATA: PzSheet[] = [
  {
    slug: "razminka", short: "Разминка", title: "Определи первый звук: разминка", note: "Простые слова: арбуз, дом, лиса, окно, рыба, утка.",
    items: [
      item("Арбуз", "А", "arbuz", ["А","О","Б","К"]),
      item("Дом", "Д", "dom", ["Д","З","М","Т"]),
      item("Лиса", "Л", "lisa", ["Л","М","Р","Ш"]),
      item("Окно", "О", "okno", ["О","У","В","Л"]),
      item("Рыба", "Р", "ryba", ["Р","С","Ц","И"]),
      item("Утка", "У", "utka", ["У","И","Г","М"]),
    ],
  },
  {
    slug: "les-i-priroda", short: "Лес и природа", title: "Определи первый звук: лес и природа", note: "Гриб, заяц, ива, луг, море, пчела.",
    items: [
      item("Гриб", "Г", "grib", ["Г","З","Н","Ц"]),
      item("Заяц", "З", "zayats", ["З","Л","Р","А"]),
      item("Ива", "И", "iva", ["И","В","К","С"]),
      item("Луг", "Л", "lug", ["Л","Н","Т","У"]),
      item("Море", "М", "more", ["М","П","Х","И"]),
      item("Пчела", "П", "pchela", ["П","С","Ш","В"]),
    ],
  },
  {
    slug: "dom-i-ulica", short: "Дом и улица", title: "Определи первый звук: дом и улица", note: "Ворота, книга, нос, санки, топор, шапка.",
    items: [
      item("Ворота", "В", "vorota", ["В","З","П","А"]),
      item("Книга", "К", "kniga", ["К","Н","Х","Б"]),
      item("Нос", "Н", "nos", ["Н","С","А","Д"]),
      item("Санки", "С", "sanki", ["С","Ц","И","Л"]),
      item("Топор", "Т", "topor", ["Т","Ш","Б","М"]),
      item("Шапка", "Ш", "shapka", ["Ш","У","Д","Р"]),
    ],
  },
  {
    slug: "lyubimye-slova", short: "Любимые слова", title: "Определи первый звук: любимые слова", note: "Апельсин, барабан, город, лев, очки, цветок.",
    items: [
      item("Апельсин", "А", "apelsin", ["А","О","Б","К"]),
      item("Барабан", "Б", "baraban", ["Б","В","З","П"]),
      item("Город", "Г", "gorod", ["Г","Д","Л","С"]),
      item("Лев", "Л", "lev", ["Л","М","Р","Ш"]),
      item("Очки", "О", "ochki", ["О","У","В","Л"]),
      item("Цветок", "Ц", "tsvetok", ["Ц","Ш","У","Д"]),
    ],
  },
  {
    slug: "raznye-slova", short: "Разные слова", title: "Определи первый звук: разные слова", note: "Дыня, кран, лампа, пирог, собака, халат.",
    items: [
      item("Дыня", "Д", "dynya", ["Д","К","П","Ш"]),
      item("Кран", "К", "kran", ["К","М","С","О"]),
      item("Лампа", "Л", "lampa", ["Л","Н","Т","У"]),
      item("Пирог", "П", "pirog", ["П","С","Ш","В"]),
      item("Собака", "С", "sobaka", ["С","Х","О","Д"]),
      item("Халат", "Х", "halat", ["Х","Ш","И","К"]),
    ],
  },
  {
    slug: "v-puteshestvii", short: "В путешествии", title: "Определи первый звук: в путешествии", note: "Арка, лодка, облако, самолёт, трактор, шарф.",
    items: [
      item("Арка", "А", "arka", ["А","И","З","С"]),
      item("Лодка", "Л", "lodka", ["Л","П","Ц","В"]),
      item("Облако", "О", "oblako", ["О","Б","К","Т"]),
      item("Самолёт", "С", "samolyot", ["С","Ц","И","Л"]),
      item("Трактор", "Т", "traktor", ["Т","Ш","Б","М"]),
      item("Шарф", "Ш", "sharf", ["Ш","У","Д","Р"]),
    ],
  },
];
