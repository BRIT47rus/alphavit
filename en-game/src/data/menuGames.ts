// ─── Данные главного меню (перенос из src/app/index.tsx, поведение не менялось) ───
// Другие файлы эти списки НЕ импортируют: src/utils/imagePrefetch.ts держит свою
// локальную копию списков логотипов (комментарии ссылаются на GAMES только текстом),
// src/utils/premium.ts - свой список PREMIUM_GAMES. Имена и состав данных сохранены.
import { CATEGORY_ICONS } from '../utils/categoryIcons';
import type { BestScores } from '../utils/storage';
import { APP_THEME } from '../utils/theme';

export type GameEntry = {
  id: string;
  title: string;
  /** Fallback, если логотипа нет (логотипы есть не у всех игр). */
  emoji: string;
  /** Логотип кнопки из assets/images/logos/; undefined → играем эмодзи. */
  logo?: number;
  color: string;
  route: string;
};

export const GAMES: GameEntry[] = [
  {
    id: 'study',
    title: 'Алфавит',
    emoji: '📚',
    logo: require('../../assets/images/logos/study.webp'),
    color: APP_THEME.accentBlue,
    route: '/study',
  },
  {
    id: 'bubbles',
    title: 'Шарики',
    emoji: '🫧',
    logo: require('../../assets/images/logos/bubbles-logo.webp'),
    color: APP_THEME.accentPurple,
    route: '/bubbles',
  },
  {
    id: 'match3',
    title: '3 в ряд',
    emoji: '💎',
    logo: require('../../assets/images/logos/match3-logo.webp'),
    color: APP_THEME.accentCyan,
    route: '/match3',
  },
  {
    id: 'game',
    title: 'Найди букву',
    emoji: '🎮',
    logo: require('../../assets/images/logos/game.webp'),
    color: APP_THEME.accentRed,
    route: '/game',
  },
  {
    id: 'missing-letter',
    title: 'Буква потерялась',
    emoji: '❓',
    logo: require('../../assets/images/logos/missing-letter-logo.webp'),
    color: APP_THEME.danger,
    route: '/missing-letter',
  },
  {
    id: 'memory',
    title: 'Мемори',
    emoji: '🎴',
    logo: require('../../assets/images/logos/memory-logo.webp'),
    color: APP_THEME.accentViolet,
    route: '/memory',
  },
  {
    id: 'trace-letter',
    // «Рисовалка» - название по решению владельца (2026-11-09, было «Обведи букву»);
    // маршрут /trace-letter и ключи AsyncStorage не менялись
    title: 'Рисовалка',
    emoji: '✏️',
    logo: require('../../assets/images/logos/trace-letter.webp'),
    color: APP_THEME.accentEmerald,
    route: '/trace-letter',
  },
  {
    id: 'snake',
    title: 'Змейка',
    emoji: '🐍',
    logo: require('../../assets/images/logos/snake.webp'),
    color: APP_THEME.accentSeaGreen,
    route: '/snake',
  },
  {
    id: 'mosaic',
    title: 'Мозаика',
    emoji: '🧩',
    logo: require('../../assets/images/logos/mosaic.webp'),
    color: APP_THEME.accentIndigo,
    route: '/mosaic',
  },
  {
    id: 'spot-it',
    title: 'Найди и покажи',
    emoji: '🔍',
    color: APP_THEME.accentCyan,
    route: '/spot-it',
    logo: require('../../assets/images/logos/spot.webp'),
  },
  {
    // Логотип добавлен 2026-11-13 (привезён владельцем как drow-logo.webp -
    // переименован в draw-letter.webp по конвенции <id>.webp); emoji - fallback
    id: 'draw-letter',
    title: 'Нарисуй букву',
    emoji: '✏️',
    logo: require('../../assets/images/logos/draw-letter.webp'),
    color: APP_THEME.accentPink,
    route: '/draw-letter',
  },
  {
    // Тренажёр слов с картинками (категория «Тренажёр»): без логотипа - эмодзи-фолбэк
    id: 'words-trainer',
    title: 'Слова',
    emoji: '🖼️',
    logo: require('../../assets/images/logos/words-trainer.webp'),
    color: APP_THEME.accentOrange,
    route: '/words-trainer',
  },
];

// ─── Категории игр ──────────────────────────────────────
export type CategoryDef = {
  emoji: string;
  label: string;
  gameIds: string[];
};

/** Запись уровня «категории» - реальная категория или статическая «Трофеи». */
export type MenuEntry = {
  emoji: string;
  label: string;
  gameIds: string[];
  borderColor: string;
  /** Логотип на всю карточку (как GameEntry.logo у игр); нет файла - эмодзи-фолбэк. */
  logo?: number;
  /** Ежедневный подарок доступен - показать 🎁 (только «Трофеи»). */
  showGiftBadge?: boolean;
};

export const GAME_CATEGORIES: CategoryDef[] = [
  { emoji: '📚', label: 'Учимся', gameIds: ['study', 'game', 'missing-letter', 'spot-it', 'draw-letter'] },
  // Тренажёр (2026-12-07): алфавит A–Z и слова с картинками (режимы en/ru/свой список)
  { emoji: '🧠', label: 'Тренажёр', gameIds: ['study', 'words-trainer'] },
  { emoji: '🎮', label: 'Играем', gameIds: ['bubbles', 'match3', 'mosaic', 'memory', 'snake', 'trace-letter'] },
  // EN-версия (2026-11-23): категория «Читаем» удалена вместе со слоговыми
  // играми (build-word, build-sentence, zaitsev-cubes, letter-piano).
];

// Цвет рамки карточки категории (GAME_CATEGORIES данные не трогаем - карта рядом)
export const CATEGORY_BORDER: Record<string, string> = {
  Учимся: APP_THEME.accentBlue,
  Тренажёр: APP_THEME.accentOrange,
  Играем: APP_THEME.accentPurple,
};
// Категория без списка игр (у нас одна - «Трофеи») - золотая
export const CATEGORY_FALLBACK_BORDER = APP_THEME.accentGold;

// Логотипы карточек категорий (categoryIcons.ts: тот же арт из print-исходников,
// webp ~3× меньше; нет файла - эмодзи-фолбэк)
export const CATEGORY_LOGOS: Record<string, number | undefined> = {
  Учимся: CATEGORY_ICONS.study,
  Играем: CATEGORY_ICONS.play,
  Трофеи: CATEGORY_ICONS.trophies,
  Тренажёр: CATEGORY_ICONS.trainer,
};

// ─── Голосовые названия (решение владельца, 2026-11-09) ─
// Тап по карточке озвучивает её название записью из assets/audio/actions/
// через 80 мс после click. Записи большинства названий - новая волна
// владельца (2026-11-09). Ключа в ACTION_AUDIO пока нет - тишина +
// reportMissingVoice (не TTS), по общему правилу меню.
export const CATEGORY_VOICE_KEY: Record<string, string> = {
  Учимся: 'uchimsya',
  Играем: 'igraem',
  Трофеи: 'trofei',
};

export const GAME_VOICE_KEY: Partial<Record<string, string>> = {
  study: 'alphavit',
  bubbles: 'shariki',
  match3: 'trivryad', // записи нет - тишина (см. отчёт menu-ux-signals)
  // Волна game v2 (2026-11-16, блок C): объявление с карточки убрано -
  // оно дублировало стартовое задание экрана (ребёнок слышал «Найди букву»
  // с карточки и сразу «Найди букву + буква» в игре; замер CDP-пробой).
  // Тап карточки: click + переход, задание озвучивает сам экран.
  'missing-letter': 'bukvapoteralas',
  memory: 'memori', // записи нет - тишина (см. отчёт)
  'trace-letter': 'risovalka',
  snake: 'zmeyka',
  mosaic: 'mozayka',
  'spot-it': 'naydiipokazhi', // записи нет - тишина + reportMissingVoice
  'draw-letter': 'narisuybukvu', // записи нет - тишина + reportMissingVoice
};

// ─── Маппинг рекордов для игр ───────────────────────────
// AsyncStorage-ключи хранит utils/storage.ts (BestScores) - здесь только карта
// «игра → поле рекорда». Названия полей не менять.
export const BEST_SCORE_KEY: Record<string, keyof BestScores> = {
  bubbles: 'bubblesScore',
  match3: 'match3Score',
  game: 'gameStreak',
  'missing-letter': 'missingLetters',
  memory: 'memoryMoves',
  'trace-letter': 'traceLetters',
  snake: 'snakeWords',
  mosaic: 'mosaicWords',
  'spot-it': 'spotItRounds',
  'draw-letter': 'drawLetters',
  'words-trainer': 'wordsRounds',
};

// ─── Подсказки доступности ──────────────────────────────
export const GAME_HINTS: Record<string, string> = {
  study: 'Изучай буквы, слушай английские слова',
  bubbles: 'Лопай шарики с буквами',
  match3: 'Собирай три в ряд',
  game: 'Найди нужную букву',
  'missing-letter': 'Угадай пропущенную букву',
  memory: 'Найди пары карточек',
  'trace-letter': 'Рисуй буквы пальцем',
  snake: 'Веди змейку и собирай буквы слова',
  mosaic: 'Собери картинку из кусочков',
  'spot-it': 'Найди все предметы на букву',
  'draw-letter': 'Обведи букву и увидишь сюрприз',
  'words-trainer': 'Учим английские слова с картинками',
};
