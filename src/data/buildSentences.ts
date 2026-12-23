/**
 * Предложения для игры «Собери предложение» (build-sentence.tsx).
 *
 * Строительный блок - слово (в «Собери слово» был слог). Ребёнок тапает слова
 * по порядку и получает короткую фразу: закрываем пробел «слово → предложение».
 *
 * Правила данных:
 *  - `text` - вся фраза заглавными (для озвучки целиком и для показа на карточке);
 *  - `words[i].sound` - строчными: TTS произносит слово естественно;
 *  - `words.map(w => w.text).join(' ') === text` (держится тестом);
 *  - `level` = число слов (в MVP 2 и 3; 4 слова с предлогами - бэклог);
 *  - `emoji` - эмодзи-сцена на карточку (страховка: 23 предложения имеют
 *    видео-петлю, 2 — картинку SENTENCE_IMAGES, см. sentenceVideos.ts).
 *
 * Допустимые слова: каждое слово предложения должно встречаться ребёнку раньше -
 * либо в `BUILD_WORDS_MAIN`/`BUILD_WORDS_EASY` («Собери слово»), либо в
 * `BASE_SENTENCE_WORDS` ниже. Хочется новое слово - сначала дописать его в
 * BASE_SENTENCE_WORDS, потом использовать (тест это проверяет).
 */
import { BUILD_WORDS_EASY, BUILD_WORDS_MAIN } from './buildWords';

export type SentenceWord = {
  /** «МАМА» - на кнопке и в слоте */
  text: string;
  /** «мама» - для TTS (нижний регистр, чтобы речь звучала естественно) */
  sound: string;
};

export type Sentence = {
  /** 'mama-moet-ramu' - стабильный ключ (защита от повторов в раздаче) */
  id: string;
  /** «МАМА МОЕТ РАМУ» (для озвучки целиком) */
  text: string;
  words: SentenceWord[];
  /** Эмодзи-сцена-фолбэк: «👩🧼🪟» (основной визуал — видео/картинка) */
  emoji: string;
  /** Количество слов */
  level: 2 | 3;
};

/**
 * Слова, которых нет в «Собери слово», но они нужны предложениям.
 * Список намеренно короткий: это не словарь, а разрешение использовать слово
 * в фразе (ребёнок уже встречал его в «Алфавите» / «Букве потерялась»).
 */
export const BASE_SENTENCE_WORDS = [
  // люди
  'МАМА',
  'ПАПА',
  'БАБУШКА',
  'БРАТ',
  'ДЕВОЧКА',
  'МАЛЬЧИК',
  'ДЕТИ',
  'ОЛЯ',
  // животные (в BUILD_WORDS_MAIN есть только КОШКА/СОБАКА/МЫШКА)
  'КОТ',
  'ПТИЦА',
  // глаголы
  'СПИТ',
  'ЕСТ',
  'ПЬЁТ',
  'ИДЁТ',
  'БЕЖИТ',
  'ЛЕТИТ',
  'ЧИТАЕТ',
  'РИСУЕТ',
  'ИГРАЕТ',
  'ИГРАЮТ',
  'ПОЁТ',
  'МОЕТ',
  'ВАРИТ',
  'ЛОВИТ',
  'ЧИНИТ',
  'ВЯЖЕТ',
  'ЛАЕТ',
  'СВЕТИТ',
  // предметы и прочее
  'ДОМА',
  'РАМУ',
  'МОЛОКО',
  'ХЛЕБ',
  'КНИГУ',
  'ДОМ',
  'КОСТЬ',
  'ШАРФ',
  'РЫБУ',
  'МЫШКУ',
  'ВМЕСТЕ',
  'СТУЛ',
  'СУП',
  'КОТА',
  'ЯБЛОКО',
  'СЫР',
  // природные
  'СОЛНЦЕ',
  'ДОЖДЬ',
] as const;

export const SENTENCES: Sentence[] = [
  // ─── Уровень 1: два слова ─────────────────────────────────
  {
    id: 'kot-spit',
    text: 'КОТ СПИТ',
    emoji: '🐱😴',
    level: 2,
    words: [
      { text: 'КОТ', sound: 'кот' },
      { text: 'СПИТ', sound: 'спит' },
    ],
  },
  {
    id: 'mama-doma',
    text: 'МАМА ДОМА',
    emoji: '👩🏠',
    level: 2,
    words: [
      { text: 'МАМА', sound: 'мама' },
      { text: 'ДОМА', sound: 'дома' },
    ],
  },
  {
    id: 'papa-est',
    text: 'ПАПА ЕСТ',
    emoji: '👨🍽',
    level: 2,
    words: [
      { text: 'ПАПА', sound: 'папа' },
      { text: 'ЕСТ', sound: 'ест' },
    ],
  },
  {
    id: 'sobaka-laet',
    text: 'СОБАКА ЛАЕТ',
    emoji: '🐶💬',
    level: 2,
    words: [
      { text: 'СОБАКА', sound: 'собака' },
      { text: 'ЛАЕТ', sound: 'лает' },
    ],
  },
  {
    id: 'ptica-letit',
    text: 'ПТИЦА ЛЕТИТ',
    emoji: '🐦☁️',
    level: 2,
    words: [
      { text: 'ПТИЦА', sound: 'птица' },
      { text: 'ЛЕТИТ', sound: 'летит' },
    ],
  },
  {
    id: 'solnce-svetit',
    text: 'СОЛНЦЕ СВЕТИТ',
    emoji: '☀️✨',
    level: 2,
    words: [
      { text: 'СОЛНЦЕ', sound: 'солнце' },
      { text: 'СВЕТИТ', sound: 'светит' },
    ],
  },
  {
    id: 'dozhd-idet',
    text: 'ДОЖДЬ ИДЁТ',
    emoji: '🌧️💧',
    level: 2,
    words: [
      { text: 'ДОЖДЬ', sound: 'дождь' },
      { text: 'ИДЁТ', sound: 'идёт' },
    ],
  },
  {
    id: 'devochka-poet',
    text: 'ДЕВОЧКА ПОЁТ',
    emoji: '👧🎵',
    level: 2,
    words: [
      { text: 'ДЕВОЧКА', sound: 'девочка' },
      { text: 'ПОЁТ', sound: 'поёт' },
    ],
  },
  {
    id: 'malchik-igraet',
    text: 'МАЛЬЧИК ИГРАЕТ',
    emoji: '👦🧸',
    level: 2,
    words: [
      { text: 'МАЛЬЧИК', sound: 'мальчик' },
      { text: 'ИГРАЕТ', sound: 'играет' },
    ],
  },
  {
    id: 'myshka-bezhit',
    text: 'МЫШКА БЕЖИТ',
    emoji: '🐭💨',
    level: 2,
    words: [
      { text: 'МЫШКА', sound: 'мышка' },
      { text: 'БЕЖИТ', sound: 'бежит' },
    ],
  },

  // ─── Уровень 2: три слова ─────────────────────────────────
  {
    id: 'mama-moet-ramu',
    text: 'МАМА МОЕТ РАМУ',
    emoji: '👩🧼🪟',
    level: 3,
    words: [
      { text: 'МАМА', sound: 'мама' },
      { text: 'МОЕТ', sound: 'моет' },
      { text: 'РАМУ', sound: 'раму' },
    ],
  },
  {
    id: 'kot-pet-moloko',
    text: 'КОТ ПЬЁТ МОЛОКО',
    emoji: '🐱🥛',
    level: 3,
    words: [
      { text: 'КОТ', sound: 'кот' },
      { text: 'ПЬЁТ', sound: 'пьёт' },
      { text: 'МОЛОКО', sound: 'молоко' },
    ],
  },
  {
    id: 'ptica-est-hleb',
    text: 'ПТИЦА ЕСТ ХЛЕБ',
    emoji: '🐦🍞',
    level: 3,
    words: [
      { text: 'ПТИЦА', sound: 'птица' },
      { text: 'ЕСТ', sound: 'ест' },
      { text: 'ХЛЕБ', sound: 'хлеб' },
    ],
  },
  {
    id: 'papa-chitaet-knigu',
    text: 'ПАПА ЧИТАЕТ КНИГУ',
    emoji: '👨📖',
    level: 3,
    words: [
      { text: 'ПАПА', sound: 'папа' },
      { text: 'ЧИТАЕТ', sound: 'читает' },
      { text: 'КНИГУ', sound: 'книгу' },
    ],
  },
  {
    id: 'devochka-risuet-dom',
    text: 'ДЕВОЧКА РИСУЕТ ДОМ',
    emoji: '👧🖍️🏠',
    level: 3,
    words: [
      { text: 'ДЕВОЧКА', sound: 'девочка' },
      { text: 'РИСУЕТ', sound: 'рисует' },
      { text: 'ДОМ', sound: 'дом' },
    ],
  },
  {
    id: 'sobaka-est-kost',
    text: 'СОБАКА ЕСТ КОСТЬ',
    emoji: '🐶🦴',
    level: 3,
    words: [
      { text: 'СОБАКА', sound: 'собака' },
      { text: 'ЕСТ', sound: 'ест' },
      { text: 'КОСТЬ', sound: 'кость' },
    ],
  },
  {
    id: 'babushka-vyazhet-sharf',
    text: 'БАБУШКА ВЯЖЕТ ШАРФ',
    emoji: '👵🧶🧣',
    level: 3,
    words: [
      { text: 'БАБУШКА', sound: 'бабушка' },
      { text: 'ВЯЖЕТ', sound: 'вяжет' },
      { text: 'ШАРФ', sound: 'шарф' },
    ],
  },
  {
    id: 'malchik-lovit-rybu',
    text: 'МАЛЬЧИК ЛОВИТ РЫБУ',
    emoji: '👦🎣🐟',
    level: 3,
    words: [
      { text: 'МАЛЬЧИК', sound: 'мальчик' },
      { text: 'ЛОВИТ', sound: 'ловит' },
      { text: 'РЫБУ', sound: 'рыбу' },
    ],
  },
  {
    id: 'koshka-lovit-myshku',
    text: 'КОШКА ЛОВИТ МЫШКУ',
    emoji: '🐱🐭',
    level: 3,
    words: [
      { text: 'КОШКА', sound: 'кошка' },
      { text: 'ЛОВИТ', sound: 'ловит' },
      { text: 'МЫШКУ', sound: 'мышку' },
    ],
  },
  {
    id: 'deti-igrayut-vmeste',
    text: 'ДЕТИ ИГРАЮТ ВМЕСТЕ',
    emoji: '🧒👧🧸',
    level: 3,
    words: [
      { text: 'ДЕТИ', sound: 'дети' },
      { text: 'ИГРАЮТ', sound: 'играют' },
      { text: 'ВМЕСТЕ', sound: 'вместе' },
    ],
  },
  {
    id: 'papa-chinit-stul',
    text: 'ПАПА ЧИНИТ СТУЛ',
    emoji: '👨🔧🪑',
    level: 3,
    words: [
      { text: 'ПАПА', sound: 'папа' },
      { text: 'ЧИНИТ', sound: 'чинит' },
      { text: 'СТУЛ', sound: 'стул' },
    ],
  },
  {
    id: 'mama-varit-sup',
    text: 'МАМА ВАРИТ СУП',
    emoji: '👩🍲',
    level: 3,
    words: [
      { text: 'МАМА', sound: 'мама' },
      { text: 'ВАРИТ', sound: 'варит' },
      { text: 'СУП', sound: 'суп' },
    ],
  },
  {
    id: 'brat-risuet-kota',
    text: 'БРАТ РИСУЕТ КОТА',
    emoji: '👦🖍️🐱',
    level: 3,
    words: [
      { text: 'БРАТ', sound: 'брат' },
      { text: 'РИСУЕТ', sound: 'рисует' },
      { text: 'КОТА', sound: 'кота' },
    ],
  },
  {
    id: 'olya-est-yabloko',
    text: 'ОЛЯ ЕСТ ЯБЛОКО',
    emoji: '👧🍎',
    level: 3,
    words: [
      { text: 'ОЛЯ', sound: 'оля' },
      { text: 'ЕСТ', sound: 'ест' },
      { text: 'ЯБЛОКО', sound: 'яблоко' },
    ],
  },
  {
    id: 'myshka-est-syr',
    text: 'МЫШКА ЕСТ СЫР',
    emoji: '🐭🧀',
    level: 3,
    words: [
      { text: 'МЫШКА', sound: 'мышка' },
      { text: 'ЕСТ', sound: 'ест' },
      { text: 'СЫР', sound: 'сыр' },
    ],
  },
];

/** Все слова, которые ребёнок уже видел/собирал в других режимах. */
export const KNOWN_WORDS: ReadonlySet<string> = new Set([
  ...BUILD_WORDS_MAIN.map((w) => w.text),
  ...BUILD_WORDS_EASY.map((w) => w.text),
  ...BASE_SENTENCE_WORDS,
]);

/** Предложения по числу слов (пул раздачи). */
export function sentencesForLevel(level: 2 | 3): Sentence[] {
  return SENTENCES.filter((s) => s.level === level);
}
