/**
 * «Логопедические кружочки» (2026-12-22): 4 листа по звукам Р, Л, С, Ш из
 * витрины (showcase/src/data/kruzhochki.mjs). Картинки — assets/images/logopediya/kz/.
 * Файл сгенерирован.
 */

export type KzRow = { syllable: string; word: string; img?: number };
export type KzSheet = { slug: string; sound: string; short: string; title: string; note: string; rows: KzRow[] };

const IMG: Record<string, number> = {
  "raketa": require('../../assets/images/logopediya/kz/raketa.webp'),
  "robot": require('../../assets/images/logopediya/kz/robot.webp'),
  "rubashka": require('../../assets/images/logopediya/kz/rubashka.webp'),
  "ryba": require('../../assets/images/logopediya/kz/ryba.webp'),
  "roza": require('../../assets/images/logopediya/kz/roza.webp'),
  "rakushka": require('../../assets/images/logopediya/kz/rakushka.webp'),
  "lampa": require('../../assets/images/logopediya/kz/lampa.webp'),
  "loshad": require('../../assets/images/logopediya/kz/loshad.webp'),
  "lyzhi": require('../../assets/images/logopediya/kz/lyzhi.webp'),
  "lasty": require('../../assets/images/logopediya/kz/lasty.webp'),
  "lodka": require('../../assets/images/logopediya/kz/lodka.webp'),
  "lupa": require('../../assets/images/logopediya/kz/lupa.webp'),
  "sapogi": require('../../assets/images/logopediya/kz/sapogi.webp'),
  "sumka": require('../../assets/images/logopediya/kz/sumka.webp'),
  "sok": require('../../assets/images/logopediya/kz/sok.webp'),
  "sanki": require('../../assets/images/logopediya/kz/sanki.webp'),
  "sunduk": require('../../assets/images/logopediya/kz/sunduk.webp'),
  "sol": require('../../assets/images/logopediya/kz/sol.webp'),
  "shapka": require('../../assets/images/logopediya/kz/shapka.webp'),
  "shuba": require('../../assets/images/logopediya/kz/shuba.webp'),
  "ship": require('../../assets/images/logopediya/kz/ship.webp'),
  "shahmaty": require('../../assets/images/logopediya/kz/shahmaty.webp'),
  "shut": require('../../assets/images/logopediya/kz/shut.webp'),
  "shina": require('../../assets/images/logopediya/kz/shina.webp'),
};

const row = (syllable: string, word: string, name: string): KzRow => ({ syllable, word, img: IMG[name] });

export const KZ_SHEETS: KzSheet[] = [
  {
    slug: "zvuk-r", sound: "Р", short: "Звук Р", title: "Кружочки: звук Р", note: "Слоги РА, РО, РУ, РЫ и слова: ракета, робот, рубашка, рыба, роза, ракушка.",
    rows: [
      row("ра", "ракета", "raketa"),
      row("ро", "робот", "robot"),
      row("ру", "рубашка", "rubashka"),
      row("ры", "рыба", "ryba"),
      row("ро", "роза", "roza"),
      row("ра", "ракушка", "rakushka"),
    ],
  },
  {
    slug: "zvuk-l", sound: "Л", short: "Звук Л", title: "Кружочки: звук Л", note: "Слоги ЛА, ЛО, ЛЫ, ЛУ и слова: лампа, лошадь, лыжи, ласты, лодка, лупа.",
    rows: [
      row("ла", "лампа", "lampa"),
      row("ло", "лошадь", "loshad"),
      row("лы", "лыжи", "lyzhi"),
      row("ла", "ласты", "lasty"),
      row("ло", "лодка", "lodka"),
      row("лу", "лупа", "lupa"),
    ],
  },
  {
    slug: "zvuk-s", sound: "С", short: "Звук С", title: "Кружочки: звук С", note: "Слоги СА, СУ, СО и слова: сапоги, сумка, сок, санки, сундук, соль.",
    rows: [
      row("са", "сапоги", "sapogi"),
      row("су", "сумка", "sumka"),
      row("со", "сок", "sok"),
      row("са", "санки", "sanki"),
      row("су", "сундук", "sunduk"),
      row("со", "соль", "sol"),
    ],
  },
  {
    slug: "zvuk-sh", sound: "Ш", short: "Звук Ш", title: "Кружочки: звук Ш", note: "Слоги ША, ШУ, ШИ и слова: шапка, шуба, шип, шахматы, шут, шина.",
    rows: [
      row("ша", "шапка", "shapka"),
      row("шу", "шуба", "shuba"),
      row("ши", "шип", "ship"),
      row("ша", "шахматы", "shahmaty"),
      row("шу", "шут", "shut"),
      row("ши", "шина", "shina"),
    ],
  },
];
