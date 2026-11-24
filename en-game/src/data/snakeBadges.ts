/**
 * Бейджи «Змейки» (этап 4.5): 5 наград, которые копятся в родительской зоне
 * и вспыхивают тостом «🥇 НОВЫЙ БЕЙДЖ!» в момент получения.
 *
 * Проверка идёт по статистике, которую экран уже знает: рекорд собранных слов,
 * размер альбома и общие звёзды. Хранилище — `@alphabet_en_snake_badges`
 * (см. `utils/snakeStorage.ts`).
 */

/** Ключ AsyncStorage со списком id полученных бейджей */
export const SNAKE_BADGES_KEY = '@alphabet_en_snake_badges';

export type SnakeStats = {
  /** Всего слов собрано за всё время (рекорд snakeWords) */
  bestWords: number;
  /** Сколько разных слов в альбоме */
  albumSize: number;
  /** Звёзд всего */
  stars: number;
};

export type SnakeBadge = {
  id: string;
  emoji: string;
  title: string;
  /** Подсказка ребёнку-родителю: как получить */
  hint: string;
  check: (s: SnakeStats) => boolean;
};

export const SNAKE_BADGES: SnakeBadge[] = [
  {
    id: 'first_word',
    emoji: '🌟',
    title: 'Первое слово',
    hint: 'Собери первое слово',
    check: (s) => s.bestWords >= 1,
  },
  {
    id: 'ten_words',
    emoji: '🐍',
    title: 'Юный змеевод',
    hint: 'Собери 10 слов',
    check: (s) => s.bestWords >= 10,
  },
  {
    id: 'album_10',
    emoji: '📖',
    title: 'Коллекционер',
    hint: 'Открой 10 слов в альбоме',
    check: (s) => s.albumSize >= 10,
  },
  {
    id: 'twenty_words',
    emoji: '🏅',
    title: 'Знаток слов',
    hint: 'Собери 20 слов',
    check: (s) => s.bestWords >= 20,
  },
  {
    id: 'stars_50',
    emoji: '👑',
    title: 'Звёздный король',
    hint: 'Накопи 50 звёзд',
    check: (s) => s.stars >= 50,
  },
];
