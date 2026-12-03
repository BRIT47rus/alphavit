/**
 * Категории слов «Змейки» (этап 4.2).
 *
 * Ребёнку легче, когда слова «про одно»: животные / еда / предметы.
 * Категория - фильтр для `pickRandomWord`, сохраняется в AsyncStorage.
 */
import { SNAKE_WORDS, type GameWord } from './snakeWordsEn';

export type SnakeCategory = 'all' | 'animals' | 'food' | 'things';

/** Ключ AsyncStorage - выбранная ребёнком категория */
export const SNAKE_CATEGORY_KEY = '@alphabet_en_snake_category';

export const SNAKE_CATEGORIES: { key: SnakeCategory; label: string; emoji: string }[] = [
  { key: 'all', label: 'Все', emoji: '🌟' },
  { key: 'animals', label: 'Животные', emoji: '🐾' },
  { key: 'food', label: 'Еда', emoji: '🍎' },
  { key: 'things', label: 'Предметы', emoji: '🏠' },
];

/** Названия слов по категориям (сверены с SNAKE_WORDS выше).
 * EN-версия (2026-11-23): английские слова из нового пула. */
const CATEGORY_WORDS: Record<Exclude<SnakeCategory, 'all'>, string[]> = {
  animals: [
    'CAT',
    'DOG',
    'HEN',
    'OWL',
    'FOX',
    'PIG',
    'GOAT',
    'LION',
    'FISH',
    'BEAR',
    'DUCK',
    'FROG',
    'BIRD',
    'TIGER',
    'SNAKE',
    'SNAIL',
    'CHICK',
    'MONKEY',
    'TURKEY',
  ],
  food: ['CAKE', 'BREAD', 'APPLE', 'LEMON', 'GRAPES'],
  things: [
    'SUN',
    'BUS',
    'HAT',
    'CLOCK',
    'HOUSE',
    'ROBOT',
    'PHONE',
    'WATER',
    'RIVER',
    'CHAIR',
    'TRAIN',
    'CLOUD',
    'DAISY',
    'BRUSH',
    'ROCKET',
    'FOREST',
    'SNOW',
    'STAR',
  ],
};

/** Все слова категории; для 'all' - весь список */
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
