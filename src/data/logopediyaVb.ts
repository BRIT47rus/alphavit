/**
 * «Волшебная буква» (2026-12-22): 9 выпусков по 4 задания из витрины
 * (showcase/src/data/volshebnaya-bukva.mjs). Картинки — assets/images/logopediya/vb/.
 * Файл сгенерирован.
 */

export type VbAlt = { add: string; word: string; emoji: string };
export type VbItem = { w: string; emoji: string; img?: number; add: string; answer: string; resultEmoji: string; alts: VbAlt[] };
export type VbSheet = { slug: string; title: string; short: string; note: string; items: VbItem[] };

const IMG: Record<string, number> = {
  "rot": require('../../assets/images/logopediya/vb/rot.webp'),
  "el": require('../../assets/images/logopediya/vb/el.webp'),
  "usy": require('../../assets/images/logopediya/vb/usy.webp'),
  "roza": require('../../assets/images/logopediya/vb/roza.webp'),
  "rachok": require('../../assets/images/logopediya/vb/rachok.webp'),
  "osa": require('../../assets/images/logopediya/vb/osa.webp'),
  "eda": require('../../assets/images/logopediya/vb/eda.webp'),
  "lug": require('../../assets/images/logopediya/vb/lug.webp'),
  "lesh": require('../../assets/images/logopediya/vb/lesh.webp'),
  "lyon": require('../../assets/images/logopediya/vb/lyon.webp'),
  "iva": require('../../assets/images/logopediya/vb/iva.webp'),
  "lev": require('../../assets/images/logopediya/vb/lev.webp'),
  "uzh": require('../../assets/images/logopediya/vb/uzh.webp'),
  "os": require('../../assets/images/logopediya/vb/os.webp'),
  "tom": require('../../assets/images/logopediya/vb/tom.webp'),
  "rak": require('../../assets/images/logopediya/vb/rak.webp'),
  "gorod": require('../../assets/images/logopediya/vb/gorod.webp'),
  "kran": require('../../assets/images/logopediya/vb/kran.webp'),
  "port": require('../../assets/images/logopediya/vb/port.webp'),
  "tsena": require('../../assets/images/logopediya/vb/tsena.webp'),
  "putnik": require('../../assets/images/logopediya/vb/putnik.webp'),
  "arka": require('../../assets/images/logopediya/vb/arka.webp'),
  "ara": require('../../assets/images/logopediya/vb/ara.webp'),
  "pion": require('../../assets/images/logopediya/vb/pion.webp'),
  "uha": require('../../assets/images/logopediya/vb/uha.webp'),
  "utka": require('../../assets/images/logopediya/vb/utka.webp'),
  "ochki": require('../../assets/images/logopediya/vb/ochki.webp'),
  "rolik": require('../../assets/images/logopediya/vb/rolik.webp'),
  "klad": require('../../assets/images/logopediya/vb/klad.webp'),
  "omar": require('../../assets/images/logopediya/vb/omar.webp'),
  "gol": require('../../assets/images/logopediya/vb/gol.webp'),
  "meh": require('../../assets/images/logopediya/vb/meh.webp'),
  "kot": require('../../assets/images/logopediya/vb/kot.webp'),
  "urok": require('../../assets/images/logopediya/vb/urok.webp'),
  "yamka": require('../../assets/images/logopediya/vb/yamka.webp'),
  "ris": require('../../assets/images/logopediya/vb/ris.webp'),
};

const img = (name: string | null): number | undefined => (name ? IMG[name] : undefined);

export const VB_SHEETS_DATA: VbSheet[] = [
  {
    "slug": "vypusk-1",
    "title": "Волшебная буква: выпуск 1",
    "short": "Выпуск 1",
    "note": "Разминка: рот, ель, усы, роза.",
    "items": [
      {
        "w": "рот",
        "emoji": "👄",
        "add": "К",
        "answer": "крот",
        "resultEmoji": "🐁",
        "alts": [
          {
            "add": "Г",
            "word": "грот",
            "emoji": "🕳️"
          }
        ],
        "__img": "rot"
      },
      {
        "w": "ель",
        "emoji": "🌲",
        "add": "М",
        "answer": "мель",
        "resultEmoji": "🌊",
        "alts": [
          {
            "add": "Ц",
            "word": "цель",
            "emoji": "🎯"
          },
          {
            "add": "Щ",
            "word": "щель",
            "emoji": "🕳️"
          }
        ],
        "__img": "el"
      },
      {
        "w": "усы",
        "emoji": "🥸",
        "add": "Б",
        "answer": "бусы",
        "resultEmoji": "📿",
        "alts": [],
        "__img": "usy"
      },
      {
        "w": "роза",
        "emoji": "🌹",
        "add": "Г",
        "answer": "гроза",
        "resultEmoji": "⛈️",
        "alts": [],
        "__img": "roza"
      }
    ]
  },
  {
    "slug": "vypusk-2",
    "title": "Волшебная буква: выпуск 2",
    "short": "Выпуск 2",
    "note": "У воды и на полянке: рачок, оса, еда, луг.",
    "items": [
      {
        "w": "рачок",
        "emoji": "🦐",
        "add": "З",
        "answer": "зрачок",
        "resultEmoji": "👁️",
        "alts": [],
        "__img": "rachok"
      },
      {
        "w": "оса",
        "emoji": "🐝",
        "add": "К",
        "answer": "коса",
        "resultEmoji": "🎀",
        "alts": [
          {
            "add": "Р",
            "word": "роса",
            "emoji": "💧"
          }
        ],
        "__img": "osa"
      },
      {
        "w": "еда",
        "emoji": "🍲",
        "add": "Б",
        "answer": "беда",
        "resultEmoji": "😟",
        "alts": [],
        "__img": "eda"
      },
      {
        "w": "луг",
        "emoji": "🌼",
        "add": "П",
        "answer": "плуг",
        "resultEmoji": "🚜",
        "alts": [],
        "__img": "lug"
      }
    ]
  },
  {
    "slug": "vypusk-3",
    "title": "Волшебная буква: выпуск 3",
    "short": "Выпуск 3",
    "note": "Чудеса природы: лещ, лён, ива, лев.",
    "items": [
      {
        "w": "лещ",
        "emoji": "🐟",
        "add": "К",
        "answer": "клещ",
        "resultEmoji": "🕷️",
        "alts": [],
        "__img": "lesh"
      },
      {
        "w": "лён",
        "emoji": "🪻",
        "add": "К",
        "answer": "клён",
        "resultEmoji": "🍁",
        "alts": [],
        "__img": "lyon"
      },
      {
        "w": "ива",
        "emoji": "🌳",
        "add": "Н",
        "answer": "нива",
        "resultEmoji": "🌾",
        "alts": [],
        "__img": "iva"
      },
      {
        "w": "лев",
        "emoji": "🦁",
        "add": "Х",
        "answer": "хлев",
        "resultEmoji": "🏚️",
        "alts": [],
        "__img": "lev"
      }
    ]
  },
  {
    "slug": "vypusk-4",
    "title": "Волшебная буква: выпуск 4",
    "short": "Выпуск 4",
    "note": "Первые превращения: уж, ось, том, рак.",
    "items": [
      {
        "w": "уж",
        "emoji": "🐍",
        "add": "М",
        "answer": "муж",
        "resultEmoji": "👨",
        "alts": [],
        "__img": "uzh"
      },
      {
        "w": "ось",
        "emoji": "🛞",
        "add": "Л",
        "answer": "лось",
        "resultEmoji": "🫎",
        "alts": [],
        "__img": "os"
      },
      {
        "w": "том",
        "emoji": "📕",
        "add": "А",
        "answer": "атом",
        "resultEmoji": "⚛️",
        "alts": [],
        "__img": "tom"
      },
      {
        "w": "рак",
        "emoji": "🦀",
        "add": "Ф",
        "answer": "фрак",
        "resultEmoji": "🤵",
        "alts": [],
        "__img": "rak"
      }
    ]
  },
  {
    "slug": "vypusk-5",
    "title": "Волшебная буква: выпуск 5",
    "short": "Выпуск 5",
    "note": "Город и порт: город, кран, порт, цена.",
    "items": [
      {
        "w": "город",
        "emoji": "🏘️",
        "add": "О",
        "answer": "огород",
        "resultEmoji": "🥕",
        "alts": [],
        "__img": "gorod"
      },
      {
        "w": "кран",
        "emoji": "🚰",
        "add": "Э",
        "answer": "экран",
        "resultEmoji": "📺",
        "alts": [],
        "__img": "kran"
      },
      {
        "w": "порт",
        "emoji": "⚓",
        "add": "С",
        "answer": "спорт",
        "resultEmoji": "⚽",
        "alts": [],
        "__img": "port"
      },
      {
        "w": "цена",
        "emoji": "🏷️",
        "add": "С",
        "answer": "сцена",
        "resultEmoji": "🎭",
        "alts": [],
        "__img": "tsena"
      }
    ]
  },
  {
    "slug": "vypusk-6",
    "title": "Волшебная буква: выпуск 6",
    "short": "Выпуск 6",
    "note": "Далёкое путешествие: путник, арка, ара, пион.",
    "items": [
      {
        "w": "путник",
        "emoji": "🎒",
        "add": "С",
        "answer": "спутник",
        "resultEmoji": "🛰️",
        "alts": [],
        "__img": "putnik"
      },
      {
        "w": "арка",
        "emoji": "🏛️",
        "add": "М",
        "answer": "марка",
        "resultEmoji": "📮",
        "alts": [],
        "__img": "arka"
      },
      {
        "w": "ара",
        "emoji": "🦜",
        "add": "Ж",
        "answer": "жара",
        "resultEmoji": "☀️",
        "alts": [
          {
            "add": "Ф",
            "word": "фара",
            "emoji": "🔦"
          },
          {
            "add": "П",
            "word": "пара",
            "emoji": "🧦"
          }
        ],
        "__img": "ara"
      },
      {
        "w": "пион",
        "emoji": "🌺",
        "add": "Ш",
        "answer": "шпион",
        "resultEmoji": "🕵️",
        "alts": [],
        "__img": "pion"
      }
    ]
  },
  {
    "slug": "vypusk-7",
    "title": "Волшебная буква: выпуск 7",
    "short": "Выпуск 7",
    "note": "В гостях у сказки: уха, утка, очки, ролик.",
    "items": [
      {
        "w": "уха",
        "emoji": "🐟",
        "add": "М",
        "answer": "муха",
        "resultEmoji": "🪰",
        "alts": [],
        "__img": "uha"
      },
      {
        "w": "утка",
        "emoji": "🦆",
        "add": "Ш",
        "answer": "шутка",
        "resultEmoji": "😄",
        "alts": [],
        "__img": "utka"
      },
      {
        "w": "очки",
        "emoji": "👓",
        "add": "Т",
        "answer": "точки",
        "resultEmoji": "⚫",
        "alts": [
          {
            "add": "Б",
            "word": "бочки",
            "emoji": "🛢️"
          },
          {
            "add": "Д",
            "word": "дочки",
            "emoji": "👧"
          },
          {
            "add": "К",
            "word": "кочки",
            "emoji": "🌱"
          },
          {
            "add": "П",
            "word": "почки",
            "emoji": "🌿"
          }
        ],
        "__img": "ochki"
      },
      {
        "w": "ролик",
        "emoji": "🛼",
        "add": "К",
        "answer": "кролик",
        "resultEmoji": "🐰",
        "alts": [],
        "__img": "rolik"
      }
    ]
  },
  {
    "slug": "vypusk-8",
    "title": "Волшебная буква: выпуск 8",
    "short": "Выпуск 8",
    "note": "Большие превращения: клад, омар, гол, мех.",
    "items": [
      {
        "w": "клад",
        "emoji": "💰",
        "add": "С",
        "answer": "склад",
        "resultEmoji": "📦",
        "alts": [],
        "__img": "klad"
      },
      {
        "w": "омар",
        "emoji": "🦞",
        "add": "К",
        "answer": "комар",
        "resultEmoji": "🦟",
        "alts": [],
        "__img": "omar"
      },
      {
        "w": "гол",
        "emoji": "🥅",
        "add": "У",
        "answer": "угол",
        "resultEmoji": "📐",
        "alts": [],
        "__img": "gol"
      },
      {
        "w": "мех",
        "emoji": "🧥",
        "add": "С",
        "answer": "смех",
        "resultEmoji": "😂",
        "alts": [],
        "__img": "meh"
      }
    ]
  },
  {
    "slug": "vypusk-9",
    "title": "Волшебная буква: выпуск 9",
    "short": "Выпуск 9",
    "note": "Школа и игры: кот, урок, ямка, рис.",
    "items": [
      {
        "w": "кот",
        "emoji": "🐱",
        "add": "С",
        "answer": "скот",
        "resultEmoji": "🐄",
        "alts": [],
        "__img": "kot"
      },
      {
        "w": "урок",
        "emoji": "🏫",
        "add": "С",
        "answer": "сурок",
        "resultEmoji": "🦫",
        "alts": [],
        "__img": "urok"
      },
      {
        "w": "ямка",
        "emoji": "🕳️",
        "add": "Л",
        "answer": "лямка",
        "resultEmoji": "🎒",
        "alts": [],
        "__img": "yamka"
      },
      {
        "w": "рис",
        "emoji": "🍚",
        "add": "И",
        "answer": "ирис",
        "resultEmoji": "🌸",
        "alts": [],
        "__img": "ris"
      }
    ]
  }
].map((s) => ({
  ...s,
  items: s.items.map(({ __img, ...it }: any) => ({ ...it, img: img(__img) })),
}));
