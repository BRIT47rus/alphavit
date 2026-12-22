/**
 * «Пароль из первых букв» и «Пароль из слогов» (2026-12-22): данные
 * выпусков из витрины (showcase/src/data/pervye-bukvy.mjs и paroli.mjs).
 * Картинки — assets/images/logopediya/parol/. Файл сгенерирован.
 */

export type ParolWord = { w: string; emoji: string; img?: number; syl?: string[] };
export type ParolFirstItem = { answer: string; clues: ParolWord[] };
export type ParolSyllableItem = { answer: string; a: ParolWord; b: ParolWord };
export type ParolSheet<T> = { slug: string; title: string; short: string; note: string; items: T[] };

const IMG: Record<string, number> = {
  "pervye-bukvy-sanki": require('../../assets/images/logopediya/parol/pervye-bukvy-sanki.webp'),
  "pervye-bukvy-nos": require('../../assets/images/logopediya/parol/pervye-bukvy-nos.webp'),
  "volshebnaya-bukva-el": require('../../assets/images/logopediya/parol/volshebnaya-bukva-el.webp'),
  "pervye-bukvy-grib": require('../../assets/images/logopediya/parol/pervye-bukvy-grib.webp'),
  "pervye-bukvy-lyzhi": require('../../assets/images/logopediya/parol/pervye-bukvy-lyzhi.webp'),
  "pervye-bukvy-yolka": require('../../assets/images/logopediya/parol/pervye-bukvy-yolka.webp'),
  "pervye-bukvy-dom": require('../../assets/images/logopediya/parol/pervye-bukvy-dom.webp'),
  "pervye-bukvy-sharf": require('../../assets/images/logopediya/parol/pervye-bukvy-sharf.webp'),
  "pervye-bukvy-arbuz": require('../../assets/images/logopediya/parol/pervye-bukvy-arbuz.webp'),
  "pervye-bukvy-podarok": require('../../assets/images/logopediya/parol/pervye-bukvy-podarok.webp'),
  "volshebnaya-bukva-kot": require('../../assets/images/logopediya/parol/volshebnaya-bukva-kot.webp'),
  "pervye-bukvy-ananas": require('../../assets/images/logopediya/parol/pervye-bukvy-ananas.webp'),
  "pervye-bukvy-zayats": require('../../assets/images/logopediya/parol/pervye-bukvy-zayats.webp'),
  "pervye-bukvy-izbushka": require('../../assets/images/logopediya/parol/pervye-bukvy-izbushka.webp'),
  "pervye-bukvy-medved": require('../../assets/images/logopediya/parol/pervye-bukvy-medved.webp'),
  "pervye-bukvy-apelsin": require('../../assets/images/logopediya/parol/pervye-bukvy-apelsin.webp'),
  "pervye-bukvy-varezhki": require('../../assets/images/logopediya/parol/pervye-bukvy-varezhki.webp'),
  "paroli-eda": require('../../assets/images/logopediya/parol/paroli-eda.webp'),
  "pervye-bukvy-tort": require('../../assets/images/logopediya/parol/pervye-bukvy-tort.webp'),
  "paroli-ryba": require('../../assets/images/logopediya/parol/paroli-ryba.webp'),
  "pervye-bukvy-gorka": require('../../assets/images/logopediya/parol/pervye-bukvy-gorka.webp'),
  "pervye-bukvy-oblako": require('../../assets/images/logopediya/parol/pervye-bukvy-oblako.webp'),
  "pervye-bukvy-rys": require('../../assets/images/logopediya/parol/pervye-bukvy-rys.webp'),
  "pervye-bukvy-kon": require('../../assets/images/logopediya/parol/pervye-bukvy-kon.webp'),
  "volshebnaya-bukva-arka": require('../../assets/images/logopediya/parol/volshebnaya-bukva-arka.webp'),
  "paroli-kniga": require('../../assets/images/logopediya/parol/paroli-kniga.webp'),
  "volshebnaya-bukva-ochki": require('../../assets/images/logopediya/parol/volshebnaya-bukva-ochki.webp'),
  "paroli-topor": require('../../assets/images/logopediya/parol/paroli-topor.webp'),
  "paroli-lampa": require('../../assets/images/logopediya/parol/paroli-lampa.webp'),
  "paroli-vorota": require('../../assets/images/logopediya/parol/paroli-vorota.webp'),
  "paroli-lisa": require('../../assets/images/logopediya/parol/paroli-lisa.webp'),
  "paroli-okno": require('../../assets/images/logopediya/parol/paroli-okno.webp'),
  "volshebnaya-bukva-klad": require('../../assets/images/logopediya/parol/volshebnaya-bukva-klad.webp'),
  "volshebnaya-bukva-lug": require('../../assets/images/logopediya/parol/volshebnaya-bukva-lug.webp'),
  "volshebnaya-bukva-iva": require('../../assets/images/logopediya/parol/volshebnaya-bukva-iva.webp'),
  "paroli-svecha": require('../../assets/images/logopediya/parol/paroli-svecha.webp'),
  "paroli-trava": require('../../assets/images/logopediya/parol/paroli-trava.webp'),
  "paroli-gora": require('../../assets/images/logopediya/parol/paroli-gora.webp'),
  "paroli-sobaka": require('../../assets/images/logopediya/parol/paroli-sobaka.webp'),
  "volshebnaya-bukva-roza": require('../../assets/images/logopediya/parol/volshebnaya-bukva-roza.webp'),
  "paroli-pchela": require('../../assets/images/logopediya/parol/paroli-pchela.webp'),
  "volshebnaya-bukva-utka": require('../../assets/images/logopediya/parol/volshebnaya-bukva-utka.webp'),
  "paroli-dynya": require('../../assets/images/logopediya/parol/paroli-dynya.webp'),
  "paroli-more": require('../../assets/images/logopediya/parol/paroli-more.webp'),
  "paroli-pirog": require('../../assets/images/logopediya/parol/paroli-pirog.webp'),
  "volshebnaya-bukva-ara": require('../../assets/images/logopediya/parol/volshebnaya-bukva-ara.webp'),
  "paroli-samovar": require('../../assets/images/logopediya/parol/paroli-samovar.webp'),
  "paroli-lopata": require('../../assets/images/logopediya/parol/paroli-lopata.webp'),
  "paroli-halat": require('../../assets/images/logopediya/parol/paroli-halat.webp'),
  "paroli-baraban": require('../../assets/images/logopediya/parol/paroli-baraban.webp'),
  "paroli-bizon": require('../../assets/images/logopediya/parol/paroli-bizon.webp'),
  "volshebnaya-bukva-kran": require('../../assets/images/logopediya/parol/volshebnaya-bukva-kran.webp'),
  "paroli-zabor": require('../../assets/images/logopediya/parol/paroli-zabor.webp'),
  "paroli-yabloko": require('../../assets/images/logopediya/parol/paroli-yabloko.webp'),
  "paroli-tsvetok": require('../../assets/images/logopediya/parol/paroli-tsvetok.webp'),
  "volshebnaya-bukva-uzh": require('../../assets/images/logopediya/parol/volshebnaya-bukva-uzh.webp'),
  "paroli-samolyot": require('../../assets/images/logopediya/parol/paroli-samolyot.webp'),
  "paroli-zima": require('../../assets/images/logopediya/parol/paroli-zima.webp'),
  "paroli-korova": require('../../assets/images/logopediya/parol/paroli-korova.webp'),
  "paroli-grusha": require('../../assets/images/logopediya/parol/paroli-grusha.webp'),
  "paroli-strekoza": require('../../assets/images/logopediya/parol/paroli-strekoza.webp'),
  "paroli-pero": require('../../assets/images/logopediya/parol/paroli-pero.webp'),
  "paroli-kolosok": require('../../assets/images/logopediya/parol/paroli-kolosok.webp'),
  "paroli-pole": require('../../assets/images/logopediya/parol/paroli-pole.webp'),
  "paroli-palto": require('../../assets/images/logopediya/parol/paroli-palto.webp'),
  "paroli-krysha": require('../../assets/images/logopediya/parol/paroli-krysha.webp'),
  "paroli-luna": require('../../assets/images/logopediya/parol/paroli-luna.webp'),
  "paroli-ogorod": require('../../assets/images/logopediya/parol/paroli-ogorod.webp'),
  "paroli-pylesos": require('../../assets/images/logopediya/parol/paroli-pylesos.webp'),
  "paroli-ruka": require('../../assets/images/logopediya/parol/paroli-ruka.webp'),
  "paroli-igra": require('../../assets/images/logopediya/parol/paroli-igra.webp'),
  "paroli-koleso": require('../../assets/images/logopediya/parol/paroli-koleso.webp'),
  "paroli-gory": require('../../assets/images/logopediya/parol/paroli-gory.webp'),
  "paroli-tsvety": require('../../assets/images/logopediya/parol/paroli-tsvety.webp'),
  "paroli-depo": require('../../assets/images/logopediya/parol/paroli-depo.webp'),
  "paroli-pismo": require('../../assets/images/logopediya/parol/paroli-pismo.webp'),
  "paroli-traktor": require('../../assets/images/logopediya/parol/paroli-traktor.webp'),
  "paroli-poni": require('../../assets/images/logopediya/parol/paroli-poni.webp'),
};

const img = (name: string | null): number | undefined => (name ? IMG[name] : undefined);

const W = (w: string, emoji: string, imgName: string | null, syl?: string[]): ParolWord =>
  ({ w, emoji, img: img(imgName), syl });

export const PAROL_FIRST_SHEETS: ParolSheet<ParolFirstItem>[] = [
  {
    "slug": "vypusk-1",
    "title": "Секретный пароль из первых букв: выпуск 1",
    "short": "Выпуск 1",
    "note": "Зимний выпуск: снег, лёд, шапка, зима, ветер, горка.",
    "items": [
      {
        "answer": "СНЕГ",
        "clues": [
          W("Санки", "🛷", "pervye-bukvy-sanki"),
          W("Нос", "👃", "pervye-bukvy-nos"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Гриб", "🍄", "pervye-bukvy-grib")
        ]
      },
      {
        "answer": "ЛЁД",
        "clues": [
          W("Лыжи", "🎿", "pervye-bukvy-lyzhi"),
          W("Ёлка", "🎄", "pervye-bukvy-yolka"),
          W("Дом", "🏠", "pervye-bukvy-dom")
        ]
      },
      {
        "answer": "ШАПКА",
        "clues": [
          W("Шарф", "🧣", "pervye-bukvy-sharf"),
          W("Арбуз", "🍉", "pervye-bukvy-arbuz"),
          W("Подарок", "🎁", "pervye-bukvy-podarok"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Ананас", "🍍", "pervye-bukvy-ananas")
        ]
      },
      {
        "answer": "ЗИМА",
        "clues": [
          W("Заяц", "🐇", "pervye-bukvy-zayats"),
          W("Избушка", "🏚️", "pervye-bukvy-izbushka"),
          W("Медведь", "🐻", "pervye-bukvy-medved"),
          W("Апельсин", "🍊", "pervye-bukvy-apelsin")
        ]
      },
      {
        "answer": "ВЕТЕР",
        "clues": [
          W("Варежки", "🧤", "pervye-bukvy-varezhki"),
          W("Еда", "🍲", "paroli-eda"),
          W("Торт", "🎂", "pervye-bukvy-tort"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Рыба", "🐟", "paroli-ryba")
        ]
      },
      {
        "answer": "ГОРКА",
        "clues": [
          W("Горка", "🛝", "pervye-bukvy-gorka"),
          W("Облако", "☁️", "pervye-bukvy-oblako"),
          W("Рысь", "🐆", "pervye-bukvy-rys"),
          W("Конь", "🐴", "pervye-bukvy-kon"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-2",
    "title": "Секретный пароль из первых букв: выпуск 2",
    "short": "Выпуск 2",
    "note": "Звери: кот, лев, слон, крот, лиса, тигр.",
    "items": [
      {
        "answer": "КОТ",
        "clues": [
          W("Книга", "📖", "paroli-kniga"),
          W("Очки", "👓", "volshebnaya-bukva-ochki"),
          W("Топор", "🪓", "paroli-topor")
        ]
      },
      {
        "answer": "ЛЕВ",
        "clues": [
          W("Лампа", "💡", "paroli-lampa"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Ворота", "⛩️", "paroli-vorota")
        ]
      },
      {
        "answer": "СЛОН",
        "clues": [
          W("Санки", "🛷", "pervye-bukvy-sanki"),
          W("Лиса", "🦊", "paroli-lisa"),
          W("Окно", "🪟", "paroli-okno"),
          W("Нос", "👃", "pervye-bukvy-nos")
        ]
      },
      {
        "answer": "КРОТ",
        "clues": [
          W("Клад", "💰", "volshebnaya-bukva-klad"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Окно", "🪟", "paroli-okno"),
          W("Торт", "🎂", "pervye-bukvy-tort")
        ]
      },
      {
        "answer": "ЛИСА",
        "clues": [
          W("Луг", "🌼", "volshebnaya-bukva-lug"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Свеча", "🕯️", "paroli-svecha"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "ТИГР",
        "clues": [
          W("Трава", "🌿", "paroli-trava"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Гора", "⛰️", "paroli-gora"),
          W("Рыба", "🐟", "paroli-ryba")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-3",
    "title": "Секретный пароль из первых букв: выпуск 3",
    "short": "Выпуск 3",
    "note": "Природа: лес, гора, река, поле, море, луг.",
    "items": [
      {
        "answer": "ЛЕС",
        "clues": [
          W("Лиса", "🦊", "paroli-lisa"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Собака", "🐶", "paroli-sobaka")
        ]
      },
      {
        "answer": "ГОРА",
        "clues": [
          W("Гриб", "🍄", "pervye-bukvy-grib"),
          W("Окно", "🪟", "paroli-okno"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "РЕКА",
        "clues": [
          W("Роза", "🌹", "volshebnaya-bukva-roza"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "ПОЛЕ",
        "clues": [
          W("Пчела", "🐝", "paroli-pchela"),
          W("Окно", "🪟", "paroli-okno"),
          W("Лампа", "💡", "paroli-lampa"),
          W("Ель", "🌲", "volshebnaya-bukva-el")
        ]
      },
      {
        "answer": "МОРЕ",
        "clues": [
          W("Медведь", "🐻", "pervye-bukvy-medved"),
          W("Очки", "👓", "volshebnaya-bukva-ochki"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Еда", "🍲", "paroli-eda")
        ]
      },
      {
        "answer": "ЛУГ",
        "clues": [
          W("Лиса", "🦊", "paroli-lisa"),
          W("Утка", "🦆", "volshebnaya-bukva-utka"),
          W("Гора", "⛰️", "paroli-gora")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-4",
    "title": "Секретный пароль из первых букв: выпуск 4",
    "short": "Выпуск 4",
    "note": "Дом и вещи: дом, окно, стол, лампа, шар, диван.",
    "items": [
      {
        "answer": "ДОМ",
        "clues": [
          W("Дыня", "🍈", "paroli-dynya"),
          W("Окно", "🪟", "paroli-okno"),
          W("Море", "🌊", "paroli-more")
        ]
      },
      {
        "answer": "ОКНО",
        "clues": [
          W("Очки", "👓", "volshebnaya-bukva-ochki"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Нос", "👃", "pervye-bukvy-nos"),
          W("Окно", "🪟", "paroli-okno")
        ]
      },
      {
        "answer": "СТОЛ",
        "clues": [
          W("Свеча", "🕯️", "paroli-svecha"),
          W("Топор", "🪓", "paroli-topor"),
          W("Окно", "🪟", "paroli-okno"),
          W("Лиса", "🦊", "paroli-lisa")
        ]
      },
      {
        "answer": "ЛАМПА",
        "clues": [
          W("Лиса", "🦊", "paroli-lisa"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Море", "🌊", "paroli-more"),
          W("Пирог", "🥧", "paroli-pirog"),
          W("Ара", "🦜", "volshebnaya-bukva-ara")
        ]
      },
      {
        "answer": "ШАР",
        "clues": [
          W("Шарф", "🧣", "pervye-bukvy-sharf"),
          W("Арбуз", "🍉", "pervye-bukvy-arbuz"),
          W("Рыба", "🐟", "paroli-ryba")
        ]
      },
      {
        "answer": "ДИВАН",
        "clues": [
          W("Дыня", "🍈", "paroli-dynya"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Ворота", "⛩️", "paroli-vorota"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Нос", "👃", "pervye-bukvy-nos")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-5",
    "title": "Секретный пароль из первых букв: выпуск 5",
    "short": "Выпуск 5",
    "note": "Еда: суп, каша, пирог, салат, плов, уха.",
    "items": [
      {
        "answer": "СУП",
        "clues": [
          W("Свеча", "🕯️", "paroli-svecha"),
          W("Утка", "🦆", "volshebnaya-bukva-utka"),
          W("Пирог", "🥧", "paroli-pirog")
        ]
      },
      {
        "answer": "КАША",
        "clues": [
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Шарф", "🧣", "pervye-bukvy-sharf"),
          W("Ара", "🦜", "volshebnaya-bukva-ara")
        ]
      },
      {
        "answer": "ПИРОГ",
        "clues": [
          W("Пчела", "🐝", "paroli-pchela"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Окно", "🪟", "paroli-okno"),
          W("Гора", "⛰️", "paroli-gora")
        ]
      },
      {
        "answer": "САЛАТ",
        "clues": [
          W("Самовар", "🫖", "paroli-samovar"),
          W("Ананас", "🍍", "pervye-bukvy-ananas"),
          W("Лопата", "⛏️", "paroli-lopata"),
          W("Арбуз", "🍉", "pervye-bukvy-arbuz"),
          W("Торт", "🎂", "pervye-bukvy-tort")
        ]
      },
      {
        "answer": "ПЛОВ",
        "clues": [
          W("Пирог", "🥧", "paroli-pirog"),
          W("Лиса", "🦊", "paroli-lisa"),
          W("Окно", "🪟", "paroli-okno"),
          W("Ворота", "⛩️", "paroli-vorota")
        ]
      },
      {
        "answer": "УХА",
        "clues": [
          W("Утка", "🦆", "volshebnaya-bukva-utka"),
          W("Халат", "🥋", "paroli-halat"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-6",
    "title": "Секретный пароль из первых букв: выпуск 6",
    "short": "Выпуск 6",
    "note": "Лесные жители: волк, бобр, барс, коза, заяц, кит.",
    "items": [
      {
        "answer": "ВОЛК",
        "clues": [
          W("Варежки", "🧤", "pervye-bukvy-varezhki"),
          W("Окно", "🪟", "paroli-okno"),
          W("Лиса", "🦊", "paroli-lisa"),
          W("Кот", "🐱", "volshebnaya-bukva-kot")
        ]
      },
      {
        "answer": "БОБР",
        "clues": [
          W("Барабан", "🥁", "paroli-baraban"),
          W("Окно", "🪟", "paroli-okno"),
          W("Бизон", "🦬", "paroli-bizon"),
          W("Рыба", "🐟", "paroli-ryba")
        ]
      },
      {
        "answer": "БАРС",
        "clues": [
          W("Бизон", "🦬", "paroli-bizon"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Санки", "🛷", "pervye-bukvy-sanki")
        ]
      },
      {
        "answer": "КОЗА",
        "clues": [
          W("Кран", "🚰", "volshebnaya-bukva-kran"),
          W("Окно", "🪟", "paroli-okno"),
          W("Заяц", "🐇", "pervye-bukvy-zayats"),
          W("Арбуз", "🍉", "pervye-bukvy-arbuz")
        ]
      },
      {
        "answer": "ЗАЯЦ",
        "clues": [
          W("Забор", "🚧", "paroli-zabor"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Яблоко", "🍎", "paroli-yabloko"),
          W("Цветок", "🌸", "paroli-tsvetok")
        ]
      },
      {
        "answer": "КИТ",
        "clues": [
          W("Клад", "💰", "volshebnaya-bukva-klad"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Торт", "🎂", "pervye-bukvy-tort")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-7",
    "title": "Секретный пароль из первых букв: выпуск 7",
    "short": "Выпуск 7",
    "note": "Птицы и насекомые: оса, утка, сова, аист, птица, орёл.",
    "items": [
      {
        "answer": "ОСА",
        "clues": [
          W("Очки", "👓", "volshebnaya-bukva-ochki"),
          W("Свеча", "🕯️", "paroli-svecha"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "УТКА",
        "clues": [
          W("Уж", "🐍", "volshebnaya-bukva-uzh"),
          W("Топор", "🪓", "paroli-topor"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "СОВА",
        "clues": [
          W("Собака", "🐶", "paroli-sobaka"),
          W("Окно", "🪟", "paroli-okno"),
          W("Ворота", "⛩️", "paroli-vorota"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "АИСТ",
        "clues": [
          W("Ара", "🦜", "volshebnaya-bukva-ara"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Самолёт", "✈️", "paroli-samolyot"),
          W("Топор", "🪓", "paroli-topor")
        ]
      },
      {
        "answer": "ПТИЦА",
        "clues": [
          W("Пирог", "🥧", "paroli-pirog"),
          W("Топор", "🪓", "paroli-topor"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Цветок", "🌸", "paroli-tsvetok"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "ОРЁЛ",
        "clues": [
          W("Окно", "🪟", "paroli-okno"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Ёлка", "🎄", "pervye-bukvy-yolka"),
          W("Лиса", "🦊", "paroli-lisa")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-8",
    "title": "Секретный пароль из первых букв: выпуск 8",
    "short": "Выпуск 8",
    "note": "Транспорт: поезд, метро, такси, кран, лодка, санки.",
    "items": [
      {
        "answer": "ПОЕЗД",
        "clues": [
          W("Пчела", "🐝", "paroli-pchela"),
          W("Окно", "🪟", "paroli-okno"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Зима", "❄️", "paroli-zima"),
          W("Дом", "🏠", "pervye-bukvy-dom")
        ]
      },
      {
        "answer": "МЕТРО",
        "clues": [
          W("Медведь", "🐻", "pervye-bukvy-medved"),
          W("Еда", "🍲", "paroli-eda"),
          W("Трава", "🌿", "paroli-trava"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Окно", "🪟", "paroli-okno")
        ]
      },
      {
        "answer": "ТАКСИ",
        "clues": [
          W("Топор", "🪓", "paroli-topor"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Свеча", "🕯️", "paroli-svecha"),
          W("Ива", "🌳", "volshebnaya-bukva-iva")
        ]
      },
      {
        "answer": "КРАН",
        "clues": [
          W("Книга", "📖", "paroli-kniga"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Нос", "👃", "pervye-bukvy-nos")
        ]
      },
      {
        "answer": "ЛОДКА",
        "clues": [
          W("Лиса", "🦊", "paroli-lisa"),
          W("Окно", "🪟", "paroli-okno"),
          W("Дом", "🏠", "pervye-bukvy-dom"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "САНКИ",
        "clues": [
          W("Собака", "🐶", "paroli-sobaka"),
          W("Ара", "🦜", "volshebnaya-bukva-ara"),
          W("Нос", "👃", "pervye-bukvy-nos"),
          W("Кран", "🚰", "volshebnaya-bukva-kran"),
          W("Ива", "🌳", "volshebnaya-bukva-iva")
        ]
      }
    ]
  },
  {
    "slug": "vypusk-9",
    "title": "Секретный пароль из первых букв: выпуск 9",
    "short": "Выпуск 9",
    "note": "Школа и буквы: книга, урок, перо, буква, парта, мел.",
    "items": [
      {
        "answer": "КНИГА",
        "clues": [
          W("Кран", "🚰", "volshebnaya-bukva-kran"),
          W("Нос", "👃", "pervye-bukvy-nos"),
          W("Ива", "🌳", "volshebnaya-bukva-iva"),
          W("Гора", "⛰️", "paroli-gora"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "УРОК",
        "clues": [
          W("Утка", "🦆", "volshebnaya-bukva-utka"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Окно", "🪟", "paroli-okno"),
          W("Книга", "📖", "paroli-kniga")
        ]
      },
      {
        "answer": "ПЕРО",
        "clues": [
          W("Пчела", "🐝", "paroli-pchela"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Окно", "🪟", "paroli-okno")
        ]
      },
      {
        "answer": "БУКВА",
        "clues": [
          W("Бизон", "🦬", "paroli-bizon"),
          W("Уж", "🐍", "volshebnaya-bukva-uzh"),
          W("Кот", "🐱", "volshebnaya-bukva-kot"),
          W("Ворота", "⛩️", "paroli-vorota"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka")
        ]
      },
      {
        "answer": "ПАРТА",
        "clues": [
          W("Пирог", "🥧", "paroli-pirog"),
          W("Арка", "🏛️", "volshebnaya-bukva-arka"),
          W("Рыба", "🐟", "paroli-ryba"),
          W("Топор", "🪓", "paroli-topor"),
          W("Ананас", "🍍", "pervye-bukvy-ananas")
        ]
      },
      {
        "answer": "МЕЛ",
        "clues": [
          W("Море", "🌊", "paroli-more"),
          W("Ель", "🌲", "volshebnaya-bukva-el"),
          W("Лиса", "🦊", "paroli-lisa")
        ]
      }
    ]
  }
];

export const PAROL_SYLLABLE_SHEETS: ParolSheet<ParolSyllableItem>[] = [
  {
    "slug": "vypusk-1",
    "title": "Секретный пароль из слогов: выпуск 1",
    "short": "Выпуск 1",
    "note": "Разминка: знакомые слова и короткие пароли.",
    "items": [
      {
        "answer": "САЛАТ",
        "a": W("Лиса", "🦊", "paroli-lisa", [
            "ли",
            "са"
          ]),
        "b": W("Халат", "🥋", "paroli-halat", [
            "ха",
            "лат"
          ])
      },
      {
        "answer": "ВАТА",
        "a": W("Корова", "🐄", "paroli-korova", [
            "ко",
            "ро",
            "ва"
          ]),
        "b": W("Лопата", "⛏️", "paroli-lopata", [
            "ло",
            "па",
            "та"
          ])
      },
      {
        "answer": "КАПОР",
        "a": W("Собака", "🐶", "paroli-sobaka", [
            "со",
            "ба",
            "ка"
          ]),
        "b": W("Топор", "🪓", "paroli-topor", [
            "то",
            "пор"
          ])
      },
      {
        "answer": "ДАЧА",
        "a": W("Еда", "🥪", "paroli-eda", [
            "е",
            "да"
          ]),
        "b": W("Свеча", "🕯️", "paroli-svecha", [
            "све",
            "ча"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-2",
    "title": "Секретный пароль из слогов: выпуск 2",
    "short": "Выпуск 2",
    "note": "Окно, ворота и первые длинные слова.",
    "items": [
      {
        "answer": "НОРА",
        "a": W("Окно", "🪟", "paroli-okno", [
            "ок",
            "но"
          ]),
        "b": W("Гора", "⛰️", "paroli-gora", [
            "го",
            "ра"
          ])
      },
      {
        "answer": "НОТА",
        "a": W("Окно", "🪟", "paroli-okno", [
            "ок",
            "но"
          ]),
        "b": W("Ворота", "⛩️", "paroli-vorota", [
            "во",
            "ро",
            "та"
          ])
      },
      {
        "answer": "КАБАН",
        "a": W("Собака", "🐶", "paroli-sobaka", [
            "со",
            "ба",
            "ка"
          ]),
        "b": W("Барабан", "🥁", "paroli-baraban", [
            "ба",
            "ра",
            "бан"
          ])
      },
      {
        "answer": "КАША",
        "a": W("Собака", "🐶", "paroli-sobaka", [
            "со",
            "ба",
            "ка"
          ]),
        "b": W("Груша", "🍐", "paroli-grusha", [
            "гру",
            "ша"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-3",
    "title": "Секретный пароль из слогов: выпуск 3",
    "short": "Выпуск 3",
    "note": "Стрекоза и слова с последним слогом «за».",
    "items": [
      {
        "answer": "КАТОК",
        "a": W("Собака", "🐶", "paroli-sobaka", [
            "со",
            "ба",
            "ка"
          ]),
        "b": W("Цветок", "🌸", "paroli-tsvetok", [
            "цве",
            "ток"
          ])
      },
      {
        "answer": "КОЗА",
        "a": W("Яблоко", "🍎", "paroli-yabloko", [
            "яб",
            "ло",
            "ко"
          ]),
        "b": W("Стрекоза", "🦗", "paroli-strekoza", [
            "стре",
            "ко",
            "за"
          ])
      },
      {
        "answer": "ВАЗА",
        "a": W("Корова", "🐄", "paroli-korova", [
            "ко",
            "ро",
            "ва"
          ]),
        "b": W("Стрекоза", "🦗", "paroli-strekoza", [
            "стре",
            "ко",
            "за"
          ])
      },
      {
        "answer": "РОЗА",
        "a": W("Перо", "🪶", "paroli-pero", [
            "пе",
            "ро"
          ]),
        "b": W("Стрекоза", "🦗", "paroli-strekoza", [
            "стре",
            "ко",
            "за"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-4",
    "title": "Секретный пароль из слогов: выпуск 4",
    "short": "Выпуск 4",
    "note": "Лес, поле и летние слова.",
    "items": [
      {
        "answer": "НОСОК",
        "a": W("Окно", "🪟", "paroli-okno", [
            "ок",
            "но"
          ]),
        "b": W("Колосок", "🌾", "paroli-kolosok", [
            "ко",
            "ло",
            "сок"
          ])
      },
      {
        "answer": "ЛЕСОК",
        "a": W("Поле", "🏞️", "paroli-pole", [
            "по",
            "ле"
          ]),
        "b": W("Колосок", "🌾", "paroli-kolosok", [
            "ко",
            "ло",
            "сок"
          ])
      },
      {
        "answer": "ЛЕТО",
        "a": W("Поле", "🏞️", "paroli-pole", [
            "по",
            "ле"
          ]),
        "b": W("Пальто", "🧥", "paroli-palto", [
            "паль",
            "то"
          ])
      },
      {
        "answer": "ЛАПА",
        "a": W("Пчела", "🐝", "paroli-pchela", [
            "пче",
            "ла"
          ]),
        "b": W("Лампа", "💡", "paroli-lampa", [
            "лам",
            "па"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-5",
    "title": "Секретный пароль из слогов: выпуск 5",
    "short": "Выпуск 5",
    "note": "Дом, крыша и лунные пароли.",
    "items": [
      {
        "answer": "ЧАША",
        "a": W("Свеча", "🕯️", "paroli-svecha", [
            "све",
            "ча"
          ]),
        "b": W("Груша", "🍐", "paroli-grusha", [
            "гру",
            "ша"
          ])
      },
      {
        "answer": "НОША",
        "a": W("Окно", "🪟", "paroli-okno", [
            "ок",
            "но"
          ]),
        "b": W("Крыша", "🏠", "paroli-krysha", [
            "кры",
            "ша"
          ])
      },
      {
        "answer": "НАБОР",
        "a": W("Луна", "🌙", "paroli-luna", [
            "лу",
            "на"
          ]),
        "b": W("Забор", "🚧", "paroli-zabor", [
            "за",
            "бор"
          ])
      },
      {
        "answer": "НАРОД",
        "a": W("Луна", "🌙", "paroli-luna", [
            "лу",
            "на"
          ]),
        "b": W("Огород", "🌱", "paroli-ogorod", [
            "о",
            "го",
            "род"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-6",
    "title": "Секретный пароль из слогов: выпуск 6",
    "short": "Выпуск 6",
    "note": "Трёхсложные слова и длинные пароли.",
    "items": [
      {
        "answer": "НАСОС",
        "a": W("Луна", "🌙", "paroli-luna", [
            "лу",
            "на"
          ]),
        "b": W("Пылесос", "🧹", "paroli-pylesos", [
            "пы",
            "ле",
            "сос"
          ])
      },
      {
        "answer": "ГАЗОН",
        "a": W("Книга", "📖", "paroli-kniga", [
            "кни",
            "га"
          ]),
        "b": W("Бизон", "🦬", "paroli-bizon", [
            "би",
            "зон"
          ])
      },
      {
        "answer": "РЕКА",
        "a": W("Море", "🌊", "paroli-more", [
            "мо",
            "ре"
          ]),
        "b": W("Рука", "✋", "paroli-ruka", [
            "ру",
            "ка"
          ])
      },
      {
        "answer": "РАМА",
        "a": W("Игра", "🎲", "paroli-igra", [
            "иг",
            "ра"
          ]),
        "b": W("Зима", "❄️", "paroli-zima", [
            "зи",
            "ма"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-7",
    "title": "Секретный пароль из слогов: выпуск 7",
    "short": "Выпуск 7",
    "note": "Внимание: слоги меняются местами.",
    "items": [
      {
        "answer": "СОСНА",
        "a": W("Пылесос", "🧹", "paroli-pylesos", [
            "пы",
            "ле",
            "сос"
          ]),
        "b": W("Луна", "🌙", "paroli-luna", [
            "лу",
            "на"
          ])
      },
      {
        "answer": "РОСА",
        "a": W("Перо", "🪶", "paroli-pero", [
            "пе",
            "ро"
          ]),
        "b": W("Лиса", "🦊", "paroli-lisa", [
            "ли",
            "са"
          ])
      },
      {
        "answer": "СОВА",
        "a": W("Колесо", "🛞", "paroli-koleso", [
            "ко",
            "ле",
            "со"
          ]),
        "b": W("Трава", "🌿", "paroli-trava", [
            "тра",
            "ва"
          ])
      },
      {
        "answer": "ШАРЫ",
        "a": W("Груша", "🍐", "paroli-grusha", [
            "гру",
            "ша"
          ]),
        "b": W("Горы", "🏔️", "paroli-gory", [
            "го",
            "ры"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-8",
    "title": "Секретный пароль из слогов: выпуск 8",
    "short": "Выпуск 8",
    "note": "Цветы, дыня и транспорт.",
    "items": [
      {
        "answer": "БАНТЫ",
        "a": W("Барабан", "🥁", "paroli-baraban", [
            "ба",
            "ра",
            "бан"
          ]),
        "b": W("Цветы", "💐", "paroli-tsvety", [
            "цве",
            "ты"
          ])
      },
      {
        "answer": "БАНЯ",
        "a": W("Рыба", "🐟", "paroli-ryba", [
            "ры",
            "ба"
          ]),
        "b": W("Дыня", "🍈", "paroli-dynya", [
            "ды",
            "ня"
          ])
      },
      {
        "answer": "ПОЛЁТ",
        "a": W("Депо", "🚉", "paroli-depo", [
            "де",
            "по"
          ]),
        "b": W("Самолёт", "✈️", "paroli-samolyot", [
            "са",
            "мо",
            "лёт"
          ])
      },
      {
        "answer": "ПОВАР",
        "a": W("Депо", "🚉", "paroli-depo", [
            "де",
            "по"
          ]),
        "b": W("Самовар", "🫖", "paroli-samovar", [
            "са",
            "мо",
            "вар"
          ])
      }
    ]
  },
  {
    "slug": "vypusk-9",
    "title": "Секретный пароль из слогов: выпуск 9",
    "short": "Выпуск 9",
    "note": "Финальные слова посложнее.",
    "items": [
      {
        "answer": "ПОРОГ",
        "a": W("Депо", "🚉", "paroli-depo", [
            "де",
            "по"
          ]),
        "b": W("Пирог", "🥧", "paroli-pirog", [
            "пи",
            "рог"
          ])
      },
      {
        "answer": "ТОВАР",
        "a": W("Пальто", "🧥", "paroli-palto", [
            "паль",
            "то"
          ]),
        "b": W("Самовар", "🫖", "paroli-samovar", [
            "са",
            "мо",
            "вар"
          ])
      },
      {
        "answer": "МОТОР",
        "a": W("Письмо", "✉️", "paroli-pismo", [
            "пись",
            "мо"
          ]),
        "b": W("Трактор", "🚜", "paroli-traktor", [
            "трак",
            "тор"
          ])
      },
      {
        "answer": "САНИ",
        "a": W("Лиса", "🦊", "paroli-lisa", [
            "ли",
            "са"
          ]),
        "b": W("Пони", "🐴", "paroli-poni", [
            "по",
            "ни"
          ])
      }
    ]
  }
];
