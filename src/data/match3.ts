import { APP_THEME } from '../utils/theme';
import type { Lang } from '../i18n/language';
import * as EN from './match3En';

/**
 * Данные игры «3 в ряд» (src/app/match3.tsx).
 *
 * Разнообразие наборов: каждая новая игра берёт случайную шестёрку -
 * картинок из TILE_POOL (режим эмодзи) или букв из LETTER_POOL (режим букв).
 */

/** Кубик-картинка: эмодзи + «расшифровка» (буква, слово, слоги для озвучки) */
export type Match3Data = {
  TILE_POOL: TileDef[];
  LETTER_POOL: string[];
  LETTER_TILES: Record<string, { emoji: string; word: string; syllables: string[] }>;
  TILE_COLORS: string[];
};

export function match3DataFor(lang: Lang): Match3Data {
  return lang === 'en'
    ? EN
    : { TILE_POOL, LETTER_POOL, LETTER_TILES, TILE_COLORS };
}

export type TileDef = {
  emoji: string;
  letter: string;
  word: string;
  syllables: string[];
};

/** Пул картинок: фрукты, животные, природа, транспорт, дом, игрушки */
export const TILE_POOL: TileDef[] = [
  // Фрукты
  { emoji: '🍉', letter: 'А', word: 'Арбуз', syllables: ['АР', 'БУЗ'] },
  { emoji: '🍌', letter: 'Б', word: 'Банан', syllables: ['БА', 'НАН'] },
  { emoji: '🍎', letter: 'Я', word: 'Яблоко', syllables: ['ЯБ', 'ЛО', 'КО'] },
  { emoji: '🍇', letter: 'В', word: 'Виноград', syllables: ['ВИ', 'НО', 'ГРАД'] },
  { emoji: '🍓', letter: 'З', word: 'Земляника', syllables: ['ЗЕМ', 'ЛЯ', 'НИ', 'КА'] },
  { emoji: '🍊', letter: 'А', word: 'Апельсин', syllables: ['А', 'ПЕЛЬ', 'СИН'] },
  { emoji: '🍋', letter: 'Л', word: 'Лимон', syllables: ['ЛИ', 'МОН'] },
  { emoji: '🍒', letter: 'Ч', word: 'Черешня', syllables: ['ЧЕ', 'РЕШ', 'НЯ'] },
  { emoji: '🍑', letter: 'П', word: 'Персик', syllables: ['ПЕР', 'СИК'] },
  { emoji: '🥝', letter: 'К', word: 'Киви', syllables: ['КИ', 'ВИ'] },
  // Животные
  { emoji: '🐱', letter: 'К', word: 'Кот', syllables: ['КОТ'] },
  { emoji: '🐶', letter: 'С', word: 'Собака', syllables: ['СО', 'БА', 'КА'] },
  { emoji: '🐭', letter: 'М', word: 'Мышка', syllables: ['МЫШ', 'КА'] },
  { emoji: '🐰', letter: 'К', word: 'Кролик', syllables: ['КРО', 'ЛИК'] },
  { emoji: '🐻', letter: 'М', word: 'Медведь', syllables: ['МЕД', 'ВЕДЬ'] },
  { emoji: '🐼', letter: 'П', word: 'Панда', syllables: ['ПАН', 'ДА'] },
  { emoji: '🦊', letter: 'Л', word: 'Лиса', syllables: ['ЛИ', 'СА'] },
  { emoji: '🐯', letter: 'Т', word: 'Тигр', syllables: ['ТИГР'] },
  { emoji: '🦁', letter: 'Л', word: 'Лев', syllables: ['ЛЕВ'] },
  { emoji: '🐸', letter: 'Ж', word: 'Жаба', syllables: ['ЖА', 'БА'] },
  // Природа
  { emoji: '🌙', letter: 'Л', word: 'Луна', syllables: ['ЛУ', 'НА'] },
  { emoji: '☀️', letter: 'С', word: 'Солнце', syllables: ['СОЛН', 'ЦЕ'] },
  { emoji: '🌲', letter: 'Е', word: 'Ель', syllables: ['ЕЛЬ'] },
  { emoji: '🌳', letter: 'Д', word: 'Дерево', syllables: ['ДЕ', 'РЕ', 'ВО'] },
  // 🌺 и 🌸 - оба «Цветок»: вместе в одну игру не берутся (дедупликация в pickRandomSet)
  { emoji: '🌺', letter: 'Ц', word: 'Цветок', syllables: ['ЦВЕ', 'ТОК'] },
  { emoji: '🌸', letter: 'Ц', word: 'Цветок', syllables: ['ЦВЕ', 'ТОК'] },
  { emoji: '🍄', letter: 'Г', word: 'Гриб', syllables: ['ГРИБ'] },
  { emoji: '🌈', letter: 'Р', word: 'Радуга', syllables: ['РА', 'ДУ', 'ГА'] },
  // Транспорт
  { emoji: '🚗', letter: 'М', word: 'Машина', syllables: ['МА', 'ШИ', 'НА'] },
  { emoji: '🚕', letter: 'Т', word: 'Такси', syllables: ['ТАК', 'СИ'] },
  { emoji: '🚌', letter: 'А', word: 'Автобус', syllables: ['АВ', 'ТО', 'БУС'] },
  { emoji: '🚓', letter: 'П', word: 'Полиция', syllables: ['ПО', 'ЛИ', 'ЦИЯ'] },
  { emoji: '✈️', letter: 'С', word: 'Самолёт', syllables: ['СА', 'МО', 'ЛЁТ'] },
  { emoji: '🚀', letter: 'Р', word: 'Ракета', syllables: ['РА', 'КЕ', 'ТА'] },
  { emoji: '🚂', letter: 'П', word: 'Поезд', syllables: ['ПО', 'ЕЗД'] },
  { emoji: '⛵', letter: 'К', word: 'Корабль', syllables: ['КО', 'РАБЛЬ'] },
  // Дом
  // 🏠 и 🏡 - оба «Дом»: вместе в одну игру не берутся (дедупликация в pickRandomSet)
  { emoji: '🏠', letter: 'Д', word: 'Дом', syllables: ['ДОМ'] },
  { emoji: '🏡', letter: 'Д', word: 'Дом', syllables: ['ДОМ'] },
  { emoji: '🛏️', letter: 'К', word: 'Кровать', syllables: ['КРО', 'ВАТЬ'] },
  { emoji: '🪑', letter: 'С', word: 'Стул', syllables: ['СТУЛ'] },
  { emoji: '🚪', letter: 'Д', word: 'Дверь', syllables: ['ДВЕРЬ'] },
  { emoji: '🪟', letter: 'О', word: 'Окно', syllables: ['ОК', 'НО'] },
  // Игрушки
  { emoji: '⚽', letter: 'М', word: 'Мяч', syllables: ['МЯЧ'] },
  { emoji: '🏀', letter: 'Б', word: 'Баскетбол', syllables: ['БАСКЕТ', 'БОЛ'] },
  { emoji: '🎈', letter: 'Ш', word: 'Шарик', syllables: ['ША', 'РИК'] },
  { emoji: '🎁', letter: 'П', word: 'Подарок', syllables: ['ПО', 'ДА', 'РОК'] },
  { emoji: '🧸', letter: 'М', word: 'Мишка', syllables: ['МИШ', 'КА'] },
  { emoji: '🎨', letter: 'К', word: 'Краски', syllables: ['КРАС', 'КИ'] },
];

/** Все 33 буквы кириллицы (режим букв): каждая игра берёт случайную шестёрку */
export const LETTER_POOL: string[] = [
  'А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И', 'Й',
  'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У', 'Ф',
  'Х', 'Ц', 'Ч', 'Ш', 'Щ', 'Ъ', 'Ы', 'Ь', 'Э', 'Ю', 'Я',
];

/**
 * Каноническая пара «слово + эмодзи» на каждую букву - карточки «Собрано»
 * в режиме букв (тап по карточке озвучивает букву и слоги слова).
 */
export const LETTER_TILES: Record<string, { emoji: string; word: string; syllables: string[] }> = {
  А: { emoji: '🍉', word: 'Арбуз', syllables: ['АР', 'БУЗ'] },
  Б: { emoji: '🍌', word: 'Банан', syllables: ['БА', 'НАН'] },
  В: { emoji: '🍇', word: 'Виноград', syllables: ['ВИ', 'НО', 'ГРАД'] },
  Г: { emoji: '🍄', word: 'Гриб', syllables: ['ГРИБ'] },
  Д: { emoji: '🏠', word: 'Дом', syllables: ['ДОМ'] },
  Е: { emoji: '🌲', word: 'Ель', syllables: ['ЕЛЬ'] },
  Ё: { emoji: '🦔', word: 'Ёжик', syllables: ['Ё', 'ЖИК'] },
  Ж: { emoji: '🐸', word: 'Жаба', syllables: ['ЖА', 'БА'] },
  З: { emoji: '🐇', word: 'Заяц', syllables: ['ЗА', 'ЯЦ'] },
  И: { emoji: '🧸', word: 'Игрушка', syllables: ['И', 'ГРУШ', 'КА'] },
  Й: { emoji: '🥛', word: 'Йогурт', syllables: ['ЙО', 'ГУРТ'] },
  К: { emoji: '🐱', word: 'Кот', syllables: ['КОТ'] },
  Л: { emoji: '🦊', word: 'Лиса', syllables: ['ЛИ', 'СА'] },
  М: { emoji: '🐭', word: 'Мышка', syllables: ['МЫШ', 'КА'] },
  Н: { emoji: '🦏', word: 'Носорог', syllables: ['НО', 'СО', 'РОГ'] },
  О: { emoji: '☁️', word: 'Облако', syllables: ['О', 'БЛА', 'КО'] },
  П: { emoji: '🐼', word: 'Панда', syllables: ['ПАН', 'ДА'] },
  Р: { emoji: '🐟', word: 'Рыба', syllables: ['РЫ', 'БА'] },
  С: { emoji: '🐘', word: 'Слон', syllables: ['СЛОН'] },
  Т: { emoji: '🐯', word: 'Тигр', syllables: ['ТИГР'] },
  У: { emoji: '🦆', word: 'Утка', syllables: ['УТ', 'КА'] },
  Ф: { emoji: '🚩', word: 'Флаг', syllables: ['ФЛАГ'] },
  Х: { emoji: '🍞', word: 'Хлеб', syllables: ['ХЛЕБ'] },
  Ц: { emoji: '🦢', word: 'Цапля', syllables: ['ЦАП', 'ЛЯ'] },
  Ч: { emoji: '🐢', word: 'Черепаха', syllables: ['ЧЕ', 'РЕ', 'ПА', 'ХА'] },
  Ш: { emoji: '🎈', word: 'Шарик', syllables: ['ША', 'РИК'] },
  Щ: { emoji: '🐶', word: 'Щенок', syllables: ['ЩЕ', 'НОК'] },
  Ъ: { emoji: '🏢', word: 'Подъезд', syllables: ['ПОД', 'ЪЕЗД'] },
  Ы: { emoji: '🧀', word: 'Сыр', syllables: ['СЫР'] },
  Ь: { emoji: '⛸️', word: 'Коньки', syllables: ['КОНЬ', 'КИ'] },
  Э: { emoji: '🍨', word: 'Эскимо', syllables: ['ЭС', 'КИ', 'МО'] },
  Ю: { emoji: '🪀', word: 'Юла', syllables: ['Ю', 'ЛА'] },
  Я: { emoji: '🍎', word: 'Яблоко', syllables: ['ЯБ', 'ЛО', 'КО'] },
};

/** Цвета кубиков - выдаются по индексу в наборе (палитра APP_THEME, без хардкод-hex) */
export const TILE_COLORS: string[] = [
  APP_THEME.accentRed,
  APP_THEME.accentGold,
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGreen,
  APP_THEME.accentOrange,
  APP_THEME.accentTurquoise,
  APP_THEME.accentRose,
];
