/**
 * Категории слов «Змейки» (этап 4.2).
 *
 * Ребёнку легче, когда слова «про одно»: животные / еда / предметы.
 * Категория - фильтр для `pickRandomWord`, сохраняется в AsyncStorage.
 */
import { SNAKE_WORDS, type GameWord } from './snakeWords';
import type { Lang } from '../i18n/language';
import * as EN from './snakeCategoriesEn';

export type SnakeCategory = 'all' | 'animals' | 'food' | 'things';

/** Ключ AsyncStorage - выбранная ребёнком категория */
export const SNAKE_CATEGORY_KEY = '@alphabet_snake_category';

export const SNAKE_CATEGORIES: { key: SnakeCategory; label: string; emoji: string }[] = [
  { key: 'all', label: 'Все', emoji: '🌟' },
  { key: 'animals', label: 'Животные', emoji: '🐾' },
  { key: 'food', label: 'Еда', emoji: '🍎' },
  { key: 'things', label: 'Предметы', emoji: '🏠' },
];

/** Названия слов по категориям (сверены с SNAKE_WORDS выше) */
const CATEGORY_WORDS: Record<Exclude<SnakeCategory, 'all'>, string[]> = {
  animals: [
    'КОТ',
    'ЛЕВ',
    'ЖУК',
    'ВОЛК',
    'РЫБА',
    'СЛОН',
    'ТИГР',
    'ЕНОТ',
    'СОВА',
    'ЗАЯЦ',
    'ЁЖИК',
    'ЖАБА',
    'ЗМЕЯ',
    'ЩУКА',
    'МЫШКА',
    'ЗЕБРА',
    'ЖИРАФ',
    'ОЛЕНЬ',
    'ПЕТУХ',
    'КОРОВА',
  ],
  food: ['ГРИБ', 'ХЛЕБ', 'ТОРТ', 'ЭСКИМО'],
  things: [
    'ДОМ',
    'ШАР',
    'ЮЛА',
    'ЧАСЫ',
    'ЦИРК',
    'ЮБКА',
    'ЁЛКА',
    'НОСКИ',
    'ЧАЙНИК',
    'ОБЛАКО',
  ],
};

/** Все слова категории; для 'all' - весь список */
export function wordsForCategoryFor(lang: Lang, category: SnakeCategory): GameWord[] {
  return lang === 'en' ? EN.wordsForCategory(category) : wordsForCategory(category);
}

export function wordsForCategory(category: SnakeCategory): GameWord[] {
  if (category === 'all') return SNAKE_WORDS;
  const names = CATEGORY_WORDS[category];
  const list = SNAKE_WORDS.filter((w) => names.includes(w.word));
  // Страховка: пустая категория (после правок списка) не должна «вешать» игру
  return list.length > 0 ? list : SNAKE_WORDS;
}

/** Категория по ключу из AsyncStorage (мусор → 'all') */
export function isSnakeCategory(v: string | null): v is SnakeCategory {
  return v === 'all' || v === 'animals' || v === 'food' || v === 'things';
}
