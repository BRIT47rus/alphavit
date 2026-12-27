// Данные и чистые функции колоды «Мемори». Разнесено из src/app/memory.tsx
// (2026-11-09), поведение не изменено: пулы, палитры pair/back, createDeck.

import { LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import { pickRandomSet, shuffle } from '../utils/randomize';
import type { Lang } from '../i18n/language';
import * as EN from './memoryPoolsEn';

// ─── Режимы игры: эмодзи ↔ буквы ↔ малыш ────────────────
// «Малыш» (2026-12-07): те же картинки, но 3 пары вместо 6 - раунд по силам
// двухлетке; карточки крупнее автоматически (сетка 3×2 делит ту же площадь).
export type GameMode = 'emoji' | 'letter' | 'baby' | 'toys';

// Элемент пула: эмодзи со словом и слогами - или просто буква
export type PoolEntry = {
  value: string; // что нарисовано на карточке (эмодзи или буква)
  word?: string; // слово целиком (режим эмодзи - для баннера)
  syllables?: string[]; // слоги слова (режим эмодзи - для баннера)
};

// ─── Пулы значений (задача 2: разнообразие) ──────────────
// Каждый эмодзи знает своё слово и слоги - баннер со слогами
// теперь работает для ЛЮБОЙ выпавшей пары, а не для шести старых.
export const EMOJI_POOL: PoolEntry[] = [
  // Животные
  { value: '🐱', word: 'КОТ', syllables: ['КОТ'] },
  { value: '🐶', word: 'ПЁС', syllables: ['ПЁС'] },
  { value: '🐭', word: 'МЫШКА', syllables: ['МЫШ', 'КА'] },
  { value: '🐰', word: 'ЗАЯЦ', syllables: ['ЗА', 'ЯЦ'] },
  { value: '🐻', word: 'МИШКА', syllables: ['МИШ', 'КА'] },
  { value: '🐼', word: 'ПАНДА', syllables: ['ПАН', 'ДА'] },
  { value: '🦊', word: 'ЛИСА', syllables: ['ЛИ', 'СА'] },
  { value: '🐯', word: 'ТИГР', syllables: ['ТИГР'] },
  { value: '🦁', word: 'ЛЕВ', syllables: ['ЛЕВ'] },
  { value: '🐸', word: 'ЖАБА', syllables: ['ЖА', 'БА'] },
  { value: '🐷', word: 'СВИНКА', syllables: ['СВИН', 'КА'] },
  { value: '🐮', word: 'КОРОВА', syllables: ['КО', 'РО', 'ВА'] },
  { value: '🐵', word: 'МАРТЫШКА', syllables: ['МАР', 'ТЫШ', 'КА'] },
  { value: '🐔', word: 'КУРИЦА', syllables: ['КУ', 'РИ', 'ЦА'] },
  { value: '🦉', word: 'СОВА', syllables: ['СО', 'ВА'] },
  { value: '🐧', word: 'ПИНГВИН', syllables: ['ПИН', 'ГВИН'] },
  { value: '🐟', word: 'РЫБА', syllables: ['РЫ', 'БА'] },
  { value: '🐢', word: 'ЧЕРЕПАХА', syllables: ['ЧЕ', 'РЕ', 'ПА', 'ХА'] },
  { value: '🦋', word: 'БАБОЧКА', syllables: ['БА', 'БОЧ', 'КА'] },
  { value: '🐘', word: 'СЛОН', syllables: ['СЛОН'] },
  // Фрукты
  { value: '🍉', word: 'АРБУЗ', syllables: ['АР', 'БУЗ'] },
  { value: '🍌', word: 'БАНАН', syllables: ['БА', 'НАН'] },
  { value: '🍎', word: 'ЯБЛОКО', syllables: ['ЯБ', 'ЛО', 'КО'] },
  { value: '🍇', word: 'ВИНОГРАД', syllables: ['ВИ', 'НО', 'ГРАД'] },
  { value: '🍓', word: 'КЛУБНИКА', syllables: ['КЛУБ', 'НИ', 'КА'] },
  { value: '🍊', word: 'АПЕЛЬСИН', syllables: ['А', 'ПЕЛЬ', 'СИН'] },
  { value: '🍋', word: 'ЛИМОН', syllables: ['ЛИ', 'МОН'] },
  { value: '🍒', word: 'ВИШНЯ', syllables: ['ВИШ', 'НЯ'] },
  { value: '🍑', word: 'ПЕРСИК', syllables: ['ПЕР', 'СИК'] },
  { value: '🥝', word: 'КИВИ', syllables: ['КИ', 'ВИ'] },
  // Природа
  { value: '🌙', word: 'ЛУНА', syllables: ['ЛУ', 'НА'] },
  { value: '☀️', word: 'СОЛНЦЕ', syllables: ['СОЛН', 'ЦЕ'] },
  { value: '🌲', word: 'ЁЛКА', syllables: ['ЁЛ', 'КА'] },
  { value: '🌺', word: 'ЦВЕТОК', syllables: ['ЦВЕ', 'ТОК'] },
  { value: '🌷', word: 'ТЮЛЬПАН', syllables: ['ТЮЛЬ', 'ПАН'] },
  { value: '🍄', word: 'ГРИБ', syllables: ['ГРИБ'] },
  { value: '🌈', word: 'РАДУГА', syllables: ['РА', 'ДУ', 'ГА'] },
  { value: '⭐', word: 'ЗВЕЗДА', syllables: ['ЗВЕЗ', 'ДА'] },
  { value: '☁️', word: 'ОБЛАКО', syllables: ['ОБ', 'ЛА', 'КО'] },
  // Транспорт
  { value: '🚗', word: 'МАШИНА', syllables: ['МА', 'ШИ', 'НА'] },
  { value: '🚌', word: 'АВТОБУС', syllables: ['АВ', 'ТО', 'БУС'] },
  { value: '🚕', word: 'ТАКСИ', syllables: ['ТАК', 'СИ'] },
  { value: '✈️', word: 'САМОЛЁТ', syllables: ['СА', 'МО', 'ЛЁТ'] },
  { value: '🚀', word: 'РАКЕТА', syllables: ['РА', 'КЕ', 'ТА'] },
  { value: '🚂', word: 'ПАРОВОЗ', syllables: ['ПА', 'РО', 'ВОЗ'] },
  { value: '⛵', word: 'ПАРУСНИК', syllables: ['ПА', 'РУС', 'НИК'] },
  { value: '🚁', word: 'ВЕРТОЛЁТ', syllables: ['ВЕР', 'ТО', 'ЛЁТ'] },
  { value: '🏍️', word: 'МОТОЦИКЛ', syllables: ['МО', 'ТО', 'ЦИКЛ'] },
];

// Режим букв - только кириллица (требование задачи 1)
export const LETTER_POOL: PoolEntry[] = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('').map((l) => ({
  value: l,
}));

// Сколько уникальных пар в раунде (сетка 4×3 = 12 карточек, по 2 каждой)
export const UNIQUE_PAIRS = 6;

/** «Малыш»: 3 пары (6 карточек, сетка 3×2). */
export const UNIQUE_PAIRS_BABY = 3;

// Палитра цветов пар в режиме эмодзи - только токены темы
// (правило дизайн-системы: никаких hex в экранах)
const PAIR_PALETTE = [
  APP_THEME.accentRed,
  APP_THEME.accentGold,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentCyan,
];

// Цвет пары: буквы - из LETTER_COLORS, эмодзи - из палитры по номеру пары
export function pairColor(mode: GameMode, item: PoolEntry, pairId: number): string {
  if (mode === 'letter') return LETTER_COLORS[item.value] ?? APP_THEME.accentYellow;
  return PAIR_PALETTE[pairId % PAIR_PALETTE.length];
}

// Рубашка карточки - цвет по ПОЗИЦИИ (card.id % 3), не по паре:
// покраска по pairId выдавала бы пару до переворота (аудит P3-8)
export const CARD_BACK_COLORS = [APP_THEME.accentBlue, APP_THEME.accentCyan, APP_THEME.accentPurple];

export type Card = {
  id: number;
  pairId: number; // индекс пары в раунде (0..5)
  kind: GameMode; // режим карточки - выбирает стиль текста на лице
  value: string; // эмодзи или буква
  word?: string; // слово для поиска картинки (в режиме эмодзи)
  color: string; // цвет открытой карточки (токен из APP_THEME)
};

// Собрать колоду раунда: 6 случайных значений из пула, каждое дважды,
// перемешать. Возвращает и карточки, и выбранный набор (для панелей/баннера).
export function createDeckFor(
  lang: Lang,
  mode: GameMode,
): { deck: Card[]; roundSet: PoolEntry[] } {
  return lang === 'en' ? EN.createDeck(mode === 'toys' ? 'emoji' : mode) : createDeck(mode);
}

// All twelve models have a recorded Russian word. The deck never grants room ownership.
export const TOY_POOL: PoolEntry[] = [
  { value: 'find-cats', word: 'КОТЁНОК' },
  { value: 'game', word: 'ФОНАРЬ' },
  { value: 'dorozhka', word: 'РАДУГА' },
  { value: 'draw-letter', word: 'КАРАНДАШ' },
  { value: 'mosaic', word: 'ДОМИК' },
  { value: 'snake', word: 'ЗМЕЯ' },
  { value: 'word-train', word: 'ПАРОВОЗ' },
  { value: 'rebus', word: 'СУНДУК' },
  { value: 'logopediya-parol-bukv', word: 'КЛЮЧ' },
  { value: 'logopediya-mozaika', word: 'РЫБА' },
  { value: 'skazki-po-slogam', word: 'КНИГА' },
  { value: 'path33', word: 'РАКЕТА' },
];

export function createDeck(mode: GameMode): { deck: Card[]; roundSet: PoolEntry[] } {
  const pool = mode === 'letter' ? LETTER_POOL : mode === 'toys' ? TOY_POOL : EMOJI_POOL;
  // «Малыш» - короткий раунд из 3 пар (2026-12-07)
  const roundSet = pickRandomSet(pool, mode === 'baby' ? UNIQUE_PAIRS_BABY : UNIQUE_PAIRS);
  const doubled: PoolEntry[] = [...roundSet, ...roundSet];
  const deck: Card[] = shuffle(doubled).map((entry, idx) => {
    const pairId = roundSet.findIndex((e) => e.value === entry.value);
    return {
      id: idx + 1,
      pairId,
      kind: mode,
      value: entry.value,
      word: entry.word,
      color: pairColor(mode, entry, pairId),
    };
  });
  return { deck, roundSet };
}
