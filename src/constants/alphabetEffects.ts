/**
 * Живые ассоциации букв «Буквоши»: для каждой из 33 букв - слово (совпадает
 * с первым вариантом LETTER_VARIANTS/видео буквы), процедурный движок
 * текстуры и предметная палитра.
 *
 * Движки рендерит LivingAlphabetLetter (components/skia) внутри силуэта
 * буквы, обрезанного по глифу из alphabetLetterPaths. Текстура подсказывает
 * слово буквы: Ж - пятна жирафа, Т - полоски тигра, Р - вода и т.д.
 *
 * Палитры - предметные цвета текстур (мякоть арбуза, шерсть тигра), как
 * utils/studyColors.ts: это данные буквы, а не UI-цвета. Цвета интерфейса
 * по-прежнему живут только в theme.ts (правило 1 дизайн-системы).
 */

/** Восемь переиспользуемых движков текстур LivingAlphabetLetter. */
export type AlphabetEngine =
  | 'fire'
  | 'water'
  | 'nature'
  | 'frost'
  | 'sky'
  | 'animal_pattern'
  | 'sweet_magic'
  | 'sound_wave';

export type AlphabetEffect = {
  /** Слово-ассоциация (первый вариант LETTER_VARIANTS - совпадает с видео). */
  word: string;
  /** Движок текстуры. */
  engine: AlphabetEngine;
  /**
   * Палитра текстуры (2-4 цвета, порядок: фон/основной/акцент).
   * Интерпретация зависит от движка - см. LivingAlphabetLetter.
   */
  colors: string[];
  /** Особый подвид движка (например, арбузная мякоть для «А»). */
  theme?: 'watermelon';
};

/**
 * Полный словарь на все 33 буквы. Волна 1: в компоненте оживают движки
 * fire / water / nature; остальные буквы получают статичную текстуру своего
 * движка (градиент) без анимации - движки подключаются по очереди.
 */
export const ALPHABET_EFFECTS: Readonly<Record<string, AlphabetEffect>> = {
  А: { word: 'Арбуз', engine: 'sweet_magic', theme: 'watermelon', colors: ['#FF5A5A', '#3FA84C', '#2B2B2B'] },
  Б: { word: 'Банан', engine: 'sweet_magic', colors: ['#FFE066', '#F0C24A'] },
  В: { word: 'Виноград', engine: 'nature', colors: ['#9B6FD0', '#6A3FA8', '#8FD96A'] },
  Г: { word: 'Гриб', engine: 'nature', colors: ['#E8452C', '#F5E8D0'] },
  Д: { word: 'Дом', engine: 'nature', colors: ['#8FD96A', '#3FA84C', '#F5A623'] },
  Е: { word: 'Енот', engine: 'animal_pattern', colors: ['#BFC6CC', '#3A4048'] },
  Ё: { word: 'Ёжик', engine: 'nature', colors: ['#8A7A5A', '#3FA84C', '#E8452C'] },
  Ж: { word: 'Жираф', engine: 'animal_pattern', colors: ['#F0C24A', '#B98A2F'] },
  З: { word: 'Зебра', engine: 'animal_pattern', colors: ['#FFFFFF', '#2B2B2B'] },
  И: { word: 'Индюк', engine: 'fire', colors: ['#FFD24A', '#FF8A3C', '#E8452C'] },
  Й: { word: 'Йогурт', engine: 'sound_wave', colors: ['#FFF6E0', '#F5E0A0'] },
  К: { word: 'Корова', engine: 'animal_pattern', colors: ['#F5C56A', '#8A5A2A'] },
  Л: { word: 'Лев', engine: 'animal_pattern', colors: ['#F0B24A', '#7A4A1E'] },
  М: { word: 'Мышка', engine: 'sweet_magic', colors: ['#FFD9E8', '#F5A0C0', '#FFFFFF'] },
  Н: { word: 'Носорог', engine: 'sky', colors: ['#BFE3FF', '#8CC9F2', '#FFF3C4'] },
  О: { word: 'Облако', engine: 'sky', colors: ['#BFE3FF', '#8CC9F2', '#FFFFFF'] },
  П: { word: 'Пингвин', engine: 'frost', colors: ['#EAF8FF', '#8FD8F7', '#5AB7E8'] },
  Р: { word: 'Рыба', engine: 'water', colors: ['#7FD4FF', '#3AA7F0', '#1E6FCE'] },
  С: { word: 'Слон', engine: 'sky', colors: ['#D5E5F0', '#A8C4D8', '#FFF3C4'] },
  Т: { word: 'Тигр', engine: 'animal_pattern', colors: ['#F5A623', '#2B2B2B'] },
  У: { word: 'Утёнок', engine: 'water', colors: ['#7FD4FF', '#3AA7F0', '#F5E04A'] },
  Ф: { word: 'Фламинго', engine: 'sweet_magic', colors: ['#FF9AB8', '#F06A92', '#FFFFFF'] },
  Х: { word: 'Хлеб', engine: 'frost', colors: ['#EAF8FF', '#8FD8F7', '#5AB7E8'] },
  Ц: { word: 'Цветок', engine: 'nature', colors: ['#8FD96A', '#3FA84C', '#F56AA0'] },
  Ч: { word: 'Часы', engine: 'animal_pattern', colors: ['#6FBF63', '#3F7A3A'] },
  Ш: { word: 'Шапка', engine: 'animal_pattern', colors: ['#E04A4A', '#B83A3A'] },
  Щ: { word: 'Щука', engine: 'water', colors: ['#7FD4FF', '#3AA7F0', '#8FD96A'] },
  Ъ: { word: 'Подъезд', engine: 'sound_wave', colors: ['#C9CDD4', '#8A929E'] },
  Ы: { word: 'Сыр', engine: 'sound_wave', colors: ['#F5D44A', '#D9A82F', '#F8F0D0'] },
  Ь: { word: 'Медведь', engine: 'sound_wave', colors: ['#FFF6E8', '#E8D9C4'] },
  Э: { word: 'Эскимо', engine: 'sweet_magic', colors: ['#8A5A3A', '#FFB2C4', '#F5E04A'] },
  Ю: { word: 'Юбка', engine: 'sweet_magic', colors: ['#FF5A5A', '#4AC8F5', '#F5E04A'] },
  Я: { word: 'Яблоко', engine: 'nature', colors: ['#FF6A5A', '#E8452C', '#8FD96A'] },
};
