/**
 * «Твёрдый или мягкий?» (2026-12-22): 6 листов из витрины
 * (showcase/src/data/tverdye-myagkie.mjs). Картинки — assets/images/logopediya/tm/.
 * Файл сгенерирован. answer: 'T' — твёрдый, 'M' — мягкий.
 */

export type TmItem = { kind: 'word' | 'syllable'; prompt: string; img?: number; answer: 'T' | 'M' };
export type TmSheet = { slug: string; short: string; title: string; note: string; items: TmItem[] };

const IMG: Record<string, number> = {
  "more": require('../../assets/images/logopediya/tm/more.webp'),
  "medved": require('../../assets/images/logopediya/tm/medved.webp'),
  "meh": require('../../assets/images/logopediya/tm/meh.webp'),
  "lampa": require('../../assets/images/logopediya/tm/lampa.webp'),
  "lev": require('../../assets/images/logopediya/tm/lev.webp'),
  "lisa": require('../../assets/images/logopediya/tm/lisa.webp'),
  "raketa": require('../../assets/images/logopediya/tm/raketa.webp'),
  "ris": require('../../assets/images/logopediya/tm/ris.webp'),
  "reka": require('../../assets/images/logopediya/tm/reka.webp'),
  "kran": require('../../assets/images/logopediya/tm/kran.webp'),
  "kit": require('../../assets/images/logopediya/tm/kit.webp'),
  "kniga": require('../../assets/images/logopediya/tm/kniga.webp'),
  "palto": require('../../assets/images/logopediya/tm/palto.webp'),
  "pirog": require('../../assets/images/logopediya/tm/pirog.webp'),
  "pero": require('../../assets/images/logopediya/tm/pero.webp'),
  "pole": require('../../assets/images/logopediya/tm/pole.webp'),
  "baraban": require('../../assets/images/logopediya/tm/baraban.webp'),
  "bizon": require('../../assets/images/logopediya/tm/bizon.webp'),
  "dom": require('../../assets/images/logopediya/tm/dom.webp'),
  "dynya": require('../../assets/images/logopediya/tm/dynya.webp'),
  "depo": require('../../assets/images/logopediya/tm/depo.webp'),
  "zayats": require('../../assets/images/logopediya/tm/zayats.webp'),
  "zabor": require('../../assets/images/logopediya/tm/zabor.webp'),
  "zima": require('../../assets/images/logopediya/tm/zima.webp'),
  "pion": require('../../assets/images/logopediya/tm/pion.webp'),
  "pismo": require('../../assets/images/logopediya/tm/pismo.webp'),
  "lyon": require('../../assets/images/logopediya/tm/lyon.webp'),
  "lesh": require('../../assets/images/logopediya/tm/lesh.webp'),
  "luna": require('../../assets/images/logopediya/tm/luna.webp'),
  "podarok": require('../../assets/images/logopediya/tm/podarok.webp'),
};

const word = (prompt: string, name: string, answer: 'T' | 'M'): TmItem => ({ kind: 'word', prompt, img: IMG[name], answer });
const syl = (prompt: string, answer: 'T' | 'M'): TmItem => ({ kind: 'syllable', prompt, answer });

export const TM_SHEETS_DATA: TmSheet[] = [
  {
    slug: "pary-m-i-l", short: "Пары М и Л", title: "Твёрдый или мягкий: пары М и Л", note: "Море, медведь, мех, лампа, лев, лиса.",
    items: [
      word("Море", "more", "T"),
      word("Медведь", "medved", "M"),
      word("Мех", "meh", "M"),
      word("Лампа", "lampa", "T"),
      word("Лев", "lev", "M"),
      word("Лиса", "lisa", "M"),
    ],
  },
  {
    slug: "pary-r-i-k", short: "Пары Р и К", title: "Твёрдый или мягкий: пары Р и К", note: "Ракета, рис, река, кран, кит, книга.",
    items: [
      word("Ракета", "raketa", "T"),
      word("Рис", "ris", "M"),
      word("Река", "reka", "M"),
      word("Кран", "kran", "T"),
      word("Кит", "kit", "M"),
      word("Книга", "kniga", "T"),
    ],
  },
  {
    slug: "pary-p-i-b", short: "Пары П и Б", title: "Твёрдый или мягкий: пары П и Б", note: "Пальто, пирог, перо, поле, барабан, бизон.",
    items: [
      word("Пальто", "palto", "T"),
      word("Пирог", "pirog", "M"),
      word("Перо", "pero", "M"),
      word("Поле", "pole", "T"),
      word("Барабан", "baraban", "T"),
      word("Бизон", "bizon", "M"),
    ],
  },
  {
    slug: "pary-d-i-z", short: "Пары Д и З", title: "Твёрдый или мягкий: пары Д и З", note: "Дом, дыня, депо, заяц, забор, зима.",
    items: [
      word("Дом", "dom", "T"),
      word("Дыня", "dynya", "T"),
      word("Депо", "depo", "M"),
      word("Заяц", "zayats", "T"),
      word("Забор", "zabor", "T"),
      word("Зима", "zima", "M"),
    ],
  },
  {
    slug: "povtorenie", short: "Повторение", title: "Твёрдый или мягкий: повторение", note: "Пион, письмо, лён, лещ, луна, подарок.",
    items: [
      word("Пион", "pion", "M"),
      word("Письмо", "pismo", "M"),
      word("Лён", "lyon", "M"),
      word("Лещ", "lesh", "M"),
      word("Луна", "luna", "T"),
      word("Подарок", "podarok", "T"),
    ],
  },
  {
    slug: "slogi-bliznecy", short: "Слоги-близнецы", title: "Твёрдый или мягкий: слоги-близнецы", note: "Прочитай слог и отметь: согласный твёрдый или мягкий? 12 слогов.",
    items: [
      syl("МА", "T"),
      syl("МЯ", "M"),
      syl("ЛО", "T"),
      syl("ЛЁ", "M"),
      syl("НУ", "T"),
      syl("НЮ", "M"),
      syl("РА", "T"),
      syl("РЯ", "M"),
      syl("СЫ", "T"),
      syl("СИ", "M"),
      syl("ТО", "T"),
      syl("ТЁ", "M"),
    ],
  },
];
