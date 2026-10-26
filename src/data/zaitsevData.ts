/**
 * Данные для игры «Кубики Зайцева» (zaitsev-cubes.tsx).
 *
 * Методика (упрощённая для мобильного):
 *  — 1 слог = 1 кубик («склад»); слово на карточке показывается ЦЕЛИКОМ.
 *  — Цвет кубика — по типу склада (см. CUBE_COLORS в utils/theme.ts):
 *    золотой — гласный склад (А, О, У, Я, ...);
 *    синий — твёрдый склад (МА, ПА, НО, ...);
 *    зелёный — мягкий склад (МЯ, ЧА, ЩУ, ...).
 *
 * syllableKind: Ж Ш Ц — всегда твёрдые (ЖИ/ШИ/ЦИ не смягчают согласную),
 * Й Ч Щ — всегда мягкие; ЯЁЮИЕ смягчают предыдущую согласную.
 *
 * Пути к картинкам сверены вручную с src/data/alphabet.ts.
 * Слово без картинки в массив НЕ добавлять — fallback на emoji не используем
 * (см. missing-letter.tsx).
 *
 * `sound` — что произносит TTS для отдельного склада (строчными, чтобы речь
 * звучала естественно — тот же приём, что в buildWords.ts).
 */

import type { SyllableKind } from '../utils/theme';

export type ZaitsevSyllable = {
  text: string; // 'МА'
  sound: string; // 'ма' — для Speech.speak (строчными, см. шапку)
  kind: SyllableKind;
};

export type ZaitsevWord = {
  text: string; // 'МАМА'
  emoji: string; // '👩'
  image: number; // require('../../assets/images/words/...')
  syllables: ZaitsevSyllable[];
  /** Опциональный стих для кнопки «🎵 Стих» после победы */
  verse?: string;
};

// ─── Классификация склада ─────────────────────────────────

const VOWELS = 'АОУЫЭЯЁЮИЕ';
const SOFTENING = 'ЯЁЮИЕ'; // смягчают предыдущую согласную
const ALWAYS_HARD = 'ЖШЦ'; // ЖИ/ШИ/ЦИ — согласная остаётся твёрдой
const ALWAYS_SOFT = 'ЙЧЩ'; // всегда мягкие

/**
 * Тип склада по буквам: гласный / твёрдый / мягкий.
 * Примеры: МА → hard, МЯ → soft, А → vowel, ЧА → soft, ЩУ → soft, ЖИ → hard.
 */
export function syllableKind(text: string): SyllableKind {
  if (!text) return 'hard';
  const first = text[0].toUpperCase();
  if (VOWELS.includes(first)) return 'vowel';
  if (ALWAYS_HARD.includes(first)) return 'hard';
  if (ALWAYS_SOFT.includes(first)) return 'soft';
  // Ищем гласную — если она смягчающая, согласная перед ней мягкая
  for (let i = 1; i < text.length; i++) {
    const ch = text[i].toUpperCase();
    if (VOWELS.includes(ch) && SOFTENING.includes(ch)) return 'soft';
  }
  return 'hard';
}

/** Слог с автоклассификацией (kind вычисляется — не рассинхронизируется вручную) */
function syl(text: string): ZaitsevSyllable {
  return { text, sound: text.toLowerCase(), kind: syllableKind(text) };
}

// ─── Слова ────────────────────────────────────────────────

/** Основной пул: слова из 2+ слогов (1-сложные — только в easy-пуле для онбординга) */
export const ZAITSEV_WORDS: ZaitsevWord[] = [
  {
    text: 'МЫШКА',
    emoji: '🐭',
    image: require('../../assets/images/words/m1.jpg'),
    syllables: [syl('МЫШ'), syl('КА')],
    verse: 'Мышка серая бежит,\nХвостиком по полу стучит.',
  },
  {
    text: 'МЕДВЕДЬ',
    emoji: '🐻',
    image: require('../../assets/images/words/m2.jpg'),
    syllables: [syl('МЕД'), syl('ВЕДЬ')],
    verse: 'Медведь в берлоге спит,\nЗимой к нему зима не спешит.',
  },
  {
    text: 'ИГРУШКА',
    emoji: '🧸',
    image: require('../../assets/images/words/i2.jpg'),
    syllables: [syl('ИГ'), syl('РУШ'), syl('КА')],
  },
  {
    text: 'КОРОВА',
    emoji: '🐮',
    image: require('../../assets/images/words/k1.jpg'),
    syllables: [syl('КО'), syl('РО'), syl('ВА')],
    verse: 'Корова на лугу пасётся,\nМолоко всем в дом собьётся.',
  },
  {
    text: 'ЗЕБРА',
    emoji: '🦓',
    image: require('../../assets/images/words/z1.jpg'),
    syllables: [syl('ЗЕ'), syl('БРА')],
  },
  {
    text: 'ЗАЯЦ',
    emoji: '🐇',
    image: require('../../assets/images/words/z2.jpg'),
    syllables: [syl('ЗА'), syl('ЯЦ')],
    verse: 'Зайка серенький сидит\nИ морковкою хрустит.',
  },
  {
    text: 'ЗМЕЯ',
    emoji: '🐍',
    image: require('../../assets/images/words/z3.jpg'),
    syllables: [syl('ЗМЕ'), syl('Я')],
  },
  {
    text: 'ЁЖИК',
    emoji: '🦔',
    image: require('../../assets/images/words/ye1.jpg'),
    syllables: [syl('Ё'), syl('ЖИК')],
    verse: 'Ёжик по лесу идёт,\nЯблочко в иголках несёт.',
  },
  {
    text: 'ЁЛКА',
    emoji: '🌲',
    image: require('../../assets/images/words/ye2.jpg'),
    syllables: [syl('ЁЛ'), syl('КА')],
  },
  {
    text: 'ЮБКА',
    emoji: '👗',
    image: require('../../assets/images/words/yu1.jpg'),
    syllables: [syl('ЮБ'), syl('КА')],
  },
  {
    text: 'ЩУКА',
    emoji: '🐟',
    image: require('../../assets/images/words/sha1.jpg'),
    syllables: [syl('ЩУ'), syl('КА')],
  },
  {
    text: 'ПЕТУХ',
    emoji: '🐓',
    image: require('../../assets/images/words/p2.jpg'),
    syllables: [syl('ПЕ'), syl('ТУХ')],
    verse: 'Петушок проснулся рано,\n«Ку-ка-ре-ку!» — спеть нам рано.',
  },
  {
    text: 'ПОМИДОР',
    emoji: '🍅',
    image: require('../../assets/images/words/p3.jpg'),
    syllables: [syl('ПО'), syl('МИ'), syl('ДОР')],
  },
  {
    text: 'ОБЛАКО',
    emoji: '☁️',
    image: require('../../assets/images/words/o1.jpg'),
    syllables: [syl('О'), syl('БЛА'), syl('КО')],
    verse: 'Облачко плывёт по небу,\nКак пушинка — ветерку.',
  },
  {
    text: 'УТЁНОК',
    emoji: '🦆',
    image: require('../../assets/images/words/u1.jpg'),
    syllables: [syl('У'), syl('ТЁ'), syl('НОК')],
  },
  {
    text: 'УЛИТКА',
    emoji: '🐌',
    image: require('../../assets/images/words/u2.jpg'),
    syllables: [syl('У'), syl('ЛИТ'), syl('КА')],
  },
  {
    text: 'РАКЕТА',
    emoji: '🚀',
    image: require('../../assets/images/words/r3.jpg'),
    syllables: [syl('РА'), syl('КЕ'), syl('ТА')],
    verse: 'Ракета в небо полетела,\nДо звёзд достать хотела.',
  },
  {
    text: 'РОМАШКА',
    emoji: '🌼',
    image: require('../../assets/images/words/r2.jpg'),
    syllables: [syl('РО'), syl('МАШ'), syl('КА')],
  },
  {
    text: 'СОБАКА',
    emoji: '🐶',
    image: require('../../assets/images/words/c3.jpg'),
    syllables: [syl('СО'), syl('БА'), syl('КА')],
  },
  {
    text: 'ЯБЛОКО',
    emoji: '🍎',
    image: require('../../assets/images/words/ya1.jpg'),
    syllables: [syl('ЯБ'), syl('ЛО'), syl('КО')],
    verse: 'Яблоко с ветки упало,\nКрасное, сладкое стало.',
  },
  {
    text: 'НОСОРОГ',
    emoji: '🦏',
    image: require('../../assets/images/words/n2.jpg'),
    syllables: [syl('НО'), syl('СО'), syl('РОГ')],
  },
];

/**
 * Easy-пул для онбординга (первая игра): 1–2 слога, 0 дистракторов.
 * В основной ротации не участвует.
 */
export const ZAITSEV_WORDS_EASY: ZaitsevWord[] = [
  {
    text: 'РЫБА',
    emoji: '🐟',
    image: require('../../assets/images/words/r1.jpg'),
    syllables: [syl('РЫ'), syl('БА')],
    verse: 'Рыбка в водичке живёт,\nХвостиком весло гребёт.',
  },
  {
    text: 'СОВА',
    emoji: '🦉',
    image: require('../../assets/images/words/c2.jpg'),
    syllables: [syl('СО'), syl('ВА')],
    verse: 'Сова ночью не спит,\nНа всех из дупла глядит.',
  },
  {
    text: 'ЖАБА',
    emoji: '🐸',
    image: require('../../assets/images/words/j2.jpg'),
    syllables: [syl('ЖА'), syl('БА')],
  },
  {
    text: 'КОТ',
    emoji: '🐱',
    image: require('../../assets/images/words/k2.jpg'),
    syllables: [syl('КОТ')],
    verse: 'Кот на коврике лежит\nИ на вкус мир не спешит.',
  },
  {
    text: 'СЛОН',
    emoji: '🐘',
    image: require('../../assets/images/words/c1.jpg'),
    syllables: [syl('СЛОН')],
  },
  {
    text: 'ШАПКА',
    emoji: '🧢',
    image: require('../../assets/images/words/sh1.jpg'),
    syllables: [syl('ШАП'), syl('КА')],
  },
  {
    text: 'ПИНГВИН',
    emoji: '🐧',
    image: require('../../assets/images/words/p1.jpg'),
    syllables: [syl('ПИН'), syl('ГВИН')],
  },
  {
    text: 'ЛИМОН',
    emoji: '🍋',
    image: require('../../assets/images/words/l2.jpg'),
    syllables: [syl('ЛИ'), syl('МОН')],
    verse: 'Лимон кислый, как лёд —\nКто его в чай тот кладёт?',
  },
  {
    text: 'ЧАСЫ',
    emoji: '⏰',
    image: require('../../assets/images/words/ch1.jpg'),
    syllables: [syl('ЧА'), syl('СЫ')],
  },
  {
    text: 'НОСКИ',
    emoji: '🧦',
    image: require('../../assets/images/words/n1.jpg'),
    syllables: [syl('НО'), syl('СКИ')],
  },
];

// ─── Дистракторы ──────────────────────────────────────────

/** Тексты кубиков-дистракторов: покрывают все три типа склада */
const DISTRACTOR_TEXTS = [
  // Гласные склады
  'А', 'О', 'У', 'И', 'Ы', 'Э', 'Я', 'Ё', 'Ю', 'Е',
  // Твёрдые склады
  'ПА', 'МО', 'НУ', 'ДО', 'БА', 'ТО', 'РА', 'СО', 'КА', 'ЛУ',
  // Мягкие склады
  'МЯ', 'ЛИ', 'НИ', 'ТЯ', 'СИ', 'ЧА', 'ЩУ', 'КЕ', 'ДЮ', 'БЕ',
];

/** kind вычисляется syllableKind() — не пишется руками, рассинхрона нет */
export const DISTRACTOR_SYLLABLES: ZaitsevSyllable[] = DISTRACTOR_TEXTS.map(syl);

// ─── Раунд ────────────────────────────────────────────────

export type ZaitsevRound = {
  word: ZaitsevWord;
  /** По одному на слог; null — слот ещё пустой */
  slots: (ZaitsevSyllable | null)[];
  /** Все кубики раунда (слоги слова + дистракторы), перемешаны */
  cubes: { id: number; syl: ZaitsevSyllable }[];
};

export function shuffleZaitsev<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Собрать раунд: слоги слова + `distractorCount` дистракторов (по умолчанию =
 * уровень: 1/2/3). На онбординге передают distractorCount = 0.
 * Защита: если дистракторы кончились (пул исчерпан), раунд всё равно валиден —
 * кубиков не меньше, чем слотов.
 */
export function makeZaitsevRound(
  word: ZaitsevWord,
  level: 1 | 2 | 3,
  distractorCount?: number,
): ZaitsevRound {
  const n = Math.max(0, distractorCount ?? level);
  const cubes = word.syllables.map((s, i) => ({ id: i + 1, syl: s }));
  const used = new Set(word.syllables.map((s) => s.text));
  const pool = shuffleZaitsev(DISTRACTOR_SYLLABLES.filter((s) => !used.has(s.text)));
  pool.slice(0, n).forEach((s, i) => cubes.push({ id: 100 + i, syl: s }));
  return {
    word,
    slots: word.syllables.map(() => null),
    cubes: shuffleZaitsev(cubes),
  };
}
