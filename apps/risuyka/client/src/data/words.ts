/**
 * База слов для офлайн-режимов «Рисуй-ка».
 * Слова разделены по слогам для удобства чтения детьми 2–7 лет.
 */

export interface Word {
  /** Полное слово */
  full: string;
  /** Разделение по слогам (для отображения) */
  syllables: string;
  /** Категория */
  category: WordCategory;
  /** Сложность: 1 = легко (2–4 года), 2 = средне (4–6 лет), 3 = сложно (6–7 лет) */
  difficulty: 1 | 2 | 3;
}

export type WordCategory =
  | 'animals'
  | 'food'
  | 'transport'
  | 'home'
  | 'nature'
  | 'body'
  | 'clothes'
  | 'toys';

export const WORDS: Word[] = [
  // ─── Животные ───────────────────────────────────────────
  { full: 'КОТ', syllables: 'КОТ', category: 'animals', difficulty: 1 },
  { full: 'ПЁС', syllables: 'ПЁС', category: 'animals', difficulty: 1 },
  { full: 'РЫБА', syllables: 'РЫ-БА', category: 'animals', difficulty: 1 },
  { full: 'ПТИЦА', syllables: 'ПТИ-ЦА', category: 'animals', difficulty: 1 },
  { full: 'МЫШЬ', syllables: 'МЫШЬ', category: 'animals', difficulty: 1 },
  { full: 'ЗАЯЦ', syllables: 'ЗА-ЯЦ', category: 'animals', difficulty: 1 },
  { full: 'ЛИСА', syllables: 'ЛИ-СА', category: 'animals', difficulty: 1 },
  { full: 'СОБАКА', syllables: 'СО-БА-КА', category: 'animals', difficulty: 2 },
  { full: 'ЛОШАДЬ', syllables: 'ЛО-ШАДЬ', category: 'animals', difficulty: 2 },
  { full: 'КОРОВА', syllables: 'КО-РО-ВА', category: 'animals', difficulty: 2 },
  { full: 'МЕДВЕДЬ', syllables: 'МЕД-ВЕДЬ', category: 'animals', difficulty: 2 },
  { full: 'СЛОН', syllables: 'СЛОН', category: 'animals', difficulty: 2 },
  { full: 'ЖИРАФ', syllables: 'ЖИ-РАФ', category: 'animals', difficulty: 2 },
  { full: 'ЧЕРЕПАХА', syllables: 'ЧЕ-РЕ-ПА-ХА', category: 'animals', difficulty: 3 },
  { full: 'БАБОЧКА', syllables: 'БА-БОЧ-КА', category: 'animals', difficulty: 3 },
  { full: 'БЕЛКА', syllables: 'БЕЛ-КА', category: 'animals', difficulty: 3 },

  // ─── Еда ────────────────────────────────────────────────
  { full: 'ХЛЕБ', syllables: 'ХЛЕБ', category: 'food', difficulty: 1 },
  { full: 'СУП', syllables: 'СУП', category: 'food', difficulty: 1 },
  { full: 'ТОРТ', syllables: 'ТОРТ', category: 'food', difficulty: 1 },
  { full: 'СЫР', syllables: 'СЫР', category: 'food', difficulty: 1 },
  { full: 'ЯБЛОКО', syllables: 'ЯБ-ЛО-КО', category: 'food', difficulty: 2 },
  { full: 'БАНАН', syllables: 'БА-НАН', category: 'food', difficulty: 2 },
  { full: 'МОРОЖЕНОЕ', syllables: 'МО-РО-ЖЕ-НОЕ', category: 'food', difficulty: 2 },
  { full: 'ПИЦЦА', syllables: 'ПИЦ-ЦА', category: 'food', difficulty: 2 },
  { full: 'КАША', syllables: 'КА-ША', category: 'food', difficulty: 2 },
  { full: 'АРБУЗ', syllables: 'АР-БУЗ', category: 'food', difficulty: 3 },
  { full: 'КЛУБНИКА', syllables: 'КЛУБ-НИ-КА', category: 'food', difficulty: 3 },
  { full: 'АПЕЛЬСИН', syllables: 'А-ПЕЛЬ-СИН', category: 'food', difficulty: 3 },

  // ─── Транспорт ──────────────────────────────────────────
  { full: 'МАШИНА', syllables: 'МА-ШИ-НА', category: 'transport', difficulty: 1 },
  { full: 'ГРУЗОВИК', syllables: 'ГРУ-ЗО-ВИК', category: 'transport', difficulty: 2 },
  { full: 'АВТОБУС', syllables: 'АВ-ТО-БУС', category: 'transport', difficulty: 2 },
  { full: 'ПОЕЗД', syllables: 'ПО-ЕЗД', category: 'transport', difficulty: 2 },
  { full: 'КОРАБЛЬ', syllables: 'КО-РАБЛЬ', category: 'transport', difficulty: 2 },
  { full: 'САМОЛЁТ', syllables: 'СА-МО-ЛЁТ', category: 'transport', difficulty: 3 },
  { full: 'РАКЕТА', syllables: 'РА-КЕ-ТА', category: 'transport', difficulty: 3 },
  { full: 'ВЕЛОСИПЕД', syllables: 'ВЕ-ЛО-СИ-ПЕД', category: 'transport', difficulty: 3 },

  // ─── Дом ────────────────────────────────────────────────
  { full: 'ДОМ', syllables: 'ДОМ', category: 'home', difficulty: 1 },
  { full: 'СТОЛ', syllables: 'СТОЛ', category: 'home', difficulty: 1 },
  { full: 'СТУЛ', syllables: 'СТУЛ', category: 'home', difficulty: 1 },
  { full: 'ОКНО', syllables: 'ОК-НО', category: 'home', difficulty: 1 },
  { full: 'ДВЕРЬ', syllables: 'ДВЕРЬ', category: 'home', difficulty: 1 },
  { full: 'КРОВАТЬ', syllables: 'КРО-ВАТЬ', category: 'home', difficulty: 2 },
  { full: 'ЛАМПА', syllables: 'ЛАМ-ПА', category: 'home', difficulty: 2 },
  { full: 'ЧАСЫ', syllables: 'ЧА-СЫ', category: 'home', difficulty: 2 },
  { full: 'ТЕЛЕФОН', syllables: 'ТЕ-ЛЕ-ФОН', category: 'home', difficulty: 2 },
  { full: 'ХОЛОДИЛЬНИК', syllables: 'ХО-ЛО-ДИЛЬ-НИК', category: 'home', difficulty: 3 },
  { full: 'ПЫЛЕСОС', syllables: 'ПЫ-ЛЕ-СОС', category: 'home', difficulty: 3 },

  // ─── Природа ────────────────────────────────────────────
  { full: 'СОЛНЦЕ', syllables: 'СОЛН-ЦЕ', category: 'nature', difficulty: 1 },
  { full: 'ЛУНА', syllables: 'ЛУ-НА', category: 'nature', difficulty: 1 },
  { full: 'ЗВЕЗДА', syllables: 'ЗВЕЗ-ДА', category: 'nature', difficulty: 1 },
  { full: 'ДЕРЕВО', syllables: 'ДЕ-РЕ-ВО', category: 'nature', difficulty: 1 },
  { full: 'ЦВЕТОК', syllables: 'ЦВЕ-ТОК', category: 'nature', difficulty: 1 },
  { full: 'ОБЛАКО', syllables: 'ОБ-ЛА-КО', category: 'nature', difficulty: 2 },
  { full: 'РАДУГА', syllables: 'РА-ДУ-ГА', category: 'nature', difficulty: 2 },
  { full: 'СНЕГ', syllables: 'СНЕГ', category: 'nature', difficulty: 2 },
  { full: 'ДОЖДЬ', syllables: 'ДОЖДЬ', category: 'nature', difficulty: 2 },
  { full: 'МОРОЗ', syllables: 'МО-РОЗ', category: 'nature', difficulty: 3 },
  { full: 'ВЕТЕР', syllables: 'ВЕ-ТЕР', category: 'nature', difficulty: 3 },

  // ─── Тело ───────────────────────────────────────────────
  { full: 'РУКА', syllables: 'РУ-КА', category: 'body', difficulty: 1 },
  { full: 'НОГА', syllables: 'НО-ГА', category: 'body', difficulty: 1 },
  { full: 'ГЛАЗ', syllables: 'ГЛАЗ', category: 'body', difficulty: 1 },
  { full: 'НОС', syllables: 'НОС', category: 'body', difficulty: 1 },
  { full: 'РОТ', syllables: 'РОТ', category: 'body', difficulty: 1 },
  { full: 'УХО', syllables: 'У-ХО', category: 'body', difficulty: 1 },

  // ─── Одежда ─────────────────────────────────────────────
  { full: 'ШАПКА', syllables: 'ШАП-КА', category: 'clothes', difficulty: 1 },
  { full: 'ШАРФ', syllables: 'ШАРФ', category: 'clothes', difficulty: 1 },
  { full: 'НОСКИ', syllables: 'НОС-КИ', category: 'clothes', difficulty: 2 },
  { full: 'КУРТКА', syllables: 'КУРТ-КА', category: 'clothes', difficulty: 2 },
  { full: 'ПЛАТЬЕ', syllables: 'ПЛАТЬЕ', category: 'clothes', difficulty: 2 },

  // ─── Игрушки ────────────────────────────────────────────
  { full: 'МЯЧ', syllables: 'МЯЧ', category: 'toys', difficulty: 1 },
  { full: 'КУБИК', syllables: 'КУ-БИК', category: 'toys', difficulty: 1 },
  { full: 'КУКЛА', syllables: 'КУК-ЛА', category: 'toys', difficulty: 2 },
  { full: 'ЮЛА', syllables: 'Ю-ЛА', category: 'toys', difficulty: 2 },
  { full: 'МАШИНКА', syllables: 'МА-ШИН-КА', category: 'toys', difficulty: 2 },
  { full: 'ПИРАМИДКА', syllables: 'ПИ-РА-МИД-КА', category: 'toys', difficulty: 3 },
];

export const CATEGORY_NAMES: Record<WordCategory, string> = {
  animals: 'Животные',
  food: 'Еда',
  transport: 'Транспорт',
  home: 'Дом',
  nature: 'Природа',
  body: 'Тело',
  clothes: 'Одежда',
  toys: 'Игрушки',
};

export const CATEGORY_ICONS: Record<WordCategory, string> = {
  animals: '🐾',
  food: '🍎',
  transport: '🚗',
  home: '🏠',
  nature: '🌳',
  body: '👋',
  clothes: '👕',
  toys: '🎈',
};

/** Случайное слово (можно ограничить категорией/сложностью). */
export function getRandomWord(
  category?: WordCategory,
  difficulty?: 1 | 2 | 3,
  exclude?: string
): Word {
  let filtered = WORDS;
  if (category) filtered = filtered.filter((w) => w.category === category);
  if (difficulty) filtered = filtered.filter((w) => w.difficulty === difficulty);
  if (exclude) {
    const withoutExcluded = filtered.filter((w) => w.full !== exclude);
    if (withoutExcluded.length > 0) filtered = withoutExcluded;
  }
  if (filtered.length === 0) filtered = WORDS;
  return filtered[Math.floor(Math.random() * filtered.length)]!;
}

/** Варианты ответа: правильное слово + отвлекающие (уникальные). */
export function getWordOptions(correctWord: Word, count = 4): Word[] {
  const used = new Set<string>([correctWord.full]);

  const pick = (pool: Word[]): Word[] => {
    const result: Word[] = [];
    for (const word of pool) {
      if (used.has(word.full)) continue;
      used.add(word.full);
      result.push(word);
      if (result.length >= count - 1) break;
    }
    return result;
  };

  const sameCategory = shuffle(WORDS.filter((w) => w.category === correctWord.category));
  const sameDifficulty = shuffle(WORDS.filter((w) => w.difficulty === correctWord.difficulty));
  const rest = shuffle(WORDS);

  const distractors = [...pick(sameCategory), ...pick(sameDifficulty), ...pick(rest)].slice(0, count - 1);
  return shuffle([correctWord, ...distractors]);
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}
