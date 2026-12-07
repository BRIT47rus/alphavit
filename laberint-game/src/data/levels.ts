import type { Cell } from '../utils/mazeEngine';
import type { MazeThemeId } from '../utils/theme';

// ─────────────────────────────────────────────────────────
// Уровни «Лабиринтов»: 30 букв и слов - те же, что у печатных листов
// bukwosha.ru/pechat/labirinty/ (showcase/src/data/raskraski.mjs, RASKRASKI).
// Лабиринт уровня генерируется от сида `${letter}-${word}` - совпадает с
// печатным листом один в один.
//
// Пёсик-противник («по типу Пакмена», решение владельца 2026-12-04):
// НЕ СРАЗУ - первые 5 букв (А Б В Г Д) без него, с Е появляется и
// ускоряется к концу алфавита. Скорости заданы в мс на клетку -
// котёнок всегда быстрее (свободное ведение, CAT_MAX_SPEED в
// mazeEngine), погоня напряжённая, но честная для 2–7 лет.
// ─────────────────────────────────────────────────────────

/** Слова уровней: буква → слово (как на печатных листах). */
const WORDS: { letter: string; slug: string; word: string }[] = [
  { letter: 'А', slug: 'a', word: 'Арбуз' },
  { letter: 'Б', slug: 'b', word: 'Бабочка' },
  { letter: 'В', slug: 'v', word: 'Воробей' },
  { letter: 'Г', slug: 'g', word: 'Гриб' },
  { letter: 'Д', slug: 'd', word: 'Дом' },
  { letter: 'Е', slug: 'e', word: 'Енот' },
  { letter: 'Ё', slug: 'yo', word: 'Ёжик' },
  { letter: 'Ж', slug: 'zh', word: 'Жук' },
  { letter: 'З', slug: 'z', word: 'Заяц' },
  { letter: 'И', slug: 'i', word: 'Индюк' },
  { letter: 'Й', slug: 'j', word: 'Йогурт' },
  { letter: 'К', slug: 'k', word: 'Кот' },
  { letter: 'Л', slug: 'l', word: 'Лев' },
  { letter: 'М', slug: 'm', word: 'Мышка' },
  { letter: 'Н', slug: 'n', word: 'Носорог' },
  { letter: 'О', slug: 'o', word: 'Облако' },
  { letter: 'П', slug: 'p', word: 'Пингвин' },
  { letter: 'Р', slug: 'r', word: 'Рыба' },
  { letter: 'С', slug: 's', word: 'Солнце' },
  { letter: 'Т', slug: 't', word: 'Тигр' },
  { letter: 'У', slug: 'u', word: 'Улитка' },
  { letter: 'Ф', slug: 'f', word: 'Флаг' },
  { letter: 'Х', slug: 'kh', word: 'Хомяк' },
  { letter: 'Ц', slug: 'ts', word: 'Цыплёнок' },
  { letter: 'Ч', slug: 'ch', word: 'Черепаха' },
  { letter: 'Ш', slug: 'sh', word: 'Шарики' },
  { letter: 'Щ', slug: 'shch', word: 'Щенок' },
  { letter: 'Э', slug: 'eh', word: 'Эскимо' },
  { letter: 'Ю', slug: 'yu', word: 'Юла' },
  { letter: 'Я', slug: 'ya', word: 'Яблоко' },
];

/** Первый уровень с пёсиком (индекс с нуля): Е - шестая буква. */
const DOG_FROM_INDEX = 5;

/**
 * Порядковый номер первого уровня с пёсиком (Е). На нём раунд начинается
 * с одним щитом: первая в жизни погоня знакомит, но не отнимает сердечко.
 */
export const FIRST_DOG_LEVEL_NUMBER = DOG_FROM_INDEX + 1;

/**
 * Базовая скорость погони (мс на клетку) по зонам алфавита - к концу
 * быстрее. Патруль всегда медленный (DOG_PATROL_SPEED), а в погоне
 * скорость = 1000 / dogStepMs * DOG_CHASE_SPEED_MULT.
 */
function dogStepMs(index: number): number {
  if (index < 15) return 560; // Е…Н - знакомство, погоня заметно медленнее кота
  if (index < 25) return 470; // О…Ш
  return 410; // Щ Э Ю Я - самые большие лабиринты, но кот всё равно быстрее
}

/** Сколько уровней в одной стадии (30 букв / 5 стадий = по 6). */
export const STAGE_SIZE = 6;

/** Стадия путешествия: имя, иконка и наклейка за полное прохождение. */
export type StageInfo = {
  index: number;
  name: string;
  icon: string;
  /** Эмодзи-стикер, который ребёнок получает за все уровни стадии. */
  sticker: string;
};

export const STAGES: readonly StageInfo[] = [
  { index: 0, name: 'Первые шаги', icon: '🐾', sticker: '🐾' },
  { index: 1, name: 'Лесная тропа', icon: '🌿', sticker: '🍄' },
  { index: 2, name: 'Конфетная страна', icon: '🍬', sticker: '🍭' },
  { index: 3, name: 'Космос', icon: '🚀', sticker: '🪐' },
  { index: 4, name: 'Волшебный замок', icon: '🏰', sticker: '👑' },
] as const;

/**
 * Мир каждой стадии: тема поля по умолчанию («Авто» в настройках).
 * Ребёнок видит, что путешествие меняется, а не только счётчик N/6.
 */
export const STAGE_THEMES: readonly MazeThemeId[] = [
  'candy', // Первые шаги - тёплое конфетное поле
  'forest', // Лесная тропа
  'candy', // Конфетная страна
  'space', // Космос
  'castle', // Волшебный замок
];

/** Тема стадии; неизвестная стадия - первая. */
export function stageTheme(stage: number): MazeThemeId {
  return STAGE_THEMES[Math.max(0, Math.min(STAGE_THEMES.length - 1, stage))] ?? 'candy';
}

export type LevelInfo = {
  letter: string;
  slug: string;
  word: string;
  /** Уровень с пёсиком. */
  hasDog: boolean;
  /** Базовая скорость погони, мс на клетку. */
  dogStepMs: number;
  /** Порядковый номер (с 1) - для «Уровень N». */
  number: number;
  /** Норматив для 4-й звезды (сек). Не штрафной таймер. */
  timeLimitSec: number;
  /** Индекс стадии (0..STAGES.length-1). */
  stage: number;
};

/** Стадия по порядковому номеру уровня (с 1). */
export function stageOfLevelNumber(number: number): number {
  return Math.min(STAGES.length - 1, Math.max(0, Math.floor((number - 1) / STAGE_SIZE)));
}

export const LEVELS: LevelInfo[] = WORDS.map((w, index) => {
  // Норматив для бонусной 4-й звезды. Смягчён 2026-12-07: считается от
  // размера поля (= длине слова), а не от позиции в алфавите. Прежние
  // 110 с на «ведении кота» с пёсиком были недосягаемы для 2–4 лет;
  // теперь 8×8 → 2:00, 10×10 → 2:45, 12×12 → 3:30 - «золото» требует
  // сосредоточенного, но не спринтерского прохода.
  return {
    ...w,
    hasDog: index >= DOG_FROM_INDEX,
    dogStepMs: dogStepMs(index),
    number: index + 1,
    timeLimitSec: parForWord(w.word),
    stage: stageOfLevelNumber(index + 1),
  };
});

/** Норматив 4★ по длине слова (≈ размер поля: 3→8, 5→10, 6+→12 клеток). */
function parForWord(word: string): number {
  const n = [...word].length;
  if (n <= 3) return 120;
  if (n <= 5) return 165;
  return 210;
}

/** Уровни одной стадии. */
export function stageLevels(stage: number): LevelInfo[] {
  return LEVELS.filter((l) => l.stage === stage);
}

/** Сколько уровней стадии уже пройдено. */
export function stageDoneCount(completed: ReadonlySet<string>, stage: number): number {
  return stageLevels(stage).filter((l) => completed.has(l.slug)).length;
}

/** Все уровни стадии пройдены - ребёнок получает наклейку. */
export function isStageComplete(completed: ReadonlySet<string>, stage: number): boolean {
  const list = stageLevels(stage);
  return list.length > 0 && list.every((l) => completed.has(l.slug));
}

/** Первая неполная стадия; все пройдены - последняя. */
export function firstIncompleteStage(completed: ReadonlySet<string>): number {
  for (const stage of STAGES) {
    if (!isStageComplete(completed, stage.index)) return stage.index;
  }
  return STAGES.length - 1;
}

/** Уровень по slug (из параметров маршрута). null - чужой slug. */
export function levelBySlug(slug: string | undefined): LevelInfo | null {
  if (!slug) return null;
  return LEVELS.find((l) => l.slug === slug) ?? null;
}

/** Следующий уровень по алфавиту (после Я - снова А). */
export function nextLevel(slug: string): LevelInfo {
  const idx = LEVELS.findIndex((l) => l.slug === slug);
  return LEVELS[(idx + 1) % LEVELS.length]!;
}

/** Первый непройденный уровень; всё пройдено - первый в алфавите. */
export function firstUncompleted(completed: ReadonlySet<string>): LevelInfo {
  return LEVELS.find((l) => !completed.has(l.slug)) ?? LEVELS[0]!;
}

/** Стартовая клетка котёнка - левый верх (как на листах). */
export const CAT_START: Cell = { x: 0, y: 0 };

/** Ключ локальной даты `YYYY-MM-DD` - для «Лабиринта дня». */
export function dateKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * Лабиринт дня: детерминированно от локальной даты, 30 уровней по кругу.
 * Один и тот же день = один и тот же лабиринт на всех устройствах.
 */
export function dailyLevel(d: Date = new Date()): LevelInfo {
  const seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
  return LEVELS[((seed % LEVELS.length) + LEVELS.length) % LEVELS.length]!;
}
