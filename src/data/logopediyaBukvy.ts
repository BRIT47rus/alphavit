/**
 * «Тренажёр. Задания по буквам» (2026-12-22): данные 31 буквы для мини-игры
 * в разделе «Логопедия и игры с буквами» (web-only, RU). Перенесены из
 * витрины «Рабочие листы по буквам» (showcase/src/data/bukvyZadaniya.mjs):
 * слова, задания, лабиринты и слоги совпадают со страницами букв.
 * Картинки и раскраски лежат в assets/images/logopediya/ и общих
 * assets/images/words/ (волна 2026-12-23 закрыла все 100 эмодзи-слов).
 * Файл сгенерирован; правки — через showcase/src/data/bukvyZadaniya.mjs.
 */

export type LogopediyaColor = 'red' | 'blue' | 'green';
export type LogopediyaHard = 'hard' | 'soft';
export type LogopediyaPos = 'begin' | 'mid' | 'end';

export type LogopediyaWordArt = { emoji: string; img?: number };

export type LogopediyaCharRow = { word: string; sound: string; voice: string; color: LogopediyaColor; tags: string[]; bell: string };

export type LogopediyaTaskTexts = Record<string, string>;

export type LogopediyaLetter = {
  letter: string;
  slug: string;
  keyword: string;
  charWord: string;
  kind: 'vowel' | 'consonant';
  voiced: boolean;
  hardness: 'both' | 'hard' | 'soft' | null;
  soundLabel: string;
  unit: 'letter' | 'sound';
  circleColor: 'red' | 'blue' | 'green' | 'both';
  raskraskiId: string | null;
  soundWords: { word: string; has: boolean; hard: LogopediyaHard | null }[];
  positionWords: { word: string; pos: LogopediyaPos }[];
  hardSoft: { word: string; hard: LogopediyaHard }[] | null;
  readWords: { word: string }[];
  composeWords: { word: string; letters: string[] }[];
  analysisWords: { word: string; scheme: ('vowel' | 'hard' | 'soft')[] }[];
  syllables: string[];
  grid: string[];
  trainWords: string[];
  maze: { x: number; y: number; n: boolean; e: boolean; s: boolean; w: boolean; onPath: boolean; ch: string }[];
  charRows: LogopediyaCharRow[];
  charNote: string;
  texts: LogopediyaTaskTexts;
};

export type LogopediyaAlphabetItem = { letter: string; slug: string; active: boolean; word: string; sticker: string };

export const LOGOPEDIYA_ALPHABET: LogopediyaAlphabetItem[] = [
  {
    "letter": "А",
    "slug": "a",
    "active": true,
    "word": "Арбуз",
    "sticker": "🍉"
  },
  {
    "letter": "Б",
    "slug": "b",
    "active": true,
    "word": "Бабочка",
    "sticker": "🦋"
  },
  {
    "letter": "В",
    "slug": "v",
    "active": true,
    "word": "Воробей",
    "sticker": "🐦"
  },
  {
    "letter": "Г",
    "slug": "g",
    "active": true,
    "word": "Гриб",
    "sticker": "🍄"
  },
  {
    "letter": "Д",
    "slug": "d",
    "active": true,
    "word": "Дом",
    "sticker": "🏠"
  },
  {
    "letter": "Е",
    "slug": "e",
    "active": true,
    "word": "Енот",
    "sticker": "🦝"
  },
  {
    "letter": "Ё",
    "slug": "yo",
    "active": true,
    "word": "Ёжик",
    "sticker": "🦔"
  },
  {
    "letter": "Ж",
    "slug": "zh",
    "active": true,
    "word": "Жук",
    "sticker": "🪲"
  },
  {
    "letter": "З",
    "slug": "z",
    "active": true,
    "word": "Заяц",
    "sticker": "🐇"
  },
  {
    "letter": "И",
    "slug": "i",
    "active": true,
    "word": "Индюк",
    "sticker": "🦃"
  },
  {
    "letter": "Й",
    "slug": "j",
    "active": true,
    "word": "Йогурт",
    "sticker": "🥛"
  },
  {
    "letter": "К",
    "slug": "k",
    "active": true,
    "word": "Кот",
    "sticker": "🐱"
  },
  {
    "letter": "Л",
    "slug": "l",
    "active": true,
    "word": "Лев",
    "sticker": "🦁"
  },
  {
    "letter": "М",
    "slug": "m",
    "active": true,
    "word": "Мышка",
    "sticker": "🐭"
  },
  {
    "letter": "Н",
    "slug": "n",
    "active": true,
    "word": "Носорог",
    "sticker": "🦏"
  },
  {
    "letter": "О",
    "slug": "o",
    "active": true,
    "word": "Облако",
    "sticker": "☁️"
  },
  {
    "letter": "П",
    "slug": "p",
    "active": true,
    "word": "Пингвин",
    "sticker": "🐧"
  },
  {
    "letter": "Р",
    "slug": "r",
    "active": true,
    "word": "Рыба",
    "sticker": "🐟"
  },
  {
    "letter": "С",
    "slug": "s",
    "active": true,
    "word": "Солнце",
    "sticker": "☀️"
  },
  {
    "letter": "Т",
    "slug": "t",
    "active": true,
    "word": "Тигр",
    "sticker": "🐯"
  },
  {
    "letter": "У",
    "slug": "u",
    "active": true,
    "word": "Улитка",
    "sticker": "🐌"
  },
  {
    "letter": "Ф",
    "slug": "f",
    "active": true,
    "word": "Флаг",
    "sticker": "🚩"
  },
  {
    "letter": "Х",
    "slug": "kh",
    "active": true,
    "word": "Хомяк",
    "sticker": "🐹"
  },
  {
    "letter": "Ц",
    "slug": "ts",
    "active": true,
    "word": "Цыплёнок",
    "sticker": "🐤"
  },
  {
    "letter": "Ч",
    "slug": "ch",
    "active": true,
    "word": "Черепаха",
    "sticker": "🐢"
  },
  {
    "letter": "Ш",
    "slug": "sh",
    "active": true,
    "word": "Шарики",
    "sticker": "🎈"
  },
  {
    "letter": "Щ",
    "slug": "shch",
    "active": true,
    "word": "Щенок",
    "sticker": "🐶"
  },
  {
    "letter": "Ъ",
    "slug": "tvyordyj-znak",
    "active": false,
    "word": "Подъезд",
    "sticker": "⭐"
  },
  {
    "letter": "Ы",
    "slug": "y",
    "active": true,
    "word": "Сыр",
    "sticker": "🧀"
  },
  {
    "letter": "Ь",
    "slug": "myagkij-znak",
    "active": false,
    "word": "Медведь",
    "sticker": "⭐"
  },
  {
    "letter": "Э",
    "slug": "eh",
    "active": true,
    "word": "Эскимо",
    "sticker": "🍦"
  },
  {
    "letter": "Ю",
    "slug": "yu",
    "active": true,
    "word": "Юла",
    "sticker": "🪀"
  },
  {
    "letter": "Я",
    "slug": "ya",
    "active": true,
    "word": "Яблоко",
    "sticker": "🍎"
  }
];

export const LOGOPEDIYA_LETTERS: LogopediyaLetter[] = [
  {
    "letter": "А",
    "slug": "a",
    "keyword": "арбуз",
    "charWord": "арбуз",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[А]",
    "unit": "sound",
    "circleColor": "red",
    "raskraskiId": "a",
    "soundWords": [
      {
        "word": "аист",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "автобус",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "апельсин",
        "has": true,
        "hard": null
      },
      {
        "word": "ананас",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "аист",
        "pos": "begin"
      },
      {
        "word": "автобус",
        "pos": "begin"
      },
      {
        "word": "мак",
        "pos": "mid"
      },
      {
        "word": "кран",
        "pos": "mid"
      },
      {
        "word": "рука",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "мак"
      },
      {
        "word": "рак"
      },
      {
        "word": "рука"
      },
      {
        "word": "аист"
      },
      {
        "word": "ананас"
      },
      {
        "word": "арбуз"
      }
    ],
    "composeWords": [
      {
        "word": "рука",
        "letters": [
          "Р",
          "К",
          "У",
          "А"
        ]
      },
      {
        "word": "арбуз",
        "letters": [
          "А",
          "З",
          "Р",
          "У",
          "Б"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "арбуз",
        "scheme": [
          "vowel",
          "hard",
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "рука",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ПА",
      "ВА",
      "ГА",
      "СА",
      "ДА",
      "ША",
      "БА",
      "ФА",
      "КА",
      "ЗА",
      "ТА",
      "ЖА"
    ],
    "grid": [
      "Ы",
      "А",
      "Е",
      "Н",
      "П",
      "А",
      "Ж",
      "А",
      "У",
      "К",
      "М",
      "Ё",
      "А",
      "Ч",
      "Щ",
      "Э",
      "Я",
      "О",
      "Д",
      "А"
    ],
    "trainWords": [
      "мак",
      "рука",
      "ананас",
      "рак",
      "аист",
      "автобус"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "А"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "А"
      }
    ],
    "charRows": [
      {
        "word": "арбуз",
        "sound": "[А]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "поётся"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук: голос звучит свободно, преграды нет — его можно долго пропеть.",
    "texts": {
      "unit": "звук [А]",
      "presenceTitle": "В каком слове есть звук [А]?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [А]. Кружок красим красным цветом.",
      "positionTitle": "Где слышится [А]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [А] или [А’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [А] или мягкий [А’]? Выбери Т или М.",
      "traceTitle": "Обведи букву А",
      "traceHint": "Нажми на карточку с буквой А — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам А. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Б",
    "slug": "b",
    "keyword": "бабочка",
    "charWord": "бабочка",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[Б]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "b",
    "soundWords": [
      {
        "word": "банан",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "собака",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "арбуз",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "белка",
        "has": true,
        "hard": "soft"
      }
    ],
    "positionWords": [
      {
        "word": "банан",
        "pos": "begin"
      },
      {
        "word": "собака",
        "pos": "mid"
      },
      {
        "word": "арбуз",
        "pos": "mid"
      },
      {
        "word": "гриб",
        "pos": "end"
      },
      {
        "word": "хлеб",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "банан",
        "hard": "hard"
      },
      {
        "word": "арбуз",
        "hard": "hard"
      },
      {
        "word": "белка",
        "hard": "soft"
      },
      {
        "word": "бизон",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "бант"
      },
      {
        "word": "банан"
      },
      {
        "word": "барабан"
      },
      {
        "word": "арбуз"
      },
      {
        "word": "хлеб"
      },
      {
        "word": "белка"
      }
    ],
    "composeWords": [
      {
        "word": "гриб",
        "letters": [
          "Б",
          "И",
          "Г",
          "Р"
        ]
      },
      {
        "word": "бант",
        "letters": [
          "Т",
          "Б",
          "Н",
          "А"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "бант",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "hard"
        ]
      },
      {
        "word": "гриб",
        "scheme": [
          "hard",
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "БА",
      "БО",
      "БУ",
      "БЫ",
      "БИ",
      "БЭ",
      "АБ",
      "ОБ",
      "УБ",
      "ЫБ",
      "ИБ",
      "ЭБ"
    ],
    "grid": [
      "Н",
      "Ю",
      "О",
      "Ы",
      "Б",
      "Ц",
      "Ч",
      "В",
      "Б",
      "Ш",
      "Б",
      "К",
      "Е",
      "А",
      "С",
      "Б",
      "Т",
      "Ф",
      "Б",
      "Х"
    ],
    "trainWords": [
      "бант",
      "банан",
      "барабан",
      "хлеб",
      "арбуз",
      "собака"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Б"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Д"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Б"
      }
    ],
    "charRows": [
      {
        "word": "банан",
        "sound": "[Б]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "белка",
        "sound": "[Б’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Б — парный по твёрдости-мягкости: бывает твёрдым [Б] и мягким [Б’]. Звонкий: горлышко дрожит, голос участвует. Пара по звонкости-глухости: Б — П.",
    "texts": {
      "unit": "звук [Б]",
      "presenceTitle": "В каком слове есть звук [Б]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Б], зелёным — мягкий [Б’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Б]. Раскрась кружок: синим — твёрдый [Б], зелёным — мягкий [Б’].",
      "positionTitle": "Где слышится звук [Б] или [Б’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Б] или [Б’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Б] или мягкий [Б’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Б",
      "traceHint": "Нажми на карточку с буквой Б — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Б. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "В",
    "slug": "v",
    "keyword": "воробей",
    "charWord": "воробей",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[В]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "v",
    "soundWords": [
      {
        "word": "вода",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "волк",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "ваза",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "воробей",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "ваза",
        "pos": "begin"
      },
      {
        "word": "волк",
        "pos": "begin"
      },
      {
        "word": "ива",
        "pos": "mid"
      },
      {
        "word": "сова",
        "pos": "mid"
      },
      {
        "word": "лев",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "ваза",
        "hard": "hard"
      },
      {
        "word": "вода",
        "hard": "hard"
      },
      {
        "word": "ведро",
        "hard": "soft"
      },
      {
        "word": "ветер",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "вода"
      },
      {
        "word": "ваза"
      },
      {
        "word": "волк"
      },
      {
        "word": "ива"
      },
      {
        "word": "сова"
      },
      {
        "word": "лев"
      }
    ],
    "composeWords": [
      {
        "word": "волк",
        "letters": [
          "В",
          "К",
          "О",
          "Л"
        ]
      },
      {
        "word": "ваза",
        "letters": [
          "З",
          "А",
          "А",
          "В"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "ваза",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "волк",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ВА",
      "ВО",
      "ВУ",
      "ВЫ",
      "ВИ",
      "ВЭ",
      "АВ",
      "ОВ",
      "УВ",
      "ЫВ",
      "ИВ",
      "ЭВ"
    ],
    "grid": [
      "З",
      "У",
      "Л",
      "Ы",
      "В",
      "В",
      "Я",
      "Ж",
      "П",
      "Ч",
      "Ё",
      "Г",
      "Д",
      "В",
      "Ш",
      "Ю",
      "К",
      "В",
      "Ц",
      "В"
    ],
    "trainWords": [
      "волк",
      "вода",
      "воробей",
      "лев",
      "ваза",
      "автобус"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 4,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "В"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "В"
      }
    ],
    "charRows": [
      {
        "word": "ваза",
        "sound": "[В]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "ведро",
        "sound": "[В’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "В — парный по твёрдости-мягкости: бывает твёрдым [В] и мягким [В’]. Звонкий: горлышко дрожит, голос участвует. Пара по звонкости-глухости: В — Ф.",
    "texts": {
      "unit": "звук [В]",
      "presenceTitle": "В каком слове есть звук [В]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [В], зелёным — мягкий [В’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [В]. Раскрась кружок: синим — твёрдый [В], зелёным — мягкий [В’].",
      "positionTitle": "Где слышится звук [В] или [В’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [В] или [В’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [В] или мягкий [В’]? Выбери Т или М.",
      "traceTitle": "Обведи букву В",
      "traceHint": "Нажми на карточку с буквой В — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам В. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Г",
    "slug": "g",
    "keyword": "гриб",
    "charWord": "гриб",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[Г]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "g",
    "soundWords": [
      {
        "word": "гора",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "гриб",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "груша",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "гитара",
        "has": true,
        "hard": "soft"
      }
    ],
    "positionWords": [
      {
        "word": "гора",
        "pos": "begin"
      },
      {
        "word": "гриб",
        "pos": "begin"
      },
      {
        "word": "игрушка",
        "pos": "mid"
      },
      {
        "word": "огород",
        "pos": "mid"
      },
      {
        "word": "луг",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "гора",
        "hard": "hard"
      },
      {
        "word": "гриб",
        "hard": "hard"
      },
      {
        "word": "гитара",
        "hard": "soft"
      },
      {
        "word": "ноги",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "гора"
      },
      {
        "word": "гриб"
      },
      {
        "word": "груша"
      },
      {
        "word": "ноги"
      },
      {
        "word": "луг"
      },
      {
        "word": "игрушка"
      }
    ],
    "composeWords": [
      {
        "word": "гриб",
        "letters": [
          "Б",
          "И",
          "Г",
          "Р"
        ]
      },
      {
        "word": "гора",
        "letters": [
          "Р",
          "О",
          "Г",
          "А"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "гора",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "гриб",
        "scheme": [
          "hard",
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ГА",
      "ГО",
      "ГУ",
      "ГЫ",
      "ГИ",
      "ГЭ",
      "АГ",
      "ОГ",
      "УГ",
      "ЫГ",
      "ИГ",
      "ЭГ"
    ],
    "grid": [
      "М",
      "Т",
      "Ж",
      "Н",
      "Г",
      "Г",
      "Г",
      "Э",
      "Щ",
      "Я",
      "К",
      "Й",
      "П",
      "Г",
      "Л",
      "И",
      "А",
      "Ш",
      "Ё",
      "Г"
    ],
    "trainWords": [
      "гриб",
      "гора",
      "игрушка",
      "луг",
      "груша",
      "гитара"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Т"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Т"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Т"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Т"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Г"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Г"
      }
    ],
    "charRows": [
      {
        "word": "гора",
        "sound": "[Г]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "гитара",
        "sound": "[Г’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Г — парный по твёрдости-мягкости: бывает твёрдым [Г] и мягким [Г’]. Звонкий: горлышко дрожит, голос участвует. Пара по звонкости-глухости: Г — К.",
    "texts": {
      "unit": "звук [Г]",
      "presenceTitle": "В каком слове есть звук [Г]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Г], зелёным — мягкий [Г’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Г]. Раскрась кружок: синим — твёрдый [Г], зелёным — мягкий [Г’].",
      "positionTitle": "Где слышится звук [Г] или [Г’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Г] или [Г’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Г] или мягкий [Г’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Г",
      "traceHint": "Нажми на карточку с буквой Г — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Г. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Д",
    "slug": "d",
    "keyword": "дом",
    "charWord": "дом",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[Д]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "d",
    "soundWords": [
      {
        "word": "дом",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "дыня",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "мак",
        "has": false,
        "hard": null
      },
      {
        "word": "домик",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дерево",
        "has": true,
        "hard": "soft"
      }
    ],
    "positionWords": [
      {
        "word": "дом",
        "pos": "begin"
      },
      {
        "word": "дыня",
        "pos": "begin"
      },
      {
        "word": "подарок",
        "pos": "mid"
      },
      {
        "word": "звезда",
        "pos": "mid"
      },
      {
        "word": "лёд",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "дом",
        "hard": "hard"
      },
      {
        "word": "дыня",
        "hard": "hard"
      },
      {
        "word": "дельфин",
        "hard": "soft"
      },
      {
        "word": "диван",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "дом"
      },
      {
        "word": "дыня"
      },
      {
        "word": "домик"
      },
      {
        "word": "дельфин"
      },
      {
        "word": "дерево"
      },
      {
        "word": "подарок"
      }
    ],
    "composeWords": [
      {
        "word": "дом",
        "letters": [
          "М",
          "Д",
          "О"
        ]
      },
      {
        "word": "дыня",
        "letters": [
          "Д",
          "Ы",
          "Я",
          "Н"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "дом",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "дыня",
        "scheme": [
          "hard",
          "vowel",
          "soft",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ДА",
      "ДО",
      "ДУ",
      "ДЫ",
      "ДИ",
      "ДЭ",
      "АД",
      "ОД",
      "УД",
      "ЫД",
      "ИД",
      "ЭД"
    ],
    "grid": [
      "Д",
      "Щ",
      "Ф",
      "Д",
      "Ш",
      "У",
      "Д",
      "З",
      "Ч",
      "И",
      "О",
      "Ж",
      "Д",
      "Г",
      "Т",
      "Я",
      "Д",
      "А",
      "Ю",
      "Ы"
    ],
    "trainWords": [
      "дом",
      "дыня",
      "дерево",
      "лёд",
      "домик",
      "подарок"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Д"
      },
      {
        "x": 4,
        "y": 3,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Д"
      }
    ],
    "charRows": [
      {
        "word": "дом",
        "sound": "[Д]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "дельфин",
        "sound": "[Д’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Д — парный по твёрдости-мягкости: бывает твёрдым [Д] и мягким [Д’]. Звонкий: горлышко дрожит, голос участвует. Пара по звонкости-глухости: Д — Т.",
    "texts": {
      "unit": "звук [Д]",
      "presenceTitle": "В каком слове есть звук [Д]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Д], зелёным — мягкий [Д’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Д]. Раскрась кружок: синим — твёрдый [Д], зелёным — мягкий [Д’].",
      "positionTitle": "Где слышится звук [Д] или [Д’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Д] или [Д’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Д] или мягкий [Д’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Д",
      "traceHint": "Нажми на карточку с буквой Д — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Д. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Е",
    "slug": "e",
    "keyword": "енот",
    "charWord": "ель",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[Й’Э]",
    "unit": "letter",
    "circleColor": "red",
    "raskraskiId": "e",
    "soundWords": [
      {
        "word": "лес",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "енот",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "река",
        "has": true,
        "hard": null
      },
      {
        "word": "хлеб",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "енот",
        "pos": "begin"
      },
      {
        "word": "ель",
        "pos": "begin"
      },
      {
        "word": "лес",
        "pos": "mid"
      },
      {
        "word": "река",
        "pos": "mid"
      },
      {
        "word": "море",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "лес"
      },
      {
        "word": "ель"
      },
      {
        "word": "енот"
      },
      {
        "word": "река"
      },
      {
        "word": "море"
      },
      {
        "word": "хлеб"
      }
    ],
    "composeWords": [
      {
        "word": "енот",
        "letters": [
          "Е",
          "О",
          "Н",
          "Т"
        ]
      },
      {
        "word": "лес",
        "letters": [
          "Е",
          "Л",
          "С"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "лес",
        "scheme": [
          "soft",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "хлеб",
        "scheme": [
          "hard",
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПЕ",
      "ВЕ",
      "ГЕ",
      "СЕ",
      "ДЕ",
      "БЕ",
      "ФЕ",
      "КЕ",
      "ЗЕ",
      "ТЕ",
      "МЕ",
      "НЕ"
    ],
    "grid": [
      "Ы",
      "Б",
      "З",
      "Е",
      "Щ",
      "Е",
      "К",
      "Ё",
      "Х",
      "Ч",
      "М",
      "Й",
      "Е",
      "Р",
      "П",
      "А",
      "Е",
      "Д",
      "Е",
      "Ф"
    ],
    "trainWords": [
      "лес",
      "енот",
      "апельсин",
      "ель",
      "река",
      "воробей"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ё"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ё"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Е"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ё"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Е"
      }
    ],
    "charRows": [
      {
        "word": "ель",
        "sound": "[Й’Э]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "два звука в начале"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук. В начале слова и после гласной буква Е обозначает два звука — [Й’Э]; после согласного смягчает его.",
    "texts": {
      "unit": "буква Е",
      "presenceTitle": "В каком слове есть буква Е?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть буква Е. Кружок красим красным цветом.",
      "positionTitle": "Где в слове буква Е?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Е] или [Е’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Е] или мягкий [Е’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Е",
      "traceHint": "Нажми на карточку с буквой Е — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Е. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ё",
    "slug": "yo",
    "keyword": "ёжик",
    "charWord": "ёжик",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[Й’О]",
    "unit": "letter",
    "circleColor": "red",
    "raskraskiId": "ey",
    "soundWords": [
      {
        "word": "ёжик",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "ёлка",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "мёд",
        "has": true,
        "hard": null
      },
      {
        "word": "лёд",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "ёжик",
        "pos": "begin"
      },
      {
        "word": "ёлка",
        "pos": "begin"
      },
      {
        "word": "мёд",
        "pos": "mid"
      },
      {
        "word": "лёд",
        "pos": "mid"
      },
      {
        "word": "самолёт",
        "pos": "mid"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "ёжик"
      },
      {
        "word": "ёлка"
      },
      {
        "word": "мёд"
      },
      {
        "word": "лёд"
      },
      {
        "word": "самолёт"
      }
    ],
    "composeWords": [
      {
        "word": "ёлка",
        "letters": [
          "К",
          "Ё",
          "А",
          "Л"
        ]
      },
      {
        "word": "мёд",
        "letters": [
          "Д",
          "Ё",
          "М"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "мёд",
        "scheme": [
          "soft",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "лёд",
        "scheme": [
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПЁ",
      "ВЁ",
      "ГЁ",
      "СЁ",
      "ДЁ",
      "БЁ",
      "ФЁ",
      "КЁ",
      "ЗЁ",
      "ТЁ",
      "МЁ",
      "НЁ"
    ],
    "grid": [
      "Ё",
      "Г",
      "С",
      "Б",
      "Ё",
      "Ё",
      "В",
      "Ы",
      "О",
      "Я",
      "Т",
      "Ё",
      "Й",
      "Щ",
      "И",
      "Ш",
      "А",
      "Р",
      "Ё",
      "З"
    ],
    "trainWords": [
      "мёд",
      "ёжик",
      "самолёт",
      "лёд",
      "ёлка",
      "цыплёнок"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Е"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Е"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ё"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Е"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Е"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ё"
      }
    ],
    "charRows": [
      {
        "word": "ёжик",
        "sound": "[Й’О]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "два звука в начале"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук. В начале слова и после гласной буква Ё обозначает два звука — [Й’О]; после согласного смягчает его.",
    "texts": {
      "unit": "буква Ё",
      "presenceTitle": "В каком слове есть буква Ё?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть буква Ё. Кружок красим красным цветом.",
      "positionTitle": "Где в слове буква Ё?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ё] или [Ё’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ё] или мягкий [Ё’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ё",
      "traceHint": "Нажми на карточку с буквой Ё — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ё. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ж",
    "slug": "zh",
    "keyword": "жук",
    "charWord": "жук",
    "kind": "consonant",
    "voiced": true,
    "hardness": "hard",
    "soundLabel": "[Ж]",
    "unit": "sound",
    "circleColor": "blue",
    "raskraskiId": "je",
    "soundWords": [
      {
        "word": "жук",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "жаба",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "жираф",
        "has": true,
        "hard": null
      },
      {
        "word": "ёжик",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "жук",
        "pos": "begin"
      },
      {
        "word": "жаба",
        "pos": "begin"
      },
      {
        "word": "ёжик",
        "pos": "mid"
      },
      {
        "word": "лужа",
        "pos": "mid"
      },
      {
        "word": "ёж",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "жук"
      },
      {
        "word": "жаба"
      },
      {
        "word": "жираф"
      },
      {
        "word": "ёжик"
      },
      {
        "word": "ёж"
      },
      {
        "word": "лужа"
      }
    ],
    "composeWords": [
      {
        "word": "жук",
        "letters": [
          "У",
          "К",
          "Ж"
        ]
      },
      {
        "word": "жаба",
        "letters": [
          "А",
          "А",
          "Б",
          "Ж"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "жук",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "жаба",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ЖА",
      "ЖО",
      "ЖУ",
      "ЖИ",
      "ЖЕ",
      "ЖЁ",
      "АЖ",
      "ОЖ",
      "УЖ",
      "ИЖ",
      "ЕЖ",
      "ЁЖ"
    ],
    "grid": [
      "Э",
      "В",
      "Д",
      "Ж",
      "Ш",
      "З",
      "О",
      "Ж",
      "Ц",
      "Г",
      "М",
      "А",
      "П",
      "Ж",
      "Ж",
      "Ж",
      "Ю",
      "Б",
      "Ы",
      "Р"
    ],
    "trainWords": [
      "жук",
      "жаба",
      "ёж",
      "жираф",
      "ёжик",
      "лужа"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ж"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ж"
      }
    ],
    "charRows": [
      {
        "word": "жук",
        "sound": "[Ж]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "всегда твёрдый"
        ],
        "color": "blue"
      }
    ],
    "charNote": "Ж — согласный, всегда твёрдый. Звонкий: горлышко дрожит, голос участвует. Пара по звонкости-глухости: Ж — Ш.",
    "texts": {
      "unit": "звук [Ж]",
      "presenceTitle": "В каком слове есть звук [Ж]?",
      "presenceInstruction": "Назови картинку. Кружок красим синим цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Ж]. Кружок красим синим цветом.",
      "positionTitle": "Где слышится [Ж]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ж] или [Ж’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ж] или мягкий [Ж’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ж",
      "traceHint": "Нажми на карточку с буквой Ж — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ж. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "З",
    "slug": "z",
    "keyword": "заяц",
    "charWord": "заяц",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[З]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "z",
    "soundWords": [
      {
        "word": "заяц",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "зима",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "зебра",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "ваза",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "заяц",
        "pos": "begin"
      },
      {
        "word": "зима",
        "pos": "begin"
      },
      {
        "word": "роза",
        "pos": "mid"
      },
      {
        "word": "арбуз",
        "pos": "end"
      },
      {
        "word": "глаз",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "заяц",
        "hard": "hard"
      },
      {
        "word": "забор",
        "hard": "hard"
      },
      {
        "word": "зима",
        "hard": "soft"
      },
      {
        "word": "зебра",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "заяц"
      },
      {
        "word": "зима"
      },
      {
        "word": "зебра"
      },
      {
        "word": "роза"
      },
      {
        "word": "ваза"
      },
      {
        "word": "арбуз"
      }
    ],
    "composeWords": [
      {
        "word": "зима",
        "letters": [
          "З",
          "А",
          "М",
          "И"
        ]
      },
      {
        "word": "заяц",
        "letters": [
          "А",
          "Я",
          "З",
          "Ц"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "зима",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "забор",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ЗА",
      "ЗО",
      "ЗУ",
      "ЗЫ",
      "ЗИ",
      "ЗЭ",
      "АЗ",
      "ОЗ",
      "УЗ",
      "ЫЗ",
      "ИЗ",
      "ЭЗ"
    ],
    "grid": [
      "Н",
      "В",
      "З",
      "М",
      "К",
      "Ю",
      "Я",
      "Й",
      "Р",
      "З",
      "Ё",
      "З",
      "Ч",
      "А",
      "З",
      "Ы",
      "З",
      "Х",
      "Д",
      "Л"
    ],
    "trainWords": [
      "глаз",
      "заяц",
      "зима",
      "зебра",
      "роза",
      "ваза"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 4,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "З"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "З"
      }
    ],
    "charRows": [
      {
        "word": "заяц",
        "sound": "[З]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "зима",
        "sound": "[З’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "З — парный по твёрдости-мягкости: бывает твёрдым [З] и мягким [З’]. Звонкий: горлышко дрожит, голос участвует. Пара по звонкости-глухости: З — С.",
    "texts": {
      "unit": "звук [З]",
      "presenceTitle": "В каком слове есть звук [З]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [З], зелёным — мягкий [З’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [З]. Раскрась кружок: синим — твёрдый [З], зелёным — мягкий [З’].",
      "positionTitle": "Где слышится звук [З] или [З’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [З] или [З’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [З] или мягкий [З’]? Выбери Т или М.",
      "traceTitle": "Обведи букву З",
      "traceHint": "Нажми на карточку с буквой З — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам З. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "И",
    "slug": "i",
    "keyword": "индюк",
    "charWord": "индюк",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[И]",
    "unit": "sound",
    "circleColor": "red",
    "raskraskiId": "i",
    "soundWords": [
      {
        "word": "индюк",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "игра",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "ива",
        "has": true,
        "hard": null
      },
      {
        "word": "лиса",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "индюк",
        "pos": "begin"
      },
      {
        "word": "игра",
        "pos": "begin"
      },
      {
        "word": "лиса",
        "pos": "mid"
      },
      {
        "word": "пони",
        "pos": "end"
      },
      {
        "word": "очки",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "индюк"
      },
      {
        "word": "игра"
      },
      {
        "word": "ива"
      },
      {
        "word": "лиса"
      },
      {
        "word": "пони"
      },
      {
        "word": "очки"
      }
    ],
    "composeWords": [
      {
        "word": "лиса",
        "letters": [
          "И",
          "С",
          "Л",
          "А"
        ]
      },
      {
        "word": "пони",
        "letters": [
          "Н",
          "О",
          "И",
          "П"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "ива",
        "scheme": [
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "лиса",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ПИ",
      "ВИ",
      "ГИ",
      "СИ",
      "ДИ",
      "БИ",
      "ФИ",
      "КИ",
      "ЗИ",
      "ТИ",
      "МИ",
      "НИ"
    ],
    "grid": [
      "Я",
      "Г",
      "Д",
      "И",
      "И",
      "В",
      "И",
      "Ы",
      "Л",
      "А",
      "З",
      "Х",
      "И",
      "Е",
      "Н",
      "Ф",
      "И",
      "Э",
      "О",
      "У"
    ],
    "trainWords": [
      "гриб",
      "индюк",
      "апельсин",
      "кит",
      "игра",
      "сапоги"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Й"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "И"
      }
    ],
    "charRows": [
      {
        "word": "индюк",
        "sound": "[И]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "поётся"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук: голос звучит свободно, преграды нет — его можно долго пропеть.",
    "texts": {
      "unit": "звук [И]",
      "presenceTitle": "В каком слове есть звук [И]?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [И]. Кружок красим красным цветом.",
      "positionTitle": "Где слышится [И]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [И] или [И’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [И] или мягкий [И’]? Выбери Т или М.",
      "traceTitle": "Обведи букву И",
      "traceHint": "Нажми на карточку с буквой И — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам И. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Й",
    "slug": "j",
    "keyword": "йогурт",
    "charWord": "йогурт",
    "kind": "consonant",
    "voiced": true,
    "hardness": "soft",
    "soundLabel": "[Й’]",
    "unit": "sound",
    "circleColor": "green",
    "raskraskiId": "ii",
    "soundWords": [
      {
        "word": "йогурт",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "чай",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "майка",
        "has": true,
        "hard": null
      },
      {
        "word": "муравей",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "йогурт",
        "pos": "begin"
      },
      {
        "word": "йод",
        "pos": "begin"
      },
      {
        "word": "майка",
        "pos": "mid"
      },
      {
        "word": "чай",
        "pos": "end"
      },
      {
        "word": "муравей",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "йогурт"
      },
      {
        "word": "йод"
      },
      {
        "word": "майка"
      },
      {
        "word": "чай"
      },
      {
        "word": "муравей"
      },
      {
        "word": "зайка"
      }
    ],
    "composeWords": [
      {
        "word": "чай",
        "letters": [
          "Й",
          "Ч",
          "А"
        ]
      },
      {
        "word": "майка",
        "letters": [
          "М",
          "К",
          "А",
          "Й",
          "А"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "майка",
        "scheme": [
          "hard",
          "vowel",
          "soft",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "чай",
        "scheme": [
          "soft",
          "vowel",
          "soft"
        ]
      }
    ],
    "syllables": [
      "АЙ",
      "ОЙ",
      "УЙ",
      "ЫЙ",
      "ИЙ",
      "ЭЙ"
    ],
    "grid": [
      "Б",
      "С",
      "Ё",
      "Й",
      "Е",
      "Й",
      "Й",
      "М",
      "З",
      "Щ",
      "А",
      "Й",
      "О",
      "Э",
      "Ф",
      "Й",
      "Г",
      "Т",
      "В",
      "Ш"
    ],
    "trainWords": [
      "йод",
      "йогурт",
      "муравей",
      "чай",
      "майка",
      "воробей"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Й"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Й"
      }
    ],
    "charRows": [
      {
        "word": "йогурт",
        "sound": "[Й’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "всегда мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Й — согласный, всегда мягкий. Звонкий: горлышко дрожит, голос участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Й’]",
      "presenceTitle": "В каком слове есть звук [Й’]?",
      "presenceInstruction": "Назови картинку. Кружок красим зелёным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Й’]. Кружок красим зелёным цветом.",
      "positionTitle": "Где слышится [Й’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Й] или [Й’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Й] или мягкий [Й’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Й",
      "traceHint": "Нажми на карточку с буквой Й — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Й. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "К",
    "slug": "k",
    "keyword": "кот",
    "charWord": "кот",
    "kind": "consonant",
    "voiced": false,
    "hardness": "both",
    "soundLabel": "[К]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "k",
    "soundWords": [
      {
        "word": "кот",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "кит",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "лиса",
        "has": false,
        "hard": null
      },
      {
        "word": "книга",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "мак",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "кот",
        "pos": "begin"
      },
      {
        "word": "книга",
        "pos": "begin"
      },
      {
        "word": "окно",
        "pos": "mid"
      },
      {
        "word": "рука",
        "pos": "mid"
      },
      {
        "word": "сок",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "кот",
        "hard": "hard"
      },
      {
        "word": "кран",
        "hard": "hard"
      },
      {
        "word": "кит",
        "hard": "soft"
      },
      {
        "word": "кеды",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "кот"
      },
      {
        "word": "кит"
      },
      {
        "word": "книга"
      },
      {
        "word": "окно"
      },
      {
        "word": "рука"
      },
      {
        "word": "сок"
      }
    ],
    "composeWords": [
      {
        "word": "кот",
        "letters": [
          "Т",
          "К",
          "О"
        ]
      },
      {
        "word": "кит",
        "letters": [
          "И",
          "К",
          "Т"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "кот",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "кит",
        "scheme": [
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "КА",
      "КО",
      "КУ",
      "КЫ",
      "КИ",
      "КЭ",
      "АК",
      "ОК",
      "УК",
      "ЫК",
      "ИК",
      "ЭК"
    ],
    "grid": [
      "Щ",
      "Ж",
      "К",
      "Г",
      "У",
      "М",
      "Т",
      "К",
      "Н",
      "В",
      "Ы",
      "П",
      "Э",
      "К",
      "О",
      "Ц",
      "К",
      "Д",
      "Ч",
      "К"
    ],
    "trainWords": [
      "кот",
      "книга",
      "бабочка",
      "кит",
      "окно",
      "собака"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Х"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "К"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "К"
      }
    ],
    "charRows": [
      {
        "word": "кот",
        "sound": "[К]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "кит",
        "sound": "[К’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "К — парный по твёрдости-мягкости: бывает твёрдым [К] и мягким [К’]. Глухой: горлышко молчит, голос не участвует. Пара по звонкости-глухости: К — Г.",
    "texts": {
      "unit": "звук [К]",
      "presenceTitle": "В каком слове есть звук [К]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [К], зелёным — мягкий [К’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [К]. Раскрась кружок: синим — твёрдый [К], зелёным — мягкий [К’].",
      "positionTitle": "Где слышится звук [К] или [К’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [К] или [К’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [К] или мягкий [К’]? Выбери Т или М.",
      "traceTitle": "Обведи букву К",
      "traceHint": "Нажми на карточку с буквой К — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам К. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Л",
    "slug": "l",
    "keyword": "лев",
    "charWord": "лев",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[Л]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "l",
    "soundWords": [
      {
        "word": "лев",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "лиса",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "луна",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "лампа",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "лев",
        "pos": "begin"
      },
      {
        "word": "лиса",
        "pos": "begin"
      },
      {
        "word": "волк",
        "pos": "mid"
      },
      {
        "word": "облако",
        "pos": "mid"
      },
      {
        "word": "стул",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "лампа",
        "hard": "hard"
      },
      {
        "word": "луна",
        "hard": "hard"
      },
      {
        "word": "лев",
        "hard": "soft"
      },
      {
        "word": "лиса",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "лев"
      },
      {
        "word": "лиса"
      },
      {
        "word": "луна"
      },
      {
        "word": "лампа"
      },
      {
        "word": "облако"
      },
      {
        "word": "стул"
      }
    ],
    "composeWords": [
      {
        "word": "лев",
        "letters": [
          "Е",
          "В",
          "Л"
        ]
      },
      {
        "word": "луна",
        "letters": [
          "А",
          "У",
          "Л",
          "Н"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "луна",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "лиса",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ЛА",
      "ЛО",
      "ЛУ",
      "ЛЫ",
      "ЛИ",
      "ЛЭ",
      "АЛ",
      "ОЛ",
      "УЛ",
      "ЫЛ",
      "ИЛ",
      "ЭЛ"
    ],
    "grid": [
      "Л",
      "Л",
      "Ф",
      "У",
      "Н",
      "Я",
      "В",
      "А",
      "Л",
      "О",
      "К",
      "Й",
      "П",
      "Л",
      "Х",
      "М",
      "Ч",
      "Л",
      "Ю",
      "Т"
    ],
    "trainWords": [
      "лев",
      "лиса",
      "облако",
      "стул",
      "луна",
      "апельсин"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 4,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Л"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Л"
      }
    ],
    "charRows": [
      {
        "word": "лампа",
        "sound": "[Л]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "лев",
        "sound": "[Л’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Л — парный по твёрдости-мягкости: бывает твёрдым [Л] и мягким [Л’]. Звонкий: горлышко дрожит, голос участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Л]",
      "presenceTitle": "В каком слове есть звук [Л]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Л], зелёным — мягкий [Л’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Л]. Раскрась кружок: синим — твёрдый [Л], зелёным — мягкий [Л’].",
      "positionTitle": "Где слышится звук [Л] или [Л’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Л] или [Л’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Л] или мягкий [Л’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Л",
      "traceHint": "Нажми на карточку с буквой Л — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Л. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "М",
    "slug": "m",
    "keyword": "мышка",
    "charWord": "мышка",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[М]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "m",
    "soundWords": [
      {
        "word": "мышка",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "мяч",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "лиса",
        "has": false,
        "hard": null
      },
      {
        "word": "море",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "муха",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "мышка",
        "pos": "begin"
      },
      {
        "word": "мяч",
        "pos": "begin"
      },
      {
        "word": "лимон",
        "pos": "mid"
      },
      {
        "word": "самолёт",
        "pos": "mid"
      },
      {
        "word": "дом",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "мышка",
        "hard": "hard"
      },
      {
        "word": "море",
        "hard": "hard"
      },
      {
        "word": "мяч",
        "hard": "soft"
      },
      {
        "word": "мех",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "мышка"
      },
      {
        "word": "мяч"
      },
      {
        "word": "лимон"
      },
      {
        "word": "дом"
      },
      {
        "word": "море"
      },
      {
        "word": "мама"
      }
    ],
    "composeWords": [
      {
        "word": "мяч",
        "letters": [
          "Я",
          "М",
          "Ч"
        ]
      },
      {
        "word": "лимон",
        "letters": [
          "М",
          "Н",
          "И",
          "Л",
          "О"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "дом",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "мяч",
        "scheme": [
          "soft",
          "vowel",
          "soft"
        ]
      }
    ],
    "syllables": [
      "МА",
      "МО",
      "МУ",
      "МЫ",
      "МИ",
      "МЭ",
      "АМ",
      "ОМ",
      "УМ",
      "ЫМ",
      "ИМ",
      "ЭМ"
    ],
    "grid": [
      "Э",
      "Н",
      "М",
      "Щ",
      "Я",
      "Ю",
      "М",
      "И",
      "Е",
      "О",
      "Л",
      "Ф",
      "Ч",
      "М",
      "Д",
      "М",
      "Ц",
      "М",
      "Ы",
      "А"
    ],
    "trainWords": [
      "мяч",
      "мышка",
      "муравей",
      "дом",
      "лимон",
      "самолёт"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "М"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "М"
      }
    ],
    "charRows": [
      {
        "word": "мышка",
        "sound": "[М]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "мяч",
        "sound": "[М’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "М — парный по твёрдости-мягкости: бывает твёрдым [М] и мягким [М’]. Звонкий: горлышко дрожит, голос участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [М]",
      "presenceTitle": "В каком слове есть звук [М]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [М], зелёным — мягкий [М’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [М]. Раскрась кружок: синим — твёрдый [М], зелёным — мягкий [М’].",
      "positionTitle": "Где слышится звук [М] или [М’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [М] или [М’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [М] или мягкий [М’]? Выбери Т или М.",
      "traceTitle": "Обведи букву М",
      "traceHint": "Нажми на карточку с буквой М — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам М. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Н",
    "slug": "n",
    "keyword": "носорог",
    "charWord": "носорог",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[Н]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "n",
    "soundWords": [
      {
        "word": "нос",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "носорог",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "ноги",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "окно",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "нос",
        "pos": "begin"
      },
      {
        "word": "ноги",
        "pos": "begin"
      },
      {
        "word": "окно",
        "pos": "mid"
      },
      {
        "word": "книга",
        "pos": "mid"
      },
      {
        "word": "слон",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "нос",
        "hard": "hard"
      },
      {
        "word": "ноги",
        "hard": "hard"
      },
      {
        "word": "нить",
        "hard": "soft"
      },
      {
        "word": "конь",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "нос"
      },
      {
        "word": "носорог"
      },
      {
        "word": "ноги"
      },
      {
        "word": "окно"
      },
      {
        "word": "книга"
      },
      {
        "word": "слон"
      }
    ],
    "composeWords": [
      {
        "word": "нос",
        "letters": [
          "О",
          "Н",
          "С"
        ]
      },
      {
        "word": "слон",
        "letters": [
          "Л",
          "С",
          "Н",
          "О"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "нос",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "слон",
        "scheme": [
          "hard",
          "hard",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "НА",
      "НО",
      "НУ",
      "НЫ",
      "НИ",
      "НЭ",
      "АН",
      "ОН",
      "УН",
      "ЫН",
      "ИН",
      "ЭН"
    ],
    "grid": [
      "Н",
      "Н",
      "З",
      "О",
      "Х",
      "Ю",
      "Н",
      "Э",
      "Ё",
      "Д",
      "Щ",
      "Н",
      "Л",
      "С",
      "Ф",
      "Г",
      "Н",
      "В",
      "И",
      "Ц"
    ],
    "trainWords": [
      "нос",
      "ноги",
      "носорог",
      "слон",
      "окно",
      "ананас"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "М"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Н"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Н"
      }
    ],
    "charRows": [
      {
        "word": "нос",
        "sound": "[Н]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "нить",
        "sound": "[Н’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Н — парный по твёрдости-мягкости: бывает твёрдым [Н] и мягким [Н’]. Звонкий: горлышко дрожит, голос участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Н]",
      "presenceTitle": "В каком слове есть звук [Н]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Н], зелёным — мягкий [Н’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Н]. Раскрась кружок: синим — твёрдый [Н], зелёным — мягкий [Н’].",
      "positionTitle": "Где слышится звук [Н] или [Н’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Н] или [Н’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Н] или мягкий [Н’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Н",
      "traceHint": "Нажми на карточку с буквой Н — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Н. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "О",
    "slug": "o",
    "keyword": "облако",
    "charWord": "облако",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[О]",
    "unit": "sound",
    "circleColor": "red",
    "raskraskiId": "o",
    "soundWords": [
      {
        "word": "оса",
        "has": true,
        "hard": null
      },
      {
        "word": "мак",
        "has": false,
        "hard": null
      },
      {
        "word": "дом",
        "has": true,
        "hard": null
      },
      {
        "word": "лиса",
        "has": false,
        "hard": null
      },
      {
        "word": "окно",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "оса",
        "pos": "begin"
      },
      {
        "word": "орёл",
        "pos": "begin"
      },
      {
        "word": "дом",
        "pos": "mid"
      },
      {
        "word": "кот",
        "pos": "mid"
      },
      {
        "word": "пальто",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "оса"
      },
      {
        "word": "орёл"
      },
      {
        "word": "дом"
      },
      {
        "word": "кот"
      },
      {
        "word": "окно"
      },
      {
        "word": "пальто"
      }
    ],
    "composeWords": [
      {
        "word": "кот",
        "letters": [
          "Т",
          "К",
          "О"
        ]
      },
      {
        "word": "окно",
        "letters": [
          "О",
          "Н",
          "К",
          "О"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "кот",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "дом",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПО",
      "ВО",
      "ГО",
      "СО",
      "ДО",
      "ШО",
      "БО",
      "ФО",
      "КО",
      "ЗО",
      "ТО",
      "ЖО"
    ],
    "grid": [
      "О",
      "Г",
      "М",
      "Ф",
      "Н",
      "Т",
      "Е",
      "О",
      "С",
      "О",
      "Ё",
      "Д",
      "У",
      "О",
      "Ц",
      "В",
      "Ы",
      "О",
      "Щ",
      "Б"
    ],
    "trainWords": [
      "дом",
      "оса",
      "автобус",
      "кот",
      "орёл",
      "бабочка"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ю"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ю"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ю"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 3,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "О"
      }
    ],
    "charRows": [
      {
        "word": "облако",
        "sound": "[О]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "поётся"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук: голос звучит свободно, преграды нет — его можно долго пропеть.",
    "texts": {
      "unit": "звук [О]",
      "presenceTitle": "В каком слове есть звук [О]?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [О]. Кружок красим красным цветом.",
      "positionTitle": "Где слышится [О]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [О] или [О’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [О] или мягкий [О’]? Выбери Т или М.",
      "traceTitle": "Обведи букву О",
      "traceHint": "Нажми на карточку с буквой О — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам О. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "П",
    "slug": "p",
    "keyword": "пингвин",
    "charWord": "пингвин",
    "kind": "consonant",
    "voiced": false,
    "hardness": "both",
    "soundLabel": "[П]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "p",
    "soundWords": [
      {
        "word": "пингвин",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "пирог",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "пальто",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "шапка",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "пингвин",
        "pos": "begin"
      },
      {
        "word": "пирог",
        "pos": "begin"
      },
      {
        "word": "шапка",
        "pos": "mid"
      },
      {
        "word": "сапоги",
        "pos": "mid"
      },
      {
        "word": "суп",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "пальто",
        "hard": "hard"
      },
      {
        "word": "шапка",
        "hard": "hard"
      },
      {
        "word": "пирог",
        "hard": "soft"
      },
      {
        "word": "петух",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "пингвин"
      },
      {
        "word": "пирог"
      },
      {
        "word": "пальто"
      },
      {
        "word": "шапка"
      },
      {
        "word": "сапоги"
      },
      {
        "word": "суп"
      }
    ],
    "composeWords": [
      {
        "word": "суп",
        "letters": [
          "У",
          "П",
          "С"
        ]
      },
      {
        "word": "пирог",
        "letters": [
          "Г",
          "П",
          "О",
          "Р",
          "И"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "суп",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "пирог",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПА",
      "ПО",
      "ПУ",
      "ПЫ",
      "ПИ",
      "ПЭ",
      "АП",
      "ОП",
      "УП",
      "ЫП",
      "ИП",
      "ЭП"
    ],
    "grid": [
      "Ю",
      "П",
      "П",
      "Е",
      "Г",
      "П",
      "З",
      "Ы",
      "Щ",
      "Д",
      "Л",
      "П",
      "А",
      "Н",
      "Э",
      "П",
      "Я",
      "И",
      "Ц",
      "Р"
    ],
    "trainWords": [
      "суп",
      "пингвин",
      "сапоги",
      "плащ",
      "пирог",
      "апельсин"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Т"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "П"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "П"
      }
    ],
    "charRows": [
      {
        "word": "пальто",
        "sound": "[П]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "пирог",
        "sound": "[П’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "П — парный по твёрдости-мягкости: бывает твёрдым [П] и мягким [П’]. Глухой: горлышко молчит, голос не участвует. Пара по звонкости-глухости: П — Б.",
    "texts": {
      "unit": "звук [П]",
      "presenceTitle": "В каком слове есть звук [П]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [П], зелёным — мягкий [П’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [П]. Раскрась кружок: синим — твёрдый [П], зелёным — мягкий [П’].",
      "positionTitle": "Где слышится звук [П] или [П’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [П] или [П’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [П] или мягкий [П’]? Выбери Т или М.",
      "traceTitle": "Обведи букву П",
      "traceHint": "Нажми на карточку с буквой П — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам П. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Р",
    "slug": "r",
    "keyword": "рыба",
    "charWord": "рыба",
    "kind": "consonant",
    "voiced": true,
    "hardness": "both",
    "soundLabel": "[Р]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "r",
    "soundWords": [
      {
        "word": "рыба",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "роза",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "рука",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "рак",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "рыба",
        "pos": "begin"
      },
      {
        "word": "роза",
        "pos": "begin"
      },
      {
        "word": "гора",
        "pos": "mid"
      },
      {
        "word": "корова",
        "pos": "mid"
      },
      {
        "word": "топор",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "рыба",
        "hard": "hard"
      },
      {
        "word": "рука",
        "hard": "hard"
      },
      {
        "word": "река",
        "hard": "soft"
      },
      {
        "word": "рис",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "рыба"
      },
      {
        "word": "роза"
      },
      {
        "word": "рука"
      },
      {
        "word": "гора"
      },
      {
        "word": "река"
      },
      {
        "word": "топор"
      }
    ],
    "composeWords": [
      {
        "word": "рак",
        "letters": [
          "К",
          "Р",
          "А"
        ]
      },
      {
        "word": "рыба",
        "letters": [
          "Б",
          "Р",
          "А",
          "Ы"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "рак",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "река",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "РА",
      "РО",
      "РУ",
      "РЫ",
      "РИ",
      "РЭ",
      "АР",
      "ОР",
      "УР",
      "ЫР",
      "ИР",
      "ЭР"
    ],
    "grid": [
      "Ж",
      "А",
      "В",
      "Ю",
      "Р",
      "Р",
      "Х",
      "Н",
      "О",
      "Й",
      "Я",
      "Щ",
      "Т",
      "Ш",
      "Р",
      "Ё",
      "С",
      "Р",
      "Р",
      "Б"
    ],
    "trainWords": [
      "рак",
      "рыба",
      "барабан",
      "кран",
      "роза",
      "воробей"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ф"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Р"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Р"
      }
    ],
    "charRows": [
      {
        "word": "рыба",
        "sound": "[Р]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "река",
        "sound": "[Р’]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "согласный",
          "звонкий",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Р — парный по твёрдости-мягкости: бывает твёрдым [Р] и мягким [Р’]. Звонкий: горлышко дрожит, голос участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Р]",
      "presenceTitle": "В каком слове есть звук [Р]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Р], зелёным — мягкий [Р’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Р]. Раскрась кружок: синим — твёрдый [Р], зелёным — мягкий [Р’].",
      "positionTitle": "Где слышится звук [Р] или [Р’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Р] или [Р’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Р] или мягкий [Р’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Р",
      "traceHint": "Нажми на карточку с буквой Р — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Р. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "С",
    "slug": "s",
    "keyword": "солнце",
    "charWord": "солнце",
    "kind": "consonant",
    "voiced": false,
    "hardness": "both",
    "soundLabel": "[С]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "s",
    "soundWords": [
      {
        "word": "сова",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "сыр",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "санки",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "лиса",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "сова",
        "pos": "begin"
      },
      {
        "word": "сыр",
        "pos": "begin"
      },
      {
        "word": "лиса",
        "pos": "mid"
      },
      {
        "word": "миска",
        "pos": "mid"
      },
      {
        "word": "нос",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "санки",
        "hard": "hard"
      },
      {
        "word": "сок",
        "hard": "hard"
      },
      {
        "word": "сено",
        "hard": "soft"
      },
      {
        "word": "село",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "сова"
      },
      {
        "word": "сыр"
      },
      {
        "word": "санки"
      },
      {
        "word": "лиса"
      },
      {
        "word": "нос"
      },
      {
        "word": "сок"
      }
    ],
    "composeWords": [
      {
        "word": "сыр",
        "letters": [
          "Ы",
          "Р",
          "С"
        ]
      },
      {
        "word": "сова",
        "letters": [
          "А",
          "О",
          "С",
          "В"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "сыр",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "лиса",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "СА",
      "СО",
      "СУ",
      "СЫ",
      "СИ",
      "СЭ",
      "АС",
      "ОС",
      "УС",
      "ЫС",
      "ИС",
      "ЭС"
    ],
    "grid": [
      "С",
      "Ж",
      "Ю",
      "Ч",
      "И",
      "С",
      "Щ",
      "Д",
      "С",
      "Э",
      "Л",
      "С",
      "Я",
      "Ф",
      "П",
      "Т",
      "А",
      "В",
      "Ц",
      "С"
    ],
    "trainWords": [
      "сыр",
      "сова",
      "ананас",
      "нос",
      "санки",
      "апельсин"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "С"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "С"
      }
    ],
    "charRows": [
      {
        "word": "санки",
        "sound": "[С]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "сено",
        "sound": "[С’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "С — парный по твёрдости-мягкости: бывает твёрдым [С] и мягким [С’]. Глухой: горлышко молчит, голос не участвует. Пара по звонкости-глухости: С — З.",
    "texts": {
      "unit": "звук [С]",
      "presenceTitle": "В каком слове есть звук [С]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [С], зелёным — мягкий [С’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [С]. Раскрась кружок: синим — твёрдый [С], зелёным — мягкий [С’].",
      "positionTitle": "Где слышится звук [С] или [С’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [С] или [С’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [С] или мягкий [С’]? Выбери Т или М.",
      "traceTitle": "Обведи букву С",
      "traceHint": "Нажми на карточку с буквой С — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам С. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Т",
    "slug": "t",
    "keyword": "тигр",
    "charWord": "тигр",
    "kind": "consonant",
    "voiced": false,
    "hardness": "both",
    "soundLabel": "[Т]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "t",
    "soundWords": [
      {
        "word": "тигр",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "туча",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "лиса",
        "has": false,
        "hard": null
      },
      {
        "word": "трава",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "тигр",
        "pos": "begin"
      },
      {
        "word": "туча",
        "pos": "begin"
      },
      {
        "word": "утка",
        "pos": "mid"
      },
      {
        "word": "петух",
        "pos": "mid"
      },
      {
        "word": "кот",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "туча",
        "hard": "hard"
      },
      {
        "word": "топор",
        "hard": "hard"
      },
      {
        "word": "тигр",
        "hard": "soft"
      },
      {
        "word": "телефон",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "тигр"
      },
      {
        "word": "торт"
      },
      {
        "word": "туча"
      },
      {
        "word": "утка"
      },
      {
        "word": "петух"
      },
      {
        "word": "кот"
      }
    ],
    "composeWords": [
      {
        "word": "кот",
        "letters": [
          "Т",
          "К",
          "О"
        ]
      },
      {
        "word": "торт",
        "letters": [
          "Р",
          "О",
          "Т",
          "Т"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "кот",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "тигр",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ТА",
      "ТО",
      "ТУ",
      "ТЫ",
      "ТИ",
      "ТЭ",
      "АТ",
      "ОТ",
      "УТ",
      "ЫТ",
      "ИТ",
      "ЭТ"
    ],
    "grid": [
      "Т",
      "Ю",
      "Ф",
      "Г",
      "Н",
      "Ы",
      "Д",
      "Ц",
      "С",
      "Т",
      "Р",
      "Щ",
      "Ш",
      "Т",
      "П",
      "Б",
      "Х",
      "Т",
      "Т",
      "Й"
    ],
    "trainWords": [
      "тигр",
      "туча",
      "автобус",
      "торт",
      "утка",
      "гитара"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Г"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "П"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Н"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Т"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Т"
      }
    ],
    "charRows": [
      {
        "word": "туча",
        "sound": "[Т]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "тигр",
        "sound": "[Т’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Т — парный по твёрдости-мягкости: бывает твёрдым [Т] и мягким [Т’]. Глухой: горлышко молчит, голос не участвует. Пара по звонкости-глухости: Т — Д.",
    "texts": {
      "unit": "звук [Т]",
      "presenceTitle": "В каком слове есть звук [Т]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Т], зелёным — мягкий [Т’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Т]. Раскрась кружок: синим — твёрдый [Т], зелёным — мягкий [Т’].",
      "positionTitle": "Где слышится звук [Т] или [Т’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Т] или [Т’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Т] или мягкий [Т’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Т",
      "traceHint": "Нажми на карточку с буквой Т — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Т. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "У",
    "slug": "u",
    "keyword": "улитка",
    "charWord": "улитка",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[У]",
    "unit": "sound",
    "circleColor": "red",
    "raskraskiId": "u",
    "soundWords": [
      {
        "word": "очки",
        "has": false,
        "hard": null
      },
      {
        "word": "автобус",
        "has": true,
        "hard": null
      },
      {
        "word": "улитка",
        "has": true,
        "hard": null
      },
      {
        "word": "кит",
        "has": false,
        "hard": null
      },
      {
        "word": "утка",
        "has": true,
        "hard": null
      },
      {
        "word": "усы",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "улитка",
        "pos": "begin"
      },
      {
        "word": "утка",
        "pos": "begin"
      },
      {
        "word": "рука",
        "pos": "mid"
      },
      {
        "word": "суп",
        "pos": "mid"
      },
      {
        "word": "какаду",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "улитка"
      },
      {
        "word": "утка"
      },
      {
        "word": "усы"
      },
      {
        "word": "ухо"
      },
      {
        "word": "рука"
      },
      {
        "word": "суп"
      }
    ],
    "composeWords": [
      {
        "word": "суп",
        "letters": [
          "У",
          "П",
          "С"
        ]
      },
      {
        "word": "утка",
        "letters": [
          "У",
          "К",
          "А",
          "Т"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "суп",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "рука",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ПУ",
      "ВУ",
      "ГУ",
      "СУ",
      "ДУ",
      "ШУ",
      "БУ",
      "ФУ",
      "КУ",
      "ЗУ",
      "ТУ",
      "ЖУ"
    ],
    "grid": [
      "У",
      "С",
      "Д",
      "Б",
      "П",
      "З",
      "Ч",
      "Ю",
      "У",
      "Х",
      "Ё",
      "Е",
      "Т",
      "У",
      "У",
      "Р",
      "М",
      "Ц",
      "У",
      "Ф"
    ],
    "trainWords": [
      "суп",
      "утка",
      "улитка",
      "луг",
      "усы",
      "автобус"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "У"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "У"
      }
    ],
    "charRows": [
      {
        "word": "улитка",
        "sound": "[У]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "поётся"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук: голос звучит свободно, преграды нет — его можно долго пропеть.",
    "texts": {
      "unit": "звук [У]",
      "presenceTitle": "В каком слове есть звук [У]?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [У]. Кружок красим красным цветом.",
      "positionTitle": "Где слышится [У]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [У] или [У’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [У] или мягкий [У’]? Выбери Т или М.",
      "traceTitle": "Обведи букву У",
      "traceHint": "Нажми на карточку с буквой У — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам У. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ф",
    "slug": "f",
    "keyword": "флаг",
    "charWord": "флаг",
    "kind": "consonant",
    "voiced": false,
    "hardness": "both",
    "soundLabel": "[Ф]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "f",
    "soundWords": [
      {
        "word": "флаг",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "филин",
        "has": true,
        "hard": "soft"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "фонарь",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "шарф",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "флаг",
        "pos": "begin"
      },
      {
        "word": "филин",
        "pos": "begin"
      },
      {
        "word": "кофта",
        "pos": "mid"
      },
      {
        "word": "шарф",
        "pos": "end"
      },
      {
        "word": "шкаф",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "флаг",
        "hard": "hard"
      },
      {
        "word": "фонарь",
        "hard": "hard"
      },
      {
        "word": "филин",
        "hard": "soft"
      },
      {
        "word": "фиалка",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "флаг"
      },
      {
        "word": "филин"
      },
      {
        "word": "фонарь"
      },
      {
        "word": "шарф"
      },
      {
        "word": "шкаф"
      },
      {
        "word": "кофта"
      }
    ],
    "composeWords": [
      {
        "word": "шарф",
        "letters": [
          "Р",
          "А",
          "Ф",
          "Ш"
        ]
      },
      {
        "word": "флаг",
        "letters": [
          "Г",
          "А",
          "Ф",
          "Л"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "шарф",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "hard"
        ]
      },
      {
        "word": "флаг",
        "scheme": [
          "hard",
          "hard",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ФА",
      "ФО",
      "ФУ",
      "ФЫ",
      "ФИ",
      "ФЭ",
      "АФ",
      "ОФ",
      "УФ",
      "ЫФ",
      "ИФ",
      "ЭФ"
    ],
    "grid": [
      "Ф",
      "З",
      "С",
      "Ш",
      "Ц",
      "Щ",
      "О",
      "Ф",
      "И",
      "Б",
      "Л",
      "Т",
      "Д",
      "Й",
      "Ф",
      "Ф",
      "П",
      "Ф",
      "Х",
      "Я"
    ],
    "trainWords": [
      "флаг",
      "филин",
      "телефон",
      "шарф",
      "фонарь",
      "фиалка"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Р"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Б"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "В"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ф"
      }
    ],
    "charRows": [
      {
        "word": "флаг",
        "sound": "[Ф]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "филин",
        "sound": "[Ф’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Ф — парный по твёрдости-мягкости: бывает твёрдым [Ф] и мягким [Ф’]. Глухой: горлышко молчит, голос не участвует. Пара по звонкости-глухости: Ф — В.",
    "texts": {
      "unit": "звук [Ф]",
      "presenceTitle": "В каком слове есть звук [Ф]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Ф], зелёным — мягкий [Ф’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Ф]. Раскрась кружок: синим — твёрдый [Ф], зелёным — мягкий [Ф’].",
      "positionTitle": "Где слышится звук [Ф] или [Ф’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ф] или [Ф’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ф] или мягкий [Ф’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ф",
      "traceHint": "Нажми на карточку с буквой Ф — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ф. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Х",
    "slug": "kh",
    "keyword": "хомяк",
    "charWord": "хомяк",
    "kind": "consonant",
    "voiced": false,
    "hardness": "both",
    "soundLabel": "[Х]",
    "unit": "sound",
    "circleColor": "both",
    "raskraskiId": "h",
    "soundWords": [
      {
        "word": "хомяк",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "хлеб",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "муха",
        "has": true,
        "hard": "hard"
      },
      {
        "word": "халат",
        "has": true,
        "hard": "hard"
      }
    ],
    "positionWords": [
      {
        "word": "хомяк",
        "pos": "begin"
      },
      {
        "word": "хлеб",
        "pos": "begin"
      },
      {
        "word": "ухо",
        "pos": "mid"
      },
      {
        "word": "муха",
        "pos": "mid"
      },
      {
        "word": "петух",
        "pos": "end"
      }
    ],
    "hardSoft": [
      {
        "word": "хомяк",
        "hard": "hard"
      },
      {
        "word": "хлеб",
        "hard": "hard"
      },
      {
        "word": "мухи",
        "hard": "soft"
      },
      {
        "word": "орехи",
        "hard": "soft"
      }
    ],
    "readWords": [
      {
        "word": "хомяк"
      },
      {
        "word": "хлеб"
      },
      {
        "word": "муха"
      },
      {
        "word": "халат"
      },
      {
        "word": "петух"
      },
      {
        "word": "ухо"
      }
    ],
    "composeWords": [
      {
        "word": "муха",
        "letters": [
          "Х",
          "А",
          "М",
          "У"
        ]
      },
      {
        "word": "хлеб",
        "letters": [
          "Л",
          "Б",
          "Е",
          "Х"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "хлеб",
        "scheme": [
          "hard",
          "soft",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "муха",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ХА",
      "ХО",
      "ХУ",
      "ХЫ",
      "ХИ",
      "ХЭ",
      "АХ",
      "ОХ",
      "УХ",
      "ЫХ",
      "ИХ",
      "ЭХ"
    ],
    "grid": [
      "О",
      "Г",
      "Ж",
      "Х",
      "М",
      "Е",
      "Х",
      "Л",
      "У",
      "Й",
      "А",
      "Н",
      "Х",
      "Х",
      "Т",
      "Х",
      "В",
      "Э",
      "Щ",
      "Д"
    ],
    "trainWords": [
      "хлеб",
      "хомяк",
      "орехи",
      "мех",
      "муха",
      "халат"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "К"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Х"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Х"
      }
    ],
    "charRows": [
      {
        "word": "хомяк",
        "sound": "[Х]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "твёрдый"
        ],
        "color": "blue"
      },
      {
        "word": "мухи",
        "sound": "[Х’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Х — парный по твёрдости-мягкости: бывает твёрдым [Х] и мягким [Х’]. Глухой: горлышко молчит, голос не участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Х]",
      "presenceTitle": "В каком слове есть звук [Х]?",
      "presenceInstruction": "Назови картинку. Раскрась кружок: синим — твёрдый [Х], зелёным — мягкий [Х’].",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Х]. Раскрась кружок: синим — твёрдый [Х], зелёным — мягкий [Х’].",
      "positionTitle": "Где слышится звук [Х] или [Х’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Х] или [Х’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Х] или мягкий [Х’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Х",
      "traceHint": "Нажми на карточку с буквой Х — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Х. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ц",
    "slug": "ts",
    "keyword": "цыплёнок",
    "charWord": "цыплёнок",
    "kind": "consonant",
    "voiced": false,
    "hardness": "hard",
    "soundLabel": "[Ц]",
    "unit": "sound",
    "circleColor": "blue",
    "raskraskiId": "c",
    "soundWords": [
      {
        "word": "цыплёнок",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "цветок",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "курица",
        "has": true,
        "hard": null
      },
      {
        "word": "палец",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "цыплёнок",
        "pos": "begin"
      },
      {
        "word": "цветок",
        "pos": "begin"
      },
      {
        "word": "курица",
        "pos": "mid"
      },
      {
        "word": "улица",
        "pos": "mid"
      },
      {
        "word": "палец",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "цыплёнок"
      },
      {
        "word": "цветок"
      },
      {
        "word": "курица"
      },
      {
        "word": "палец"
      },
      {
        "word": "улица"
      },
      {
        "word": "огурец"
      }
    ],
    "composeWords": [
      {
        "word": "овца",
        "letters": [
          "О",
          "Ц",
          "А",
          "В"
        ]
      },
      {
        "word": "палец",
        "letters": [
          "Л",
          "А",
          "Е",
          "П",
          "Ц"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "овца",
        "scheme": [
          "vowel",
          "hard",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "улица",
        "scheme": [
          "vowel",
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ЦА",
      "ЦО",
      "ЦУ",
      "ЦЫ",
      "ЦИ",
      "ЦЕ",
      "АЦ",
      "ОЦ",
      "УЦ",
      "ЫЦ",
      "ИЦ",
      "ЕЦ"
    ],
    "grid": [
      "Ц",
      "Е",
      "Х",
      "Л",
      "Й",
      "З",
      "Ц",
      "Ц",
      "Ч",
      "С",
      "К",
      "М",
      "Б",
      "Ы",
      "Ц",
      "Г",
      "Р",
      "Ц",
      "Щ",
      "У"
    ],
    "trainWords": [
      "цветок",
      "цыплёнок",
      "палец",
      "курица",
      "улица",
      "огурец"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Щ"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 1,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Щ"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      },
      {
        "x": 4,
        "y": 3,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ц"
      }
    ],
    "charRows": [
      {
        "word": "цыплёнок",
        "sound": "[Ц]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "всегда твёрдый"
        ],
        "color": "blue"
      }
    ],
    "charNote": "Ц — согласный, всегда твёрдый. Глухой: горлышко молчит, голос не участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Ц]",
      "presenceTitle": "В каком слове есть звук [Ц]?",
      "presenceInstruction": "Назови картинку. Кружок красим синим цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Ц]. Кружок красим синим цветом.",
      "positionTitle": "Где слышится [Ц]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ц] или [Ц’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ц] или мягкий [Ц’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ц",
      "traceHint": "Нажми на карточку с буквой Ц — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ц. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ч",
    "slug": "ch",
    "keyword": "черепаха",
    "charWord": "черепаха",
    "kind": "consonant",
    "voiced": false,
    "hardness": "soft",
    "soundLabel": "[Ч’]",
    "unit": "sound",
    "circleColor": "green",
    "raskraskiId": "ch",
    "soundWords": [
      {
        "word": "черепаха",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "чай",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "мяч",
        "has": true,
        "hard": null
      },
      {
        "word": "туча",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "чай",
        "pos": "begin"
      },
      {
        "word": "черепаха",
        "pos": "begin"
      },
      {
        "word": "туча",
        "pos": "mid"
      },
      {
        "word": "очки",
        "pos": "mid"
      },
      {
        "word": "мяч",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "чай"
      },
      {
        "word": "черепаха"
      },
      {
        "word": "туча"
      },
      {
        "word": "очки"
      },
      {
        "word": "мяч"
      },
      {
        "word": "ключ"
      }
    ],
    "composeWords": [
      {
        "word": "очки",
        "letters": [
          "К",
          "Ч",
          "О",
          "И"
        ]
      },
      {
        "word": "мяч",
        "letters": [
          "Я",
          "М",
          "Ч"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "чай",
        "scheme": [
          "soft",
          "vowel",
          "soft"
        ]
      },
      {
        "word": "мяч",
        "scheme": [
          "soft",
          "vowel",
          "soft"
        ]
      }
    ],
    "syllables": [
      "ЧА",
      "ЧУ",
      "ЧИ",
      "ЧЕ",
      "ЧЁ",
      "АЧ",
      "ОЧ",
      "УЧ",
      "ИЧ",
      "ЕЧ",
      "ЯЧ"
    ],
    "grid": [
      "Е",
      "В",
      "Э",
      "Ч",
      "Ю",
      "Ч",
      "Р",
      "Ч",
      "Щ",
      "Ц",
      "С",
      "А",
      "Ч",
      "Л",
      "И",
      "Ч",
      "Д",
      "Т",
      "Я",
      "Ё"
    ],
    "trainWords": [
      "чай",
      "туча",
      "бабочка",
      "мяч",
      "очки",
      "ключ"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "У"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 0,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "У"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ч"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "У"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "У"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ч"
      }
    ],
    "charRows": [
      {
        "word": "черепаха",
        "sound": "[Ч’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "всегда мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Ч — согласный, всегда мягкий. Глухой: горлышко молчит, голос не участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Ч’]",
      "presenceTitle": "В каком слове есть звук [Ч’]?",
      "presenceInstruction": "Назови картинку. Кружок красим зелёным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Ч’]. Кружок красим зелёным цветом.",
      "positionTitle": "Где слышится [Ч’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ч] или [Ч’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ч] или мягкий [Ч’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ч",
      "traceHint": "Нажми на карточку с буквой Ч — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ч. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ш",
    "slug": "sh",
    "keyword": "шарики",
    "charWord": "шарики",
    "kind": "consonant",
    "voiced": false,
    "hardness": "hard",
    "soundLabel": "[Ш]",
    "unit": "sound",
    "circleColor": "blue",
    "raskraskiId": "sh",
    "soundWords": [
      {
        "word": "шарики",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "шапка",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "шарф",
        "has": true,
        "hard": null
      },
      {
        "word": "мышка",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "шарики",
        "pos": "begin"
      },
      {
        "word": "шапка",
        "pos": "begin"
      },
      {
        "word": "мышка",
        "pos": "mid"
      },
      {
        "word": "мишка",
        "pos": "mid"
      },
      {
        "word": "карандаш",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "шарики"
      },
      {
        "word": "шапка"
      },
      {
        "word": "шарф"
      },
      {
        "word": "мышка"
      },
      {
        "word": "мишка"
      },
      {
        "word": "карандаш"
      }
    ],
    "composeWords": [
      {
        "word": "шар",
        "letters": [
          "А",
          "Ш",
          "Р"
        ]
      },
      {
        "word": "шарф",
        "letters": [
          "Р",
          "А",
          "Ф",
          "Ш"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "шар",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "шапка",
        "scheme": [
          "hard",
          "vowel",
          "hard",
          "hard",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ША",
      "ШО",
      "ШУ",
      "ШИ",
      "ШЕ",
      "ШЁ",
      "АШ",
      "ОШ",
      "УШ",
      "ИШ",
      "ЕШ",
      "ЁШ"
    ],
    "grid": [
      "З",
      "Щ",
      "Е",
      "Ш",
      "К",
      "Ч",
      "Ж",
      "Ё",
      "Х",
      "Ш",
      "О",
      "Н",
      "Ш",
      "Ш",
      "Э",
      "Ц",
      "Ш",
      "У",
      "Р",
      "Л"
    ],
    "trainWords": [
      "шарф",
      "шапка",
      "шарики",
      "шкаф",
      "мышка",
      "карандаш"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Щ"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Щ"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Щ"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Щ"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 4,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ж"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ш"
      }
    ],
    "charRows": [
      {
        "word": "шарики",
        "sound": "[Ш]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "всегда твёрдый"
        ],
        "color": "blue"
      }
    ],
    "charNote": "Ш — согласный, всегда твёрдый. Глухой: горлышко молчит, голос не участвует. Пара по звонкости-глухости: Ш — Ж.",
    "texts": {
      "unit": "звук [Ш]",
      "presenceTitle": "В каком слове есть звук [Ш]?",
      "presenceInstruction": "Назови картинку. Кружок красим синим цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Ш]. Кружок красим синим цветом.",
      "positionTitle": "Где слышится [Ш]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ш] или [Ш’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ш] или мягкий [Ш’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ш",
      "traceHint": "Нажми на карточку с буквой Ш — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ш. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Щ",
    "slug": "shch",
    "keyword": "щенок",
    "charWord": "щенок",
    "kind": "consonant",
    "voiced": false,
    "hardness": "soft",
    "soundLabel": "[Щ’]",
    "unit": "sound",
    "circleColor": "green",
    "raskraskiId": "shhh",
    "soundWords": [
      {
        "word": "щенок",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "щука",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "щётка",
        "has": true,
        "hard": null
      },
      {
        "word": "плащ",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "щенок",
        "pos": "begin"
      },
      {
        "word": "щука",
        "pos": "begin"
      },
      {
        "word": "ящик",
        "pos": "mid"
      },
      {
        "word": "роща",
        "pos": "mid"
      },
      {
        "word": "лещ",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "щенок"
      },
      {
        "word": "щука"
      },
      {
        "word": "щётка"
      },
      {
        "word": "плащ"
      },
      {
        "word": "лещ"
      },
      {
        "word": "ящик"
      }
    ],
    "composeWords": [
      {
        "word": "щука",
        "letters": [
          "Щ",
          "А",
          "К",
          "У"
        ]
      },
      {
        "word": "ящик",
        "letters": [
          "Щ",
          "И",
          "К",
          "Я"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "щука",
        "scheme": [
          "soft",
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "лещ",
        "scheme": [
          "soft",
          "vowel",
          "soft"
        ]
      }
    ],
    "syllables": [
      "ЩА",
      "ЩУ",
      "ЩИ",
      "ЩЕ",
      "ЩЁ",
      "АЩ",
      "ОЩ",
      "УЩ",
      "ИЩ",
      "ЕЩ",
      "ЯЩ"
    ],
    "grid": [
      "Щ",
      "Ш",
      "Й",
      "М",
      "Щ",
      "У",
      "И",
      "С",
      "Н",
      "Щ",
      "О",
      "Ж",
      "Г",
      "Ф",
      "Щ",
      "Б",
      "Ю",
      "Щ",
      "Ч",
      "К"
    ],
    "trainWords": [
      "плащ",
      "щенок",
      "лещ",
      "щука",
      "щётка",
      "ящик"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ц"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Ч"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Ш"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Щ"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Щ"
      }
    ],
    "charRows": [
      {
        "word": "щенок",
        "sound": "[Щ’]",
        "voice": "глухой",
        "bell": "🔕",
        "tags": [
          "согласный",
          "глухой",
          "всегда мягкий"
        ],
        "color": "green"
      }
    ],
    "charNote": "Щ — согласный, всегда мягкий. Глухой: горлышко молчит, голос не участвует. Пары по звонкости-глухости нет.",
    "texts": {
      "unit": "звук [Щ’]",
      "presenceTitle": "В каком слове есть звук [Щ’]?",
      "presenceInstruction": "Назови картинку. Кружок красим зелёным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Щ’]. Кружок красим зелёным цветом.",
      "positionTitle": "Где слышится [Щ’]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Щ] или [Щ’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Щ] или мягкий [Щ’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Щ",
      "traceHint": "Нажми на карточку с буквой Щ — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Щ. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ы",
    "slug": "y",
    "keyword": "сыр",
    "charWord": "сыр",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[Ы]",
    "unit": "sound",
    "circleColor": "red",
    "raskraskiId": null,
    "soundWords": [
      {
        "word": "сыр",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "усы",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "мышка",
        "has": true,
        "hard": null
      },
      {
        "word": "дыня",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "сыр",
        "pos": "mid"
      },
      {
        "word": "мышка",
        "pos": "mid"
      },
      {
        "word": "дыня",
        "pos": "mid"
      },
      {
        "word": "усы",
        "pos": "end"
      },
      {
        "word": "часы",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "сыр"
      },
      {
        "word": "усы"
      },
      {
        "word": "мышка"
      },
      {
        "word": "дыня"
      },
      {
        "word": "тыква"
      },
      {
        "word": "часы"
      }
    ],
    "composeWords": [
      {
        "word": "сыр",
        "letters": [
          "Ы",
          "Р",
          "С"
        ]
      },
      {
        "word": "усы",
        "letters": [
          "С",
          "У",
          "Ы"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "сыр",
        "scheme": [
          "hard",
          "vowel",
          "hard"
        ]
      },
      {
        "word": "дыня",
        "scheme": [
          "hard",
          "vowel",
          "soft",
          "vowel"
        ]
      }
    ],
    "syllables": [
      "ПЫ",
      "ВЫ",
      "ГЫ",
      "СЫ",
      "ДЫ",
      "ШИ",
      "БЫ",
      "ФЫ",
      "КЫ",
      "ЗЫ",
      "ТЫ",
      "ЖИ"
    ],
    "grid": [
      "Д",
      "Ы",
      "Б",
      "Ы",
      "О",
      "Ы",
      "Я",
      "К",
      "Х",
      "И",
      "У",
      "Ы",
      "Г",
      "Ж",
      "Т",
      "Ы",
      "Л",
      "М",
      "С",
      "Н"
    ],
    "trainWords": [
      "сыр",
      "усы",
      "цыплёнок",
      "мышка",
      "дыня",
      "тыква"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Э"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 2,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ы"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ы"
      }
    ],
    "charRows": [
      {
        "word": "сыр",
        "sound": "[Ы]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "поётся"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук [Ы]. Буква Ы не бывает в начале слова — она живёт только внутри или в конце.",
    "texts": {
      "unit": "звук [Ы]",
      "presenceTitle": "В каком слове есть звук [Ы]?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Ы]. Кружок красим красным цветом.",
      "positionTitle": "Где слышится [Ы]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ы] или [Ы’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ы] или мягкий [Ы’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ы",
      "traceHint": "Нажми на карточку с буквой Ы — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ы. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Э",
    "slug": "eh",
    "keyword": "эскимо",
    "charWord": "эскимо",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[Э]",
    "unit": "sound",
    "circleColor": "red",
    "raskraskiId": "euu",
    "soundWords": [
      {
        "word": "эхо",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "эскимо",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "этаж",
        "has": true,
        "hard": null
      },
      {
        "word": "поэт",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "эхо",
        "pos": "begin"
      },
      {
        "word": "эскимо",
        "pos": "begin"
      },
      {
        "word": "этаж",
        "pos": "begin"
      },
      {
        "word": "поэт",
        "pos": "mid"
      },
      {
        "word": "дуэт",
        "pos": "mid"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "эхо"
      },
      {
        "word": "эскимо"
      },
      {
        "word": "этаж"
      },
      {
        "word": "поэт"
      },
      {
        "word": "дуэт"
      }
    ],
    "composeWords": [
      {
        "word": "эскимо",
        "letters": [
          "Э",
          "О",
          "С",
          "К",
          "М",
          "И"
        ]
      },
      {
        "word": "этаж",
        "letters": [
          "Т",
          "Ж",
          "А",
          "Э"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "эхо",
        "scheme": [
          "vowel",
          "hard",
          "vowel"
        ]
      },
      {
        "word": "этаж",
        "scheme": [
          "vowel",
          "hard",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПЭ",
      "ВЭ",
      "ГЭ",
      "СЭ",
      "ДЭ",
      "ШЭ",
      "БЭ",
      "ФЭ",
      "КЭ",
      "ЗЭ",
      "ТЭ",
      "ЖЭ"
    ],
    "grid": [
      "Л",
      "Э",
      "Э",
      "Ц",
      "В",
      "Я",
      "Т",
      "Х",
      "Э",
      "З",
      "Г",
      "Э",
      "Ч",
      "Ы",
      "О",
      "Э",
      "Ф",
      "Щ",
      "Ю",
      "Е"
    ],
    "trainWords": [
      "эхо",
      "эскимо",
      "этаж",
      "поэт",
      "дуэт"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 1,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 1,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 4,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "З"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 3,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "С"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 3,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Э"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Э"
      }
    ],
    "charRows": [
      {
        "word": "эскимо",
        "sound": "[Э]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "поётся"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук: голос звучит свободно, преграды нет — его можно долго пропеть.",
    "texts": {
      "unit": "звук [Э]",
      "presenceTitle": "В каком слове есть звук [Э]?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть звук [Э]. Кружок красим красным цветом.",
      "positionTitle": "Где слышится [Э]?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Э] или [Э’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Э] или мягкий [Э’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Э",
      "traceHint": "Нажми на карточку с буквой Э — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Э. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Ю",
    "slug": "yu",
    "keyword": "юла",
    "charWord": "юла",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[Й’У]",
    "unit": "letter",
    "circleColor": "red",
    "raskraskiId": "yoo",
    "soundWords": [
      {
        "word": "юла",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "юбка",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "ключ",
        "has": true,
        "hard": null
      },
      {
        "word": "люстра",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "юла",
        "pos": "begin"
      },
      {
        "word": "юбка",
        "pos": "begin"
      },
      {
        "word": "ключ",
        "pos": "mid"
      },
      {
        "word": "брюки",
        "pos": "mid"
      },
      {
        "word": "люстра",
        "pos": "mid"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "юла"
      },
      {
        "word": "юбка"
      },
      {
        "word": "ключ"
      },
      {
        "word": "брюки"
      },
      {
        "word": "люстра"
      },
      {
        "word": "изюм"
      }
    ],
    "composeWords": [
      {
        "word": "ключ",
        "letters": [
          "Л",
          "К",
          "Ю",
          "Ч"
        ]
      },
      {
        "word": "брюки",
        "letters": [
          "К",
          "Р",
          "Ю",
          "И",
          "Б"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "ключ",
        "scheme": [
          "hard",
          "soft",
          "vowel",
          "soft"
        ]
      },
      {
        "word": "изюм",
        "scheme": [
          "vowel",
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПЮ",
      "ВЮ",
      "ГЮ",
      "СЮ",
      "ДЮ",
      "БЮ",
      "ФЮ",
      "КЮ",
      "ЗЮ",
      "ТЮ",
      "МЮ",
      "НЮ"
    ],
    "grid": [
      "Ы",
      "Ч",
      "Ю",
      "П",
      "И",
      "Л",
      "З",
      "С",
      "Ж",
      "Ю",
      "Ю",
      "Й",
      "Б",
      "Р",
      "Х",
      "Ш",
      "Ю",
      "Ю",
      "Я",
      "А"
    ],
    "trainWords": [
      "ключ",
      "юла",
      "юбка",
      "брюки",
      "люстра",
      "изюм"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "У"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 0,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 3,
        "y": 1,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 1,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": true,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "У"
      },
      {
        "x": 0,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "О"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "И"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Ю"
      }
    ],
    "charRows": [
      {
        "word": "юла",
        "sound": "[Й’У]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "два звука в начале"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук. В начале слова и после гласной буква Ю обозначает два звука — [Й’У]; после согласного смягчает его.",
    "texts": {
      "unit": "буква Ю",
      "presenceTitle": "В каком слове есть буква Ю?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть буква Ю. Кружок красим красным цветом.",
      "positionTitle": "Где в слове буква Ю?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Ю] или [Ю’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Ю] или мягкий [Ю’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Ю",
      "traceHint": "Нажми на карточку с буквой Ю — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Ю. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  },
  {
    "letter": "Я",
    "slug": "ya",
    "keyword": "яблоко",
    "charWord": "яблоко",
    "kind": "vowel",
    "voiced": true,
    "hardness": null,
    "soundLabel": "[Й’А]",
    "unit": "letter",
    "circleColor": "red",
    "raskraskiId": "ya",
    "soundWords": [
      {
        "word": "яблоко",
        "has": true,
        "hard": null
      },
      {
        "word": "дом",
        "has": false,
        "hard": null
      },
      {
        "word": "яма",
        "has": true,
        "hard": null
      },
      {
        "word": "кот",
        "has": false,
        "hard": null
      },
      {
        "word": "мяч",
        "has": true,
        "hard": null
      },
      {
        "word": "змея",
        "has": true,
        "hard": null
      }
    ],
    "positionWords": [
      {
        "word": "яблоко",
        "pos": "begin"
      },
      {
        "word": "яма",
        "pos": "begin"
      },
      {
        "word": "мяч",
        "pos": "mid"
      },
      {
        "word": "моряк",
        "pos": "mid"
      },
      {
        "word": "змея",
        "pos": "end"
      }
    ],
    "hardSoft": null,
    "readWords": [
      {
        "word": "яблоко"
      },
      {
        "word": "яма"
      },
      {
        "word": "мяч"
      },
      {
        "word": "змея"
      },
      {
        "word": "моряк"
      },
      {
        "word": "ягода"
      }
    ],
    "composeWords": [
      {
        "word": "мяч",
        "letters": [
          "Я",
          "М",
          "Ч"
        ]
      },
      {
        "word": "змея",
        "letters": [
          "Е",
          "З",
          "Я",
          "М"
        ]
      }
    ],
    "analysisWords": [
      {
        "word": "мяч",
        "scheme": [
          "soft",
          "vowel",
          "soft"
        ]
      },
      {
        "word": "моряк",
        "scheme": [
          "hard",
          "vowel",
          "soft",
          "vowel",
          "hard"
        ]
      }
    ],
    "syllables": [
      "ПЯ",
      "ВЯ",
      "ГЯ",
      "СЯ",
      "ДЯ",
      "БЯ",
      "ФЯ",
      "КЯ",
      "ЗЯ",
      "ТЯ",
      "МЯ",
      "НЯ"
    ],
    "grid": [
      "Я",
      "Х",
      "Ц",
      "О",
      "Ы",
      "Я",
      "У",
      "Я",
      "К",
      "Ж",
      "З",
      "Щ",
      "В",
      "Н",
      "Я",
      "Я",
      "Ш",
      "Й",
      "П",
      "Б"
    ],
    "trainWords": [
      "мяч",
      "яма",
      "яблоко",
      "змея",
      "ягода",
      "моряк"
    ],
    "maze": [
      {
        "x": 0,
        "y": 0,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 1,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 2,
        "y": 0,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 3,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 4,
        "y": 0,
        "n": true,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Р"
      },
      {
        "x": 0,
        "y": 1,
        "n": true,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 1,
        "y": 1,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 2,
        "y": 1,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Р"
      },
      {
        "x": 3,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 4,
        "y": 1,
        "n": false,
        "e": true,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 0,
        "y": 2,
        "n": false,
        "e": false,
        "s": false,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 2,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Р"
      },
      {
        "x": 2,
        "y": 2,
        "n": true,
        "e": true,
        "s": false,
        "w": false,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 3,
        "y": 2,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 4,
        "y": 2,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Я"
      },
      {
        "x": 0,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 1,
        "y": 3,
        "n": true,
        "e": true,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Р"
      },
      {
        "x": 2,
        "y": 3,
        "n": false,
        "e": false,
        "s": true,
        "w": true,
        "onPath": false,
        "ch": "А"
      },
      {
        "x": 3,
        "y": 3,
        "n": true,
        "e": false,
        "s": true,
        "w": false,
        "onPath": false,
        "ch": "Л"
      },
      {
        "x": 4,
        "y": 3,
        "n": false,
        "e": true,
        "s": false,
        "w": false,
        "onPath": true,
        "ch": "Я"
      }
    ],
    "charRows": [
      {
        "word": "яблоко",
        "sound": "[Й’А]",
        "voice": "звонкий",
        "bell": "🔔",
        "tags": [
          "гласный",
          "два звука в начале"
        ],
        "color": "red"
      }
    ],
    "charNote": "Гласный звук. В начале слова и после гласной буква Я обозначает два звука — [Й’А]; после согласного смягчает его.",
    "texts": {
      "unit": "буква Я",
      "presenceTitle": "В каком слове есть буква Я?",
      "presenceInstruction": "Назови картинку. Кружок красим красным цветом.",
      "presenceHint": "Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть буква Я. Кружок красим красным цветом.",
      "positionTitle": "Где в слове буква Я?",
      "positionInstruction": "Назови картинку и раскрась квадратик: начало, середина или конец слова.",
      "positionHint": "Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?",
      "hardSoftTitle": "Твёрдый или мягкий? [Я] или [Я’]",
      "hardSoftHint": "Назови слово. Какой звук слышится — твёрдый [Я] или мягкий [Я’]? Выбери Т или М.",
      "traceTitle": "Обведи букву Я",
      "traceHint": "Нажми на карточку с буквой Я — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.",
      "tracePicTitle": "Обведи и раскрась",
      "tracePicHint": "На листе обведи картинку по контуру, раскрась её и назови слово вслух.",
      "syllablesTitle": "Прочитай слоги",
      "syllablesHint": "Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.",
      "trainTitle": "Сосчитай слоги — едем на поезде",
      "trainHint": "Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.",
      "mazeTitle": "Пройди лабиринт пальцем",
      "mazeHint": "Проведи пальцем от старта до финиша только по буквам Я. Заехал на другую букву — путь начнётся сначала.",
      "readTitle": "Прочитай слова",
      "readHint": "Нажми на слово — услышишь его. Слова с дефисом читай по слогам.",
      "composeTitle": "Составь и запиши слова",
      "composeHint": "Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.",
      "analysisTitle": "Звукобуквенный анализ слова",
      "analysisHint": "Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.",
      "charTitle": "Характеристика звука"
    }
  }
];

export const LOGOPEDIYA_BY_LETTER: Record<string, LogopediyaLetter> = Object.fromEntries(LOGOPEDIYA_LETTERS.map((b) => [b.letter, b]));

export const LOGOPEDIYA_WORD_ART: Record<string, LogopediyaWordArt> = {
  'автобус': { emoji: '🚌', img: require('../../assets/images/logopediya/zadaniya/avtobus.webp') },
  'аист': { emoji: '🦢', img: require('../../assets/images/words/aist.webp') },
  'ананас': { emoji: '🍍', img: require('../../assets/images/logopediya/pervye-bukvy/ananas.webp') },
  'апельсин': { emoji: '🍊', img: require('../../assets/images/logopediya/pervye-bukvy/apelsin.webp') },
  'арбуз': { emoji: '🍉', img: require('../../assets/images/logopediya/pervye-bukvy/arbuz.webp') },
  'бабочка': { emoji: '🦋', img: require('../../assets/images/words/b2.webp') },
  'банан': { emoji: '🍌', img: require('../../assets/images/words/b1.webp') },
  'бант': { emoji: '🎀', img: require('../../assets/images/words/bant.webp') },
  'барабан': { emoji: '🥁', img: require('../../assets/images/logopediya/paroli/baraban.webp') },
  'белка': { emoji: '🐿️', img: require('../../assets/images/logopediya/zadaniya/belka.webp') },
  'бизон': { emoji: '🦬', img: require('../../assets/images/logopediya/paroli/bizon.webp') },
  'брюки': { emoji: '👖', img: require('../../assets/images/words/bryuki.webp') },
  'ваза': { emoji: '🏺', img: require('../../assets/images/words/vaza.webp') },
  'ведро': { emoji: '🪣', img: require('../../assets/images/words/vedro.webp') },
  'ветер': { emoji: '💨', img: require('../../assets/images/words/veter.webp') },
  'вода': { emoji: '💧', img: require('../../assets/images/logopediya/zadaniya/voda.webp') },
  'волк': { emoji: '🐺', img: require('../../assets/images/words/v2.webp') },
  'воробей': { emoji: '🐦', img: require('../../assets/images/words/vorobey.webp') },
  'гитара': { emoji: '🎸', img: require('../../assets/images/words/gitara.webp') },
  'глаз': { emoji: '👁️', img: require('../../assets/images/words/glaz.webp') },
  'гора': { emoji: '⛰️', img: require('../../assets/images/logopediya/paroli/gora.webp') },
  'гриб': { emoji: '🍄', img: require('../../assets/images/logopediya/pervye-bukvy/grib.webp') },
  'груша': { emoji: '🍐', img: require('../../assets/images/logopediya/paroli/grusha.webp') },
  'дельфин': { emoji: '🐬', img: require('../../assets/images/words/d2.webp') },
  'дерево': { emoji: '🌳', img: require('../../assets/images/words/d3.webp') },
  'диван': { emoji: '🛋️', img: require('../../assets/images/words/divan.webp') },
  'дом': { emoji: '🏠', img: require('../../assets/images/logopediya/pervye-bukvy/dom.webp') },
  'домик': { emoji: '🏠', img: require('../../assets/images/words/d1.webp') },
  'дуэт': { emoji: '🎭', img: require('../../assets/images/words/duet.webp') },
  'дыня': { emoji: '🍈', img: require('../../assets/images/logopediya/paroli/dynya.webp') },
  'ель': { emoji: '🌲', img: require('../../assets/images/logopediya/volshebnaya-bukva/el.webp') },
  'енот': { emoji: '🦝', img: require('../../assets/images/words/e2.webp') },
  'жаба': { emoji: '🐸', img: require('../../assets/images/words/j2.webp') },
  'жираф': { emoji: '🦒', img: require('../../assets/images/words/je1.webp') },
  'жук': { emoji: '🪲', img: require('../../assets/images/words/j1.webp') },
  'забор': { emoji: '🚧', img: require('../../assets/images/logopediya/paroli/zabor.webp') },
  'зайка': { emoji: '🐰', img: require('../../assets/images/words/z2.webp') },
  'заяц': { emoji: '🐇', img: require('../../assets/images/logopediya/pervye-bukvy/zayats.webp') },
  'звезда': { emoji: '⭐', img: require('../../assets/images/logopediya/zadaniya/zvezda.webp') },
  'зебра': { emoji: '🦓', img: require('../../assets/images/words/z1.webp') },
  'зима': { emoji: '❄️', img: require('../../assets/images/logopediya/paroli/zima.webp') },
  'змея': { emoji: '🐍', img: require('../../assets/images/words/z3.webp') },
  'ива': { emoji: '🌳', img: require('../../assets/images/logopediya/volshebnaya-bukva/iva.webp') },
  'игра': { emoji: '🎲', img: require('../../assets/images/logopediya/paroli/igra.webp') },
  'игрушка': { emoji: '🧸', img: require('../../assets/images/words/i2.webp') },
  'изюм': { emoji: '🍇', img: require('../../assets/images/words/izyum.webp') },
  'индюк': { emoji: '🦃', img: require('../../assets/images/words/i1.webp') },
  'йогурт': { emoji: '🥛', img: require('../../assets/images/words/yo1.webp') },
  'йод': { emoji: '🧪', img: require('../../assets/images/words/yod.webp') },
  'какаду': { emoji: '🦜', img: require('../../assets/images/words/kakadu.webp') },
  'карандаш': { emoji: '✏️', img: require('../../assets/images/words/karandash.webp') },
  'кеды': { emoji: '👟', img: require('../../assets/images/words/kedy.webp') },
  'кит': { emoji: '🐋', img: require('../../assets/images/logopediya/tverdye-myagkie/kit.webp') },
  'ключ': { emoji: '🔑', img: require('../../assets/images/words/klyuch.webp') },
  'книга': { emoji: '📖', img: require('../../assets/images/logopediya/paroli/kniga.webp') },
  'конь': { emoji: '🐴', img: require('../../assets/images/logopediya/pervye-bukvy/kon.webp') },
  'корова': { emoji: '🐄', img: require('../../assets/images/logopediya/paroli/korova.webp') },
  'кот': { emoji: '🐱', img: require('../../assets/images/logopediya/volshebnaya-bukva/kot.webp') },
  'кофта': { emoji: '👚', img: require('../../assets/images/words/kofta.webp') },
  'кран': { emoji: '🚰', img: require('../../assets/images/logopediya/volshebnaya-bukva/kran.webp') },
  'курица': { emoji: '🐔', img: require('../../assets/images/words/kurica.webp') },
  'лампа': { emoji: '💡', img: require('../../assets/images/logopediya/paroli/lampa.webp') },
  'лев': { emoji: '🦁', img: require('../../assets/images/logopediya/volshebnaya-bukva/lev.webp') },
  'лес': { emoji: '🌲', img: require('../../assets/images/logopediya/zadaniya/les.webp') },
  'лещ': { emoji: '🐟', img: require('../../assets/images/logopediya/volshebnaya-bukva/lesh.webp') },
  'лимон': { emoji: '🍋', img: require('../../assets/images/words/l2.webp') },
  'лиса': { emoji: '🦊', img: require('../../assets/images/logopediya/paroli/lisa.webp') },
  'луг': { emoji: '🌼', img: require('../../assets/images/logopediya/volshebnaya-bukva/lug.webp') },
  'лужа': { emoji: '💦', img: require('../../assets/images/words/luzha.webp') },
  'луна': { emoji: '🌙', img: require('../../assets/images/logopediya/paroli/luna.webp') },
  'люстра': { emoji: '💡', img: require('../../assets/images/words/lyustra.webp') },
  'лёд': { emoji: '🧊', img: require('../../assets/images/words/lyod.webp') },
  'майка': { emoji: '👕', img: require('../../assets/images/words/mayka.webp') },
  'мак': { emoji: '🌺', img: require('../../assets/images/words/mak.webp') },
  'мама': { emoji: '👩', img: require('../../assets/images/words/mama.webp') },
  'мех': { emoji: '🧥', img: require('../../assets/images/logopediya/volshebnaya-bukva/meh.webp') },
  'миска': { emoji: '🥣', img: require('../../assets/images/words/miska.webp') },
  'мишка': { emoji: '🐻', img: require('../../assets/images/words/m2.webp') },
  'море': { emoji: '🌊', img: require('../../assets/images/logopediya/paroli/more.webp') },
  'моряк': { emoji: '⚓', img: require('../../assets/images/words/moryak.webp') },
  'муравей': { emoji: '🐜', img: require('../../assets/images/words/muravey.webp') },
  'муха': { emoji: '🪰', img: require('../../assets/images/words/muha.webp') },
  'мухи': { emoji: '🪰', img: require('../../assets/images/words/muha.webp') },
  'мышка': { emoji: '🐭', img: require('../../assets/images/words/m1.webp') },
  'мяч': { emoji: '⚽', img: require('../../assets/images/logopediya/zadaniya/myach.webp') },
  'мёд': { emoji: '🍯', img: require('../../assets/images/words/myod.webp') },
  'нить': { emoji: '🧵', img: require('../../assets/images/words/nit.webp') },
  'ноги': { emoji: '🦵', img: require('../../assets/images/words/nogi.webp') },
  'нос': { emoji: '👃', img: require('../../assets/images/logopediya/pervye-bukvy/nos.webp') },
  'носорог': { emoji: '🦏', img: require('../../assets/images/words/n2.webp') },
  'облако': { emoji: '☁️', img: require('../../assets/images/logopediya/pervye-bukvy/oblako.webp') },
  'овца': { emoji: '🐑', img: require('../../assets/images/words/ovtsa.webp') },
  'огород': { emoji: '🥕', img: require('../../assets/images/logopediya/paroli/ogorod.webp') },
  'огурец': { emoji: '🥒', img: require('../../assets/images/words/ogurets.webp') },
  'окно': { emoji: '🪟', img: require('../../assets/images/logopediya/paroli/okno.webp') },
  'орехи': { emoji: '🥜', img: require('../../assets/images/words/orehi.webp') },
  'орёл': { emoji: '🦅', img: require('../../assets/images/words/oryol.webp') },
  'оса': { emoji: '🐝', img: require('../../assets/images/logopediya/volshebnaya-bukva/osa.webp') },
  'очки': { emoji: '👓', img: require('../../assets/images/logopediya/volshebnaya-bukva/ochki.webp') },
  'палец': { emoji: '👆', img: require('../../assets/images/words/palets.webp') },
  'пальто': { emoji: '🧥', img: require('../../assets/images/logopediya/paroli/palto.webp') },
  'петух': { emoji: '🐓', img: require('../../assets/images/words/p2.webp') },
  'пингвин': { emoji: '🐧', img: require('../../assets/images/words/p1.webp') },
  'пирог': { emoji: '🥧', img: require('../../assets/images/logopediya/paroli/pirog.webp') },
  'плащ': { emoji: '🧥', img: require('../../assets/images/words/plashch.webp') },
  'подарок': { emoji: '🎁', img: require('../../assets/images/logopediya/pervye-bukvy/podarok.webp') },
  'пони': { emoji: '🐴', img: require('../../assets/images/logopediya/paroli/poni.webp') },
  'поэт': { emoji: '✍️', img: require('../../assets/images/words/poet.webp') },
  'рак': { emoji: '🦀', img: require('../../assets/images/logopediya/volshebnaya-bukva/rak.webp') },
  'река': { emoji: '🏞️', img: require('../../assets/images/logopediya/tverdye-myagkie/reka.webp') },
  'рис': { emoji: '🍚', img: require('../../assets/images/logopediya/volshebnaya-bukva/ris.webp') },
  'роза': { emoji: '🌹', img: require('../../assets/images/logopediya/kruzhochki/roza.webp') },
  'роща': { emoji: '🌳', img: require('../../assets/images/words/roshcha.webp') },
  'рука': { emoji: '✋', img: require('../../assets/images/logopediya/paroli/ruka.webp') },
  'рыба': { emoji: '🐟', img: require('../../assets/images/logopediya/paroli/ryba.webp') },
  'самолёт': { emoji: '✈️', img: require('../../assets/images/logopediya/paroli/samolyot.webp') },
  'санки': { emoji: '🛷', img: require('../../assets/images/logopediya/pervye-bukvy/sanki.webp') },
  'сапоги': { emoji: '👢', img: require('../../assets/images/logopediya/kruzhochki/sapogi.webp') },
  'село': { emoji: '🏡', img: require('../../assets/images/words/selo.webp') },
  'сено': { emoji: '🌾', img: require('../../assets/images/words/seno.webp') },
  'слон': { emoji: '🐘', img: require('../../assets/images/words/c1.webp') },
  'собака': { emoji: '🐶', img: require('../../assets/images/logopediya/paroli/sobaka.webp') },
  'сова': { emoji: '🦉', img: require('../../assets/images/words/c2.webp') },
  'сок': { emoji: '🧃', img: require('../../assets/images/logopediya/kruzhochki/sok.webp') },
  'солнце': { emoji: '☀️', img: require('../../assets/images/words/solnce.webp') },
  'стул': { emoji: '🪑', img: require('../../assets/images/logopediya/zadaniya/stul.webp') },
  'суп': { emoji: '🍲', img: require('../../assets/images/words/sup.webp') },
  'сыр': { emoji: '🧀', img: require('../../assets/images/logopediya/zadaniya/syr.webp') },
  'телефон': { emoji: '☎️', img: require('../../assets/images/logopediya/zadaniya/telefon.webp') },
  'тигр': { emoji: '🐯', img: require('../../assets/images/words/t1.webp') },
  'топор': { emoji: '🪓', img: require('../../assets/images/logopediya/paroli/topor.webp') },
  'торт': { emoji: '🎂', img: require('../../assets/images/logopediya/pervye-bukvy/tort.webp') },
  'трава': { emoji: '🌿', img: require('../../assets/images/logopediya/paroli/trava.webp') },
  'туча': { emoji: '⛈️', img: require('../../assets/images/words/tucha.webp') },
  'тыква': { emoji: '🎃', img: require('../../assets/images/words/tykva.webp') },
  'улитка': { emoji: '🐌', img: require('../../assets/images/words/u2.webp') },
  'улица': { emoji: '🛣️', img: require('../../assets/images/words/ulitsa.webp') },
  'усы': { emoji: '🥸', img: require('../../assets/images/logopediya/volshebnaya-bukva/usy.webp') },
  'утка': { emoji: '🦆', img: require('../../assets/images/logopediya/volshebnaya-bukva/utka.webp') },
  'ухо': { emoji: '👂', img: require('../../assets/images/words/uho.webp') },
  'фиалка': { emoji: '🪻', img: require('../../assets/images/words/fialka.webp') },
  'филин': { emoji: '🦉', img: require('../../assets/images/words/filin.webp') },
  'флаг': { emoji: '🚩', img: require('../../assets/images/words/flag.webp') },
  'фонарь': { emoji: '🏮', img: require('../../assets/images/words/f3.webp') },
  'халат': { emoji: '🥋', img: require('../../assets/images/logopediya/paroli/halat.webp') },
  'хлеб': { emoji: '🍞', img: require('../../assets/images/words/h1.webp') },
  'хомяк': { emoji: '🐹', img: require('../../assets/images/words/homyak.webp') },
  'цветок': { emoji: '🌸', img: require('../../assets/images/logopediya/paroli/tsvetok.webp') },
  'цыплёнок': { emoji: '🐤', img: require('../../assets/images/words/ce2.webp') },
  'чай': { emoji: '🍵', img: require('../../assets/images/words/chay.webp') },
  'часы': { emoji: '⏰', img: require('../../assets/images/words/ch1.webp') },
  'черепаха': { emoji: '🐢', img: require('../../assets/images/words/ch2.webp') },
  'шапка': { emoji: '🧢', img: require('../../assets/images/logopediya/kruzhochki/shapka.webp') },
  'шар': { emoji: '🎈', img: require('../../assets/images/words/sh2.webp') },
  'шарики': { emoji: '🎈', img: require('../../assets/images/words/shariki.webp') },
  'шарф': { emoji: '🧣', img: require('../../assets/images/logopediya/pervye-bukvy/sharf.webp') },
  'шкаф': { emoji: '🗄️', img: require('../../assets/images/words/shkaf.webp') },
  'щенок': { emoji: '🐶', img: require('../../assets/images/words/shchenok.webp') },
  'щука': { emoji: '🐠', img: require('../../assets/images/words/sha1.webp') },
  'щётка': { emoji: '🪥', img: require('../../assets/images/words/sha2.webp') },
  'эскимо': { emoji: '🍦', img: require('../../assets/images/words/ee1.webp') },
  'этаж': { emoji: '🏢', img: require('../../assets/images/words/etazh.webp') },
  'эхо': { emoji: '🔊', img: require('../../assets/images/words/ekho.webp') },
  'юбка': { emoji: '👗', img: require('../../assets/images/words/yu1.webp') },
  'юла': { emoji: '🪀', img: require('../../assets/images/words/yu2.webp') },
  'яблоко': { emoji: '🍎', img: require('../../assets/images/logopediya/paroli/yabloko.webp') },
  'ягода': { emoji: '🍓', img: require('../../assets/images/logopediya/zadaniya/yagoda.webp') },
  'яма': { emoji: '🕳️', img: require('../../assets/images/words/yama.webp') },
  'ящик': { emoji: '📦', img: require('../../assets/images/words/yashchik.webp') },
  'ёж': { emoji: '🦔', img: require('../../assets/images/words/ezh.webp') },
  'ёжик': { emoji: '🦔', img: require('../../assets/images/words/ye1.webp') },
  'ёлка': { emoji: '🎄', img: require('../../assets/images/logopediya/pervye-bukvy/yolka.webp') },
};

export const LOGOPEDIYA_RASKRASKI: Record<string, number> = {
  'a': require('../../assets/images/logopediya/raskraski/a.webp'),
  'b': require('../../assets/images/logopediya/raskraski/b.webp'),
  'c': require('../../assets/images/logopediya/raskraski/c.webp'),
  'ch': require('../../assets/images/logopediya/raskraski/ch.webp'),
  'd': require('../../assets/images/logopediya/raskraski/d.webp'),
  'e': require('../../assets/images/logopediya/raskraski/e.webp'),
  'euu': require('../../assets/images/logopediya/raskraski/euu.webp'),
  'ey': require('../../assets/images/logopediya/raskraski/ey.webp'),
  'f': require('../../assets/images/logopediya/raskraski/f.webp'),
  'g': require('../../assets/images/logopediya/raskraski/g.webp'),
  'h': require('../../assets/images/logopediya/raskraski/h.webp'),
  'i': require('../../assets/images/logopediya/raskraski/i.webp'),
  'ii': require('../../assets/images/logopediya/raskraski/ii.webp'),
  'je': require('../../assets/images/logopediya/raskraski/je.webp'),
  'k': require('../../assets/images/logopediya/raskraski/k.webp'),
  'l': require('../../assets/images/logopediya/raskraski/l.webp'),
  'm': require('../../assets/images/logopediya/raskraski/m.webp'),
  'n': require('../../assets/images/logopediya/raskraski/n.webp'),
  'o': require('../../assets/images/logopediya/raskraski/o.webp'),
  'p': require('../../assets/images/logopediya/raskraski/p.webp'),
  'r': require('../../assets/images/logopediya/raskraski/r.webp'),
  's': require('../../assets/images/logopediya/raskraski/s.webp'),
  'sh': require('../../assets/images/logopediya/raskraski/sh.webp'),
  'shhh': require('../../assets/images/logopediya/raskraski/shhh.webp'),
  't': require('../../assets/images/logopediya/raskraski/t.webp'),
  'u': require('../../assets/images/logopediya/raskraski/u.webp'),
  'v': require('../../assets/images/logopediya/raskraski/v.webp'),
  'ya': require('../../assets/images/logopediya/raskraski/ya.webp'),
  'yoo': require('../../assets/images/logopediya/raskraski/yoo.webp'),
  'z': require('../../assets/images/logopediya/raskraski/z.webp'),
};
